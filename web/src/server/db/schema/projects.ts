import { pgTable, serial, integer, text, doublePrecision } from 'drizzle-orm/pg-core';
import { users } from './users';

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  status: text('status', {
    enum: ['active', 'waiting_client', 'waiting_payment', 'waiting_content', 'paused', 'completed', 'archived'],
  })
    .notNull()
    .default('active'),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'critical'] })
    .notNull()
    .default('medium'),
  folderPath: text('folder_path'),
  liveUrl: text('live_url'),
  stagingUrl: text('staging_url'),
  documentationUrl: text('documentation_url'),
  clientName: text('client_name'),
  clientCompany: text('client_company'),
  clientPhone: text('client_phone'),
  clientEmail: text('client_email'),
  agreedAmount: doublePrecision('agreed_amount').notNull().default(0),
  paidAmount: doublePrecision('paid_amount').notNull().default(0),
  currency: text('currency').notNull().default('USD'),
  deliveryDate: text('delivery_date'),
  credentialsReference: text('credentials_reference'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  lastActivityAt: text('last_activity_at').notNull(),
});
