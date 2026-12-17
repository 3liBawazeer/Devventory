import { z } from 'zod';

const priorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);

export const createQuickNoteSchema = z.object({
  content: z.string().trim().min(1, 'محتوى النقطة مطلوب'),
  projectId: z.number().int().positive().nullable().optional(),
  appId: z.number().int().positive().nullable().optional(),
  priority: priorityEnum.optional(),
  isPinned: z.boolean().optional(),
});

export const updateQuickNoteSchema = z.object({
  id: z.number().int().positive(),
  content: z.string().trim().min(1, 'محتوى النقطة مطلوب').optional(),
  projectId: z.number().int().positive().nullable().optional(),
  appId: z.number().int().positive().nullable().optional(),
  priority: priorityEnum.optional(),
  position: z.number().int().optional(),
  isDone: z.boolean().optional(),
  isPinned: z.boolean().optional(),
});

export const reorderQuickNotesSchema = z.object({
  orderedIds: z.array(z.number().int().positive()).min(1),
});
