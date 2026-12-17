import { NoteRepository } from './note.repository';
import { ActivityRepository } from '@/server/features/activity/activity.repository';
import { ProjectRepository } from '@/server/features/projects/project.repository';
import type { CreateNoteInput, UpdateNoteInput } from '@/shared/features/notes/note.types';

export class NotesService {
  static getAll(userId: number, projectId?: number) {
    return NoteRepository.getAll(userId, projectId);
  }

  static async create(userId: number, input: CreateNoteInput) {
    const note = await NoteRepository.create(userId, input);
    if (note.projectId !== null) await ProjectRepository.updateLastActivity(userId, note.projectId);
    await ActivityRepository.log(
      userId,
      'created_note',
      `تمت إضافة ملاحظة جديدة "${note.title}"`,
      note.projectId,
      'note',
      note.id
    );
    return note;
  }

  static async update(userId: number, input: UpdateNoteInput) {
    const note = await NoteRepository.update(userId, input);
    if (note.projectId !== null) await ProjectRepository.updateLastActivity(userId, note.projectId);
    await ActivityRepository.log(
      userId,
      'updated_note',
      `تم تعديل الملاحظة "${note.title}"`,
      note.projectId,
      'note',
      note.id
    );
    return note;
  }

  static async delete(userId: number, id: number) {
    const note = await NoteRepository.delete(userId, id);
    if (note) {
      await ActivityRepository.log(
        userId,
        'deleted_note',
        `تم حذف الملاحظة "${note.title}"`,
        note.projectId,
        'note',
        note.id
      );
    }
    return note;
  }

  static async togglePin(userId: number, id: number) {
    const note = await NoteRepository.togglePin(userId, id);
    if (note) {
      await ActivityRepository.log(
        userId,
        note.isPinned ? 'pinned_note' : 'unpinned_note',
        `${note.isPinned ? 'تم تثبيت' : 'تم إلغاء تثبيت'} الملاحظة "${note.title}"`,
        note.projectId,
        'note',
        note.id
      );
    }
    return note;
  }
}
