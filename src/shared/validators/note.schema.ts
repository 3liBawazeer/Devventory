import { z } from 'zod';

export const createNoteSchema = z.object({
  projectId: z.number().int().positive().nullable(),
  appId: z.number().int().positive().nullable().optional(),
  title: z.string().min(1, 'عنوان الملاحظة مطلوب').max(200),
  content: z.string().optional(),
  contentHtml: z.string().optional(),
  images: z.array(z.string()).optional(),
  imagesJson: z.string().optional(),
  noteType: z
    .enum(['general', 'idea', 'documentation', 'decision', 'debug', 'meeting', 'deployment'])
    .default('general'),
  isPinned: z.boolean().default(false),
});

export const updateNoteSchema = createNoteSchema.partial().extend({
  id: z.number().positive(),
});
