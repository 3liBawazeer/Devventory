import { CreateNoteInput, UpdateNoteInput } from '@shared/features/notes/note.types';

export const notesRepository = {
  getAll: (projectId?: number) => window.api.notes.getAll(projectId),
  create: (input: CreateNoteInput) => window.api.notes.create(input),
  update: (input: UpdateNoteInput) => window.api.notes.update(input),
  delete: (id: number) => window.api.notes.delete(id),
  togglePin: (id: number) => window.api.notes.togglePin(id),
};
