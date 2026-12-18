import { app, BrowserWindow } from 'electron';
import fs from 'fs';
import path from 'path';

const TMP = path.resolve('dist-electron/.smoke-userdata');
fs.mkdirSync(TMP, { recursive: true });
app.setPath('userData', TMP);

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.resolve('dist-electron/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const errs: string[] = [];
  win.webContents.on('console-message', (_e, level, msg) => {
    if (level >= 3) errs.push(msg);
  });

  await win.loadFile(path.resolve('dist/index.html'));
  await new Promise((r) => setTimeout(r, 1200));

  const res = await win.webContents.executeJavaScript(`
    (() => {
      const text = document.getElementById('root')?.innerText || '';
      return {
        hasTitle: text.includes('Vector Editor'),
        buttons: document.querySelectorAll('button').length,
        canvases: document.querySelectorAll('canvas').length,
        hasBridge: typeof window.vectoreditor === 'object',
      };
    })();
  `);

  console.log('SMOKE:', JSON.stringify(res), 'ERRS:', errs.length);
  win.destroy();
  fs.rmSync(TMP, { recursive: true, force: true });

  if (!res.hasTitle || res.buttons < 20 || res.canvases < 2 || !res.hasBridge || errs.length > 0) {
    process.exit(1);
  }
  app.exit(0);
});
