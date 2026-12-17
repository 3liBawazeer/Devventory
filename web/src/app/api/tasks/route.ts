import { parseBody, parseOptionalInt, withAuth } from '@/server/http/route-handler';
import { TasksService } from '@/server/features/tasks/tasks.service';
import { createTaskSchema } from '@/shared/features/tasks/task.schema';

export const GET = withAuth(async ({ userId, request }) => {
  const projectId = parseOptionalInt(request.nextUrl.searchParams.get('projectId'));
  const noteId = parseOptionalInt(request.nextUrl.searchParams.get('noteId'));
  return TasksService.getAll(userId, projectId, noteId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, createTaskSchema);
  return TasksService.create(userId, input);
});
