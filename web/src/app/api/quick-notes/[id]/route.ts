import { parseBody, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { QuickNotesService } from '@/server/features/quick-notes/quick-notes.service';
import { updateQuickNoteSchema } from '@/shared/features/quick-notes/quick-note.schema';

export const PATCH = withAuth<{ id: string }>(async ({ userId, request }, params) => {
  const id = parsePositiveInt(params.id, 'معرف النقطة');
  const body = await parseBody<Record<string, unknown>>(request);
  const input = updateQuickNoteSchema.parse({ ...body, id });
  return QuickNotesService.update(userId, input);
});

export const DELETE = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف النقطة');
  await QuickNotesService.delete(userId, id);
  return null;
});
