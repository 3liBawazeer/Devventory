import { ipcMain } from 'electron';
import { createIssueSchema, updateIssueSchema } from '@shared/features/issues/issue.schema';
import { IpcResponse } from '@shared/core/ipc.types';
import { IssuesService } from './issues.service';

export function registerIssuesIpc() {
  ipcMain.handle('issues:getByNoteId', async (_event, noteId: number): Promise<IpcResponse> => {
    try { return { success: true, data: await IssuesService.getByNoteId(noteId) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر جلب مشاكل الملاحظة' }; }
  });
  ipcMain.handle('issues:getAll', async (_event, projectId?: number): Promise<IpcResponse> => {
    try { return { success: true, data: await IssuesService.getAll(projectId) }; }
    catch (err: any) { return { success: false, error: err.message || 'فشل في جلب المشاكل' }; }
  });
  ipcMain.handle('issues:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await IssuesService.create(createIssueSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر تسجيل المشكلة' }; }
  });
  ipcMain.handle('issues:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await IssuesService.update(updateIssueSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر تحديث المشكلة' }; }
  });
  ipcMain.handle('issues:delete', async (_event, id: number): Promise<IpcResponse> => {
    try { return { success: true, data: await IssuesService.delete(id) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر حذف المشكلة' }; }
  });
}
