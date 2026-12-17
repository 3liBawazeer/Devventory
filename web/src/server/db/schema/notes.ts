import { pgTable, serial, integer, text, boolean } from 'drizzle-orm/pg-core';
import { users } from './users';
import { projects } from './projects';
import { projectApps } from './apps';

export const notes = pgTable('notes', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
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
  isPinned: boolean('is_pinned').notNull().default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
