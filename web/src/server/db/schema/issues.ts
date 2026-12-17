import { pgTable, serial, integer, text } from 'drizzle-orm/pg-core';
import { users } from './users';
import { projects } from './projects';
import { projectApps } from './apps';
import { notes } from './notes';

export const issues = pgTable('issues', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  appId: integer('app_id').references(() => projectApps.id, { onDelete: 'set null' }),
  noteId: integer('note_id').references(() => notes.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status', {
    enum: ['open', 'in_progress', 'blocked', 'resolved', 'closed'],
  })
    .notNull()
    .default('open'),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'critical'] })
    .notNull()
    .default('high'),
  severity: text('severity', { enum: ['low', 'medium', 'high', 'critical'] })
    .notNull()
    .default('medium'),
  resolution: text('resolution'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  resolvedAt: text('resolved_at'),
});
