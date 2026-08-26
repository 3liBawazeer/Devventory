import { BrowserWindow, shell, nativeImage } from 'electron';
import path from 'path';
import fs from 'fs';

export function createMainWindow(): BrowserWindow {
  const isDev = process.env.NODE_ENV === 'development';
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  // Resolve icon path in dev or packaged app
  const possiblePaths = [
    path.join(__dirname, '../../public/icon.png'),
    path.join(__dirname, '../renderer/icon.png'),
    path.join(process.cwd(), 'public/icon.png'),
  ];
  const iconPath = possiblePaths.find((p) => fs.existsSync(p)) || possiblePaths[0];
  const icon = nativeImage.createFromPath(iconPath);

  const mainWindow = new BrowserWindow({
    width: 1500,
    height: 900,
    minWidth: 1400,
    minHeight: 800,
    title: 'منجز - مركز قيادة المشاريع',
    icon,
    backgroundColor: '#090a0f',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (isDev && devServerUrl) {
    mainWindow.loadURL(devServerUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  return mainWindow;
}
