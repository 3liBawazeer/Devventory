import { ipcMain } from 'electron';
import { TaskRepository } from '../repositories/task.repo';
import { ActivityRepository } from '../repositories/activity.repo';
import { ProjectRepository } from '../repositories/project.repo';
import { createTaskSchema, updateTaskSchema } from '@shared/validators/task.schema';
import { IpcResponse } from '@shared/types/ipc.types';

export function registerTasksIpc() {
  ipcMain.handle('tasks:getAll', async (_event, projectId?: number, noteId?: number): Promise<IpcResponse> => {
    try {
      const data = await TaskRepository.getAll(projectId, noteId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب المهام' };
    }
  });

  ipcMain.handle('tasks:getByNoteId', async (_event, noteId: number): Promise<IpcResponse> => {
    try {
      const data = await TaskRepository.getByNoteId(noteId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب مهام الملاحظة' };
    }
  });

  ipcMain.handle('tasks:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = createTaskSchema.parse(input);
      const data = await TaskRepository.create(validated);
      if (data.projectId !== null) await ProjectRepository.updateLastActivity(data.projectId);
      await ActivityRepository.log(
        'created_task',
        `تم إنشاء مهمة جديدة "${data.title}"`,
        data.projectId,
        'task',
        data.id
      );
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر إنشاء المهمة' };
    }
  });

  ipcMain.handle('tasks:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = updateTaskSchema.parse(input);
      const data = await TaskRepository.update(validated);
      if (data.projectId !== null) await ProjectRepository.updateLastActivity(data.projectId);
      if (data.status === 'done') {
        await ActivityRepository.log(
          'completed_task',
          `تم إكمال المهمة "${data.title}"`,
          data.projectId,
          'task',
          data.id
        );
      }
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تحديث المهمة' };
    }
  });

  ipcMain.handle('tasks:delete', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await TaskRepository.delete(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر حذف المهمة' };
    }
  });
}
