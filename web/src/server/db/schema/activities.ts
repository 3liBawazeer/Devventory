import { pgTable, serial, integer, text } from 'drizzle-orm/pg-core';
import { users } from './users';
import { projects } from './projects';

export const activities = pgTable('activities', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  actionType: text('action_type').notNull(),
  entityType: text('entity_type'),
  entityId: integer('entity_id'),
  description: text('description').notNull(),
  createdAt: text('created_at').notNull(),
});
