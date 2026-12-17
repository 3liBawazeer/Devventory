import { parseBody, parseOptionalInt, withAuth } from '@/server/http/route-handler';
import { ServicesService } from '@/server/features/services/services.service';
import { createServiceSchema } from '@/shared/features/services/service.schema';

export const GET = withAuth(async ({ userId, request }) => {
  const projectId = parseOptionalInt(request.nextUrl.searchParams.get('projectId'));
  return ServicesService.getAll(userId, projectId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, createServiceSchema);
  return ServicesService.create(userId, input);
});
