import { app, BrowserWindow, nativeImage, nativeTheme } from 'electron';
import path from 'path';
import fs from 'fs';
import { installApplicationMenu } from './edit-menu';
import { createMainWindow } from './window';
import { initDatabase } from './database/client';
import { registerAllIpcHandlers } from './ipc';
import { ServiceRenewalService } from './features/services/service-renewal.service';

nativeTheme.themeSource = 'dark';

// Use Devventory profile path, migrating existing profile from 'منجز' if present.
const appData = app.getPath('appData');
const profilePath = path.join(appData, 'devventory');
const legacyProfilePath = path.join(appData, 'منجز');

if (!fs.existsSync(profilePath) && fs.existsSync(legacyProfilePath)) {
  try {
    fs.cpSync(legacyProfilePath, profilePath, { recursive: true });
    console.log('🔄 Migrated user data from legacy profile to Devventory profile.');
  } catch (err) {
    console.error('Failed to copy legacy profile, continuing:', err);
  }
}

fs.mkdirSync(profilePath, { recursive: true });
app.setPath('userData', profilePath);
app.setName('Devventory');
if (process.platform === 'win32') app.setAppUserModelId('com.devventory.app');

let mainWindow: BrowserWindow | null = null;

async function bootstrap() {
  console.log('🚀 Starting Devventory...');

  installApplicationMenu();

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
  ServiceRenewalService.start(() => {

    if (!mainWindow || mainWindow.isDestroyed()) mainWindow = createMainWindow();
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();

  });
}

app.whenReady().then(bootstrap).catch((err) => {
  console.error('❌ Failed to bootstrap Main Process:', err);
});

app.on('before-quit', () => ServiceRenewalService.stop());

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    mainWindow = createMainWindow();
  }
});
