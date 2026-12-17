import { parseBody, withAuth } from '@/server/http/route-handler';
import { QuickNotesService } from '@/server/features/quick-notes/quick-notes.service';
import { reorderQuickNotesSchema } from '@/shared/features/quick-notes/quick-note.schema';

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, reorderQuickNotesSchema);
  await QuickNotesService.reorder(userId, input);
  return null;
});
