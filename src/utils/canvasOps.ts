import { Layer } from '../types/editor';

const layerCanvasMap = new Map<string, HTMLCanvasElement>();

export function getLayerCanvas(layerId: string, width = 1280, height = 720): HTMLCanvasElement {
  let c = layerCanvasMap.get(layerId);
  if (!c) {
    c = document.createElement('canvas');
    c.width = Math.max(1, width);
    c.height = Math.max(1, height);
    layerCanvasMap.set(layerId, c);
  }
  return c;
}

export function setLayerCanvasFromDataUrl(
  layerId: string,
  dataUrl: string,
  width: number,
  height: number
): Promise<HTMLCanvasElement> {
  return new Promise((resolve) => {
    const c = getLayerCanvas(layerId, width, height);
    if (c.width !== width || c.height !== height) {
      c.width = width;
      c.height = height;
    }
    const ctx = c.getContext('2d');
    if (!ctx) {
      resolve(c);
      return;
    }
    ctx.clearRect(0, 0, c.width, c.height);
    if (!dataUrl) {
      resolve(c);
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
      resolve(c);
    };
    img.onerror = () => resolve(c);
    img.src = dataUrl;
  });
}

export function deleteLayerCanvas(layerId: string) {
  layerCanvasMap.delete(layerId);
}

export function cloneLayerCanvas(srcId: string, dstId: string, width: number, height: number): string {
  const src = getLayerCanvas(srcId, width, height);
  const dst = getLayerCanvas(dstId, src.width, src.height);
  dst.width = src.width;
  dst.height = src.height;
  const ctx = dst.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, dst.width, dst.height);
    ctx.drawImage(src, 0, 0);
  }
  return dst.toDataURL('image/png');
}

export function drawShapeToContext(ctx: CanvasRenderingContext2D, layer: Layer) {
  const s = layer.shapeData;
  if (!s) return;
  ctx.save();
  if (s.shapeKind === 'line') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s.width, s.height);
    if (s.strokeEnabled && s.strokeWidth > 0) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.strokeWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.beginPath();
  if (s.shapeKind === 'ellipse') {
    ctx.ellipse(s.width / 2, s.height / 2, Math.abs(s.width / 2), Math.abs(s.height / 2), 0, 0, Math.PI * 2);
  } else if (s.shapeKind === 'roundRect' && s.cornerRadius > 0) {
    const x = Math.min(0, s.width);
    const y = Math.min(0, s.height);
    const w = Math.abs(s.width);
    const h = Math.abs(s.height);
    const r = Math.min(s.cornerRadius, w / 2, h / 2);
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(0, 0, s.width, s.height);
  }

  if (s.fillEnabled) {
    ctx.fillStyle = s.fill;
    ctx.fill();
  }
  if (s.strokeEnabled && s.strokeWidth > 0) {
    ctx.strokeStyle = s.stroke;
    ctx.lineWidth = s.strokeWidth;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTextLayerToContext(ctx: CanvasRenderingContext2D, layer: Layer) {
  const td = layer.textData;
  if (!td || !td.text) return;
  ctx.save();
  ctx.font = `${td.italic ? 'italic ' : ''}${td.bold ? 'bold ' : ''}${td.fontSize}px "${td.fontFamily}", sans-serif`;
  ctx.fillStyle = td.color;
  ctx.textBaseline = 'top';
  ctx.textAlign = td.align;
  const lines = td.text.split('\n');
  const lineH = td.fontSize * 1.24;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 0, idx * lineH);
  });
  ctx.restore();
}

export function getLayerBounds(layer: Layer, ctx?: CanvasRenderingContext2D): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  if (layer.kind === 'shape' && layer.shapeData) {
    const w = layer.shapeData.width;
    const h = layer.shapeData.height;
    return {
      x: layer.x + Math.min(0, w),
      y: layer.y + Math.min(0, h),
      w: Math.max(4, Math.abs(w)),
      h: Math.max(4, Math.abs(h)),
    };
  }
  if (layer.kind === 'text' && layer.textData) {
    const td = layer.textData;
    const lines = (td.text || ' ').split('\n');
    let maxW = td.fontSize;
    if (ctx) {
      ctx.save();
      ctx.font = `${td.italic ? 'italic ' : ''}${td.bold ? 'bold ' : ''}${td.fontSize}px "${td.fontFamily}", sans-serif`;
      maxW = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 20);
      ctx.restore();
    } else {
      maxW = Math.max(40, td.text.length * td.fontSize * 0.55);
    }
    const h = Math.max(td.fontSize, lines.length * td.fontSize * 1.24);
    let ox = layer.x;
    if (td.align === 'center') ox -= maxW / 2;
    if (td.align === 'right') ox -= maxW;
    return { x: ox, y: layer.y, w: maxW, h };
  }
  return { x: layer.x, y: layer.y, w: layer.width, h: layer.height };
}

