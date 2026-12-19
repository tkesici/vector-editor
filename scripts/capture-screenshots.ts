import { app, BrowserWindow } from 'electron';
import fs from 'fs';
import path from 'path';

const TMP = path.resolve('dist-electron/.shot-userdata');
fs.mkdirSync(TMP, { recursive: true });
app.setPath('userData', TMP);

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function saveShot(win: BrowserWindow, outPath: string) {
  await win.webContents.executeJavaScript(
    'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 180))))'
  );
  const img = await win.webContents.capturePage();
  fs.writeFileSync(outPath, img.toPNG());
  console.log('Saved screenshot:', outPath);
}

app.whenReady().then(async () => {
  const outDir = path.resolve('docs/screenshots');
  fs.mkdirSync(outDir, { recursive: true });

  const win = new BrowserWindow({
    show: false,
    width: 1440,
    height: 880,
    backgroundColor: '#262626',
    webPreferences: {
      preload: path.resolve('dist-electron/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  await win.loadFile(path.resolve('dist/index.html'));
  await sleep(1000);

  const rect: { left: number; top: number; width: number; height: number } =
    await win.webContents.executeJavaScript(`
      (() => {
        const c = document.querySelector('canvas');
        const r = c.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      })();
    `);

  const cx = (ratioX: number) => Math.round(rect.left + rect.width * ratioX);
  const cy = (ratioY: number) => Math.round(rect.top + rect.height * ratioY);

  const drag = async (x0: number, y0: number, x1: number, y1: number, steps = 12) => {
    win.webContents.sendInputEvent({ type: 'mouseMove', x: x0, y: y0 });
    await sleep(45);
    win.webContents.sendInputEvent({ type: 'mouseDown', x: x0, y: y0, button: 'left', clickCount: 1 });
    for (let i = 1; i <= steps; i++) {
      const mx = Math.round(x0 + ((x1 - x0) * i) / steps);
      const my = Math.round(y0 + ((y1 - y0) * i) / steps);
      win.webContents.sendInputEvent({ type: 'mouseMove', x: mx, y: my, button: 'left' });
      await sleep(18);
    }
    win.webContents.sendInputEvent({ type: 'mouseUp', x: x1, y: y1, button: 'left', clickCount: 1 });
    await sleep(220);
  };

  // 1. Shape Tool (U) -> #1473e6 -> Yuvarlak -> Hero Blue Card
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="Vektör Şekil (U)"]')?.click();
    document.querySelector('button[title="#1473e6"]')?.click();
  `);
  await sleep(180);
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Yuvarlak')?.click();
  `);
  await sleep(150);
  await drag(cx(0.12), cy(0.20), cx(0.56), cy(0.78));

  // 2. Shape Ellipse in #f59e0b
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="#f59e0b"]')?.click();
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Elips')?.click();
  `);
  await sleep(150);
  await drag(cx(0.62), cy(0.16), cx(0.84), cy(0.56));

  // 3. Add Raster Layer + Brush (B) stroke
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="Yeni Katman (Ctrl+Shift+N)"]')?.click();
  `);
  await sleep(180);
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="Fırça (B)"]')?.click();
    document.querySelector('button[title="#ec4899"]')?.click();
  `);
  await sleep(180);
  await drag(cx(0.50), cy(0.76), cx(0.86), cy(0.64), 20);

  // 4. Add crisp white Text Layer ("AFİŞ STÜDYO")
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="Metin (T)"]')?.click();
    document.querySelector('button[title="#ffffff"]')?.click();
  `);
  await sleep(180);
  win.webContents.sendInputEvent({ type: 'mouseDown', x: cx(0.16), y: cy(0.46), button: 'left', clickCount: 1 });
  win.webContents.sendInputEvent({ type: 'mouseUp', x: cx(0.16), y: cy(0.46), button: 'left', clickCount: 1 });
  await sleep(320);
  await win.webContents.executeJavaScript(`document.querySelector('textarea')?.focus();`);
  await sleep(80);
  await win.webContents.insertText('AFİŞ STÜDYO');
  await sleep(180);
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Ekle')?.click();
  `);
  await sleep(350);

  // Move mouse cleanly and capture Screenshot 1 (Finished Overview)
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="Fırça (B)"]')?.click();
  `);
  await saveShot(win, path.join(outDir, '01-ana-calisma-alani.png'));

  // Switch to Move Tool for Shot 2
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="Taşı / Dönüştür (V)"]')?.click();
  `);
  await sleep(220);

  // Screenshot 2: Özellikler tab + Serbest Dönüşüm (Ctrl+T) box visible around Text layer
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Özellikler')?.click();
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Serbest Dönüşüm'))?.click();
  `);
  await saveShot(win, path.join(outDir, '02-katman-ve-serbest-donusum.png'));

  // Exit Free Transform, switch to Renk & Histogram
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Tamam'))?.click();
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Renk'))?.click();
  `);
  await sleep(180);

  // Screenshot 3: Marquee Rect Selection + Brush Tool Options Bar
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="Dikdörtgen Seçim (M)"]')?.click();
  `);
  await sleep(150);
  await drag(cx(0.58), cy(0.11), cx(0.88), cy(0.61));
  await win.webContents.executeJavaScript(`
    document.querySelector('button[title="Fırça (B)"]')?.click();
  `);
  await sleep(150);
  win.webContents.sendInputEvent({ type: 'mouseMove', x: cx(0.73), y: cy(0.36) });
  await saveShot(win, path.join(outDir, '03-secim-ve-firca-araclari.png'));

  // Screenshot 4: Clear selection, click Katman 4 raster layer, open Görüntü -> Parlaklık / Kontrast modal
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Seçimi Kaldır'))?.click();
    const layers = Array.from(document.querySelectorAll('div'));
    const katman4 = layers.find(d => d.textContent?.trim() === 'Katman 4' && d.className.includes('cursor-pointer'));
    katman4?.click();
  `);
  await sleep(220);
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Görüntü')?.click();
  `);
  await sleep(220);
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Parlaklık / Kontrast'))?.click();
  `);
  await saveShot(win, path.join(outDir, '04-filtre-ve-renk-ayarlari.png'));

  // Screenshot 5: Close filter modal cleanly, open Dışa Aktar modal
  await win.webContents.executeJavaScript(`
    const cancelBtns = Array.from(document.querySelectorAll('button')).filter(b => b.textContent?.trim() === 'İptal');
    cancelBtns[cancelBtns.length - 1]?.click();
  `);
  await sleep(250);
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Dışa Aktar')?.click();
  `);
  await saveShot(win, path.join(outDir, '05-disa-aktar-penceresi.png'));

  win.destroy();
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {}
  app.exit(0);
});
