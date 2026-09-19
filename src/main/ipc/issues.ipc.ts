import { ipcMain } from 'electron';
import { IssueRepository } from '../repositories/issue.repo';
import { ActivityRepository } from '../repositories/activity.repo';
import { ProjectRepository } from '../repositories/project.repo';
import { createIssueSchema, updateIssueSchema } from '@shared/validators/issue.schema';
import { IpcResponse } from '@shared/types/ipc.types';

export function registerIssuesIpc() {
  ipcMain.handle('issues:getByNoteId', async (_event, noteId: number): Promise<IpcResponse> => {
    try {
      const data = await IssueRepository.getByNoteId(noteId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر جلب مشاكل الملاحظة' };
    }
  });
  ipcMain.handle('issues:getAll', async (_event, projectId?: number): Promise<IpcResponse> => {
    try {
      const data = await IssueRepository.getAll(projectId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب المشاكل' };
    }
  });

  ipcMain.handle('issues:create', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = createIssueSchema.parse(input);
      const data = await IssueRepository.create(validated);
      if (data.projectId !== null) await ProjectRepository.updateLastActivity(data.projectId);
      await ActivityRepository.log(
        'created_issue',
        `تم تسجيل مشكلة جديدة "${data.title}"`,
        data.projectId,
        'issue',
        data.id
      );
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تسجيل المشكلة' };
    }
  });

  ipcMain.handle('issues:update', async (_event, input: unknown): Promise<IpcResponse> => {
    try {
      const validated = updateIssueSchema.parse(input);
      const data = await IssueRepository.update(validated);
      if (data.projectId !== null) await ProjectRepository.updateLastActivity(data.projectId);
      if (data.status === 'resolved' || data.status === 'closed') {
        await ActivityRepository.log(
          'resolved_issue',
          `تم حل وإغلاق المشكلة "${data.title}"`,
          data.projectId,
          'issue',
          data.id
        );
      }
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تحديث المشكلة' };
    }
  });

  ipcMain.handle('issues:delete', async (_event, id: number): Promise<IpcResponse> => {
    try {
      const data = await IssueRepository.delete(id);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر حذف المشكلة' };
    }
  });
}
