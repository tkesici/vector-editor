import { create } from 'zustand';
import {
  BlendMode,
  HistoryEntry,
  Language,
  Layer,
  SelectionRegion,
  ShapeKind,
  ToolId,
} from '../types/editor';
import {
  cloneLayerCanvas,
  deleteLayerCanvas,
  getLayerCanvas,
  renderSingleLayerToContext,
  setLayerCanvasFromDataUrl,
} from '../utils/canvasOps';

function uid(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function createInitialBackgroundLayer(width: number, height: number, bg: 'white' | 'black' | 'transparent'): Layer {
  const id = uid('layer');
  const canvas = getLayerCanvas(id, width, height);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    if (bg === 'white') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    } else if (bg === 'black') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
    }
  }
  return {
    id,
    name: 'Arka Plan',
    kind: 'raster',
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    x: 0,
    y: 0,
    width,
    height,
    rotation: 0,
    rasterDataUrl: canvas.toDataURL('image/png'),
  };
}

export interface VectorEditorState {
  language: Language;
  docName: string;
  width: number;
  height: number;
  zoom: number;
  panX: number;
  panY: number;
  showGrid: boolean;

  activeTool: ToolId;
  freeTransformMode: boolean;
  fgColor: string;
  bgColor: string;
  brushSize: number;
  brushHardness: number; // 0..100
  brushOpacity: number;  // 0..100
  bucketTolerance: number;
  shapeKind: ShapeKind;
  shapeFillEnabled: boolean;
  shapeStrokeEnabled: boolean;
  shapeStrokeWidth: number;
  shapeCornerRadius: number;
  fontFamily: string;
  fontSize: number;
  fontBold: boolean;
  fontItalic: boolean;

  layers: Layer[];
  activeLayerId: string | null;
  selection: SelectionRegion | null;

  history: HistoryEntry[];
  historyIndex: number;

  newDocModalOpen: boolean;
  exportModalOpen: boolean;
  shortcutsModalOpen: boolean;
  filterModal: null | 'brightnessContrast' | 'hueSat' | 'blur' | 'pixelate';
  clipboardLayer: Layer | null;
  toast: string | null;

  setLanguage: (lang: Language) => void;
  setDocName: (name: string) => void;
  setZoom: (z: number) => void;
  setPan: (x: number, y: number) => void;
  toggleGrid: () => void;
  setActiveTool: (tool: ToolId) => void;
  setFreeTransformMode: (on: boolean) => void;
  setFgColor: (c: string) => void;
  setBgColor: (c: string) => void;
  swapColors: () => void;
  resetColors: () => void;
  setToolOption: (patch: Partial<VectorEditorState>) => void;
  setSelection: (sel: SelectionRegion | null) => void;
  setNewDocModalOpen: (open: boolean) => void;
  setExportModalOpen: (open: boolean) => void;
  setShortcutsModalOpen: (open: boolean) => void;
  setFilterModal: (m: VectorEditorState['filterModal']) => void;
  showToast: (msg: string) => void;

  commitHistory: (label: string) => void;
  jumpHistory: (index: number) => Promise<void>;
  undo: () => Promise<void>;
  redo: () => Promise<void>;

  createNewDocument: (name: string, width: number, height: number, bg: 'white' | 'black' | 'transparent') => void;
  openImageAsDocument: (name: string, dataUrl: string) => Promise<void>;
  loadSavedProject: (rawJson: string) => Promise<void>;

  selectLayer: (id: string) => void;
  addRasterLayer: (name?: string) => void;
  addShapeLayer: (layer: Layer) => void;
  addTextLayer: (layer: Layer) => void;
  duplicateActiveLayer: () => void;
  copyActiveLayer: () => void;
  pasteCopiedLayer: () => void;
  rasterizeLayer: (id: string) => void;
  deleteLayer: (id: string) => void;
  moveLayerOrder: (id: string, dir: -1 | 1) => void;
  moveLayerExtreme: (id: string, toTop: boolean) => void;
  mergeDown: (id: string) => void;
  flattenAll: () => void;
  updateLayer: (id: string, patch: Partial<Layer>, historyLabel?: string) => void;
  fillSelectionOrLayer: (hexColor: string, label?: string) => void;
  clearSelectionOrActiveLayer: () => void;

  cropCanvas: (x: number, y: number, w: number, h: number) => void;
  resizeCanvas: (newW: number, newH: number) => void;
  rotateCanvas90: (cw: boolean) => void;
  flipCanvas: (axis: 'h' | 'v') => void;
}

