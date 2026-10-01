import { ipcMain, dialog, shell, BrowserWindow, nativeTheme, clipboard } from 'electron';
import { exec } from 'child_process';
import fs from 'fs';

export function registerSystemIpc() {
  ipcMain.handle('system:writeClipboard', (_event, data: { text: string; html?: string }) => {
    if (!data || typeof data.text !== 'string' || (data.html !== undefined && typeof data.html !== 'string')) {
      return { success: false, error: 'محتوى النسخ غير صالح' };
    }
    try {
      clipboard.write({ text: data.text, html: data.html });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'تعذر النسخ' };
    }
  });

  ipcMain.handle('window:minimize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    win?.minimize();
    return { success: true };
  });

  ipcMain.handle('window:maximize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    if (win) {
      if (process.platform === 'darwin') {
        const next = !win.isFullScreen();
        win.setFullScreen(next);
        return { success: true, isMaximized: next, isFullScreen: next };
      }
      if (win.isMaximized()) {
        win.unmaximize();
      } else {
        win.maximize();
      }
      return { success: true, isMaximized: win.isMaximized(), isFullScreen: false };
    }
    return { success: false, isMaximized: false, isFullScreen: false };
  });

  ipcMain.handle('window:toggleFullScreen', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    if (win) {
      const next = !win.isFullScreen();
      win.setFullScreen(next);
      return { success: true, isFullScreen: next, isMaximized: next };
    }
    return { success: false, isFullScreen: false, isMaximized: false };
  });

  ipcMain.handle('window:isFullScreen', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    return win?.isFullScreen() ?? false;
  });

  ipcMain.handle('window:close', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    win?.close();
    return { success: true };
  });

  ipcMain.handle('window:isMaximized', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow();
    if (process.platform === 'darwin') {
      return win?.isFullScreen() ?? false;
    }
    return win?.isMaximized() ?? false;
  });

  ipcMain.handle('window:setTheme', (_event, theme: 'dark' | 'light') => {
    try {
      nativeTheme.themeSource = theme;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('system:openExternal', async (_event, url: string) => {
    if (url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:'))) {
      await shell.openExternal(url);
      return { success: true };
    }
    return { success: false, error: 'رابط غير صالح' };
  });

  ipcMain.handle('system:selectFolder', async (event) => {
    try {
      const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow() || undefined;
      const result = await dialog.showOpenDialog(win as any, {
        title: 'اختر مجلد المشروع',
        buttonLabel: 'اختيار المجلد',
        properties: ['openDirectory', 'createDirectory'],
      });

      if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
        return { success: false, canceled: true };
      }

      return { success: true, folderPath: result.filePaths[0] };
    } catch (err: any) {
      console.error('Error in system:selectFolder:', err);
      return { success: false, error: err.message || 'تعذر اختيار المجلد' };
    }
  });

  ipcMain.handle('system:selectImage', async (event) => {
    try {
      const win = BrowserWindow.fromWebContents(event.sender) || BrowserWindow.getFocusedWindow() || undefined;
      const result = await dialog.showOpenDialog(win as any, {
        title: 'اختر صورة للملاحظة',
        buttonLabel: 'إدراج الصورة',
        properties: ['openFile'],
        filters: [
          { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] },
        ],
      });

      if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
        return { success: false, canceled: true };
      }

      const filePath = result.filePaths[0];
      const ext = filePath.split('.').pop()?.toLowerCase() || 'png';
      const mimeType = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
      const buffer = fs.readFileSync(filePath);
      const dataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
      const fileName = filePath.split('/').pop() || filePath.split('\\').pop() || 'image';

      return { success: true, filePath, dataUrl, fileName };
    } catch (err: any) {
      console.error('Error in system:selectImage:', err);
      return { success: false, error: err.message || 'تعذر اختيار الصورة' };
    }
  });

  ipcMain.handle('system:openFolder', async (_event, folderPath: string) => {
    if (!folderPath) return { success: false, error: 'لم يتم تحديد مسار المجلد' };
    try {
      if (!fs.existsSync(folderPath)) {
        return { success: false, error: 'المجلد غير موجود على هذا المسار' };
      }
      const errorMsg = await shell.openPath(folderPath);
      if (errorMsg) {
        return { success: false, error: errorMsg };
      }
      return { success: true };
    } catch (err: any) {
      console.error('Error in system:openFolder:', err);
      return { success: false, error: err.message || 'تعذر فتح المجلد' };
    }
  });

  ipcMain.handle(
    'system:openInApp',
    async (_event, { folderPath, appName }: { folderPath: string; appName: string }) => {
      if (!folderPath) return { success: false, error: 'لم يتم تحديد مسار المجلد' };
      if (!fs.existsSync(folderPath)) {
        return { success: false, error: 'المجلد غير موجود على هذا المسار' };
      }

      const platform = process.platform;

      try {
        switch (appName) {
          case 'vscode':
            if (platform === 'darwin') {
              exec(`open -a "Visual Studio Code" "${folderPath}"`, (err) => {
                if (err) {
                  exec(`code "${folderPath}"`, (err2) => {
                    if (err2) shell.openExternal(`vscode://file/${encodeURI(folderPath)}`);
                  });
                }
              });
            } else if (platform === 'win32') {
              exec(`code "${folderPath}"`, (err) => {
                if (err) shell.openExternal(`vscode://file/${encodeURI(folderPath)}`);
              });
            } else {
              exec(`code "${folderPath}"`);
            }
            return { success: true };

          case 'cursor':
            if (platform === 'darwin') {
              exec(`open -a "Cursor" "${folderPath}"`, (err) => {
                if (err) {
                  exec(`cursor "${folderPath}"`, (err2) => {
                    if (err2) shell.openExternal(`cursor://file/${encodeURI(folderPath)}`);
                  });
                }
              });
            } else {
              exec(`cursor "${folderPath}"`, (err) => {
                if (err) shell.openExternal(`cursor://file/${encodeURI(folderPath)}`);
              });
            }
            return { success: true };

          case 'terminal':
            if (platform === 'darwin') {
              exec(`open -a Terminal "${folderPath}"`);
            } else if (platform === 'win32') {
              exec(`start cmd.exe /K "cd /d ${folderPath}"`);
            } else {
              exec(`x-terminal-emulator --working-directory="${folderPath}"`);
            }
            return { success: true };

          case 'zed':
            if (platform === 'darwin') {
              exec(`open -a "Zed" "${folderPath}"`, (err) => {
                if (err) exec(`zed "${folderPath}"`);
              });
            } else {
              exec(`zed "${folderPath}"`);
            }
            return { success: true };

          case 'webstorm':
            if (platform === 'darwin') {
              exec(`open -a "WebStorm" "${folderPath}"`, (err) => {
                if (err) exec(`webstorm "${folderPath}"`);
              });
            } else {
              exec(`webstorm "${folderPath}"`);
            }
            return { success: true };

          case 'antigravity':
            if (platform === 'darwin') {
              exec(`open -a "Antigravity" "${folderPath}"`, (err) => {
                if (err) {
                  exec(`open -a "Antigravity IDE" "${folderPath}"`, (err2) => {
                    if (err2) exec(`agy "${folderPath}"`);
                  });
                }
              });
            } else {
              exec(`antigravity "${folderPath}"`, (err) => {
                if (err) exec(`agy "${folderPath}"`);
              });
            }
            return { success: true };

          case 'other': {
            const win = BrowserWindow.fromWebContents(_event.sender) || BrowserWindow.getFocusedWindow() || undefined;
            const appResult = await dialog.showOpenDialog(win as any, {
              title: 'اختر التطبيق لفتح المجلد',
              buttonLabel: 'فتح بهذا التطبيق',
              defaultPath: platform === 'darwin' ? '/Applications' : undefined,
              properties: ['openFile'],
              filters:
                platform === 'darwin'
                  ? [{ name: 'Applications', extensions: ['app'] }]
                  : [{ name: 'Executables', extensions: ['exe', 'bat', 'cmd'] }],
            });
            if (appResult.canceled || !appResult.filePaths || !appResult.filePaths.length) {
              return { success: false, canceled: true };
            }
            const selectedApp = appResult.filePaths[0];
            if (platform === 'darwin') {
              exec(`open -a "${selectedApp}" "${folderPath}"`);
            } else {
              exec(`"${selectedApp}" "${folderPath}"`);
            }
            return { success: true };
          }

          case 'finder':
          default:
            await shell.openPath(folderPath);
            return { success: true };
        }
      } catch (err: any) {
        console.error('Error in system:openInApp:', err);
        return { success: false, error: err.message || 'تعذر تشغيل التطبيق' };
      }
    }
  );
}
