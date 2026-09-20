import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';

export const projects = sqliteTable('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description'),
  status: text('status', { enum: ['active', 'waiting_client', 'waiting_payment', 'waiting_content', 'paused', 'completed', 'archived'] })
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
  agreedAmount: real('agreed_amount').notNull().default(0),
  paidAmount: real('paid_amount').notNull().default(0),
  currency: text('currency').notNull().default('USD'),
  deliveryDate: text('delivery_date'),
  credentialsReference: text('credentials_reference'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  lastActivityAt: text('last_activity_at').notNull(),
});
