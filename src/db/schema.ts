import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';

export const members = sqliteTable('members', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  color: text('color').notNull(),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
});

export const clients = sqliteTable('clients', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  color: text('color').notNull(),
  notes: text('notes').notNull().default(''), // engagement terms, e.g. "6 articles over 3 months"
  startMonth: text('start_month'), // YYYY-MM = "Month 1" of the engagement; null = pending
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
});

export const meetings = sqliteTable('meetings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  date: text('date').notNull(), // YYYY-MM-DD
  notes: text('notes').notNull().default(''),
  createdAt: text('created_at').notNull(),
});

export const deliverables = sqliteTable('deliverables', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  notes: text('notes').notNull().default(''),
  ownerId: integer('owner_id').references(() => members.id), // nullable only while planned
  clientId: integer('client_id').references(() => clients.id), // null = internal work
  status: text('status', { enum: ['planned', 'todo', 'in_progress', 'waiting', 'blocked', 'done'] })
    .notNull()
    .default('todo'),
  statusNote: text('status_note').notNull().default(''), // required when waiting/blocked
  kind: text('kind').notNull().default('other'), // editorial | graphics | video | newsletter | livestream | social | other
  dueDate: text('due_date'), // YYYY-MM-DD
  meetingId: integer('meeting_id').references(() => meetings.id),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  completedAt: text('completed_at'),
  position: real('position').notNull().default(0), // manual board ordering within a column
});

export const deliverableNotes = sqliteTable('deliverable_notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  deliverableId: integer('deliverable_id')
    .notNull()
    .references(() => deliverables.id),
  memberId: integer('member_id')
    .notNull()
    .references(() => members.id),
  body: text('body').notNull(),
  at: text('at').notNull(),
});

export const topics = sqliteTable('topics', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  notes: text('notes').notNull().default(''),
  memberId: integer('member_id').references(() => members.id), // proposer
  clientId: integer('client_id').references(() => clients.id),
  status: text('status', { enum: ['open', 'promoted', 'dropped'] })
    .notNull()
    .default('open'),
  deliverableId: integer('deliverable_id').references(() => deliverables.id), // set when promoted
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const activity = sqliteTable('activity', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  deliverableId: integer('deliverable_id')
    .notNull()
    .references(() => deliverables.id),
  memberId: integer('member_id')
    .notNull()
    .references(() => members.id),
  kind: text('kind').notNull(), // created | status_changed | owner_changed | due_changed | edited
  detail: text('detail').notNull().default(''),
  at: text('at').notNull(),
});
