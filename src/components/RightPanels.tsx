import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  Layers,
  Lock,
  Merge,
  Plus,
  Square,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import { BLEND_MODES, BlendMode, Layer } from '../types/editor';
import { renderDocumentComposite } from '../utils/canvasOps';

const CLASSIC_SWATCHES = [
  '#000000', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#ffffff',
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e',
  '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#1473e6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#78350f',
];

export const RightPanels: React.FC = () => {
  const s = useEditorStore();
  const [topTab, setTopTab] = useState<'color' | 'props'>('color');
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [layerMenu, setLayerMenu] = useState<{ x: number; y: number; layer: Layer } | null>(null);

  useEffect(() => {
    const close = () => setLayerMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const activeLayer = s.layers.find((l) => l.id === s.activeLayerId) || null;

  // Live sampled luminance histogram path for the active document
  const histogramPoints = useMemo(() => {
    try {
      const comp = renderDocumentComposite(s.width, s.height, s.layers);
      const sample = document.createElement('canvas');
      sample.width = 48;
      sample.height = 32;
      const sctx = sample.getContext('2d');
      if (!sctx) return 'M0 36 L220 36 Z';
      sctx.drawImage(comp, 0, 0, 48, 32);
      const data = sctx.getImageData(0, 0, 48, 32).data;
      const bins = new Array(28).fill(0);
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 8) continue;
        const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        const b = Math.min(27, Math.max(0, Math.floor(lum * 27)));
        bins[b]++;
      }
      const maxVal = Math.max(1, ...bins);
      const pts = bins.map((v, idx) => {
        const x = Math.round((idx / 27) * 220);
        const y = Math.round(35 - (v / maxVal) * 30);
        return `${x},${y}`;
      });
      return `M0,36 L${pts.join(' L')} L220,36 Z`;
    } catch {
      return 'M0,36 L220,36 Z';
    }
  }, [s.width, s.height, s.layers, s.historyIndex]);

  return (
    <aside className="w-[276px] bg-[#2c2c2c] border-l border-[#181818] flex flex-col shrink-0 overflow-hidden select-none">
      {/* Top Dock: Live Histogram + Color / Swatches / Properties */}
      <div className="border-b border-[#181818] flex flex-col shrink-0">
        <div className="h-7 bg-[#242424] border-b border-[#181818] flex items-center px-1.5 gap-1">
          <button
            onClick={() => setTopTab('color')}
            className={`px-2 py-0.5 text-[11px] font-medium cursor-pointer border-b-2 ${
              topTab === 'color'
                ? 'border-[#1473e6] bg-[#2c2c2c] text-white'
                : 'border-transparent text-[#9a9a9a] hover:text-white'
            }`}
          >
            Renk &amp; Histogram
          </button>
          <button
            onClick={() => setTopTab('props')}
            className={`px-2 py-0.5 text-[11px] font-medium cursor-pointer border-b-2 ${
              topTab === 'props'
                ? 'border-[#1473e6] bg-[#2c2c2c] text-white'
                : 'border-transparent text-[#9a9a9a] hover:text-white'
            }`}
          >
            Özellikler
          </button>
        </div>

        <div className="p-2.5 text-xs max-h-[215px] overflow-y-auto">
          {topTab === 'color' && (
            <div className="space-y-2.5">
              {/* Live Document Luminance Histogram */}
              <div className="bg-[#1e1e1e] border border-[#161616] p-1 rounded-[2px]">
                <div className="flex justify-between text-[9px] font-mono text-[#8a8a8a] mb-0.5 px-0.5">
                  <span>HISTOGRAM (LUMA)</span>
                  <span>RGB/8</span>
                </div>
                <svg viewBox="0 0 220 36" className="w-full h-9 block">
                  <path d={histogramPoints} fill="#cbd5e1" opacity="0.72" />
                </svg>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={s.fgColor}
                  onChange={(e) => s.setFgColor(e.target.value)}
                  className="w-8 h-8 rounded-[2px] bg-transparent border border-[#181818] cursor-pointer"
                />
                <div className="flex-1">
                  <div className="text-[10px] text-[#9a9a9a]">Ön Plan Rengi (Hex)</div>
                  <input
                    value={s.fgColor}
                    onChange={(e) => s.setFgColor(e.target.value)}
                    className="w-full mt-0.5 bg-[#1e1e1e] border border-[#3a3a3a] rounded-[2px] px-2 py-0.5 font-mono text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <div className="text-[10px] text-[#9a9a9a] mb-1">Renk Örnekleri (Swatches)</div>
                <div className="grid grid-cols-8 gap-1">
                  {CLASSIC_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => s.setFgColor(hex)}
                      className={`h-3.5 rounded-[1px] border cursor-pointer ${
                        s.fgColor.toLowerCase() === hex.toLowerCase()
                          ? 'ring-2 ring-white border-black'
                          : 'border-[#161616]'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {topTab === 'props' && (
            <div className="space-y-2.5">
              {!activeLayer ? (
                <p className="text-[#9ca3af]">Katman seçin.</p>
              ) : activeLayer.kind === 'text' && activeLayer.textData ? (
                <>
                  <div className="text-[11px] font-semibold text-white">Metin Özellikleri</div>
                  <textarea
                    rows={2}
                    value={activeLayer.textData.text}
                    onChange={(e) =>
                      s.updateLayer(activeLayer.id, {
                        textData: { ...activeLayer.textData!, text: e.target.value },
                        name: e.target.value.slice(0, 22) || 'Metin',
                      })
                    }
                    className="w-full bg-[#1e1e1e] border border-[#3a3a3a] rounded-[2px] p-1.5 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-[#9ca3af]">Boyut</span>
                      <input
                        type="number"
                        min={8}
                        max={300}
                        value={activeLayer.textData.fontSize}
                        onChange={(e) =>
                          s.updateLayer(activeLayer.id, {
                            textData: { ...activeLayer.textData!, fontSize: Number(e.target.value) },
                          })
                        }
                        className="w-full bg-[#1e1e1e] border border-[#3a3a3a] rounded-[2px] px-2 py-1 font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#9ca3af]">Renk</span>
                      <input
                        type="color"
                        value={activeLayer.textData.color}
                        onChange={(e) =>
                          s.updateLayer(activeLayer.id, {
                            textData: { ...activeLayer.textData!, color: e.target.value },
                          })
                        }
                        className="w-full h-7 bg-transparent border border-[#3a3a3a] rounded-[2px] cursor-pointer"
                      />
                    </div>
                  </div>
                </>
              ) : activeLayer.kind === 'shape' && activeLayer.shapeData ? (
                <>
                  <div className="text-[11px] font-semibold text-white">Vektör Şekil</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-[#9ca3af]">Dolgu</span>
                      <input
                        type="color"
                        value={activeLayer.shapeData.fill}
                        onChange={(e) =>
                          s.updateLayer(activeLayer.id, {
                            shapeData: { ...activeLayer.shapeData!, fill: e.target.value },
                          })
                        }
                        className="w-full h-7 bg-transparent border border-[#3a3a3a] rounded-[2px] cursor-pointer"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#9ca3af]">Kontur</span>
                      <input
                        type="color"
                        value={activeLayer.shapeData.stroke}
                        onChange={(e) =>
                          s.updateLayer(activeLayer.id, {
                            shapeData: { ...activeLayer.shapeData!, stroke: e.target.value },
                          })
                        }
                        className="w-full h-7 bg-transparent border border-[#3a3a3a] rounded-[2px] cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-[#9ca3af]">Kontur Kalınlığı</span>
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={activeLayer.shapeData.strokeWidth}
                        onChange={(e) =>
                          s.updateLayer(activeLayer.id, {
                            shapeData: { ...activeLayer.shapeData!, strokeWidth: Number(e.target.value) },
                          })
                        }
                        className="w-full bg-[#1e1e1e] border border-[#3a3a3a] rounded-[2px] px-2 py-1 font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#9ca3af]">Köşe Yarıçapı</span>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={activeLayer.shapeData.cornerRadius}
                        onChange={(e) =>
                          s.updateLayer(activeLayer.id, {
                            shapeData: { ...activeLayer.shapeData!, cornerRadius: Number(e.target.value) },
                          })
                        }
                        className="w-full bg-[#1e1e1e] border border-[#3a3a3a] rounded-[2px] px-2 py-1 font-mono"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-1.5 text-[#9ca3af]">
                  <div className="text-white font-semibold">{activeLayer.name}</div>
                  <div>Konum: X={activeLayer.x}, Y={activeLayer.y}</div>
                  <div>Boyut: {activeLayer.width} × {activeLayer.height} px</div>
                  <div>Döndürme: {activeLayer.rotation}°</div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={activeLayer.rotation}
                    onChange={(e) =>
                      s.updateLayer(activeLayer.id, { rotation: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Middle Panel: Classic Photoshop Layers */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="h-7 bg-[#242424] border-b border-[#181818] px-2.5 flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#9a9a9a]" />
            <span>Katmanlar</span>
          </div>
          <span className="text-[10px] text-[#9a9a9a] font-mono">{s.layers.length}</span>
        </div>

        {/* Blend Mode & Opacity Row */}
        {activeLayer && (
          <div className="p-2 border-b border-[#181818] bg-[#262626] flex items-center gap-2 text-[11px]">
            <select
              value={activeLayer.blendMode}
              onChange={(e) =>
                s.updateLayer(activeLayer.id, { blendMode: e.target.value as BlendMode }, 'Karışım Modu')
              }
              className="flex-1 bg-[#1e1e1e] border border-[#3a3a3a] rounded-[2px] px-1.5 py-0.5 text-xs text-white"
            >
              {BLEND_MODES.map((bm) => (
                <option key={bm.id} value={bm.id}>
                  {bm.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <span className="text-[#9a9a9a] font-mono w-8 text-right">
                {Math.round(activeLayer.opacity * 100)}%
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={activeLayer.opacity}
                onChange={(e) =>
                  s.updateLayer(activeLayer.id, { opacity: Number(e.target.value) })
                }
                className="w-16"
              />
            </div>
          </div>
        )}

        {/* Layer Stack */}
        <div className="flex-1 overflow-y-auto p-1.5 space-y-1 bg-[#262626]">
          {s.layers.map((layer, idx) => {
            const isActive = layer.id === s.activeLayerId;
            return (
              <div
                key={layer.id}
                onClick={() => s.selectLayer(layer.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  s.selectLayer(layer.id);
                  setLayerMenu({ x: e.clientX, y: e.clientY, layer });
                }}
                className={`flex items-center gap-2 px-2 py-1 rounded-[2px] border text-xs cursor-pointer ${
                  isActive
                    ? 'bg-[#3b3b3b] border-[#1473e6] text-white'
                    : 'bg-[#2c2c2c] hover:bg-[#353535] border-[#1c1c1c] text-[#d4d4d4]'
                }`}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    s.updateLayer(layer.id, { visible: !layer.visible });
                  }}
                  className="text-[#9a9a9a] hover:text-white cursor-pointer"
                >
                  {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-[#ef4444]" />}
                </button>

                <div className="w-7 h-5 rounded-[1px] bg-[#1b1b1b] border border-[#3a3a3a] flex items-center justify-center shrink-0 overflow-hidden">
                  {layer.kind === 'raster' && layer.rasterDataUrl ? (
                    <img src={layer.rasterDataUrl} alt="" className="w-full h-full object-contain" />
                  ) : layer.kind === 'text' ? (
                    <Type className="w-3 h-3 text-[#a78bfa]" />
                  ) : layer.kind === 'shape' ? (
                    <Square className="w-3 h-3 text-[#60a5fa]" />
                  ) : (
                    <ImageIcon className="w-3 h-3 text-[#9ca3af]" />
                  )}
                </div>

                {editingLayerId === layer.id ? (
                  <input
                    autoFocus
                    defaultValue={layer.name}
                    onBlur={(e) => {
                      s.updateLayer(layer.id, { name: e.target.value || layer.name });
                      setEditingLayerId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        s.updateLayer(layer.id, { name: (e.target as HTMLInputElement).value || layer.name });
                        setEditingLayerId(null);
                      }
                    }}
                    className="flex-1 bg-[#1e1e1e] px-1 rounded-[2px] border border-[#1473e6] text-xs outline-none min-w-0"
                  />
                ) : (
                  <span
                    onDoubleClick={() => setEditingLayerId(layer.id)}
                    className="flex-1 truncate"
                  >
                    {layer.name}
                  </span>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    s.updateLayer(layer.id, { locked: !layer.locked });
                  }}
                  className="text-[#9a9a9a] hover:text-white cursor-pointer"
                >
                  {layer.locked ? <Lock className="w-3 h-3 text-[#f59e0b]" /> : <Unlock className="w-3 h-3 opacity-40" />}
                </button>

                <div className="flex flex-col">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      s.moveLayerOrder(layer.id, -1);
                    }}
                    disabled={idx === 0}
                    className="text-[#9a9a9a] hover:text-white disabled:opacity-20 cursor-pointer"
                  >
                    <ArrowUp className="w-2.5 h-2.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      s.moveLayerOrder(layer.id, 1);
                    }}
                    disabled={idx === s.layers.length - 1}
                    className="text-[#9a9a9a] hover:text-white disabled:opacity-20 cursor-pointer"
                  >
                    <ArrowDown className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Layer Footer Actions */}
        <div className="h-8 bg-[#242424] border-t border-[#181818] px-2 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => s.addRasterLayer()}
              className="p-1.5 rounded-[2px] hover:bg-[#383838] text-[#dcdcdc] cursor-pointer"
              title="Yeni Katman (Ctrl+Shift+N)"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => s.duplicateActiveLayer()}
              className="p-1.5 rounded-[2px] hover:bg-[#383838] text-[#dcdcdc] cursor-pointer"
              title="Katmanı Çoğalt (Ctrl+J)"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => activeLayer && s.mergeDown(activeLayer.id)}
              className="p-1.5 rounded-[2px] hover:bg-[#383838] text-[#dcdcdc] cursor-pointer"
              title="Aşağı Birleştir (Ctrl+E)"
            >
              <Merge className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            onClick={() => activeLayer && s.deleteLayer(activeLayer.id)}
            disabled={s.layers.length <= 1}
            className="p-1.5 rounded-[2px] hover:bg-[#ef4444] text-[#dcdcdc] hover:text-white disabled:opacity-30 cursor-pointer"
            title="Katmanı Sil"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Dock: Dedicated Photoshop History Stack */}
      <div className="h-28 bg-[#242424] border-t border-[#181818] flex flex-col shrink-0">
        <div className="h-6 px-2.5 border-b border-[#181818] flex items-center justify-between text-[10px] font-semibold text-[#bcbcbc]">
          <span className="flex items-center gap-1.5">
            <History className="w-3 h-3" /> Geçmiş (History)
          </span>
          <span className="font-mono text-[#8a8a8a]">{s.history.length}</span>
        </div>
        <div className="flex-1 overflow-y-auto p-1 space-y-0.5">
          {s.history.map((h, idx) => (
            <button
              key={h.id}
              onClick={() => void s.jumpHistory(idx)}
              className={`w-full text-left px-2 py-0.5 rounded-[2px] text-[10px] transition cursor-pointer ${
                idx === s.historyIndex
                  ? 'bg-[#1473e6] text-white font-medium'
                  : idx > s.historyIndex
                    ? 'text-[#6b7280] hover:bg-[#323232]'
                    : 'text-[#d4d4d4] hover:bg-[#323232]'
              }`}
            >
              {idx + 1}. {h.label}
            </button>
          ))}
        </div>
      </div>
      {/* Right-Click Layer Context Menu (Photoshop / Photopea standard) */}
      {layerMenu && (
        <div
          className="fixed z-50 w-56 bg-[#2c2c2c] border border-[#181818] rounded-[2px] shadow-2xl py-1 text-xs text-[#e5e5e5]"
          style={{
            left: Math.min(window.innerWidth - 235, layerMenu.x),
            top: Math.min(window.innerHeight - 280, layerMenu.y),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              s.duplicateActiveLayer();
              setLayerMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
          >
            <span>Katmanı Çoğalt</span>
            <span className="font-mono text-[10px] opacity-65">Ctrl+J</span>
          </button>
          {layerMenu.layer.kind !== 'raster' && (
            <button
              onClick={() => {
                s.rasterizeLayer(layerMenu.layer.id);
                setLayerMenu(null);
              }}
              className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white cursor-pointer"
            >
              Katmanı Rasterleştir
            </button>
          )}
          <button
            onClick={() => {
              s.mergeDown(layerMenu.layer.id);
              setLayerMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
          >
            <span>Aşağı Birleştir</span>
            <span className="font-mono text-[10px] opacity-65">Ctrl+E</span>
          </button>
          <div className="my-1 border-t border-[#3a3a3a]" />
          <button
            onClick={() => {
              s.moveLayerOrder(layerMenu.layer.id, -1);
              setLayerMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
          >
            <span>Üste Getir</span>
            <span className="font-mono text-[10px] opacity-65">Ctrl+]</span>
          </button>
          <button
            onClick={() => {
              s.moveLayerOrder(layerMenu.layer.id, 1);
              setLayerMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
          >
            <span>Alta Gönder</span>
            <span className="font-mono text-[10px] opacity-65">Ctrl+[</span>
          </button>
          <div className="my-1 border-t border-[#3a3a3a]" />
          <button
            onClick={() => {
              s.updateLayer(layerMenu.layer.id, { visible: !layerMenu.layer.visible });
              setLayerMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white cursor-pointer"
          >
            {layerMenu.layer.visible ? 'Katmanı Gizle' : 'Katmanı Göster'}
          </button>
          <button
            onClick={() => {
              s.updateLayer(layerMenu.layer.id, { locked: !layerMenu.layer.locked });
              setLayerMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white cursor-pointer"
          >
            {layerMenu.layer.locked ? 'Kilidi Aç' : 'Katmanı Kilitle'}
          </button>
          <div className="my-1 border-t border-[#3a3a3a]" />
          <button
            onClick={() => {
              s.flattenAll();
              setLayerMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white cursor-pointer"
          >
            Tümünü Düzleştir
          </button>
          <button
            disabled={s.layers.length <= 1}
            onClick={() => {
              s.deleteLayer(layerMenu.layer.id);
              setLayerMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-[#ef4444] text-[#fca5a5] hover:text-white disabled:opacity-35 flex justify-between cursor-pointer"
          >
            <span>Katmanı Sil</span>
            <span className="font-mono text-[10px] opacity-65">Del</span>
          </button>
        </div>
      )}
    </aside>
  );
};
