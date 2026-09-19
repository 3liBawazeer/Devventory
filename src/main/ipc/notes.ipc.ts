import { ipcMain } from 'electron';
import { NoteRepository } from '../repositories/note.repo';
import { ActivityRepository } from '../repositories/activity.repo';
import { ProjectRepository } from '../repositories/project.repo';
import { createNoteSchema, updateNoteSchema } from '@shared/validators/note.schema';
import { IpcResponse } from '@shared/types/ipc.types';

export function registerNotesIpc() {
  ipcMain.handle('notes:getAll', async (_event, projectId?: number): Promise<IpcResponse> => {
    try {
      const data = await NoteRepository.getAll(projectId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب الملاحظات' };
    }
  });

  ipcMain.handle('notes:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = createNoteSchema.parse(input);
      const data = await NoteRepository.create(validated);
      if (data.projectId !== null) await ProjectRepository.updateLastActivity(data.projectId);
      await ActivityRepository.log(
        'created_note',
        `تمت إضافة ملاحظة جديدة "${data.title}"`,
        data.projectId,
        'note',
        data.id
      );
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر إنشاء الملاحظة' };
    }
  });

  ipcMain.handle('notes:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = updateNoteSchema.parse(input);
      const data = await NoteRepository.update(validated);
      if (data.projectId !== null) await ProjectRepository.updateLastActivity(data.projectId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تحديث الملاحظة' };
    }
  });

  ipcMain.handle('notes:delete', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await NoteRepository.delete(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر حذف الملاحظة' };
    }
  });

  ipcMain.handle('notes:togglePin', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await NoteRepository.togglePin(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تثبيت/إلغاء تثبيت الملاحظة' };
    }
  });
}
