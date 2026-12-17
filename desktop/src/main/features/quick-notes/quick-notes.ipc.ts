import { ipcMain } from 'electron';
import { IpcResponse } from '@shared/core/ipc.types';
import {
  createQuickNoteSchema,
  reorderQuickNotesSchema,
  updateQuickNoteSchema,
} from '@shared/features/quick-notes/quick-note.schema';
import { QuickNotesService } from './quick-notes.service';

export function registerQuickNotesIpc() {
  ipcMain.handle('quickNotes:getAll', async (_event, projectId?: number): Promise<IpcResponse> => {
    try {
      return { success: true, data: await QuickNotesService.getAll(projectId) };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب النقاط السريعة' };
    }
  });

  ipcMain.handle('quickNotes:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      return { success: true, data: await QuickNotesService.create(createQuickNoteSchema.parse(input)) };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر إضافة النقطة' };
    }
  });

  ipcMain.handle('quickNotes:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      return { success: true, data: await QuickNotesService.update(updateQuickNoteSchema.parse(input)) };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تحديث النقطة' };
    }
  });

  ipcMain.handle('quickNotes:delete', async (_event, id: number): Promise<IpcResponse> => {
    try {
      await QuickNotesService.delete(id);
      return { success: true, data: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر حذف النقطة' };
    }
  });

  ipcMain.handle('quickNotes:convertToTask', async (_event, id: number): Promise<IpcResponse> => {
    try {
      return { success: true, data: await QuickNotesService.convertToTask(id) };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تحويل النقطة إلى مهمة' };
    }
  });

  ipcMain.handle('quickNotes:reorder', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      await QuickNotesService.reorder(reorderQuickNotesSchema.parse(input));
      return { success: true, data: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر إعادة ترتيب النقاط' };
    }
  });
}
