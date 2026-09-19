import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';

export const activities = sqliteTable('activities', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  actionType: text('action_type').notNull(),
  entityType: text('entity_type'),
  entityId: integer('entity_id'),
  description: text('description').notNull(),
  createdAt: text('created_at').notNull(),
});
