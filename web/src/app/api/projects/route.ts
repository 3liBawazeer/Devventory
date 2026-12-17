import { parseBody, withAuth } from '@/server/http/route-handler';
import { ProjectService } from '@/server/features/projects/project.service';
import { createProjectSchema } from '@/shared/features/projects/project.schema';

export const GET = withAuth(async ({ userId }) => {
  return ProjectService.getAllProjects(userId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody(request, createProjectSchema);
  return ProjectService.createProject(userId, input);
});
