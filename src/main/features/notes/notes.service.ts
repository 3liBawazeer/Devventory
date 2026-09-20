import { CreateNoteInput, UpdateNoteInput } from '@shared/features/notes/note.types';
import { ActivityRepository } from '@main/features/activity/activity.repository';
import { ProjectRepository } from '@main/features/projects/project.repository';
import { NoteRepository } from './note.repository';

export class NotesService {
  static getAll(projectId?: number) { return NoteRepository.getAll(projectId); }

  static async create(input: CreateNoteInput) {
    const note = await NoteRepository.create(input);
    if (note.projectId !== null) await ProjectRepository.updateLastActivity(note.projectId);
    await ActivityRepository.log('created_note', `تمت إضافة ملاحظة جديدة "${note.title}"`, note.projectId, 'note', note.id);
    return note;
  }

  static async update(input: UpdateNoteInput) {
    const note = await NoteRepository.update(input);
    if (note.projectId !== null) await ProjectRepository.updateLastActivity(note.projectId);
    await ActivityRepository.log('updated_note', `تم تعديل الملاحظة "${note.title}"`, note.projectId, 'note', note.id);
    return note;
  }

  static async delete(id: number) {
    const note = await NoteRepository.delete(id);
    if (note) await ActivityRepository.log('deleted_note', `تم حذف الملاحظة "${note.title}"`, note.projectId, 'note', note.id);
    return note;
  }

  static async togglePin(id: number) {
    const note = await NoteRepository.togglePin(id);
    if (note) {
      await ActivityRepository.log(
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
