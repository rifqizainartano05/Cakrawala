const { app, BrowserWindow, Menu, shell, nativeImage, session } = require('electron');
const path = require('path');
const fs = require('fs');

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

let mainWindow = null;

function resolveAppIcon() {
  const candidates = [
    path.join(__dirname, '../build/icon.png'),
    path.join(__dirname, 'icon.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return nativeImage.createFromPath(p);
    }
  }
  return undefined;
}

function createWindow() {
  const icon = resolveAppIcon();

  mainWindow = new BrowserWindow({
    title: 'Cakrawala Docs',
    width: 1380,
    height: 880,
    minWidth: 940,
    minHeight: 620,
    backgroundColor: '#16171B',
    autoHideMenuBar: true,
    show: false,
    ...(icon && !icon.isEmpty() ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: true,
    },
  });

  // Hide default Chromium top menu bar so the app's own File/Edit/View menu shines cleanly
  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show();
    }
  });

  // Open external web, Zoom desktop, and Spotify desktop protocol links via OS handler.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:|zoommtg:|spotify:)/i.test(url)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.setAppUserModelId('com.cakrawala.docs');

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  // Grant microphone, camera, and screen-capture permissions for live subtitles & Zoom presenter PiP.
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (
      permission === 'media' ||
      permission === 'audioCapture' ||
      permission === 'microphone' ||
      permission === 'camera' ||
      permission === 'display-capture'
    ) {
      callback(true);
      return;
    }
    callback(false);
  });
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
