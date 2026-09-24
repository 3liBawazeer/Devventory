import { BrowserWindow, shell, nativeImage, Menu, nativeTheme } from 'electron';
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

  Menu.setApplicationMenu(null);
  nativeTheme.themeSource = 'dark';

  const isWindows = process.platform === 'win32';
  const isMac = process.platform === 'darwin';

  const mainWindow = new BrowserWindow({
    width: 1500,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: 'Devventory',
    icon,
    backgroundColor: '#0b1422',
    show: false,
    frame: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true,
    },
  });

  mainWindow.removeMenu();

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
