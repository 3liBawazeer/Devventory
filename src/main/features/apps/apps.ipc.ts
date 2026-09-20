import { ipcMain } from 'electron';
import { createAppSchema, updateAppSchema } from '@shared/features/apps/app.schema';
import { IpcResponse } from '@shared/core/ipc.types';
import { AppsService } from './apps.service';

export function registerAppsIpc() {
  ipcMain.handle('apps:getAll', async (_event, projectId: number): Promise<IpcResponse> => {
    try { return { success: true, data: await AppsService.getAll(projectId) }; }
    catch (err: any) { return { success: false, error: err.message || 'فشل في جلب التطبيقات' }; }
  });
  ipcMain.handle('apps:getById', async (_event, id: number): Promise<IpcResponse> => {
    try { return { success: true, data: await AppsService.getById(id) }; }
    catch (err: any) { return { success: false, error: err.message || 'فشل في جلب التطبيق' }; }
  });
  ipcMain.handle('apps:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await AppsService.create(createAppSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر إضافة التطبيق' }; }
  });
  ipcMain.handle('apps:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await AppsService.update(updateAppSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر تحديث التطبيق' }; }
  });
  ipcMain.handle('apps:delete', async (_event, id: number): Promise<IpcResponse> => {
    try { return { success: true, data: await AppsService.delete(id) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر حذف التطبيق' }; }
  });
}
