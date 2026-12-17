import { parseBody, parseOptionalInt, withAuth } from '@/server/http/route-handler';
import { QuickNotesService } from '@/server/features/quick-notes/quick-notes.service';
import { createQuickNoteSchema } from '@/shared/features/quick-notes/quick-note.schema';

export const GET = withAuth(async ({ userId, request }) => {
  const projectId = parseOptionalInt(request.nextUrl.searchParams.get('projectId'));
  return QuickNotesService.getAll(userId, projectId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, createQuickNoteSchema);
  return QuickNotesService.create(userId, input);
});
