import { ipcMain } from 'electron';
import { createNoteSchema, updateNoteSchema } from '@shared/features/notes/note.schema';
import { IpcResponse } from '@shared/core/ipc.types';
import { NotesService } from './notes.service';

export function registerNotesIpc() {
  ipcMain.handle('notes:getAll', async (_event, projectId?: number): Promise<IpcResponse> => {
    try { return { success: true, data: await NotesService.getAll(projectId) }; }
    catch (err: any) { return { success: false, error: err.message || 'فشل في جلب الملاحظات' }; }
  });
  ipcMain.handle('notes:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await NotesService.create(createNoteSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر إنشاء الملاحظة' }; }
  });
  ipcMain.handle('notes:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await NotesService.update(updateNoteSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر تحديث الملاحظة' }; }
  });
  ipcMain.handle('notes:delete', async (_event, id: number): Promise<IpcResponse> => {
    try { return { success: true, data: await NotesService.delete(id) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر حذف الملاحظة' }; }
  });
  ipcMain.handle('notes:togglePin', async (_event, id: number): Promise<IpcResponse> => {
    try { return { success: true, data: await NotesService.togglePin(id) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر تثبيت/إلغاء تثبيت الملاحظة' }; }
  });
}
