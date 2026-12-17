import { ipcMain } from 'electron';
import { createServiceSchema, updateServiceSchema } from '@shared/features/services/service.schema';
import { IpcResponse } from '@shared/core/ipc.types';
import { ServicesService } from './services.service';

export function registerServicesIpc() {
  ipcMain.handle('services:getAll', async (_event, projectId?: number): Promise<IpcResponse> => {
    try { return { success: true, data: await ServicesService.getAll(projectId) }; }
    catch (err: any) { return { success: false, error: err.message || 'فشل في جلب الخدمات' }; }
  });
  ipcMain.handle('services:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await ServicesService.create(createServiceSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر إضافة الخدمة' }; }
  });
  ipcMain.handle('services:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try { return { success: true, data: await ServicesService.update(updateServiceSchema.parse(input)) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر تحديث الخدمة' }; }
  });
  ipcMain.handle('services:delete', async (_event, id: number): Promise<IpcResponse> => {
    try { return { success: true, data: await ServicesService.delete(id) }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر حذف الخدمة' }; }
  });
}
