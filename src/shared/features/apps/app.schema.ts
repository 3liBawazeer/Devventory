import { z } from 'zod';

export const createAppSchema = z.object({
  projectId: z.number({ required_error: 'اختر المشروع' }),
  name: z.string().min(1, 'اسم التطبيق مطلوب').max(100),
  appType: z.enum(['mobile', 'web', 'backend', 'admin', 'package', 'other']).default('web'),
  folderPath: z.string().optional().or(z.literal('')),
  port: z.number().optional().nullable(),
  devUrl: z.string().optional().or(z.literal('')),
  liveUrl: z.string().optional().or(z.literal('')),
  repoUrl: z.string().optional().or(z.literal('')),
  runCommand: z.string().optional().or(z.literal('')),
  techStack: z.string().optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
  currentBranch: z.string().max(200).optional().or(z.literal('')),
  productionBranch: z.string().max(200).optional().or(z.literal('')),
});

export const updateAppSchema = createAppSchema.partial().extend({
  id: z.number().positive(),
});
