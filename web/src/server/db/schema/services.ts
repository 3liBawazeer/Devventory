import { pgTable, serial, integer, text, doublePrecision, primaryKey } from 'drizzle-orm/pg-core';
import { users } from './users';
import { projects } from './projects';
import { projectApps } from './apps';

export const servicesList = pgTable('services_list', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  appId: integer('app_id').references(() => projectApps.id, { onDelete: 'set null' }),
  serviceName: text('service_name').notNull(),
  provider: text('provider'),
  emailAccount: text('email_account'),
  planName: text('plan_name'),
  cost: doublePrecision('cost').notNull().default(0.0),
  currency: text('currency').notNull().default('USD'),
  billingCycle: text('billing_cycle', {
    enum: ['daily', 'monthly', 'yearly', 'other', 'one_time', 'free'],
  })
    .notNull()
    .default('monthly'),
  renewalDate: text('renewal_date'),
  dashboardUrl: text('dashboard_url'),
  localFolderPath: text('local_folder_path'),
  notes: text('notes'),
  status: text('status', { enum: ['active', 'cancelled', 'expired'] })
    .notNull()
    .default('active'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const serviceApps = pgTable(
  'service_apps',
  {
    serviceId: integer('service_id')
      .notNull()
      .references(() => servicesList.id, { onDelete: 'cascade' }),
    appId: integer('app_id')
      .notNull()
      .references(() => projectApps.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.serviceId, table.appId] })]
);

export const serviceRenewalReminders = pgTable('service_renewal_reminders', {
  serviceId: integer('service_id')
    .primaryKey()
    .references(() => servicesList.id, { onDelete: 'cascade' }),
  renewalDate: text('renewal_date').notNull(),
  notifiedOn: text('notified_on').notNull(),
});
