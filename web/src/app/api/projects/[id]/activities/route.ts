import { parseOptionalInt, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { ProjectService } from '@/server/features/projects/project.service';

export const GET = withAuth<{ id: string }>(async ({ userId, request }, params) => {
  const id = parsePositiveInt(params.id, 'معرف المشروع');
  const limit = parseOptionalInt(request.nextUrl.searchParams.get('limit')) ?? 30;
  return ProjectService.getActivities(userId, id, limit);
});