const initialBg = createInitialBackgroundLayer(1280, 720, 'white');

export const useEditorStore = create<VectorEditorState>((set, get) => ({
  language: 'tr',
  docName: 'Adsız-1',
  width: 1280,
  height: 720,
  zoom: 0.75,
  panX: 0,
  panY: 0,
  showGrid: false,

  activeTool: 'brush',
  freeTransformMode: false,
  fgColor: '#111827',
  bgColor: '#ffffff',
  brushSize: 18,
  brushHardness: 85,
  brushOpacity: 100,
  bucketTolerance: 32,
  shapeKind: 'rect',
  shapeFillEnabled: true,
  shapeStrokeEnabled: true,
  shapeStrokeWidth: 3,
  shapeCornerRadius: 12,
  fontFamily: 'Segoe UI',
  fontSize: 56,
  fontBold: true,
  fontItalic: false,

  layers: [initialBg],
  activeLayerId: initialBg.id,
  selection: null,

  history: [
    {
      id: uid('hist'),
      label: 'Yeni Belge',
      width: 1280,
      height: 720,
      layers: JSON.parse(JSON.stringify([initialBg])),
      activeLayerId: initialBg.id,
    },
  ],
  historyIndex: 0,

  newDocModalOpen: false,
  exportModalOpen: false,
  shortcutsModalOpen: false,
  filterModal: null,
  clipboardLayer: null,
  toast: null,

  setLanguage: (language) => set({ language }),
  setDocName: (docName) => set({ docName }),
  setZoom: (z) => set({ zoom: Math.max(0.1, Math.min(8, z)) }),
  setPan: (panX, panY) => set({ panX, panY }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  setActiveTool: (activeTool) => set({ activeTool, freeTransformMode: false }),
  setFreeTransformMode: (freeTransformMode) => set({ freeTransformMode }),
  setFgColor: (fgColor) => set({ fgColor }),
  setBgColor: (bgColor) => set({ bgColor }),
  swapColors: () => set((s) => ({ fgColor: s.bgColor, bgColor: s.fgColor })),
  resetColors: () => set({ fgColor: '#000000', bgColor: '#ffffff' }),
  setToolOption: (patch) => set(patch),
  setSelection: (selection) => set({ selection }),
  setNewDocModalOpen: (newDocModalOpen) => set({ newDocModalOpen }),
  setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),
  setShortcutsModalOpen: (shortcutsModalOpen) => set({ shortcutsModalOpen }),
  setFilterModal: (filterModal) => set({ filterModal }),
  showToast: (msg) => {
    set({ toast: msg });
    setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 3000);
  },

  commitHistory: (label) => {
    const s = get();
    const layersCopy: Layer[] = s.layers.map((l) => {
      if (l.kind === 'raster') {
        const c = getLayerCanvas(l.id, l.width, l.height);
        return { ...JSON.parse(JSON.stringify(l)), rasterDataUrl: c.toDataURL('image/png') };
      }
      return JSON.parse(JSON.stringify(l));
    });
    const entry: HistoryEntry = {
      id: uid('hist'),
      label,
      width: s.width,
      height: s.height,
      layers: layersCopy,
      activeLayerId: s.activeLayerId,
    };
    const nextHist = [...s.history.slice(0, s.historyIndex + 1), entry].slice(-30);
    set({
      layers: layersCopy,
      history: nextHist,
      historyIndex: nextHist.length - 1,
    });
  },

  jumpHistory: async (index) => {
    const s = get();
    if (index < 0 || index >= s.history.length) return;
    const entry = s.history[index];
    const clonedLayers: Layer[] = JSON.parse(JSON.stringify(entry.layers));
    await Promise.all(
      clonedLayers.map((l) =>
        l.kind === 'raster' && l.rasterDataUrl
          ? setLayerCanvasFromDataUrl(l.id, l.rasterDataUrl, l.width, l.height)
          : Promise.resolve()
      )
    );
    set({
      width: entry.width,
      height: entry.height,
      layers: clonedLayers,
      activeLayerId: entry.activeLayerId,
      historyIndex: index,
      freeTransformMode: false,
    });
  },

  undo: async () => {
    const { historyIndex } = get();
    if (historyIndex > 0) await get().jumpHistory(historyIndex - 1);
  },

  redo: async () => {
    const { historyIndex, history } = get();
    if (historyIndex < history.length - 1) await get().jumpHistory(historyIndex + 1);
  },

  createNewDocument: (name, width, height, bg) => {
    for (const l of get().layers) deleteLayerCanvas(l.id);
    const layer = createInitialBackgroundLayer(width, height, bg);
    set({
      docName: name || 'Adsız',
      width,
      height,
      layers: [layer],
      activeLayerId: layer.id,
      selection: null,
      panX: 0,
      panY: 0,
      zoom: Math.min(0.85, 800 / Math.max(width, height)),
      history: [
        {
          id: uid('hist'),
          label: 'Yeni Belge',
          width,
          height,
          layers: JSON.parse(JSON.stringify([layer])),
          activeLayerId: layer.id,
        },
      ],
      historyIndex: 0,
    });
  },

  openImageAsDocument: async (name, dataUrl) => {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('Görsel okunamadı'));
      img.src = dataUrl;
    });

    for (const l of get().layers) deleteLayerCanvas(l.id);
    const w = img.naturalWidth || 1280;
    const h = img.naturalHeight || 720;
    const id = uid('layer');
    const c = getLayerCanvas(id, w, h);
    c.width = w;
    c.height = h;
    c.getContext('2d')?.drawImage(img, 0, 0);
    const layer: Layer = {
      id,
      name: name.replace(/\.[^.]+$/, '') || 'Katman 1',
      kind: 'raster',
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      x: 0,
      y: 0,
      width: w,
      height: h,
      rotation: 0,
      rasterDataUrl: c.toDataURL('image/png'),
    };
    set({
      docName: name.replace(/\.[^.]+$/, '') || 'Görsel',
      width: w,
      height: h,
      layers: [layer],
      activeLayerId: layer.id,
      selection: null,
      panX: 0,
      panY: 0,
      zoom: Math.min(0.9, 780 / Math.max(w, h)),
      history: [
        {
          id: uid('hist'),
          label: 'Görsel Açıldı',
          width: w,
          height: h,
          layers: JSON.parse(JSON.stringify([layer])),
          activeLayerId: layer.id,
        },
      ],
      historyIndex: 0,
    });
  },

  loadSavedProject: async (rawJson) => {
    const parsed = JSON.parse(rawJson);
    for (const l of get().layers) deleteLayerCanvas(l.id);
    const layers: Layer[] = parsed.layers || [];
    await Promise.all(
      layers.map((l) =>
        l.kind === 'raster' && l.rasterDataUrl
          ? setLayerCanvasFromDataUrl(l.id, l.rasterDataUrl, l.width, l.height)
          : Promise.resolve()
      )
    );
    set({
      docName: parsed.docName || 'Proje',
      width: parsed.width || 1280,
      height: parsed.height || 720,
      layers,
      activeLayerId: layers[0]?.id || null,
      selection: null,
      history: [
        {
          id: uid('hist'),
          label: 'Proje Açıldı',
          width: parsed.width || 1280,
          height: parsed.height || 720,
          layers: JSON.parse(JSON.stringify(layers)),
          activeLayerId: layers[0]?.id || null,
        },
      ],
      historyIndex: 0,
    });
  },

  selectLayer: (activeLayerId) => set({ activeLayerId }),

  addRasterLayer: (name) => {
    const { width, height, layers } = get();
    const id = uid('layer');
    const c = getLayerCanvas(id, width, height);
    c.getContext('2d')?.clearRect(0, 0, width, height);
    const newLayer: Layer = {
      id,
      name: name || `Katman ${layers.length + 1}`,
      kind: 'raster',
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      x: 0,
      y: 0,
      width,
      height,
      rotation: 0,
      rasterDataUrl: c.toDataURL('image/png'),
    };
    set((s) => ({ layers: [newLayer, ...s.layers], activeLayerId: id }));
    get().commitHistory('Yeni Katman');
  },

  addShapeLayer: (layer) => {
    set((s) => ({ layers: [layer, ...s.layers], activeLayerId: layer.id }));
    get().commitHistory('Şekil Eklendi');
  },

  addTextLayer: (layer) => {
    set((s) => ({ layers: [layer, ...s.layers], activeLayerId: layer.id }));
    get().commitHistory('Metin Eklendi');
  },

  duplicateActiveLayer: () => {
    const { activeLayerId, layers, width, height } = get();
    const src = layers.find((l) => l.id === activeLayerId);
    if (!src) return;
    const newId = uid('layer');
    const clone: Layer = JSON.parse(JSON.stringify(src));
    clone.id = newId;
    clone.name = `${src.name} Kopya`;
    clone.x += 16;
    clone.y += 16;
    if (src.kind === 'raster') {
      clone.rasterDataUrl = cloneLayerCanvas(src.id, newId, width, height);
    }
    const idx = layers.findIndex((l) => l.id === activeLayerId);
    const next = [...layers];
    next.splice(idx, 0, clone);
    set({ layers: next, activeLayerId: newId });
    get().commitHistory('Katman Çoğalt');
  },

  copyActiveLayer: () => {
    const { activeLayerId, layers, width, height } = get();
    const src = layers.find((l) => l.id === activeLayerId);
    if (!src) return;
    const snapshot: Layer = JSON.parse(JSON.stringify(src));
    if (src.kind === 'raster') {
      snapshot.rasterDataUrl = getLayerCanvas(src.id, width, height).toDataURL('image/png');
    }
    set({ clipboardLayer: snapshot });
    get().showToast(`Katman kopyalandı: ${src.name}`);
  },

  pasteCopiedLayer: () => {
    const { clipboardLayer, layers, activeLayerId, width, height } = get();
    if (!clipboardLayer) return;
    const newId = uid('layer');
    const clone: Layer = JSON.parse(JSON.stringify(clipboardLayer));
    clone.id = newId;
    clone.name = `${clipboardLayer.name} Yapıştır`;
    clone.x += 16;
    clone.y += 16;
    const finalize = () => {
      const idx = Math.max(0, layers.findIndex((l) => l.id === activeLayerId));
      const next = [...layers];
      next.splice(idx, 0, clone);
      set({ layers: next, activeLayerId: newId });
      get().commitHistory('Katman Yapıştır');
    };
    if (clone.kind === 'raster' && clone.rasterDataUrl) {
      void setLayerCanvasFromDataUrl(newId, clone.rasterDataUrl, width, height).then(finalize);
    } else {
      finalize();
    }
  },

  rasterizeLayer: (id) => {
    const { layers, width, height } = get();
    const idx = layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const src = layers[idx];
    if (src.kind === 'raster') return;
    const newId = uid('layer');
    const outCanvas = getLayerCanvas(newId, width, height);
    const ctx = outCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      renderSingleLayerToContext(ctx, { ...src, opacity: 1, blendMode: 'source-over', visible: true });
    }
    const rasterized: Layer = {
      id: newId,
      name: src.name,
      kind: 'raster',
      visible: src.visible,
      locked: src.locked,
      opacity: src.opacity,
      blendMode: src.blendMode,
      x: 0,
      y: 0,
      width,
      height,
      rotation: 0,
      rasterDataUrl: outCanvas.toDataURL('image/png'),
    };
    const next = [...layers];
    next[idx] = rasterized;
    set({ layers: next, activeLayerId: newId });
    get().commitHistory('Katmanı Rasterleştir');
  },

  deleteLayer: (id) => {
    const { layers, activeLayerId } = get();
    if (layers.length <= 1) return;
    deleteLayerCanvas(id);
    const remaining = layers.filter((l) => l.id !== id);
    set({
      layers: remaining,
      activeLayerId: activeLayerId === id ? remaining[0]?.id || null : activeLayerId,
    });
    get().commitHistory('Katman Sil');
  },

  moveLayerOrder: (id, dir) => {
    const { layers } = get();
    const idx = layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= layers.length) return;
    const next = [...layers];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    set({ layers: next });
    get().commitHistory('Katman Sırası');
  },

  moveLayerExtreme: (id, toTop) => {
    const { layers } = get();
    const idx = layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const next = [...layers];
    const [item] = next.splice(idx, 1);
    if (toTop) next.unshift(item);
    else next.push(item);
    set({ layers: next });
    get().commitHistory(toTop ? 'En Üste Getir' : 'En Alta Gönder');
  },

  mergeDown: (id) => {
    const { layers, width, height } = get();
    const idx = layers.findIndex((l) => l.id === id);
    if (idx < 0 || idx >= layers.length - 1) return;
    const top = layers[idx];
    const bottom = layers[idx + 1];

    const outId = uid('layer');
    const outCanvas = getLayerCanvas(outId, width, height);
    const ctx = outCanvas.getContext('2d')!;
    renderSingleLayerToContext(ctx, bottom);
    renderSingleLayerToContext(ctx, top);

    const merged: Layer = {
      id: outId,
      name: bottom.name,
      kind: 'raster',
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      x: 0,
      y: 0,
      width,
      height,
      rotation: 0,
      rasterDataUrl: outCanvas.toDataURL('image/png'),
    };
    deleteLayerCanvas(top.id);
    deleteLayerCanvas(bottom.id);

    const next = [...layers];
    next.splice(idx, 2, merged);
    set({ layers: next, activeLayerId: outId });
    get().commitHistory('Aşağı Birleştir');
  },

  flattenAll: () => {
    const { layers, width, height } = get();
    const outId = uid('layer');
    const outCanvas = getLayerCanvas(outId, width, height);
    const ctx = outCanvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    for (const l of [...layers].reverse()) {
      renderSingleLayerToContext(ctx, l);
      deleteLayerCanvas(l.id);
    }
    const flat: Layer = {
      id: outId,
      name: 'Arka Plan',
      kind: 'raster',
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      x: 0,
      y: 0,
      width,
      height,
      rotation: 0,
      rasterDataUrl: outCanvas.toDataURL('image/png'),
    };
    set({ layers: [flat], activeLayerId: outId });
    get().commitHistory('Tümünü Düzleştir');
  },

  updateLayer: (id, patch, historyLabel) => {
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
    if (historyLabel) get().commitHistory(historyLabel);
  },

  fillSelectionOrLayer: (hexColor, label = 'Doldur') => {
    const { activeLayerId, layers, selection } = get();
    const active = layers.find((l) => l.id === activeLayerId);
    if (!active || active.kind !== 'raster' || active.locked) {
      get().showToast('Doldurma için kilitsiz bir raster katmanı seçin.');
      return;
    }
    const c = getLayerCanvas(active.id, active.width, active.height);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.fillStyle = hexColor;
    if (selection) {
      if (selection.kind === 'rect') {
        ctx.fillRect(selection.x - active.x, selection.y - active.y, selection.w, selection.h);
      } else if (selection.kind === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(
          selection.x - active.x + selection.w / 2,
          selection.y - active.y + selection.h / 2,
          Math.abs(selection.w / 2),
          Math.abs(selection.h / 2),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      } else if (selection.kind === 'poly' && selection.points.length > 2) {
        ctx.beginPath();
        ctx.moveTo(selection.points[0].x - active.x, selection.points[0].y - active.y);
        for (let i = 1; i < selection.points.length; i++) {
          ctx.lineTo(selection.points[i].x - active.x, selection.points[i].y - active.y);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(0, 0, c.width, c.height);
      }
    } else {
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.restore();
    get().commitHistory(label);
  },

  clearSelectionOrActiveLayer: () => {
    const { selection, activeLayerId, layers, activeTool } = get();
    const layer = layers.find((l) => l.id === activeLayerId);
    if (!layer || layer.locked) return;
    if (selection) {
      if (layer.kind === 'raster') {
        const ctx = getLayerCanvas(layer.id, layer.width, layer.height).getContext('2d');
        if (ctx) {
          ctx.save();
          if (selection.kind === 'rect') {
            ctx.clearRect(selection.x - layer.x, selection.y - layer.y, selection.w, selection.h);
          } else {
            ctx.beginPath();
            if (selection.kind === 'ellipse') {
              ctx.ellipse(
                selection.x - layer.x + selection.w / 2,
                selection.y - layer.y + selection.h / 2,
                Math.abs(selection.w / 2),
                Math.abs(selection.h / 2),
                0,
                0,
                Math.PI * 2
              );
            } else if (selection.kind === 'poly' && selection.points.length > 2) {
              ctx.moveTo(selection.points[0].x - layer.x, selection.points[0].y - layer.y);
              for (let i = 1; i < selection.points.length; i++) {
                ctx.lineTo(selection.points[i].x - layer.x, selection.points[i].y - layer.y);
              }
              ctx.closePath();
            }
            ctx.clip();
            ctx.clearRect(0, 0, layer.width, layer.height);
          }
          ctx.restore();
          get().commitHistory('Seçimi Sil');
        }
      }
      return;
    }
    if (activeTool === 'move' && layers.length > 1) {
      get().deleteLayer(layer.id);
    }
  },

  cropCanvas: (cx, cy, cw, ch) => {
    const { layers } = get();
    const w = Math.max(16, Math.round(cw));
    const h = Math.max(16, Math.round(ch));
    const nextLayers: Layer[] = layers.map((l) => {
      if (l.kind === 'raster') {
        const src = getLayerCanvas(l.id, l.width, l.height);
        const tmp = document.createElement('canvas');
        tmp.width = w;
        tmp.height = h;
        const tctx = tmp.getContext('2d')!;
        tctx.drawImage(src, l.x - cx, l.y - cy, l.width, l.height);
        src.width = w;
        src.height = h;
        src.getContext('2d')?.drawImage(tmp, 0, 0);
        return { ...l, x: 0, y: 0, width: w, height: h, rasterDataUrl: src.toDataURL('image/png') };
      }
      return { ...l, x: l.x - cx, y: l.y - cy };
    });
    set({ width: w, height: h, layers: nextLayers, selection: null });
    get().commitHistory('Tuval Kırpıldı');
  },

  resizeCanvas: (newW, newH) => {
    const { width, height, layers } = get();
    const w = Math.max(16, Math.round(newW));
    const h = Math.max(16, Math.round(newH));
    const sx = w / width;
    const sy = h / height;
    const nextLayers: Layer[] = layers.map((l) => {
      if (l.kind === 'raster') {
        const src = getLayerCanvas(l.id, l.width, l.height);
        const tmp = document.createElement('canvas');
        tmp.width = Math.max(1, Math.round(l.width * sx));
        tmp.height = Math.max(1, Math.round(l.height * sy));
        tmp.getContext('2d')?.drawImage(src, 0, 0, tmp.width, tmp.height);
        src.width = tmp.width;
        src.height = tmp.height;
        src.getContext('2d')?.drawImage(tmp, 0, 0);
        return {
          ...l,
          x: Math.round(l.x * sx),
          y: Math.round(l.y * sy),
          width: tmp.width,
          height: tmp.height,
          rasterDataUrl: src.toDataURL('image/png'),
        };
      }
      return { ...l, x: Math.round(l.x * sx), y: Math.round(l.y * sy) };
    });
    set({ width: w, height: h, layers: nextLayers, selection: null });
    get().commitHistory('Boyut Değiştirildi');
  },

  rotateCanvas90: (cw) => {
    const { width, height, layers } = get();
    const newW = height;
    const newH = width;
    const nextLayers: Layer[] = layers.map((l) => {
      if (l.kind === 'raster') {
        const src = getLayerCanvas(l.id, l.width, l.height);
        const tmp = document.createElement('canvas');
        tmp.width = newW;
        tmp.height = newH;
        const ctx = tmp.getContext('2d')!;
        ctx.translate(newW / 2, newH / 2);
        ctx.rotate(cw ? Math.PI / 2 : -Math.PI / 2);
        ctx.drawImage(src, l.x - width / 2, l.y - height / 2, l.width, l.height);
        src.width = newW;
        src.height = newH;
        src.getContext('2d')?.drawImage(tmp, 0, 0);
        return { ...l, x: 0, y: 0, width: newW, height: newH, rasterDataUrl: src.toDataURL('image/png') };
      }
      return { ...l, rotation: (l.rotation + (cw ? 90 : -90)) % 360 };
    });
    set({ width: newW, height: newH, layers: nextLayers, selection: null });
    get().commitHistory(cw ? '90° Saat Yönü' : '90° Ters');
  },

  flipCanvas: (axis) => {
    const { width, height, layers } = get();
    const nextLayers: Layer[] = layers.map((l) => {
      if (l.kind === 'raster') {
        const src = getLayerCanvas(l.id, l.width, l.height);
        const tmp = document.createElement('canvas');
        tmp.width = width;
        tmp.height = height;
        const ctx = tmp.getContext('2d')!;
        ctx.translate(axis === 'h' ? width : 0, axis === 'v' ? height : 0);
        ctx.scale(axis === 'h' ? -1 : 1, axis === 'v' ? -1 : 1);
        ctx.drawImage(src, l.x, l.y, l.width, l.height);
        src.width = width;
        src.height = height;
        src.getContext('2d')?.drawImage(tmp, 0, 0);
        return { ...l, x: 0, y: 0, width, height, rasterDataUrl: src.toDataURL('image/png') };
      }
      return l;
    });
    set({ layers: nextLayers });
    get().commitHistory(axis === 'h' ? 'Yatay Çevir' : 'Dikey Çevir');
  },
}));
