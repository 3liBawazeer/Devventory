import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().min(1, 'اسم المشروع مطلوب').max(100),
  description: z.string().optional(),
  status: z
    .enum(['active', 'waiting_client', 'waiting_payment', 'waiting_content', 'paused', 'completed', 'archived'])
    .default('active'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  folderPath: z.string().optional().or(z.literal('')),
  liveUrl: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  stagingUrl: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  documentationUrl: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  clientName: z.string().max(100).optional().or(z.literal('')),
  clientCompany: z.string().max(100).optional().or(z.literal('')),
  clientPhone: z.string().max(50).optional().or(z.literal('')),
  clientEmail: z.string().email('بريد العميل غير صالح').optional().or(z.literal('')),
  agreedAmount: z.number().min(0).default(0),
  paidAmount: z.number().min(0).default(0),
  currency: z.string().min(1).max(10).default('USD'),
  deliveryDate: z.string().optional().or(z.literal('')),
  credentialsReference: z.string().max(500).optional().or(z.literal('')),
  technologyIds: z.array(z.number()).optional(),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  id: z.number().positive(),
});
