import { ipcMain, dialog } from 'electron';
import { BackupService } from '../services/backup.service';
import { IpcResponse } from '@shared/types/ipc.types';
import fs from 'fs';

export function registerBackupIpc() {
  ipcMain.handle('backup:exportJson', async (): Promise<IpcResponse> => {
    try {
      const data = await BackupService.exportJsonData();
      const { filePath } = await dialog.showSaveDialog({
        title: 'تصدير نسخة احتياطية (JSON)',
        defaultPath: `masharee3y-backup-${new Date().toISOString().split('T')[0]}.json`,
        filters: [{ name: 'JSON Files', extensions: ['json'] }],
      });

      if (filePath) {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
        return { success: true, data: { filePath } };
      }
      return { success: false, error: 'تم إلغاء عملية الحفظ' };
    } catch (err: any) {
      return { success: false, error: err.message || 'تعذر تصدير البيانات' };
    }
  });

  ipcMain.handle('backup:getDbPath', async (): Promise<IpcResponse> => {
    try {
      const dbPath = BackupService.getDatabaseFilePath();
      return { success: true, data: { dbPath } };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });
}
