import { parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { NotesService } from '@/server/features/notes/notes.service';

export const POST = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف الملاحظة');
  return NotesService.togglePin(userId, id);
});
