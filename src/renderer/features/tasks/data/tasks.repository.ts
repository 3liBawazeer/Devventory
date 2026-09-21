import { CreateTaskInput, MoveTaskInput, UpdateTaskInput } from '@shared/features/tasks/task.types';

export const tasksRepository = {
  getAll: (projectId?: number, noteId?: number) => window.api.tasks.getAll(projectId, noteId),
  getByNoteId: (noteId: number) => window.api.tasks.getByNoteId(noteId),
  create: (input: CreateTaskInput) => window.api.tasks.create(input),
  update: (input: UpdateTaskInput) => window.api.tasks.update(input),
  move: (input: MoveTaskInput) => window.api.tasks.move(input),
  delete: (id: number) => window.api.tasks.delete(id),
};
