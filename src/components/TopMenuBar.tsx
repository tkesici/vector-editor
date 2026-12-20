import React, { useEffect, useState } from 'react';
import {
  Check,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import { applyRasterAdjustment, exportDocumentToSvg, renderDocumentComposite } from '../utils/canvasOps';
import {
  exportImageUniversal,
  isElectronEnv,
  openImageOrProjectUniversal,
  saveProjectUniversal,
} from '../utils/platformBridge';
import { ShapeKind } from '../types/editor';

export const TopMenuBar: React.FC = () => {
  const s = useEditorStore();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [isMax, setIsMax] = useState(true);
  const inElectron = isElectronEnv();
  const isMac = window.vectoreditor?.platform === 'darwin';

  useEffect(() => {
    window.vectoreditor?.isMaximized().then(setIsMax).catch(() => {});
    return window.vectoreditor?.onMaximizedChanged(setIsMax);
  }, []);

  useEffect(() => {
    const close = () => setOpenMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const activeLayer = s.layers.find((l) => l.id === s.activeLayerId) || null;

  const handleOpen = async () => {
    const res = await openImageOrProjectUniversal();
    if (!res) return;
    if (res.kind === 'project') {
      await s.loadSavedProject(res.content);
      s.showToast('Proje açıldı.');
    } else {
      await s.openImageAsDocument(res.name, res.dataUrl);
      s.showToast(`Açıldı: ${res.name}`);
    }
  };

  const handleSaveProject = async () => {
    const payload = JSON.stringify({
      version: 1,
      docName: s.docName,
      width: s.width,
      height: s.height,
      layers: s.layers,
    });
    const out = await saveProjectUniversal(payload, s.docName || 'tasarim');
    if (out) s.showToast('Proje (.ved) kaydedildi.');
  };

  const handleQuickFilter = (kind: 'grayscale' | 'sepia' | 'invert' | 'sharpen', label: string) => {
    if (!activeLayer || activeLayer.kind !== 'raster') {
      s.showToast('Bu işlem için bir raster (piksel) katmanı seçin.');
      return;
    }
    const url = applyRasterAdjustment(activeLayer.id, activeLayer.width, activeLayer.height, kind);
    s.updateLayer(activeLayer.id, { rasterDataUrl: url }, label);
  };

  const handleQuickExportPng = async () => {
    const comp = renderDocumentComposite(s.width, s.height, s.layers);
    const out = await exportImageUniversal({
      format: 'png',
      defaultName: s.docName || 'export',
      dataUrl: comp.toDataURL('image/png'),
    });
    if (out) s.showToast('PNG dışa aktarıldı.');
  };

  const handleQuickExportSvg = async () => {
    const svgText = exportDocumentToSvg(s.width, s.height, s.layers);
    const out = await exportImageUniversal({
      format: 'svg',
      defaultName: s.docName || 'export',
      svgText,
    });
    if (out) s.showToast('SVG dışa aktarıldı.');
  };

  const menus: {
    id: string;
    label: string;
    items: ({ label: string; shortcut?: string; action: () => void } | 'sep')[];
  }[] = [
    {
      id: 'file',
      label: s.language === 'tr' ? 'Dosya' : 'File',
      items: [
        { label: s.language === 'tr' ? 'Yeni Tuval...' : 'New...', shortcut: 'Ctrl+N', action: () => s.setNewDocModalOpen(true) },
        { label: s.language === 'tr' ? 'Aç (Görsel / .ved)...' : 'Open...', shortcut: 'Ctrl+O', action: () => void handleOpen() },
        { label: s.language === 'tr' ? 'Projeyi Kaydet (.ved)...' : 'Save Project...', shortcut: 'Ctrl+S', action: () => void handleSaveProject() },
        'sep',
        { label: s.language === 'tr' ? 'Hızlı PNG Kaydet' : 'Quick Export PNG', action: () => void handleQuickExportPng() },
        { label: s.language === 'tr' ? 'Hızlı SVG Kaydet' : 'Quick Export SVG', action: () => void handleQuickExportSvg() },
        { label: s.language === 'tr' ? 'Dışa Aktar...' : 'Export As...', shortcut: 'Ctrl+Shift+E', action: () => s.setExportModalOpen(true) },
      ],
    },
    {
      id: 'edit',
      label: s.language === 'tr' ? 'Düzenle' : 'Edit',
      items: [
        { label: s.language === 'tr' ? 'Geri Al' : 'Undo', shortcut: 'Ctrl+Z', action: () => void s.undo() },
        { label: s.language === 'tr' ? 'Yinele' : 'Redo', shortcut: 'Ctrl+Shift+Z', action: () => void s.redo() },
        'sep',
        { label: s.language === 'tr' ? 'Ön Planla Doldur' : 'Fill Foreground', shortcut: 'Alt+⌫', action: () => s.fillSelectionOrLayer(s.fgColor, 'Ön Planla Doldur') },
        { label: s.language === 'tr' ? 'Arka Planla Doldur' : 'Fill Background', shortcut: 'Ctrl+⌫', action: () => s.fillSelectionOrLayer(s.bgColor, 'Arka Planla Doldur') },
        'sep',
        {
          label: s.language === 'tr' ? 'Serbest Dönüşüm' : 'Free Transform',
          shortcut: 'Ctrl+T',
          action: () => {
            s.setActiveTool('move');
            s.setFreeTransformMode(!s.freeTransformMode);
          },
        },
        { label: s.language === 'tr' ? 'Seçimi Temizle' : 'Deselect', shortcut: 'Ctrl+D', action: () => s.setSelection(null) },
        {
          label: s.language === 'tr' ? 'Tümünü Seç' : 'Select All',
          shortcut: 'Ctrl+A',
          action: () => s.setSelection({ kind: 'rect', x: 0, y: 0, w: s.width, h: s.height }),
        },
      ],
    },
    {
      id: 'image',
      label: s.language === 'tr' ? 'Görüntü' : 'Image',
      items: [
        { label: s.language === 'tr' ? 'Parlaklık / Kontrast...' : 'Brightness / Contrast...', action: () => s.setFilterModal('brightnessContrast') },
        { label: s.language === 'tr' ? 'Ton / Doygunluk...' : 'Hue / Saturation...', action: () => s.setFilterModal('hueSat') },
        { label: s.language === 'tr' ? 'Siyah & Beyaz' : 'Grayscale', action: () => handleQuickFilter('grayscale', 'Siyah-Beyaz') },
        { label: s.language === 'tr' ? 'Ters Çevir (Invert)' : 'Invert', action: () => handleQuickFilter('invert', 'Invert') },
        { label: s.language === 'tr' ? 'Sepya' : 'Sepia', action: () => handleQuickFilter('sepia', 'Sepya') },
        'sep',
        { label: s.language === 'tr' ? '90° Saat Yönünde Döndür' : 'Rotate 90° CW', action: () => s.rotateCanvas90(true) },
        { label: s.language === 'tr' ? '90° Saat Yönü Tersine' : 'Rotate 90° CCW', action: () => s.rotateCanvas90(false) },
        { label: s.language === 'tr' ? 'Tuvali Yatay Çevir' : 'Flip Horizontal', action: () => s.flipCanvas('h') },
        { label: s.language === 'tr' ? 'Tuvali Dikey Çevir' : 'Flip Vertical', action: () => s.flipCanvas('v') },
      ],
    },
    {
      id: 'layer',
      label: s.language === 'tr' ? 'Katman' : 'Layer',
      items: [
        { label: s.language === 'tr' ? 'Yeni Boş Katman' : 'New Layer', shortcut: 'Ctrl+Shift+N', action: () => s.addRasterLayer() },
        { label: s.language === 'tr' ? 'Katmanı Çoğalt' : 'Duplicate Layer', shortcut: 'Ctrl+J', action: () => s.duplicateActiveLayer() },
        {
          label: s.language === 'tr' ? 'Katmanı Rasterleştir' : 'Rasterize Layer',
          action: () => s.activeLayerId && s.rasterizeLayer(s.activeLayerId),
        },
        {
          label: s.language === 'tr' ? 'Üste Getir / Alta Gönder' : 'Bring Forward',
          shortcut: 'Ctrl+] / [',
          action: () => s.activeLayerId && s.moveLayerOrder(s.activeLayerId, -1),
        },
        {
          label: s.language === 'tr' ? 'Aşağı Birleştir' : 'Merge Down',
          shortcut: 'Ctrl+E',
          action: () => s.activeLayerId && s.mergeDown(s.activeLayerId),
        },
        { label: s.language === 'tr' ? 'Tümünü Düzleştir' : 'Flatten Image', action: () => s.flattenAll() },
        'sep',
        {
          label: s.language === 'tr' ? 'Aktif Katmanı Sil' : 'Delete Layer',
          action: () => s.activeLayerId && s.deleteLayer(s.activeLayerId),
        },
      ],
    },
    {
      id: 'filter',
      label: s.language === 'tr' ? 'Filtre' : 'Filter',
      items: [
        { label: s.language === 'tr' ? 'Bulanıklık (Gaussian Blur)...' : 'Gaussian Blur...', action: () => s.setFilterModal('blur') },
        { label: s.language === 'tr' ? 'Keskinleştir (Sharpen)' : 'Sharpen', action: () => handleQuickFilter('sharpen', 'Keskinleştir') },
        { label: s.language === 'tr' ? 'Pikselleştir (Mosaic)...' : 'Pixelate...', action: () => s.setFilterModal('pixelate') },
      ],
    },
    {
      id: 'view',
      label: s.language === 'tr' ? 'Görünüm' : 'View',
      items: [
        { label: s.language === 'tr' ? 'Yakınlaştır' : 'Zoom In', shortcut: 'Ctrl++', action: () => s.setZoom(s.zoom * 1.25) },
        { label: s.language === 'tr' ? 'Uzaklaştır' : 'Zoom Out', shortcut: 'Ctrl+-', action: () => s.setZoom(s.zoom * 0.8) },
        { label: s.language === 'tr' ? '%100 Gerçek Boyut' : '100% Actual Size', shortcut: 'Ctrl+1', action: () => { s.setZoom(1); s.setPan(0, 0); } },
        {
          label: s.language === 'tr' ? 'Ekrana Sığdır' : 'Fit on Screen',
          shortcut: 'Ctrl+0',
          action: () => { s.setZoom(Math.min(0.9, 760 / Math.max(s.width, s.height))); s.setPan(0, 0); },
        },
        'sep',
        { label: s.language === 'tr' ? 'Izgarayı Göster / Gizle' : 'Toggle Grid', shortcut: "Ctrl+'", action: () => s.toggleGrid() },
        { label: s.language === 'tr' ? 'Klavye Kısayolları...' : 'Keyboard Shortcuts...', shortcut: '?', action: () => s.setShortcutsModalOpen(true) },
      ],
    },
  ];

  return (
    <div className="shrink-0 select-none">
      {/* Window Title & Classic Photoshop Menu Bar */}
      <div
        className={`h-8 bg-[#323232] border-b border-[#1c1c1c] flex items-center justify-between px-2.5 ${
          isMac ? 'pl-20' : ''
        }`}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div
          className="flex items-center gap-1"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <div className="flex items-center gap-2 pr-3 mr-1 border-r border-[#1c1c1c]">
            <img
              src="./favicon.png"
              alt="Vector Editor"
              className="w-5 h-5 object-contain shrink-0"
              draggable={false}
            />
            <span className="text-xs font-semibold text-[#f1f3f5]">Vector Editor</span>
          </div>

          {menus.map((m) => (
            <div key={m.id} className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu(openMenu === m.id ? null : m.id);
                }}
                className={`px-2 py-0.5 rounded-[2px] text-xs transition cursor-pointer ${
                  openMenu === m.id
                    ? 'bg-[#1473e6] text-white'
                    : 'text-[#dcdcdc] hover:bg-[#3e3e3e] hover:text-white'
                }`}
              >
                {m.label}
              </button>

              {openMenu === m.id && (
                <div
                  className="absolute left-0 top-full mt-0.5 w-60 bg-[#2c2c2c] border border-[#181818] rounded-[2px] shadow-2xl py-1 z-50"
                  onClick={(e) => e.stopPropagation()}
                >
                  {m.items.map((item, idx) =>
                    item === 'sep' ? (
                      <div key={idx} className="my-1 border-t border-[#3a3a3a]" />
                    ) : (
                      <button
                        key={item.label}
                        onClick={() => {
                          setOpenMenu(null);
                          item.action();
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs text-[#e5e5e5] hover:bg-[#1473e6] hover:text-white flex items-center justify-between cursor-pointer"
                      >
                        <span>{item.label}</span>
                        {item.shortcut && (
                          <span className="text-[10px] font-mono opacity-65">{item.shortcut}</span>
                        )}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <div
          className="flex items-center gap-2"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <span className="text-[11px] font-mono text-[#9ca3af] hidden md:inline">
            {s.docName} ({s.width}×{s.height} • {Math.round(s.zoom * 100)}%)
          </span>

          <button
            onClick={() => s.setLanguage(s.language === 'tr' ? 'en' : 'tr')}
            className="px-2 py-0.5 rounded bg-[#18191d] border border-[#34363e] text-[11px] text-[#d1d5db] hover:text-white cursor-pointer"
          >
            {s.language.toUpperCase()}
          </button>

          <button
            onClick={() => s.setExportModalOpen(true)}
            className="px-2.5 py-0.5 rounded-[2px] bg-[#1473e6] hover:bg-[#2281f2] text-white text-[11px] font-semibold cursor-pointer"
          >
            {s.language === 'tr' ? 'Dışa Aktar' : 'Export'}
          </button>

          {!inElectron && (
            <a
              href="https://github.com/tkesici/vector-editor/releases/latest"
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1 rounded bg-[#18191d] hover:bg-[#32343c] border border-[#34363e] text-[11px] text-[#d1d5db] cursor-pointer"
            >
              {s.language === 'tr' ? 'Masaüstü İndir' : 'Desktop App'}
            </a>
          )}

          {inElectron && !isMac && (
            <div className="flex items-center border-l border-[#34363e] pl-1.5 gap-0.5">
              <button
                onClick={() => window.vectoreditor?.minimizeWindow()}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#32343c] text-[#9ca3af] hover:text-white cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => window.vectoreditor?.maximizeWindow()}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#32343c] text-[#9ca3af] hover:text-white cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => window.vectoreditor?.closeWindow()}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#ef4444] text-[#9ca3af] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Classic Photoshop Tool Options Bar */}
      <div className="h-8 bg-[#2e2e2e] border-b border-[#1c1c1c] px-3 flex items-center gap-4 text-xs overflow-x-auto">
        <span className="text-[11px] font-semibold text-white uppercase tracking-wide border-r border-[#3e3e3e] pr-3 shrink-0">
          {s.activeTool}
        </span>
        {(s.activeTool === 'brush' || s.activeTool === 'pencil' || s.activeTool === 'eraser') && (
          <>
            <label className="flex items-center gap-2">
              <span className="text-[#9ca3af]">Boyut:</span>
              <input
                type="range"
                min={1}
                max={160}
                value={s.brushSize}
                onChange={(e) => s.setToolOption({ brushSize: Number(e.target.value) })}
                className="w-24"
              />
              <span className="font-mono w-9">{s.brushSize}px</span>
            </label>
            {s.activeTool !== 'pencil' && (
              <label className="flex items-center gap-2">
                <span className="text-[#9ca3af]">Sertlik:</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={s.brushHardness}
                  onChange={(e) => s.setToolOption({ brushHardness: Number(e.target.value) })}
                  className="w-20"
                />
                <span className="font-mono w-9">{s.brushHardness}%</span>
              </label>
            )}
            <label className="flex items-center gap-2">
              <span className="text-[#9ca3af]">Opaklık:</span>
              <input
                type="range"
                min={5}
                max={100}
                value={s.brushOpacity}
                onChange={(e) => s.setToolOption({ brushOpacity: Number(e.target.value) })}
                className="w-20"
              />
              <span className="font-mono w-9">{s.brushOpacity}%</span>
            </label>
          </>
        )}

        {(s.activeTool === 'bucket' || s.activeTool === 'wand') && (
          <label className="flex items-center gap-2">
            <span className="text-[#9ca3af]">Tolerans:</span>
            <input
              type="range"
              min={1}
              max={150}
              value={s.bucketTolerance}
              onChange={(e) => s.setToolOption({ bucketTolerance: Number(e.target.value) })}
              className="w-28"
            />
            <span className="font-mono">{s.bucketTolerance}</span>
          </label>
        )}

        {s.activeTool === 'shape' && (
          <>
            <div className="flex items-center gap-1">
              {(
                [
                  ['rect', 'Dikdörtgen'],
                  ['roundRect', 'Yuvarlak'],
                  ['ellipse', 'Elips'],
                  ['line', 'Çizgi'],
                ] as [ShapeKind, string][]
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  onClick={() => s.setToolOption({ shapeKind: k })}
                  className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                    s.shapeKind === k
                      ? 'bg-[#3b82f6] border-[#3b82f6] text-white'
                      : 'bg-[#1e1f23] border-[#3c3f49] text-[#d1d5db]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={s.shapeFillEnabled}
                onChange={(e) => s.setToolOption({ shapeFillEnabled: e.target.checked })}
              />
              <span>Dolgu</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={s.shapeStrokeEnabled}
                onChange={(e) => s.setToolOption({ shapeStrokeEnabled: e.target.checked })}
              />
              <span>Kontur</span>
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[#9ca3af]">Kalınlık:</span>
              <input
                type="number"
                min={0}
                max={40}
                value={s.shapeStrokeWidth}
                onChange={(e) => s.setToolOption({ shapeStrokeWidth: Number(e.target.value) })}
                className="w-14 bg-[#18191d] border border-[#3c3f49] rounded px-1.5 py-0.5 font-mono"
              />
            </label>
          </>
        )}

        {s.activeTool === 'text' && (
          <>
            <select
              value={s.fontFamily}
              onChange={(e) => s.setToolOption({ fontFamily: e.target.value })}
              className="bg-[#18191d] border border-[#3c3f49] rounded px-2 py-0.5 text-xs"
            >
              {['Segoe UI', 'Arial', 'Impact', 'Georgia', 'Verdana', 'Consolas'].map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <label className="flex items-center gap-1.5">
              <span className="text-[#9ca3af]">Boyut:</span>
              <input
                type="number"
                min={8}
                max={300}
                value={s.fontSize}
                onChange={(e) => s.setToolOption({ fontSize: Number(e.target.value) })}
                className="w-16 bg-[#18191d] border border-[#3c3f49] rounded px-1.5 py-0.5 font-mono"
              />
            </label>
            <button
              onClick={() => s.setToolOption({ fontBold: !s.fontBold })}
              className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                s.fontBold ? 'bg-[#3b82f6] border-[#3b82f6] text-white' : 'bg-[#1e1f23] border-[#3c3f49]'
              }`}
            >
              B
            </button>
            <button
              onClick={() => s.setToolOption({ fontItalic: !s.fontItalic })}
              className={`px-2 py-0.5 rounded border italic cursor-pointer ${
                s.fontItalic ? 'bg-[#3b82f6] border-[#3b82f6] text-white' : 'bg-[#1e1f23] border-[#3c3f49]'
              }`}
            >
              I
            </button>
          </>
        )}

        {s.activeTool === 'move' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => s.setFreeTransformMode(!s.freeTransformMode)}
              className={`px-2.5 py-0.5 rounded border text-[11px] cursor-pointer ${
                s.freeTransformMode
                  ? 'bg-[#3b82f6] border-[#3b82f6] text-white'
                  : 'bg-[#1e1f23] border-[#3c3f49] text-[#d1d5db]'
              }`}
            >
              {s.language === 'tr' ? 'Serbest Dönüşüm (Ctrl+T)' : 'Free Transform (Ctrl+T)'}
            </button>
            {s.freeTransformMode && (
              <button
                onClick={() => s.setFreeTransformMode(false)}
                className="px-2 py-0.5 rounded bg-[#10b981] text-white text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3" /> Tamam
              </button>
            )}
          </div>
        )}

        {s.selection && (
          <button
            onClick={() => s.setSelection(null)}
            className="ml-auto px-2 py-0.5 rounded bg-[#1e1f23] border border-[#3c3f49] text-[11px] text-[#fca5a5] hover:bg-[#ef4444] hover:text-white cursor-pointer"
          >
            Seçimi Kaldır (Ctrl+D)
          </button>
        )}
      </div>
    </div>
  );
};
