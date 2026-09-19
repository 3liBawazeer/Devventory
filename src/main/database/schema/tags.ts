import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

export const tags = sqliteTable('tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  color: text('color'),
});

export const entityTags = sqliteTable('entity_tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tagId: integer('tag_id')
    .notNull()
    .references(() => tags.id, { onDelete: 'cascade' }),
  entityType: text('entity_type', {
    enum: ['project', 'task', 'note', 'issue'],
  }).notNull(),
  entityId: integer('entity_id').notNull(),
});
