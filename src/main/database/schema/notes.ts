import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';
import { projectApps } from './apps';

export const notes = sqliteTable('notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' }),
  appId: integer('app_id').references(() => projectApps.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  content: text('content'),
  contentHtml: text('content_html'),
  imagesJson: text('images_json'),
  noteType: text('note_type', {
    enum: ['general', 'idea', 'documentation', 'decision', 'debug', 'meeting', 'deployment'],
  })
    .notNull()
    .default('general'),
  isPinned: integer('is_pinned', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
