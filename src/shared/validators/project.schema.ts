import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().min(1, 'اسم المشروع مطلوب').max(100),
  description: z.string().optional(),
  status: z.enum(['active', 'paused', 'completed', 'archived']).default('active'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  folderPath: z.string().optional().or(z.literal('')),
  repoFrontend: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  repoBackend: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  liveUrl: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  stagingUrl: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  documentationUrl: z.string().url('رابط غير صالح').optional().or(z.literal('')),
  technologyIds: z.array(z.number()).optional(),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  id: z.number().positive(),
});
