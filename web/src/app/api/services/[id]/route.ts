import { parseBody, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { ServicesService } from '@/server/features/services/services.service';
import { updateServiceSchema } from '@/shared/features/services/service.schema';

export const PATCH = withAuth<{ id: string }>(async ({ userId, request }, params) => {
  const id = parsePositiveInt(params.id, 'معرف الخدمة');
  const body = await parseBody<Record<string, unknown>>(request);
  const input = updateServiceSchema.parse({ ...body, id });
  return ServicesService.update(userId, input);
});

export const DELETE = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف الخدمة');
  return ServicesService.delete(userId, id);
});
