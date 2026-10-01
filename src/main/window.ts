import { BrowserWindow, shell, nativeImage, nativeTheme } from 'electron';
import path from 'path';
import { installEditContextMenu } from './edit-menu';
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
    fullscreenable: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true,
    },
  });

  if (!isMac) mainWindow.removeMenu();

  installEditContextMenu(mainWindow);

  const emitWindowState = () => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:state-changed', {
        isFullScreen: mainWindow.isFullScreen(),
        isMaximized: mainWindow.isMaximized(),
      });
    }
  };

  mainWindow.on('enter-full-screen', emitWindowState);
  mainWindow.on('leave-full-screen', emitWindowState);
  mainWindow.on('maximize', emitWindowState);
  mainWindow.on('unmaximize', emitWindowState);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    emitWindowState();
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
