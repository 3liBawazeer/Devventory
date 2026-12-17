import { HttpError, parseBody, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { ProjectService } from '@/server/features/projects/project.service';
import { updateProjectSchema } from '@/shared/features/projects/project.schema';

export const GET = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف المشروع');
  const project = await ProjectService.getProjectDetails(userId, id);
  if (!project) throw new HttpError('المشروع غير موجود', 404);
  return project;
});

export const PATCH = withAuth<{ id: string }>(async ({ userId, request }, params) => {
  const id = parsePositiveInt(params.id, 'معرف المشروع');
  const body = await parseBody<Record<string, unknown>>(request);
  const input = updateProjectSchema.parse({ ...body, id });
  return ProjectService.updateProject(userId, input);
});

export const DELETE = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف المشروع');
  return ProjectService.deleteProject(userId, id);
});
