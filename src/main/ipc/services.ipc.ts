import { ipcMain } from 'electron';
import { ServiceRepository } from '../repositories/service.repo';
import { ActivityRepository } from '../repositories/activity.repo';
import { ProjectRepository } from '../repositories/project.repo';
import { createServiceSchema, updateServiceSchema } from '@shared/validators/service.schema';
import { IpcResponse } from '@shared/types/ipc.types';

export function registerServicesIpc() {
  ipcMain.handle('services:getAll', async (_event, projectId?: number): Promise<IpcResponse> => {
    try {
      const data = await ServiceRepository.getAll(projectId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب الخدمات' };
    }
  });

  ipcMain.handle('services:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = createServiceSchema.parse(input);
      const data = await ServiceRepository.create(validated);
      if (data.projectId !== null) await ProjectRepository.updateLastActivity(data.projectId);
      await ActivityRepository.log(
        'added_service',
        `تمت إضافة خدمة جديدة "${data.serviceName}" ($${data.cost}/${data.billingCycle})`,
        data.projectId,
        'service',
        data.id
      );
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر إضافة الخدمة' };
    }
  });

  ipcMain.handle('services:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = updateServiceSchema.parse(input);
      const data = await ServiceRepository.update(validated);
      if (data.projectId !== null) await ProjectRepository.updateLastActivity(data.projectId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تحديث الخدمة' };
    }
  });

  ipcMain.handle('services:delete', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await ServiceRepository.delete(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر حذف الخدمة' };
    }
  });
}
