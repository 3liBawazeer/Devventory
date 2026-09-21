import { ipcMain } from 'electron';
import { ExtractionInput, ExtractionKind } from '@shared/features/ai/ai.types';
import { IpcResponse } from '@shared/core/ipc.types';
import { AiService, AiSettingsInput } from './ai.service';

export function registerAiIpc() {
  ipcMain.handle('ai:deleteProfile', async (_event, id: string): Promise<IpcResponse> => {
    try { await AiService.deleteProfile(id); return { success: true }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر حذف النموذج' }; }
  });
  ipcMain.handle('ai:saveSettings', async (_event, input: AiSettingsInput): Promise<IpcResponse> => {
    try {
      await AiService.saveSettings(input);
      return { success: true, data: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر حفظ الإعدادات' };
    }
  });

  ipcMain.handle('ai:getSettings', async (): Promise<IpcResponse> => {
    try { return { success: true, data: await AiService.getSettings() }; }
    catch (err: any) { return { success: false, error: err.message || 'تعذر قراءة الإعدادات' }; }
  });

  ipcMain.handle('ai:testConnection', async (_event, input: AiSettingsInput): Promise<IpcResponse> => {
    try { return { success: true, data: await AiService.testConnection(input) }; }
    catch (err: any) { return { success: false, error: err.message || 'فشل الاتصال' }; }
  });

  for (const kind of ['tasks', 'issues'] as ExtractionKind[]) {
    const channel = kind === 'tasks' ? 'ai:extractTasks' : 'ai:extractIssues';
    ipcMain.handle(channel, async (_event, input: ExtractionInput): Promise<IpcResponse> => {
      try { return { success: true, data: await AiService.extract(kind, input) }; }
      catch (err: any) { return { success: false, error: err.message || 'تعذر استخلاص العناصر' }; }
    });
  }
}
