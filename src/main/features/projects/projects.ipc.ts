import { ipcMain } from 'electron';
import { ProjectService } from './project.service';
import { createProjectSchema, updateProjectSchema } from '@shared/features/projects/project.schema';
import { IpcResponse } from '@shared/core/ipc.types';

export function registerProjectsIpc() {
  ipcMain.handle('projects:getAll', async (): Promise<IpcResponse> => {
    try {
      const data = await ProjectService.getAllProjects();
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب المشاريع' };
    }
  });

  ipcMain.handle('projects:getById', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await ProjectService.getProjectDetails(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب تفاصيل المشروع' };
    }
  });

  ipcMain.handle('projects:getActivities', async (_event, projectId: number, limit = 30): Promise<IpcResponse> => {
    try {
      const data = await ProjectService.getActivities(projectId, limit);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب سجل المشروع' };
    }
  });

  ipcMain.handle('projects:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = createProjectSchema.parse(input);
      const data = await ProjectService.createProject(validated);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر إنشاء المشروع' };
    }
  });

  ipcMain.handle('projects:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = updateProjectSchema.parse(input);
      const data = await ProjectService.updateProject(validated);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تحديث المشروع' };
    }
  });

  ipcMain.handle('projects:delete', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await ProjectService.deleteProject(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر حذف المشروع' };
    }
  });
}
