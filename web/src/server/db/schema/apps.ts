import { pgTable, serial, integer, text } from 'drizzle-orm/pg-core';
import { users } from './users';
import { projects } from './projects';

export const projectApps = pgTable('project_apps', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  appType: text('app_type', {
    enum: ['mobile', 'web', 'backend', 'admin', 'package', 'other'],
  })
    .notNull()
    .default('web'),
  folderPath: text('folder_path'),
  port: integer('port'),
  devUrl: text('dev_url'),
  liveUrl: text('live_url'),
  repoUrl: text('repo_url'),
  runCommand: text('run_command'),
  techStack: text('tech_stack'),
  notes: text('notes'),
  currentBranch: text('current_branch'),
  productionBranch: text('production_branch'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
});
