import { ipcMain } from 'electron';
import { AppsRepository } from '../repositories/apps.repo';
import { ActivityRepository } from '../repositories/activity.repo';
import { ProjectRepository } from '../repositories/project.repo';
import { createAppSchema, updateAppSchema } from '@shared/validators/app.schema';
import { IpcResponse } from '@shared/types/ipc.types';

export function registerAppsIpc() {
  ipcMain.handle('apps:getAll', async (_event, projectId: number): Promise<IpcResponse> => {
    try {
      const data = await AppsRepository.getAll(projectId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب التطبيقات' };
    }
  });

  ipcMain.handle('apps:getById', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await AppsRepository.getById(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب التطبيق' };
    }
  });

  ipcMain.handle('apps:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = createAppSchema.parse(input);
      const data = await AppsRepository.create(validated);
      await ProjectRepository.updateLastActivity(data.projectId);
      await ActivityRepository.log(
        'added_app',
        `تمت إضافة تطبيق جديد "${data.name}" للمشروع`,
        data.projectId,
        'app',
        data.id
      );
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر إضافة التطبيق' };
    }
  });

  ipcMain.handle('apps:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = updateAppSchema.parse(input);
      const data = await AppsRepository.update(validated);
      if (data) {
        await ProjectRepository.updateLastActivity(data.projectId);
      }
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تحديث التطبيق' };
    }
  });

  ipcMain.handle('apps:delete', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await AppsRepository.delete(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر حذف التطبيق' };
    }
  });
}
