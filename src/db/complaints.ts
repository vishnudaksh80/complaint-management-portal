import { asc, desc, eq, inArray } from 'drizzle-orm';
import { DEFAULT_COMPLAINTS, SLA_MAP, TEAM_MAP, TEAMS } from '../data/complaints.ts';
import type {
  AttachmentMeta,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  UrgencyLevel,
} from '../types/complaint.ts';
import { db } from './index.ts';
import { complaints, timelineEntries } from './schema.ts';
import type { DbUser } from './users.ts';

let seedPromise: Promise<void> | null = null;

async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const existing = await db.select({ id: complaints.id }).from(complaints).limit(1);
    if (existing.length > 0) return;

    await db.transaction(async (tx) => {
      const checkAgain = await tx.select({ id: complaints.id }).from(complaints).limit(1);
      if (checkAgain.length > 0) return;

      for (const item of DEFAULT_COMPLAINTS) {
        const [inserted] = await tx
          .insert(complaints)
          .values({
            caseCode: item.id,
            userUid: null,
            reporterName: item.reporter,
            reporterEmail: null,
            subject: item.subject,
            category: item.category,
            status: item.status,
            team: item.team,
            reference: item.reference,
            urgency: item.status === 'Escalated' ? 'Urgent' : 'Standard',
            sla: item.sla,
            updatedAt: item.updatedAt,
            unread: item.unread,
            description: item.description,
            attachmentsJson: item.attachments ? JSON.stringify(item.attachments) : null,
          })
          .returning();

        if (item.timeline.length > 0) {
          await tx.insert(timelineEntries).values(
            item.timeline.map((entry) => ({
              complaintId: inserted.id,
              author: entry.author,
              role: entry.role,
              timeLabel: entry.time,
              text: entry.text,
            }))
          );
        }
      }
    });
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });

  return seedPromise;
}

