import { apiRequest } from '@/lib/api-client';
import type { ActivityLog } from '@/shared/features/activity/activity.types';
import type { CreateProjectInput, Project, UpdateProjectInput } from '@/shared/features/projects/project.types';
import type { Technology } from '@/shared/features/projects/technology.types';

export const projectsRepository = {
  getAll: () => apiRequest<Project[]>('/api/projects'),
  getById: (id: number) => apiRequest<Project & { technologies?: Technology[] }>(`/api/projects/${id}`),
  getActivities: (projectId: number, limit = 30) =>
    apiRequest<ActivityLog[]>(`/api/projects/${projectId}/activities?limit=${limit}`),
  create: (input: CreateProjectInput) =>
    apiRequest<Project>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (input: UpdateProjectInput) =>
    apiRequest<Project>(`/api/projects/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  delete: (id: number) =>
    apiRequest<Project>(`/api/projects/${id}`, {
      method: 'DELETE',
    }),
};
