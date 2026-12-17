import { apiRequest } from '@/lib/api-client';
import type { CreateTaskInput, MoveTaskInput, Task, UpdateTaskInput } from '@/shared/features/tasks/task.types';

export const tasksRepository = {
  getAll: (projectId?: number, noteId?: number) => {
    const params = new URLSearchParams();
    if (projectId) params.set('projectId', String(projectId));
    if (noteId) params.set('noteId', String(noteId));
    const qs = params.toString();
    return apiRequest<Task[]>(`/api/tasks${qs ? `?${qs}` : ''}`);
  },
  getByNoteId: (noteId: number) => apiRequest<Task[]>(`/api/tasks?noteId=${noteId}`),
  create: (input: CreateTaskInput) =>
    apiRequest<Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (input: UpdateTaskInput) =>
    apiRequest<Task>(`/api/tasks/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  move: (input: MoveTaskInput) =>
    apiRequest<Task>('/api/tasks/move', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  delete: (id: number) =>
    apiRequest<Task>(`/api/tasks/${id}`, {
      method: 'DELETE',
    }),
};
