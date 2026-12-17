import { parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { QuickNotesService } from '@/server/features/quick-notes/quick-notes.service';

export const POST = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف النقطة');
  return QuickNotesService.convertToTask(userId, id);
});
