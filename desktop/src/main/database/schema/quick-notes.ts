import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';
import { projectApps } from './apps';

export const quickNotes = sqliteTable('quick_notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  content: text('content').notNull(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  appId: integer('app_id').references(() => projectApps.id, { onDelete: 'set null' }),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'urgent'] })
    .notNull()
    .default('medium'),
  position: integer('position').notNull().default(0),
  isDone: integer('is_done', { mode: 'boolean' }).notNull().default(false),
  isPinned: integer('is_pinned', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
