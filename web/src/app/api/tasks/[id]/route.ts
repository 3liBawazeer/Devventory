import { parseBody, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { TasksService } from '@/server/features/tasks/tasks.service';
import { updateTaskSchema } from '@/shared/features/tasks/task.schema';

export const PATCH = withAuth<{ id: string }>(async ({ userId, request }, params) => {
  const id = parsePositiveInt(params.id, 'معرف المهمة');
  const body = await parseBody<Record<string, unknown>>(request);
  const input = updateTaskSchema.parse({ ...body, id });
  return TasksService.update(userId, input);
});

export const DELETE = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف المهمة');
  return TasksService.delete(userId, id);
});
