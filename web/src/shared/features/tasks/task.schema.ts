import { z } from 'zod';

export const createTaskSchema = z.object({
  projectId: z.number().int().positive().nullable(),
  appId: z.number().int().positive().nullable().optional(),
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

export const moveTaskSchema = z
  .object({
    taskId: z.number().int().positive(),
    toStatus: z.enum(['todo', 'in_progress', 'done', 'cancelled']),
    beforeTaskId: z.number().int().positive().nullable().optional(),
    afterTaskId: z.number().int().positive().nullable().optional(),
  })
  .refine((input) => !(input.beforeTaskId && input.afterTaskId), {
    message: 'حدد موضعاً واحداً فقط للمهمة',
  });
