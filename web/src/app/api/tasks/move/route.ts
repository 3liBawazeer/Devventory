import { parseBody, withAuth } from '@/server/http/route-handler';
import { TasksService } from '@/server/features/tasks/tasks.service';
import { moveTaskSchema } from '@/shared/features/tasks/task.schema';

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, moveTaskSchema);
  return TasksService.move(userId, input);
});
