import { apiRequest } from '@/lib/api-client';
import type { CreateAppInput, ProjectApp, UpdateAppInput } from '@/shared/features/apps/app.types';

export const appsRepository = {
  getAll: (projectId: number) => apiRequest<ProjectApp[]>(`/api/apps?projectId=${projectId}`),
  getById: (id: number) => apiRequest<ProjectApp>(`/api/apps/${id}`),
  create: (input: CreateAppInput) =>
    apiRequest<ProjectApp>('/api/apps', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (input: UpdateAppInput) =>
    apiRequest<ProjectApp>(`/api/apps/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  delete: (id: number) =>
    apiRequest<boolean>(`/api/apps/${id}`, {
      method: 'DELETE',
    }),
};
