import { pgTable, integer, text } from 'drizzle-orm/pg-core';
import { users } from './users';

export const aiProfiles = pgTable('ai_profiles', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  provider: text('provider').notNull(),
  model: text('model').notNull(),
  apiKeyEncrypted: text('api_key_encrypted').notNull(),
});
