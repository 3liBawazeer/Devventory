import { z } from 'zod';
import { isValidRenewalDate } from './service-renewal';

export const createServiceSchema = z.object({
  projectId: z.number().int().positive().nullable(),
  appId: z.number().nullable().optional(),
  appIds: z.array(z.number()).optional(),
  serviceName: z.string().min(1, 'اسم الخدمة مطلوب').max(100),
  provider: z.string().optional(),
  emailAccount: z.string().email('بريد إلكتروني غير صالح').optional().or(z.literal('')),
  planName: z.string().optional(),
  cost: z.number().min(0, 'التكلفة لا يمكن أن تكون بالسالب').default(0),
  currency: z.string().default('USD'),
  billingCycle: z.enum(['daily', 'monthly', 'yearly', 'other', 'one_time', 'free']).default('monthly'),
  renewalDate: z
    .string()
    .refine((value) => value === '' || isValidRenewalDate(value), 'تاريخ التجديد غير صالح / Invalid renewal date')
    .optional(),
  dashboardUrl: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  localFolderPath: z.string().optional().or(z.literal('')),
  notes: z.string().optional(),
  status: z.enum(['active', 'cancelled', 'expired']).default('active'),
});

export const updateServiceSchema = createServiceSchema.partial().extend({
  id: z.number().positive(),
});
