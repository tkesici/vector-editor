export type ExportFormat = 'png' | 'jpg' | 'webp' | 'bmp' | 'ico' | 'svg' | 'pdf';

export const isElectronEnv = (): boolean => Boolean(window.vectoreditor);

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function buildIcoBytesFromPngBytes(pngBytes: Uint8Array): Uint8Array {
  const out = new Uint8Array(22 + pngBytes.length);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, 1, true);
  out[6] = 0; // 256px
  out[7] = 0;
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, pngBytes.length, true);
  view.setUint32(18, 22, true);
  out.set(pngBytes, 22);
  return out;
}

export async function openImageOrProjectUniversal(): Promise<
  | { kind: 'project'; content: string; name?: string }
  | { kind: 'image'; name: string; dataUrl: string }
  | null
> {
  if (window.vectoreditor) {
    return window.vectoreditor.openImageOrProject();
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.png,.jpg,.jpeg,.webp,.gif,.bmp,.svg,.ico,.avif,.ved,image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      if (file.name.toLowerCase().endsWith('.ved')) {
        reader.onload = () => {
          resolve({ kind: 'project', content: String(reader.result || ''), name: file.name });
        };
        reader.readAsText(file);
      } else {
        reader.onload = () => {
          resolve({ kind: 'image', name: file.name, dataUrl: String(reader.result || '') });
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  });
}

export async function saveProjectUniversal(jsonText: string, defaultName: string): Promise<string | null> {
  if (window.vectoreditor) {
    return window.vectoreditor.saveProject(jsonText, defaultName);
  }
  const safe = (defaultName || 'tasarim').replace(/[<>:"/\\|?*]+/g, '_');
  downloadBlob(new Blob([jsonText], { type: 'application/json' }), `${safe}.ved`);
  return `${safe}.ved`;
}

export async function exportImageUniversal(payload: {
  format: ExportFormat;
  defaultName: string;
  dataUrl?: string;
  svgText?: string;
}): Promise<string | null> {
  if (window.vectoreditor) {
    return window.vectoreditor.exportImage(payload);
  }

  const safe = (payload.defaultName || 'tasarim').replace(/[<>:"/\\|?*]+/g, '_');

  if (payload.format === 'svg' && payload.svgText) {
    downloadBlob(new Blob([payload.svgText], { type: 'image/svg+xml' }), `${safe}.svg`);
    return `${safe}.svg`;
  }

  if (payload.format === 'pdf' && payload.dataUrl) {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      win.document.write(
        `<!doctype html><html><head><title>${safe}</title></head><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#fff;"><img src="${payload.dataUrl}" style="max-width:100%;max-height:100vh;object-fit:contain;" onload="window.print()"/></body></html>`
      );
      win.document.close();
      return `${safe}.pdf`;
    }
    return null;
  }

  if (!payload.dataUrl) return null;
  const resp = await fetch(payload.dataUrl);
  const blob = await resp.blob();

  if (payload.format === 'ico') {
    const arr = new Uint8Array(await blob.arrayBuffer());
    const icoBytes = buildIcoBytesFromPngBytes(arr);
    downloadBlob(new Blob([icoBytes as unknown as BlobPart], { type: 'image/x-icon' }), `${safe}.ico`);
    return `${safe}.ico`;
  }

  downloadBlob(blob, `${safe}.${payload.format}`);
  return `${safe}.${payload.format}`;
}
