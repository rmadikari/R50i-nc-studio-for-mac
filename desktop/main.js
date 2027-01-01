const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { create } = require('./backend');

const exe = process.platform === 'win32' ? 'openscq30.exe' : 'openscq30';
const backend = create(path.join(app.isPackaged ? process.resourcesPath : __dirname, 'bin', exe));

for (const name of ['models', 'connect', 'set', 'bluetooth'])
  ipcMain.handle(name, (_event, ...args) => backend[name](...args));

function open() {
  const win = new BrowserWindow({
    width: 500, height: 860, minWidth: 420, minHeight: 600, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile('index.html');
}
app.whenReady().then(open);
app.on('activate', () => BrowserWindow.getAllWindows().length || open());
app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
