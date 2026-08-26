import { app, BrowserWindow, nativeImage } from 'electron';
import path from 'path';
import { createMainWindow } from './window';
import { initDatabase } from './database/client';
import { registerAllIpcHandlers } from './ipc';

app.setName('منجز');

let mainWindow: BrowserWindow | null = null;

async function bootstrap() {
  console.log('🚀 Starting Main Process for منجز...');

  // Set macOS dock icon
  if (process.platform === 'darwin' && app.dock) {
    const iconPath = path.join(__dirname, '../../public/icon.png');
    const icon = nativeImage.createFromPath(iconPath);
    if (!icon.isEmpty()) {
      app.dock.setIcon(icon);
    }
  }

  // 1. Initialize SQLite Database & Tables
  initDatabase();

  // 2. Register All IPC Handlers
  registerAllIpcHandlers();

  // 3. Create Main Application Window
  mainWindow = createMainWindow();
}

app.whenReady().then(bootstrap).catch((err) => {
  console.error('❌ Failed to bootstrap Main Process:', err);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow();
  }
});
