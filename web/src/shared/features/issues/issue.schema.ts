import { z } from 'zod';

export const createIssueSchema = z.object({
  projectId: z.number().int().positive().nullable(),
  appId: z.number().int().positive().nullable().optional(),
  noteId: z.number().int().positive().nullable().optional(),
  title: z.string().min(1, 'عنوان المشكلة مطلوب').max(200),
  description: z.string().optional(),
  status: z.enum(['open', 'in_progress', 'blocked', 'resolved', 'closed']).default('open'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('high'),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
});

export const updateIssueSchema = createIssueSchema.partial().extend({
  id: z.number().positive(),
  resolution: z.string().optional(),
});
