import { z } from 'zod';

export const createTaskSchema = z.object({
  projectId: z.number({ required_error: 'اختر المشروع' }),
  noteId: z.number().optional(),
  issueId: z.number().optional(),
  title: z.string().min(1, 'عنوان المهمة مطلوب').max(200),
  description: z.string().optional(),
  lineNumber: z.number().optional(),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled']).default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  dueDate: z.string().optional(),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  id: z.number().positive(),
});
