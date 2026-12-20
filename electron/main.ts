import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import fs from 'fs';
import path from 'path';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  const isMac = process.platform === 'darwin';
  const iconPngPath = path.join(app.getAppPath(), 'build-resources', 'icon.png');
  const preloadPath = path.join(__dirname, 'preload.cjs');

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 660,
    title: 'Vector Editor',
    icon: fs.existsSync(iconPngPath) ? iconPngPath : undefined,
    frame: isMac,
    ...(isMac
      ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 14, y: 12 } }
      : {}),
    backgroundColor: '#262626',
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.maximize();
    mainWindow?.show();
  });

  mainWindow.on('maximize', () => mainWindow?.webContents.send('window:maximized-changed', true));
  mainWindow.on('unmaximize', () => mainWindow?.webContents.send('window:maximized-changed', false));

  if (process.env.VITE_DEV_SERVER_URL) {
    void mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

function buildIcoFromPng(pngBuf: Buffer): Buffer {
  const icoHeader = Buffer.alloc(22);
  icoHeader.writeUInt16LE(0, 0);
  icoHeader.writeUInt16LE(1, 2);
  icoHeader.writeUInt16LE(1, 4);
  icoHeader[6] = 0; // 256px
  icoHeader[7] = 0;
  icoHeader.writeUInt16LE(1, 10);
  icoHeader.writeUInt16LE(32, 12);
  icoHeader.writeUInt32LE(pngBuf.length, 14);
  icoHeader.writeUInt32LE(22, 18);
  return Buffer.concat([icoHeader, pngBuf]);
}

function registerIpc() {
  ipcMain.handle('window:minimize', () => mainWindow?.minimize());
  ipcMain.handle('window:maximize', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
    return mainWindow.isMaximized();
  });
  ipcMain.handle('window:close', () => mainWindow?.close());
  ipcMain.handle('window:is-maximized', () => mainWindow?.isMaximized() ?? false);

  ipcMain.handle('dialog:open-image', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Görsel veya Proje Aç / Open Image or Project',
      properties: ['openFile'],
      filters: [
        {
          name: 'Tüm Desteklenen Dosyalar',
          extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'ico', 'avif', 'ved'],
        },
        { name: 'Görseller', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'ico'] },
        { name: 'Vector Editor Projesi (.ved)', extensions: ['ved'] },
      ],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const filePath = res.filePaths[0];
    const ext = path.extname(filePath).toLowerCase().replace('.', '');
    if (ext === 'ved') {
      return { kind: 'project', filePath, content: fs.readFileSync(filePath, 'utf8') };
    }
    const buf = fs.readFileSync(filePath);
    const mimeMap: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      gif: 'image/gif',
      bmp: 'image/bmp',
      svg: 'image/svg+xml',
      ico: 'image/x-icon',
      avif: 'image/avif',
    };
    const mime = mimeMap[ext] || 'image/png';
    return {
      kind: 'image',
      filePath,
      name: path.basename(filePath),
      dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
    };
  });

  ipcMain.handle('project:save', async (_e, jsonText: string, defaultName: string) => {
    if (!mainWindow) return null;
    const res = await dialog.showSaveDialog(mainWindow, {
      title: 'Projeyi Kaydet (.ved)',
      defaultPath: path.join(app.getPath('documents'), `${defaultName}.ved`),
      filters: [{ name: 'Vector Editor Project (.ved)', extensions: ['ved'] }],
    });
    if (res.canceled || !res.filePath) return null;
    fs.writeFileSync(res.filePath, jsonText, 'utf8');
    return res.filePath;
  });

  ipcMain.handle(
    'export:image',
    async (
      _e,
      payload: {
        format: 'png' | 'jpg' | 'webp' | 'bmp' | 'ico' | 'svg' | 'pdf';
        defaultName: string;
        dataUrl?: string;
        svgText?: string;
        width?: number;
        height?: number;
      }
    ) => {
      if (!mainWindow) return null;
      const res = await dialog.showSaveDialog(mainWindow, {
        title: `Dışa Aktar (${payload.format.toUpperCase()})`,
        defaultPath: path.join(app.getPath('pictures'), `${payload.defaultName}.${payload.format}`),
        filters: [{ name: payload.format.toUpperCase(), extensions: [payload.format] }],
      });
      if (res.canceled || !res.filePath) return null;

      if (payload.format === 'svg' && payload.svgText) {
        fs.writeFileSync(res.filePath, payload.svgText, 'utf8');
        return res.filePath;
      }

      if (payload.format === 'pdf' && payload.dataUrl) {
        const pdfWin = new BrowserWindow({ show: false, width: 1000, height: 1000 });
        const html = `<!doctype html><html><body style="margin:0;padding:0;display:flex;align-items:center;justify-content:center;background:#fff;"><img src="${payload.dataUrl}" style="max-width:100vw;max-height:100vh;object-fit:contain;"/></body></html>`;
        await pdfWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
        const pdfBuf = await pdfWin.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
        fs.writeFileSync(res.filePath, pdfBuf);
        pdfWin.destroy();
        return res.filePath;
      }

      if (!payload.dataUrl) return null;
      const base64 = payload.dataUrl.replace(/^data:[^;]+;base64,/, '');
      const buf = Buffer.from(base64, 'base64');

      if (payload.format === 'ico') {
        fs.writeFileSync(res.filePath, buildIcoFromPng(buf));
      } else {
        fs.writeFileSync(res.filePath, buf);
      }
      return res.filePath;
    }
  );
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
