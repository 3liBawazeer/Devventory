import { HttpError, parseBody, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { AppsService } from '@/server/features/apps/apps.service';
import { updateAppSchema } from '@/shared/features/apps/app.schema';

export const GET = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف التطبيق');
  const app = await AppsService.getById(userId, id);
  if (!app) throw new HttpError('التطبيق غير موجود', 404);
  return app;
});

export const PATCH = withAuth<{ id: string }>(async ({ userId, request }, params) => {
  const id = parsePositiveInt(params.id, 'معرف التطبيق');
  const body = await parseBody<Record<string, unknown>>(request);
  const input = updateAppSchema.parse({ ...body, id });
  return AppsService.update(userId, input);
});

export const DELETE = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف التطبيق');
  return AppsService.delete(userId, id);
});
