import { ipcMain } from 'electron';
import { SearchService } from './search.service';
import { IpcResponse } from '@shared/core/ipc.types';

export function registerSearchIpc() {
  ipcMain.handle('search:global', async (_event, query: string): Promise<IpcResponse> => {
    try {
      const data = await SearchService.searchAll(query);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في عملية البحث' };
    }
  });
}
