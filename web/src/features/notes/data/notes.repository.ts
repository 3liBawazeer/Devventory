import { apiRequest } from '@/lib/api-client';
import type { CreateNoteInput, Note, UpdateNoteInput } from '@/shared/features/notes/note.types';

export const notesRepository = {
  getAll: (projectId?: number) =>
    apiRequest<Note[]>(`/api/notes${projectId ? `?projectId=${projectId}` : ''}`),
  create: (input: CreateNoteInput) =>
    apiRequest<Note>('/api/notes', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  update: (input: UpdateNoteInput) =>
    apiRequest<Note>(`/api/notes/${input.id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  delete: (id: number) =>
    apiRequest<Note>(`/api/notes/${id}`, {
      method: 'DELETE',
    }),
  togglePin: (id: number) =>
    apiRequest<Note>(`/api/notes/${id}/pin`, {
      method: 'POST',
    }),
};
