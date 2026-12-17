import {
  CreateQuickNoteInput,
  ReorderQuickNotesInput,
  UpdateQuickNoteInput,
} from '@shared/features/quick-notes/quick-note.types';

export const quickNotesRepository = {
  getAll: (projectId?: number) => window.api.quickNotes.getAll(projectId),
  create: (input: CreateQuickNoteInput) => window.api.quickNotes.create(input),
  update: (input: UpdateQuickNoteInput) => window.api.quickNotes.update(input),
  delete: (id: number) => window.api.quickNotes.delete(id),
  convertToTask: (id: number) => window.api.quickNotes.convertToTask(id),
  reorder: (input: ReorderQuickNotesInput) => window.api.quickNotes.reorder(input),
};
