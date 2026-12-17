import { pgTable, serial, integer, text } from 'drizzle-orm/pg-core';
import { users } from './users';
import { projects } from './projects';

export const projectLinks = pgTable('project_links', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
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
