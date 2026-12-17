import { parseBody, parseOptionalInt, withAuth } from '@/server/http/route-handler';
import { IssuesService } from '@/server/features/issues/issues.service';
import { createIssueSchema } from '@/shared/features/issues/issue.schema';

export const GET = withAuth(async ({ userId, request }) => {
  const noteId = parseOptionalInt(request.nextUrl.searchParams.get('noteId'));
  if (noteId !== undefined) {
    return IssuesService.getByNoteId(userId, noteId);
  }
  const projectId = parseOptionalInt(request.nextUrl.searchParams.get('projectId'));
  return IssuesService.getAll(userId, projectId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, createIssueSchema);
  return IssuesService.create(userId, input);
});
