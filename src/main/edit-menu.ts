import { Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron';

export function installApplicationMenu() {
  // macOS dispatches native clipboard shortcuts and window controls through these menu roles.
  Menu.setApplicationMenu(
    process.platform === 'darwin'
      ? Menu.buildFromTemplate([
          { role: 'appMenu' },
          { role: 'editMenu' },
          {
            label: 'View',
            submenu: [{ role: 'togglefullscreen' }],
          },
          { role: 'windowMenu' },
        ])
      : null
  );
}

export function installEditContextMenu(window: BrowserWindow) {
  window.webContents.on('context-menu', (_event, params) => {
    const items: MenuItemConstructorOptions[] = [];
    if (params.isEditable) {
      items.push({ role: 'undo', enabled: params.editFlags.canUndo }, { role: 'redo', enabled: params.editFlags.canRedo }, { type: 'separator' });
      items.push({ role: 'cut', enabled: params.editFlags.canCut });
    }
    if (params.isEditable || params.selectionText) items.push({ role: 'copy', enabled: params.editFlags.canCopy });
    if (params.isEditable) items.push({ role: 'paste', enabled: params.editFlags.canPaste }, { role: 'selectAll' });
    if (items.length) Menu.buildFromTemplate(items).popup({ window });
  });
}
