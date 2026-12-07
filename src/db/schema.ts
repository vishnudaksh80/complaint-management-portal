import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull().default('customer'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const complaints = pgTable('complaints', {
  id: serial('id').primaryKey(),
  caseCode: text('case_code').notNull().unique(),
  userUid: text('user_uid').references(() => users.uid),
  reporterName: text('reporter_name').notNull(),
  reporterEmail: text('reporter_email'),
  subject: text('subject').notNull(),
  category: text('category').notNull(),
  status: text('status').notNull().default('Open'),
  team: text('team').notNull(),
  reference: text('reference').notNull(),
  urgency: text('urgency').notNull().default('Standard'),
  sla: text('sla').notNull(),
  updatedAt: text('updated_at').notNull(),
  unread: boolean('unread').notNull().default(false),
  description: text('description').notNull(),
  attachmentsJson: text('attachments_json'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const timelineEntries = pgTable('timeline_entries', {
  id: serial('id').primaryKey(),
  complaintId: integer('complaint_id')
    .references(() => complaints.id, { onDelete: 'cascade' })
    .notNull(),
  author: text('author').notNull(),
  role: text('role').notNull(),
  timeLabel: text('time_label').notNull(),
  text: text('text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  complaints: many(complaints),
}));

export const complaintsRelations = relations(complaints, ({ one, many }) => ({
  reporter: one(users, {
    fields: [complaints.userUid],
    references: [users.uid],
  }),
  timeline: many(timelineEntries),
}));

export const timelineEntriesRelations = relations(timelineEntries, ({ one }) => ({
  complaint: one(complaints, {
    fields: [timelineEntries.complaintId],
    references: [complaints.id],
  }),
}));