function formatNowLabel(): string {
  const now = new Date();
  const datePart = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart} · ${timePart}`;
}

function mapRowsToComplaints(
  complaintRows: (typeof complaints.$inferSelect)[],
  timelineRows: (typeof timelineEntries.$inferSelect)[]
): Complaint[] {
  const timelineByComplaintId = new Map<number, Complaint['timeline']>();
  for (const row of timelineRows) {
    const existing = timelineByComplaintId.get(row.complaintId) ?? [];
    existing.push({
      author: row.author,
      role: row.role,
      time: row.timeLabel,
      text: row.text,
    });
    timelineByComplaintId.set(row.complaintId, existing);
  }

  return complaintRows.map((row) => {
    let attachments: AttachmentMeta[] | undefined;
    if (row.attachmentsJson) {
      try {
        const parsed = JSON.parse(row.attachmentsJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          attachments = parsed;
        }
      } catch {
        attachments = undefined;
      }
    }

    return {
      id: row.caseCode,
      subject: row.subject,
      category: row.category as ComplaintCategory,
      status: row.status as ComplaintStatus,
      team: row.team,
      reference: row.reference,
      sla: row.sla,
      updatedAt: row.updatedAt,
      unread: row.unread,
      reporter: row.reporterName,
      description: row.description,
      attachments,
      timeline: timelineByComplaintId.get(row.id) ?? [],
    };
  });
}

export function isStaffOrAdmin(user: DbUser): boolean {
  return user.role === 'staff' || user.role === 'admin';
}

export async function listComplaintsForUser(
  user: DbUser,
  scope: 'all' | 'mine' = 'all'
): Promise<Complaint[]> {
  try {
    await ensureSeeded();

    const canViewAll = isStaffOrAdmin(user) && scope !== 'mine';
    const complaintRows = canViewAll
      ? await db.select().from(complaints).orderBy(desc(complaints.id))
      : await db
          .select()
          .from(complaints)
          .where(eq(complaints.userUid, user.uid))
          .orderBy(desc(complaints.id));

    if (complaintRows.length === 0) return [];

    const ids = complaintRows.map((r) => r.id);
    const timelineRows = await db
      .select()
      .from(timelineEntries)
      .where(inArray(timelineEntries.complaintId, ids))
      .orderBy(asc(timelineEntries.id));

    return mapRowsToComplaints(complaintRows, timelineRows);
  } catch (error) {
    console.error('Database listComplaintsForUser failed:', error);
    throw new Error('Failed to load complaints.', { cause: error });
  }
}

export interface CreateComplaintPayload {
  subject: string;
  category: ComplaintCategory;
  reference: string;
  urgency: UrgencyLevel;
  description: string;
  attachments?: AttachmentMeta[];
  source?: 'intake' | 'modal';
}

export async function createComplaintRecord(
  user: DbUser,
  input: CreateComplaintPayload
): Promise<Complaint> {
  try {
    await ensureSeeded();

    const nowLabel = formatNowLabel();
    const team =
      input.source === 'modal' ? 'Customer Care' : TEAM_MAP[input.category] || 'Customer Care';
    const slaDate =
      input.source === 'modal' ? 'Dec 10, 2026' : (SLA_MAP[input.urgency] || SLA_MAP.Standard).date;
    const status: ComplaintStatus = input.urgency === 'Urgent' ? 'Escalated' : 'Open';
    const timelineText =
      input.source === 'modal'
        ? 'Complaint filed via ResolveDesk portal.'
        : `Submitted via intake portal (${input.urgency} priority).`;

    const created = await db.transaction(async (tx) => {
      const existingCodes = await tx.select({ caseCode: complaints.caseCode }).from(complaints);
      const maxNum = existingCodes.reduce((max, row) => {
        const match = /^RD-(\d+)$/.exec(row.caseCode);
        if (!match) return max;
        const num = Number.parseInt(match[1], 10);
        return Number.isNaN(num) ? max : Math.max(max, num);
      }, 2049);

      const caseCode = `RD-${maxNum + 1}`;
      const [inserted] = await tx
        .insert(complaints)
        .values({
          caseCode,
          userUid: user.uid,
          reporterName: user.displayName,
          reporterEmail: user.email,
          subject: input.subject.trim(),
          category: input.category,
          status,
          team,
          reference: input.reference.trim() || 'REF-NEW',
          urgency: input.urgency,
          sla: slaDate,
          updatedAt: nowLabel,
          unread: false,
          description: input.description.trim(),
          attachmentsJson:
            input.attachments && input.attachments.length > 0
              ? JSON.stringify(input.attachments)
              : null,
        })
        .returning();

      const [entry] = await tx
        .insert(timelineEntries)
        .values({
          complaintId: inserted.id,
          author: `${user.displayName} (You)`,
          role: 'Requester',
          timeLabel: nowLabel,
          text: timelineText,
        })
        .returning();

      return mapRowsToComplaints([inserted], [entry])[0];
    });

    return created;
  } catch (error) {
    console.error('Database createComplaintRecord failed:', error);
    throw new Error('Failed to save complaint.', { cause: error });
  }
}

async function findAuthorizedComplaint(
  caseCode: string,
  user: DbUser
): Promise<typeof complaints.$inferSelect | 'not_found' | 'forbidden'> {
  const rows = await db
    .select()
    .from(complaints)
    .where(eq(complaints.caseCode, caseCode))
    .limit(1);

  if (rows.length === 0) return 'not_found';
  const row = rows[0];
  if (!isStaffOrAdmin(user) && row.userUid !== user.uid) {
    return 'forbidden';
  }
  return row;
}

export async function markComplaintReadRecord(
  caseCode: string,
  user: DbUser
): Promise<'ok' | 'not_found' | 'forbidden'> {
  try {
    const found = await findAuthorizedComplaint(caseCode, user);
    if (found === 'not_found' || found === 'forbidden') return found;

    if (found.unread) {
      await db.update(complaints).set({ unread: false }).where(eq(complaints.id, found.id));
    }
    return 'ok';
  } catch (error) {
    console.error('Database markComplaintReadRecord failed:', error);
    throw new Error('Failed to update complaint status.', { cause: error });
  }
}

export async function addTimelineReplyRecord(
  caseCode: string,
  user: DbUser,
  text: string
): Promise<Complaint | 'not_found' | 'forbidden'> {
  try {
    const found = await findAuthorizedComplaint(caseCode, user);
    if (found === 'not_found' || found === 'forbidden') return found;

    const nowLabel = formatNowLabel();
    const staffActor = isStaffOrAdmin(user) && found.userUid !== user.uid;

    const updated = await db.transaction(async (tx) => {
      const [updatedComplaint] = await tx
        .update(complaints)
        .set({ updatedAt: nowLabel, unread: staffActor })
        .where(eq(complaints.id, found.id))
        .returning();

      await tx.insert(timelineEntries).values({
        complaintId: found.id,
        author: staffActor ? `${user.displayName} (Staff)` : `${user.displayName} (You)`,
        role: staffActor ? 'Staff' : 'Requester',
        timeLabel: nowLabel,
        text: text.trim(),
      });

      const entries = await tx
        .select()
        .from(timelineEntries)
        .where(eq(timelineEntries.complaintId, found.id))
        .orderBy(asc(timelineEntries.id));

      return mapRowsToComplaints([updatedComplaint], entries)[0];
    });

    return updated;
  } catch (error) {
    console.error('Database addTimelineReplyRecord failed:', error);
    throw new Error('Failed to post update.', { cause: error });
  }
}

export async function toggleComplaintStatusRecord(
  caseCode: string,
  user: DbUser
): Promise<Complaint | 'not_found' | 'forbidden'> {
  try {
    const found = await findAuthorizedComplaint(caseCode, user);
    if (found === 'not_found' || found === 'forbidden') return found;

    const nowLabel = formatNowLabel();
    const nextStatus: ComplaintStatus = found.status === 'Resolved' ? 'In progress' : 'Resolved';
    const staffActor = isStaffOrAdmin(user) && found.userUid !== user.uid;

    const updated = await db.transaction(async (tx) => {
      const [updatedComplaint] = await tx
        .update(complaints)
        .set({ status: nextStatus, updatedAt: nowLabel, unread: false })
        .where(eq(complaints.id, found.id))
        .returning();

      await tx.insert(timelineEntries).values({
        complaintId: found.id,
        author: staffActor ? `${user.displayName} (Staff)` : `${user.displayName} (You)`,
        role: staffActor ? 'Staff' : 'Requester',
        timeLabel: nowLabel,
        text:
          nextStatus === 'Resolved'
            ? 'Marked case as resolved.'
            : 'Reopened case for follow-up.',
      });

      const entries = await tx
        .select()
        .from(timelineEntries)
        .where(eq(timelineEntries.complaintId, found.id))
        .orderBy(asc(timelineEntries.id));

      return mapRowsToComplaints([updatedComplaint], entries)[0];
    });

    return updated;
  } catch (error) {
    console.error('Database toggleComplaintStatusRecord failed:', error);
    throw new Error('Failed to update case status.', { cause: error });
  }
}

export async function bulkAssignTeamRecord(
  caseCodes: string[],
  staffUser: DbUser,
  team: string
): Promise<void> {
  if (!TEAMS.includes(team)) {
    throw new Error('Invalid team selection.');
  }
  if (caseCodes.length === 0) return;

  try {
    const nowLabel = formatNowLabel();
    await db.transaction(async (tx) => {
      const matched = await tx
        .select({ id: complaints.id })
        .from(complaints)
        .where(inArray(complaints.caseCode, caseCodes));

      if (matched.length === 0) return;

      const matchedIds = matched.map((m) => m.id);
      await tx
        .update(complaints)
        .set({ team, updatedAt: nowLabel })
        .where(inArray(complaints.id, matchedIds));

      await tx.insert(timelineEntries).values(
        matchedIds.map((complaintId) => ({
          complaintId,
          author: `${staffUser.displayName} (Triage)`,
          role: 'Staff',
          timeLabel: nowLabel,
          text: `Reassigned case to ${team}.`,
        }))
      );
    });
  } catch (error) {
    console.error('Database bulkAssignTeamRecord failed:', error);
    throw new Error('Failed to reassign cases.', { cause: error });
  }
}

export async function bulkResolveRecord(caseCodes: string[], staffUser: DbUser): Promise<void> {
  if (caseCodes.length === 0) return;

  try {
    const nowLabel = formatNowLabel();
    await db.transaction(async (tx) => {
      const matched = await tx
        .select({ id: complaints.id })
        .from(complaints)
        .where(inArray(complaints.caseCode, caseCodes));

      if (matched.length === 0) return;

      const matchedIds = matched.map((m) => m.id);
      await tx
        .update(complaints)
        .set({ status: 'Resolved', updatedAt: nowLabel })
        .where(inArray(complaints.id, matchedIds));

      await tx.insert(timelineEntries).values(
        matchedIds.map((complaintId) => ({
          complaintId,
          author: `${staffUser.displayName} (Triage)`,
          role: 'Staff',
          timeLabel: nowLabel,
          text: 'Marked case as resolved via bulk triage.',
        }))
      );
    });
  } catch (error) {
    console.error('Database bulkResolveRecord failed:', error);
    throw new Error('Failed to resolve selected cases.', { cause: error });
  }
}
