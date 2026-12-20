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

  // Verify Canvas Right-Click Brush Menu & Layer Right-Click Menu + Shortcuts modal
  const brushMenuOpen: boolean = await win.webContents.executeJavaScript(`
    (() => {
      const c = document.querySelector('canvas');
      if (!c) return false;
      const r = c.getBoundingClientRect();
      c.dispatchEvent(new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: r.left + r.width / 2,
        clientY: r.top + r.height / 2,
        button: 2
      }));
      return true;
    })()
  `);
  await new Promise((r) => setTimeout(r, 150));
  const brushMenuVisible: boolean = brushMenuOpen && await win.webContents.executeJavaScript(
    `(document.body.textContent || '').includes('Fırça Ayarları')`
  );

  // Switch to Move tool via shortcut 'v', verify canvas Move right-click + Layer right-click menu
  win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'v' });
  win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'v' });
  await new Promise((r) => setTimeout(r, 150));
  const moveSelected: boolean = await win.webContents.executeJavaScript(
    `(document.body.textContent || '').toUpperCase().includes('MOVE')`
  );

  await win.webContents.executeJavaScript(`
    (() => {
      const layerRow = Array.from(document.querySelectorAll('div')).find(
        d => d.textContent?.includes('Arka Plan') && d.className.includes('cursor-pointer')
      );
      if (layerRow) {
        const r = layerRow.getBoundingClientRect();
        layerRow.dispatchEvent(new MouseEvent('contextmenu', {
          bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 8, button: 2
        }));
      }
    })();
  `);
  await new Promise((r) => setTimeout(r, 150));
  const layerCtxVisible: boolean = await win.webContents.executeJavaScript(
    `(document.body.textContent || '').includes('Katmanı Çoğalt') && (document.body.textContent || '').includes('Tümünü Düzleştir')`
  );

  // Open Shortcuts modal via '?'
  win.webContents.sendInputEvent({ type: 'keyDown', keyCode: '?', modifiers: ['shift'] });
  await new Promise((r) => setTimeout(r, 150));
  const shortcutsOpen: boolean = await win.webContents.executeJavaScript(
    `(document.body.textContent || '').includes('Klavye Kısayolları')`
  );

  console.log('SMOKE:', JSON.stringify({ ...res, brushMenuVisible, moveSelected, layerCtxVisible, shortcutsOpen }), 'ERRS:', errs.length);
  win.destroy();
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {}

  if (!res.hasTitle || res.buttons < 20 || res.canvases < 2 || !res.hasBridge || !brushMenuVisible || !moveSelected || !layerCtxVisible || !shortcutsOpen || errs.length > 0) {
    app.exit(1);
    return;
  }
  app.exit(0);
});
