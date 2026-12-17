import { QuickNoteRepository } from './quick-note.repository';
import { TaskRepository } from '@/server/features/tasks/task.repository';
import type {
  CreateQuickNoteInput,
  ReorderQuickNotesInput,
  UpdateQuickNoteInput,
} from '@/shared/features/quick-notes/quick-note.types';

export class QuickNotesService {
  static getAll(userId: number, projectId?: number) {
    return QuickNoteRepository.getAll(userId, projectId);
  }

  static create(userId: number, input: CreateQuickNoteInput) {
    return QuickNoteRepository.create(userId, input);
  }

  static update(userId: number, input: UpdateQuickNoteInput) {
    return QuickNoteRepository.update(userId, input);
  }

  static delete(userId: number, id: number) {
    return QuickNoteRepository.delete(userId, id);
  }

  static reorder(userId: number, input: ReorderQuickNotesInput) {
    return QuickNoteRepository.reorder(userId, input.orderedIds);
  }

  static async convertToTask(userId: number, id: number) {
    const note = await QuickNoteRepository.getById(userId, id);
    if (!note) {
      throw new Error('النقطة غير موجودة');
    }

    const firstLine = note.content.split('\n')[0].trim();
    const title = firstLine.length > 120 ? `${firstLine.slice(0, 117)}...` : firstLine;
    const description = note.content.length > firstLine.length ? note.content : undefined;

    const task = await TaskRepository.create(userId, {
      projectId: note.projectId,
      appId: note.appId ?? null,
      title,
      description,
      status: 'todo',
      priority: note.priority || 'medium',
    });

    const updatedNote = await QuickNoteRepository.update(userId, {
      id: note.id,
      isDone: true,
    });

    return { task, note: updatedNote };
  }
}
