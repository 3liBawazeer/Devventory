import { apiRequest } from '@/lib/api-client';
import type {
  CreateQuickNoteInput,
  QuickNote,
  ReorderQuickNotesInput,
  UpdateQuickNoteInput,
} from '@/shared/features/quick-notes/quick-note.types';
import type { Task } from '@/shared/features/tasks/task.types';

export const quickNotesRepository = {
  getAll: (projectId?: number) =>
    apiRequest<QuickNote[]>(`/api/quick-notes${projectId ? `?projectId=${projectId}` : ''}`),
  create: (input: CreateQuickNoteInput) =>
    apiRequest<QuickNote>('/api/quick-notes', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (input: UpdateQuickNoteInput) =>
    apiRequest<QuickNote>(`/api/quick-notes/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  delete: (id: number) =>
    apiRequest<null>(`/api/quick-notes/${id}`, {
      method: 'DELETE',
    }),
  convertToTask: (id: number) =>
    apiRequest<{ task: Task; note: QuickNote }>(`/api/quick-notes/${id}/convert`, {
      method: 'POST',
    }),
  reorder: (input: ReorderQuickNotesInput) =>
    apiRequest<null>('/api/quick-notes/reorder', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};
