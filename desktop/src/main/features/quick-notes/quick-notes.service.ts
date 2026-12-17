import { QuickNoteRepository } from './quick-note.repository';
import { TaskRepository } from '@main/features/tasks/task.repository';
import {
  CreateQuickNoteInput,
  ReorderQuickNotesInput,
  UpdateQuickNoteInput,
} from '@shared/features/quick-notes/quick-note.types';

export class QuickNotesService {
  static async getAll(projectId?: number) {
    return QuickNoteRepository.getAll(projectId);
  }

  static async create(input: CreateQuickNoteInput) {
    return QuickNoteRepository.create(input);
  }

  static async update(input: UpdateQuickNoteInput) {
    return QuickNoteRepository.update(input);
  }

  static async delete(id: number) {
    return QuickNoteRepository.delete(id);
  }

  static async reorder(input: ReorderQuickNotesInput) {
    return QuickNoteRepository.reorder(input.orderedIds);
  }

  static async convertToTask(id: number) {
    const note = await QuickNoteRepository.getById(id);
    if (!note) {
      throw new Error('النقطة غير موجودة');
    }

    const firstLine = note.content.split('\n')[0].trim();
    const title = firstLine.length > 120 ? `${firstLine.slice(0, 117)}...` : firstLine;
    const description = note.content.length > firstLine.length ? note.content : undefined;

    const task = await TaskRepository.create({
      projectId: note.projectId,
      appId: note.appId ?? null,
      title,
      description,
      status: 'todo',
      priority: note.priority || 'medium',
    });

    const updatedNote = await QuickNoteRepository.update({
      id: note.id,
      isDone: true,
    });

    return { task, note: updatedNote };
  }
}
