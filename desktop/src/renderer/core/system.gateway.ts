export const systemGateway = {
  writeClipboard: (data: { text: string; html?: string }) => window.api.system.writeClipboard(data),
  canSelectFolder: () => Boolean(window.api?.system?.selectFolder),
  openExternal: (url: string) => window.api.system.openExternal(url),
  selectFolder: () => window.api.system.selectFolder(),
  selectImage: () => window.api.system.selectImage(),
  openFolder: (folderPath: string) => window.api.system.openFolder(folderPath),
  openInApp: (input: { folderPath: string; appName: string }) => window.api.system.openInApp(input),
  setTheme: (theme: 'dark' | 'light') => window.api.system.setTheme(theme),
  minimizeWindow: () => window.api.windowControls.minimize(),
  maximizeWindow: () => window.api.windowControls.maximize(),
  toggleFullScreen: () => window.api.windowControls.toggleFullScreen(),
  closeWindow: () => window.api.windowControls.close(),
  isWindowMaximized: () => window.api.windowControls.isMaximized(),
  isWindowFullScreen: () => window.api.windowControls.isFullScreen(),
  onWindowStateChanged: (callback: (state: { isFullScreen: boolean; isMaximized: boolean }) => void) =>
    window.api.windowControls.onWindowStateChanged(callback),
};
