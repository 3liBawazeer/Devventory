import { pgTable, serial, integer, text } from 'drizzle-orm/pg-core';
import { users } from './users';

export const tags = pgTable('tags', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  color: text('color'),
});

export const entityTags = pgTable('entity_tags', {
  id: serial('id').primaryKey(),
  tagId: integer('tag_id')
    .notNull()
    .references(() => tags.id, { onDelete: 'cascade' }),
  entityType: text('entity_type', {
    enum: ['project', 'task', 'note', 'issue'],
  }).notNull(),
  entityId: integer('entity_id').notNull(),
});
