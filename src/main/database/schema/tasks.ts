import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';
import { projectApps } from './apps';
import { notes } from './notes';
import { issues } from './issues';

export const tasks = sqliteTable('tasks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' }),
  noteId: integer('note_id').references(() => notes.id, { onDelete: 'set null' }),
  issueId: integer('issue_id').references(() => issues.id, { onDelete: 'set null' }),
  appId: integer('app_id').references(() => projectApps.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  description: text('description'),
  lineNumber: integer('line_number'),
  status: text('status', { enum: ['todo', 'in_progress', 'done', 'cancelled'] })
    .notNull()
    .default('todo'),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'urgent'] })
    .notNull()
    .default('medium'),
  dueDate: text('due_date'),
  completedAt: text('completed_at'),
  position: integer('position').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
