import { ipcMain } from 'electron';
import { DashboardService } from '../services/dashboard.service';
import { IpcResponse } from '@shared/types/ipc.types';

export function registerDashboardIpc() {
  ipcMain.handle('dashboard:getData', async (): Promise<IpcResponse> => {
    try {
      const data = await DashboardService.getDashboardData();
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || 'فشل في جلب بيانات لوحة التحكم' };
    }
  });
}
