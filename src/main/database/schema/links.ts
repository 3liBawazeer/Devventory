import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';

export const projectLinks = sqliteTable('project_links', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  url: text('url').notNull(),
  type: text('type', {
    enum: [
      'github',
      'production',
      'staging',
      'figma',
      'notion',
      'documentation',
      'api_docs',
      'hosting',
      'database',
      'custom',
    ],
  })
    .notNull()
    .default('custom'),
  createdAt: text('created_at').notNull(),
});
