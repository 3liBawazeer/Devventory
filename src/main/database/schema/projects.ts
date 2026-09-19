import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

export const projects = sqliteTable('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description'),
  status: text('status', { enum: ['active', 'paused', 'completed', 'archived'] })
    .notNull()
    .default('active'),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'critical'] })
    .notNull()
    .default('medium'),
  folderPath: text('folder_path'),
  repoFrontend: text('repo_frontend'),
  repoBackend: text('repo_backend'),
  liveUrl: text('live_url'),
  stagingUrl: text('staging_url'),
  documentationUrl: text('documentation_url'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  lastActivityAt: text('last_activity_at').notNull(),
});
