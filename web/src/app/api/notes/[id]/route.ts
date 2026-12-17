import { parseBody, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { NotesService } from '@/server/features/notes/notes.service';
import { updateNoteSchema } from '@/shared/features/notes/note.schema';

export const PATCH = withAuth<{ id: string }>(async ({ userId, request }, params) => {
  const id = parsePositiveInt(params.id, 'معرف الملاحظة');
  const body = await parseBody<Record<string, unknown>>(request);
  const input = updateNoteSchema.parse({ ...body, id });
  return NotesService.update(userId, input);
});

export const DELETE = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف الملاحظة');
  return NotesService.delete(userId, id);
});
