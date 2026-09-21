import { ipcMain } from 'electron';
import { createTaskSchema, moveTaskSchema, updateTaskSchema } from '@shared/features/tasks/task.schema';
import { IpcResponse } from '@shared/core/ipc.types';
import { TasksService } from './tasks.service';

export function registerTasksIpc() {
  ipcMain.handle('tasks:getAll', async (_event, projectId?: number, noteId?: number): Promise<IpcResponse> => {
    try { return { success: true, data: await TasksService.getAll(projectId, noteId) }; }
    catch (err: any) { return { success: false, error: err.message || 'فشل في جلب المهام' }; }
  });
  ipcMain.handle('tasks:getByNoteId', async (_event, noteId: number): Promise<IpcResponse> => {
    try { return { success: true, data: await TasksService.getByNoteId(noteId) }; }
    catch (err: any) { return { success: false, error: err.message || 'فشل في جلب مهام الملاحظة' }; }
  });
  ipcMain.handle('tasks:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await TasksService.create(createTaskSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر إنشاء المهمة' }; }
  });
  ipcMain.handle('tasks:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await TasksService.update(updateTaskSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر تحديث المهمة' }; }
  });
  ipcMain.handle('tasks:move', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await TasksService.move(moveTaskSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر نقل المهمة' }; }
  });
  ipcMain.handle('tasks:delete', async (_event, id: number): Promise<IpcResponse> => {
    try { return { success: true, data: await TasksService.delete(id) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر حذف المهمة' }; }
  });
}
