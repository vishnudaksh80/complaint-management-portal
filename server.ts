import * as dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CATEGORIES, TEAMS } from './src/data/complaints.ts';
import {
  addTimelineReplyRecord,
  bulkAssignTeamRecord,
  bulkResolveRecord,
  createComplaintRecord,
  listComplaintsForUser,
  markComplaintReadRecord,
  toggleComplaintStatusRecord,
} from './src/db/complaints.ts';
import { listUsers, updateUserRole, type UserRole } from './src/db/users.ts';
import { requireAdmin, requireAuth, requireStaff, type AuthRequest } from './src/middleware/auth.ts';
import type { AttachmentMeta, ComplaintCategory, UrgencyLevel } from './src/types/complaint.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_CATEGORIES = new Set<string>(CATEGORIES.map((c) => c.value));
const VALID_URGENCIES = new Set<string>(['Standard', 'High', 'Urgent']);
const VALID_ROLES = new Set<string>(['customer', 'staff', 'admin']);

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

async function startServer() {
  const app = express();
  const port = Number.parseInt(process.env.PORT || '3000', 10);

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.dbUser });
  });

  app.get('/api/complaints', requireAuth, async (req: AuthRequest, res) => {
    try {
      const scope = req.query.scope === 'mine' ? 'mine' : 'all';
      const items = await listComplaintsForUser(req.dbUser!, scope);
      res.json({ complaints: items });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load complaints';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/complaints', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const category = typeof body.category === 'string' ? body.category : '';
      const reference = typeof body.reference === 'string' ? body.reference.trim() : '';
      const urgency = typeof body.urgency === 'string' ? body.urgency : 'Standard';
      const description = typeof body.description === 'string' ? body.description.trim() : '';
      const source = body.source === 'modal' ? 'modal' : 'intake';

      if (!subject || subject.length > 200) {
        return res.status(400).json({ error: 'Complaint subject is required (max 200 chars).' });
      }
      if (!VALID_CATEGORIES.has(category)) {
        return res.status(400).json({ error: 'Invalid complaint category.' });
      }
      if (!VALID_URGENCIES.has(urgency)) {
        return res.status(400).json({ error: 'Invalid urgency level.' });
      }
      if (!description || description.length > 5000) {
        return res
          .status(400)
          .json({ error: 'Detailed description is required (max 5000 chars).' });
      }

      let attachments: AttachmentMeta[] | undefined;
      if (Array.isArray(body.attachments)) {
        attachments = body.attachments
          .slice(0, 10)
          .filter(
            (a: unknown): a is AttachmentMeta =>
              typeof a === 'object' &&
              a !== null &&
              typeof (a as AttachmentMeta).name === 'string' &&
              typeof (a as AttachmentMeta).sizeKb === 'number' &&
              Number.isFinite((a as AttachmentMeta).sizeKb)
          )
          .map((a: AttachmentMeta) => ({
            name: a.name.slice(0, 180),
            sizeKb: Math.max(1, Math.round(a.sizeKb)),
          }));
      }

      const created = await createComplaintRecord(req.dbUser!, {
        subject,
        category: category as ComplaintCategory,
        reference: reference.slice(0, 64),
        urgency: urgency as UrgencyLevel,
        description,
        attachments,
        source,
      });

      return res.status(201).json({ complaint: created });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create complaint';
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/complaints/:caseCode/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim();
      const result = await markComplaintReadRecord(caseCode, req.dbUser!);
      if (result === 'not_found') return res.status(404).json({ error: 'Complaint not found.' });
      if (result === 'forbidden') return res.status(403).json({ error: 'Access denied.' });
      return res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to mark complaint as read';
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/complaints/:caseCode/timeline', requireAuth, async (req: AuthRequest, res) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim();
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!text || text.length > 3000) {
        return res.status(400).json({ error: 'Follow-up note is required (max 3000 chars).' });
      }

      const result = await addTimelineReplyRecord(caseCode, req.dbUser!, text);
      if (result === 'not_found') return res.status(404).json({ error: 'Complaint not found.' });
      if (result === 'forbidden') return res.status(403).json({ error: 'Access denied.' });
      return res.json({ complaint: result });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to post update';
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/complaints/:caseCode/toggle-status', requireAuth, async (req: AuthRequest, res) => {
    try {
      const caseCode = String(req.params.caseCode || '').trim();
      const result = await toggleComplaintStatusRecord(caseCode, req.dbUser!);
      if (result === 'not_found') return res.status(404).json({ error: 'Complaint not found.' });
      if (result === 'forbidden') return res.status(403).json({ error: 'Access denied.' });
      return res.json({ complaint: result });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update case status';
      return res.status(500).json({ error: message });
    }
  });

  app.patch(
    '/api/triage/bulk-assign',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const caseCodes: string[] = Array.isArray(req.body?.caseCodes)
          ? req.body.caseCodes.filter((c: unknown): c is string => typeof c === 'string')
          : [];
        const team = typeof req.body?.team === 'string' ? req.body.team : '';

        if (caseCodes.length === 0) {
          return res.status(400).json({ error: 'Select at least one case.' });
        }
        if (!TEAMS.includes(team)) {
          return res.status(400).json({ error: 'Invalid team selection.' });
        }

        await bulkAssignTeamRecord(caseCodes, req.dbUser!, team);
        return res.json({ ok: true });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to assign team';
        return res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    '/api/triage/bulk-resolve',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const caseCodes: string[] = Array.isArray(req.body?.caseCodes)
          ? req.body.caseCodes.filter((c: unknown): c is string => typeof c === 'string')
          : [];

        if (caseCodes.length === 0) {
          return res.status(400).json({ error: 'Select at least one case.' });
        }

        await bulkResolveRecord(caseCodes, req.dbUser!);
        return res.json({ ok: true });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to resolve cases';
        return res.status(500).json({ error: message });
      }
    }
  );

  app.get('/api/triage/export', requireAuth, requireStaff, async (req: AuthRequest, res) => {
    try {
      const items = await listComplaintsForUser(req.dbUser!, 'all');
      const headers = [
        'Case ID',
        'Subject',
        'Category',
        'Status',
        'Assigned Team',
        'Reference',
        'SLA Target',
        'Reporter',
        'Updated At',
      ];
      const csvRows = [
        headers.map(escapeCsvCell).join(','),
        ...items.map((c) =>
          [
            `#${c.id}`,
            c.subject,
            c.category,
            c.status,
            c.team,
            c.reference,
            c.sla,
            c.reporter,
            c.updatedAt,
          ]
            .map(escapeCsvCell)
            .join(',')
        ),
      ];

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="resolvedesk-triage-log.csv"');
      return res.send(csvRows.join('\n'));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to export triage log';
      return res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/users', requireAuth, requireAdmin, async (_req: AuthRequest, res) => {
    try {
      const allUsers = await listUsers();
      return res.json({ users: allUsers });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load users';
      return res.status(500).json({ error: message });
    }
  });

  app.patch(
    '/api/admin/users/:uid/role',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const targetUid = String(req.params.uid || '').trim();
        const role = typeof req.body?.role === 'string' ? req.body.role : '';
        if (!VALID_ROLES.has(role)) {
          return res.status(400).json({ error: 'Invalid role.' });
        }
        if (targetUid === req.dbUser!.uid && role !== 'admin') {
          return res.status(400).json({ error: 'You cannot remove your own administrator role.' });
        }

        const updated = await updateUserRole(targetUid, role as UserRole);
        if (!updated) return res.status(404).json({ error: 'User not found.' });
        return res.json({ user: updated });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to update user role';
        return res.status(500).json({ error: message });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Application build not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ResolveDesk server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
