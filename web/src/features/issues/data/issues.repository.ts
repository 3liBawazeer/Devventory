import { apiRequest } from '@/lib/api-client';
import type { CreateIssueInput, Issue, UpdateIssueInput } from '@/shared/features/issues/issue.types';

export const issuesRepository = {
  getAll: (projectId?: number) =>
    apiRequest<Issue[]>(`/api/issues${projectId ? `?projectId=${projectId}` : ''}`),
  getByNoteId: (noteId: number) => apiRequest<Issue[]>(`/api/issues?noteId=${noteId}`),
  create: (input: CreateIssueInput) =>
    apiRequest<Issue>('/api/issues', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (input: UpdateIssueInput) =>
    apiRequest<Issue>(`/api/issues/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  delete: (id: number) =>
    apiRequest<Issue>(`/api/issues/${id}`, {
      method: 'DELETE',
    }),
};
