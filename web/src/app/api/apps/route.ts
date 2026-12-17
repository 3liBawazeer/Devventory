import { parseBody, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { AppsService } from '@/server/features/apps/apps.service';
import { createAppSchema } from '@/shared/features/apps/app.schema';

export const GET = withAuth(async ({ userId, request }) => {
  const projectId = parsePositiveInt(
    request.nextUrl.searchParams.get('projectId') ?? undefined,
    'معرف المشروع'
  );
  return AppsService.getAll(userId, projectId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, createAppSchema);
  return AppsService.create(userId, input);
});