export function renderSingleLayerToContext(
  ctx: CanvasRenderingContext2D,
  layer: Layer
) {
  if (!layer.visible || layer.opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  ctx.globalCompositeOperation = layer.blendMode || 'source-over';

  const bounds = getLayerBounds(layer, ctx);
  const cx = bounds.x + bounds.w / 2;
  const cy = bounds.y + bounds.h / 2;

  if (layer.rotation) {
    ctx.translate(cx, cy);
    ctx.rotate((layer.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  if (layer.kind === 'raster') {
    const c = layerCanvasMap.get(layer.id);
    if (c) {
      ctx.drawImage(c, layer.x, layer.y, layer.width, layer.height);
    }
  } else if (layer.kind === 'shape') {
    ctx.translate(layer.x, layer.y);
    drawShapeToContext(ctx, layer);
  } else if (layer.kind === 'text') {
    ctx.translate(layer.x, layer.y);
    drawTextLayerToContext(ctx, layer);
  }

  ctx.restore();
}

export function renderDocumentComposite(
  docWidth: number,
  docHeight: number,
  layers: Layer[]
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = docWidth;
  out.height = docHeight;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  // Photoshop order: index 0 is top layer, last index is bottom background
  const ordered = [...layers].reverse();
  for (const layer of ordered) {
    renderSingleLayerToContext(ctx, layer);
  }
  return out;
}

export function exportDocumentToSvg(
  docWidth: number,
  docHeight: number,
  layers: Layer[]
): string {
  const ordered = [...layers].reverse().filter((l) => l.visible);
  const parts: string[] = [];

  for (const l of ordered) {
    const opacityAttr = l.opacity < 1 ? ` opacity="${l.opacity.toFixed(2)}"` : '';
    const transformAttr = l.rotation
      ? ` transform="rotate(${l.rotation} ${l.x + l.width / 2} ${l.y + l.height / 2})"`
      : '';

    if (l.kind === 'raster') {
      const c = layerCanvasMap.get(l.id);
      const href = c ? c.toDataURL('image/png') : l.rasterDataUrl;
      if (href) {
        parts.push(
          `  <image x="${l.x}" y="${l.y}" width="${l.width}" height="${l.height}" href="${href}"${opacityAttr}${transformAttr}/>`
        );
      }
    } else if (l.kind === 'shape' && l.shapeData) {
      const s = l.shapeData;
      const fill = s.fillEnabled ? s.fill : 'none';
      const stroke = s.strokeEnabled && s.strokeWidth > 0 ? s.stroke : 'none';
      const sw = s.strokeEnabled ? s.strokeWidth : 0;
      if (s.shapeKind === 'ellipse') {
        parts.push(
          `  <ellipse cx="${l.x + s.width / 2}" cy="${l.y + s.height / 2}" rx="${Math.abs(s.width / 2)}" ry="${Math.abs(s.height / 2)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${opacityAttr}/>`
        );
      } else if (s.shapeKind === 'line') {
        parts.push(
          `  <line x1="${l.x}" y1="${l.y}" x2="${l.x + s.width}" y2="${l.y + s.height}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${opacityAttr}/>`
        );
      } else {
        const rx = s.shapeKind === 'roundRect' ? s.cornerRadius : 0;
        parts.push(
          `  <rect x="${l.x + Math.min(0, s.width)}" y="${l.y + Math.min(0, s.height)}" width="${Math.abs(s.width)}" height="${Math.abs(s.height)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${opacityAttr}/>`
        );
      }
    } else if (l.kind === 'text' && l.textData) {
      const td = l.textData;
      const escaped = td.text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      const anchor = td.align === 'center' ? 'middle' : td.align === 'right' ? 'end' : 'start';
      parts.push(
        `  <text x="${l.x}" y="${l.y + td.fontSize}" font-family="${td.fontFamily}" font-size="${td.fontSize}" font-weight="${td.bold ? 'bold' : 'normal'}" font-style="${td.italic ? 'italic' : 'normal'}" text-anchor="${anchor}" fill="${td.color}"${opacityAttr}>${escaped}</text>`
      );
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${docWidth}" height="${docHeight}" viewBox="0 0 ${docWidth} ${docHeight}">\n${parts.join('\n')}\n</svg>`;
}

function hexToRgba(hex: string): [number, number, number, number] {
  const c = hex.replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

export function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillHex: string,
  tolerance = 32
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const [fr, fg, fb, fa] = hexToRgba(fillHex);
  const startOff = (sy * w + sx) * 4;
  const sr = d[startOff], sg = d[startOff + 1], sb = d[startOff + 2], sa = d[startOff + 3];

  if (Math.abs(sr - fr) <= 2 && Math.abs(sg - fg) <= 2 && Math.abs(sb - fb) <= 2 && Math.abs(sa - fa) <= 2) {
    return;
  }

  const visited = new Uint8Array(w * h);
  const stack: number[] = [sx, sy];
  const tolSq = tolerance * tolerance * 4;

  const matches = (idx: number) => {
    const o = idx * 4;
    const dr = d[o] - sr;
    const dg = d[o + 1] - sg;
    const db = d[o + 2] - sb;
    const da = d[o + 3] - sa;
    return dr * dr + dg * dg + db * db + da * da <= tolSq;
  };

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    const p = y * w + x;
    if (visited[p] || !matches(p)) continue;
    visited[p] = 1;
    const o = p * 4;
    d[o] = fr;
    d[o + 1] = fg;
    d[o + 2] = fb;
    d[o + 3] = fa;

    if (x > 0) stack.push(x - 1, y);
    if (x < w - 1) stack.push(x + 1, y);
    if (y > 0) stack.push(x, y - 1);
    if (y < h - 1) stack.push(x, y + 1);
  }

  ctx.putImageData(imgData, 0, 0);
}

export function applyRasterAdjustment(
  layerId: string,
  width: number,
  height: number,
  kind: 'brightnessContrast' | 'hueSat' | 'blur' | 'grayscale' | 'sepia' | 'invert' | 'pixelate' | 'sharpen',
  val1 = 0,
  val2 = 0
): string {
  const c = getLayerCanvas(layerId, width, height);
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  if (kind === 'brightnessContrast' || kind === 'hueSat' || kind === 'blur' || kind === 'grayscale' || kind === 'sepia' || kind === 'invert') {
    const tmp = document.createElement('canvas');
    tmp.width = c.width;
    tmp.height = c.height;
    const tctx = tmp.getContext('2d')!;
    if (kind === 'brightnessContrast') {
      tctx.filter = `brightness(${100 + val1}%) contrast(${100 + val2}%)`;
    } else if (kind === 'hueSat') {
      tctx.filter = `hue-rotate(${val1}deg) saturate(${100 + val2}%)`;
    } else if (kind === 'blur') {
      tctx.filter = `blur(${Math.max(0, val1)}px)`;
    } else if (kind === 'grayscale') {
      tctx.filter = 'grayscale(100%)';
    } else if (kind === 'sepia') {
      tctx.filter = 'sepia(100%)';
    } else if (kind === 'invert') {
      tctx.filter = 'invert(100%)';
    }
    tctx.drawImage(c, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(tmp, 0, 0);
  } else if (kind === 'pixelate') {
    const size = Math.max(2, Math.round(val1 || 10));
    const sw = Math.max(1, Math.floor(c.width / size));
    const sh = Math.max(1, Math.floor(c.height / size));
    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    const tctx = tmp.getContext('2d')!;
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(c, 0, 0, sw, sh);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(tmp, 0, 0, c.width, c.height);
    ctx.restore();
  } else if (kind === 'sharpen') {
    const w = c.width, h = c.height;
    const src = ctx.getImageData(0, 0, w, h);
    const dst = ctx.createImageData(w, h);
    const s = src.data, d = dst.data;
    const k = [0, -1, 0, -1, 5, -1, 0, -1, 0];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        for (let ch = 0; ch < 3; ch++) {
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              sum += s[((y + ky) * w + (x + kx)) * 4 + ch] * k[(ky + 1) * 3 + (kx + 1)];
            }
          }
          d[(y * w + x) * 4 + ch] = Math.max(0, Math.min(255, sum));
        }
        d[(y * w + x) * 4 + 3] = s[(y * w + x) * 4 + 3];
      }
    }
    ctx.putImageData(dst, 0, 0);
  }

  return c.toDataURL('image/png');
}
