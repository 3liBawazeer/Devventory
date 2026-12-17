// Isolated real-Chromium integration tests. Never opens or modifies the user's database.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { build } = require('esbuild');
const electron = require('electron');
if (typeof electron === 'string') {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(electron, [__filename], { env, stdio: 'inherit' });
  process.exit(result.status ?? 1);
}
const { app, BrowserWindow, ipcMain, clipboard, Menu } = electron;
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'build', 'note-editor-tests');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'devventory-note-tests-'));
app.setPath('userData', profile);
let window;
let clipboardSnapshot;
const timeout = setTimeout(() => { console.error('Note editor tests timed out'); finish(1); }, 90000);
function finish(code) {
  clearTimeout(timeout);
  if (clipboardSnapshot) clipboard.write(clipboardSnapshot);
  if (window && !window.isDestroyed()) window.destroy();
  app.exit(code);
}
app.whenReady().then(async () => {
  fs.mkdirSync(output, { recursive: true });
  await build({ entryPoints: [path.join(root, 'scripts/tests/note-editor.tsx')], bundle: true, outfile: path.join(output, 'renderer.js'), platform: 'browser', format: 'iife', define: { 'process.env.NODE_ENV': '"development"' } });
  await build({ entryPoints: [path.join(root, 'src/main/edit-menu.ts')], bundle: true, outfile: path.join(output, 'edit-menu.cjs'), platform: 'node', format: 'cjs', external: ['electron'] });
  await build({ entryPoints: [path.join(root, 'src/main/features/system/system.ipc.ts')], bundle: true, outfile: path.join(output, 'system.cjs'), platform: 'node', format: 'cjs', external: ['electron'] });
  require(path.join(output, 'system.cjs')).registerSystemIpc();
  const { installApplicationMenu, installEditContextMenu } = require(path.join(output, 'edit-menu.cjs'));
  installApplicationMenu();
  if (process.platform === 'darwin') {
    const editMenu = Menu.getApplicationMenu().items.find(item => item.role === 'editmenu');
    if (!editMenu?.submenu.items.some(item => item.role === 'copy')) throw new Error('Native copy menu missing');
  }
  const css = fs.readdirSync(path.join(root, 'dist/renderer/assets')).find(file => file.endsWith('.css'));
  fs.copyFileSync(path.join(root, 'dist/renderer/assets', css), path.join(output, 'app.css'));
  fs.writeFileSync(path.join(output, 'index.html'), '<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="app.css"><style>html,body,#root,#root>div{height:100%;margin:0}</style></head><body><div id="root"></div><script src="renderer.js"></script></body></html>');
  fs.writeFileSync(path.join(output, 'preload.cjs'), `const {contextBridge,ipcRenderer}=require('electron'); contextBridge.exposeInMainWorld('testBridge',Object.fromEntries(['copySelection','clipboardText','clipboardHtml','pasteHtml','screenshot','finish','writeClipboard','movePointer'].map(name=>[name,(...args)=>ipcRenderer.invoke(name==='writeClipboard'?'system:writeClipboard':name,...args)])));`);
  clipboardSnapshot = { text: clipboard.readText(), html: clipboard.readHTML(), rtf: clipboard.readRTF(), image: clipboard.readImage() };
  window = new BrowserWindow({ show: false, width: 1500, height: 1000, webPreferences: { preload: path.join(output, 'preload.cjs'), contextIsolation: true } });
  installEditContextMenu(window);
  window.webContents.on('console-message', (_event, level, message) => { if (level >= 2) console.error('Renderer:', message); });
  ipcMain.handle('movePointer', async (_event, point) => {
    window.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(point.x), y: Math.round(point.y) });
    await new Promise(resolve => setTimeout(resolve, 45));
  });
  ipcMain.handle('clipboardText', () => clipboard.readText());
  ipcMain.handle('clipboardHtml', () => clipboard.readHTML());
  ipcMain.handle('copySelection', async (_event, selector) => {
    await window.webContents.executeJavaScript(`{const el=document.querySelector(${JSON.stringify(selector)});const range=document.createRange();range.selectNodeContents(el);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);}`);
    window.webContents.copy();
    await new Promise(resolve => setTimeout(resolve, 100));
  });
  ipcMain.handle('pasteHtml', async (_event, html) => {
    clipboard.write({ html });
    window.webContents.paste();
    await new Promise(resolve => setTimeout(resolve, 100));
  });
  ipcMain.handle('screenshot', async (_event, name) => {
    const capture = await window.webContents.capturePage();
    fs.writeFileSync(path.join(output, name + '.png'), capture.toPNG());
  });
  ipcMain.handle('finish', (_event, result) => {
    if (result.error) { console.error(result.error); finish(1); }
    else { result.reports.forEach(report => console.log('PASS:', report)); finish(0); }
  });
  await window.loadFile(path.join(output, 'index.html'));
}).catch(error => { console.error(error); finish(1); });
