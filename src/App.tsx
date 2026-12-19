import React, { useEffect } from 'react';
import { TopMenuBar } from './components/TopMenuBar';
import { ToolPalette } from './components/ToolPalette';
import { CanvasStage } from './components/CanvasStage';
import { RightPanels } from './components/RightPanels';
import { Modals } from './components/Modals';
import { useEditorStore } from './store/editorStore';
import { getLayerCanvas } from './utils/canvasOps';
import { openImageOrProjectUniversal, saveProjectUniversal } from './utils/platformBridge';

export const App: React.FC = () => {
  const s = useEditorStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      const st = useEditorStore.getState();

      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 'z' && !e.shiftKey) {
          e.preventDefault();
          void st.undo();
        } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
          e.preventDefault();
          void st.redo();
        } else if (k === 'n' && e.shiftKey) {
          e.preventDefault();
          st.addRasterLayer();
        } else if (k === 'n') {
          e.preventDefault();
          st.setNewDocModalOpen(true);
        } else if (k === 'o') {
          e.preventDefault();
          void (async () => {
            const res = await openImageOrProjectUniversal();
            if (!res) return;
            if (res.kind === 'project') {
              await st.loadSavedProject(res.content);
              st.showToast('Proje açıldı.');
            } else {
              await st.openImageAsDocument(res.name, res.dataUrl);
              st.showToast(`Açıldı: ${res.name}`);
            }
          })();
        } else if (k === 's') {
          e.preventDefault();
          void (async () => {
            const payload = JSON.stringify({
              version: 1,
              docName: st.docName,
              width: st.width,
              height: st.height,
              layers: st.layers,
            });
            const out = await saveProjectUniversal(payload, st.docName || 'tasarim');
            if (out) st.showToast('Proje (.ved) kaydedildi.');
          })();
        } else if (k === 'j') {
          e.preventDefault();
          st.duplicateActiveLayer();
        } else if (k === 'e' && e.shiftKey) {
          e.preventDefault();
          st.setExportModalOpen(true);
        } else if (k === 'e' && st.activeLayerId) {
          e.preventDefault();
          st.mergeDown(st.activeLayerId);
        } else if (k === 't') {
          e.preventDefault();
          st.setActiveTool('move');
          st.setFreeTransformMode(!st.freeTransformMode);
        } else if (k === 'd') {
          e.preventDefault();
          st.setSelection(null);
        } else if (k === 'a') {
          e.preventDefault();
          st.setSelection({ kind: 'rect', x: 0, y: 0, w: st.width, h: st.height });
        } else if (k === '=' || k === '+') {
          e.preventDefault();
          st.setZoom(st.zoom * 1.2);
        } else if (k === '-') {
          e.preventDefault();
          st.setZoom(st.zoom * 0.8);
        } else if (k === '0') {
          e.preventDefault();
          st.setZoom(Math.min(0.9, 760 / Math.max(st.width, st.height)));
          st.setPan(0, 0);
        } else if (k === '1') {
          e.preventDefault();
          st.setZoom(1);
          st.setPan(0, 0);
        }
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'v': st.setActiveTool('move'); break;
        case 'm': st.setActiveTool('marqueeRect'); break;
        case 'l': st.setActiveTool('lasso'); break;
        case 'w': st.setActiveTool('wand'); break;
        case 'c': st.setActiveTool('crop'); break;
        case 'i': st.setActiveTool('eyedropper'); break;
        case 'b': st.setActiveTool('brush'); break;
        case 'p': st.setActiveTool('pencil'); break;
        case 'e': st.setActiveTool('eraser'); break;
        case 'g': st.setActiveTool('bucket'); break;
        case 'u': st.setActiveTool('shape'); break;
        case 't': st.setActiveTool('text'); break;
        case 'h': st.setActiveTool('hand'); break;
        case 'z': st.setActiveTool('zoom'); break;
        case 'x': st.swapColors(); break;
        case 'd': st.resetColors(); break;
        case '[': st.setToolOption({ brushSize: Math.max(1, st.brushSize - 4) }); break;
        case ']': st.setToolOption({ brushSize: Math.min(160, st.brushSize + 4) }); break;
        case 'delete':
        case 'backspace':
          if (st.selection && st.activeLayerId) {
            const layer = st.layers.find((l) => l.id === st.activeLayerId);
            if (layer && layer.kind === 'raster' && !layer.locked) {
              const ctx = getLayerCanvas(layer.id, layer.width, layer.height).getContext('2d');
              if (ctx && st.selection.kind === 'rect') {
                ctx.clearRect(
                  st.selection.x - layer.x,
                  st.selection.y - layer.y,
                  st.selection.w,
                  st.selection.h
                );
                st.commitHistory('Seçimi Sil');
              }
            }
          }
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDropFile = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        await s.openImageAsDocument(file.name, reader.result);
        s.showToast(`Açıldı: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="w-screen h-screen bg-[#262626] text-[#e5e5e5] flex flex-col overflow-hidden"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDropFile}
    >
      <TopMenuBar />
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <ToolPalette />
        <CanvasStage />
        <RightPanels />
      </div>
      <Modals />

      {s.toast && (
        <div className="fixed bottom-9 right-80 z-50 px-3 py-1.5 rounded bg-[#2b2b2b] border border-[#1473e6] text-xs text-white shadow-xl">
          {s.toast}
        </div>
      )}
    </div>
  );
};

export default App;
