import { sqliteTable, integer, text, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const aiSettings = sqliteTable(
  'ai_settings',
  {
    id: integer('id').primaryKey(),
    provider: text('provider').notNull().default('deepseek'),
    apiKeyEncrypted: text('api_key_encrypted'),
    model: text('model').notNull().default('deepseek-reasoner'),
  },
  (table) => [check('single_row', sql`${table.id} = 1`)]
);

export const aiKeys = sqliteTable('ai_keys', {
  provider: text('provider').primaryKey(),
  apiKeyEncrypted: text('api_key_encrypted'),
  model: text('model').notNull(),
});

export const aiProfiles = sqliteTable('ai_profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  provider: text('provider').notNull(),
  model: text('model').notNull(),
  apiKeyEncrypted: text('api_key_encrypted').notNull(),
});
