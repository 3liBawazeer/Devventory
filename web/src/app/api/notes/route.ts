import { parseBody, parseOptionalInt, withAuth } from '@/server/http/route-handler';
import { NotesService } from '@/server/features/notes/notes.service';
import { createNoteSchema } from '@/shared/features/notes/note.schema';

export const GET = withAuth(async ({ userId, request }) => {
  const projectId = parseOptionalInt(request.nextUrl.searchParams.get('projectId'));
  return NotesService.getAll(userId, projectId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, createNoteSchema);
  return NotesService.create(userId, input);
});
