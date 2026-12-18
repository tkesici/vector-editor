import React, { useState } from 'react';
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
import { BLEND_MODES, BlendMode } from '../types/editor';

const CLASSIC_SWATCHES = [
  '#000000', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#ffffff',
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e',
  '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#78350f',
];

export const RightPanels: React.FC = () => {
  const s = useEditorStore();
  const [topTab, setTopTab] = useState<'color' | 'props' | 'history'>('color');
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);

  const activeLayer = s.layers.find((l) => l.id === s.activeLayerId) || null;

  return (
    <aside className="w-72 bg-[#25262b] border-l border-[#34363e] flex flex-col shrink-0 overflow-hidden select-none">
      {/* Top Panel: Color Swatches / Properties / History */}
      <div className="border-b border-[#34363e] flex flex-col h-[42%] min-h-[210px]">
        <div className="h-8 bg-[#1f2024] border-b border-[#34363e] flex items-center px-1.5 gap-1">
          <button
            onClick={() => setTopTab('color')}
            className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
              topTab === 'color' ? 'bg-[#32343c] text-white' : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            Renk
          </button>
          <button
            onClick={() => setTopTab('props')}
            className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
              topTab === 'props' ? 'bg-[#32343c] text-white' : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            Özellikler
          </button>
          <button
            onClick={() => setTopTab('history')}
            className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
              topTab === 'history' ? 'bg-[#32343c] text-white' : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            <History className="w-3 h-3" /> Geçmiş
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 text-xs">
          {topTab === 'color' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={s.fgColor}
                  onChange={(e) => s.setFgColor(e.target.value)}
                  className="w-9 h-9 rounded bg-transparent border border-[#3c3f49] cursor-pointer"
                />
                <div className="flex-1">
                  <div className="text-[10px] text-[#9ca3af]">Ön Plan Rengi (Hex)</div>
                  <input
                    value={s.fgColor}
                    onChange={(e) => s.setFgColor(e.target.value)}
                    className="w-full mt-0.5 bg-[#18191d] border border-[#3c3f49] rounded px-2 py-1 font-mono text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <div className="text-[10px] text-[#9ca3af] mb-1.5">Renk Örnekleri (Swatches)</div>
                <div className="grid grid-cols-6 gap-1.5">
                  {CLASSIC_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => s.setFgColor(hex)}
                      className={`h-5 rounded-xs border cursor-pointer ${
                        s.fgColor.toLowerCase() === hex.toLowerCase()
                          ? 'ring-2 ring-white border-black'
                          : 'border-[#3c3f49]'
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
                    className="w-full bg-[#18191d] border border-[#3c3f49] rounded p-1.5 text-xs text-white"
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
                        className="w-full bg-[#18191d] border border-[#3c3f49] rounded px-2 py-1 font-mono"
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
                        className="w-full h-7 bg-transparent border border-[#3c3f49] rounded cursor-pointer"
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
                        className="w-full h-7 bg-transparent border border-[#3c3f49] rounded cursor-pointer"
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
                        className="w-full h-7 bg-transparent border border-[#3c3f49] rounded cursor-pointer"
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
                        className="w-full bg-[#18191d] border border-[#3c3f49] rounded px-2 py-1 font-mono"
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
                        className="w-full bg-[#18191d] border border-[#3c3f49] rounded px-2 py-1 font-mono"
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

          {topTab === 'history' && (
            <div className="space-y-1">
              {s.history.map((h, idx) => (
                <button
                  key={h.id}
                  onClick={() => void s.jumpHistory(idx)}
                  className={`w-full text-left px-2 py-1 rounded text-[11px] transition cursor-pointer ${
                    idx === s.historyIndex
                      ? 'bg-[#3b82f6] text-white font-medium'
                      : idx > s.historyIndex
                        ? 'text-[#6b7280] hover:bg-[#32343c]'
                        : 'text-[#d1d5db] hover:bg-[#32343c]'
                  }`}
                >
                  {idx + 1}. {h.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Panel: Classic Photoshop Layers */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="h-8 bg-[#1f2024] border-b border-[#34363e] px-2.5 flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#9ca3af]" />
            <span>Katmanlar</span>
          </div>
          <span className="text-[10px] text-[#9ca3af] font-mono">{s.layers.length}</span>
        </div>

        {/* Blend Mode & Opacity Row */}
        {activeLayer && (
          <div className="p-2 border-b border-[#34363e] bg-[#212227] flex items-center gap-2 text-[11px]">
            <select
              value={activeLayer.blendMode}
              onChange={(e) =>
                s.updateLayer(activeLayer.id, { blendMode: e.target.value as BlendMode }, 'Karışım Modu')
              }
              className="flex-1 bg-[#18191d] border border-[#3c3f49] rounded px-1.5 py-1 text-xs text-white"
            >
              {BLEND_MODES.map((bm) => (
                <option key={bm.id} value={bm.id}>
                  {bm.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <span className="text-[#9ca3af]">{Math.round(activeLayer.opacity * 100)}%</span>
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
        <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
          {s.layers.map((layer, idx) => {
            const isActive = layer.id === s.activeLayerId;
            return (
              <div
                key={layer.id}
                onClick={() => s.selectLayer(layer.id)}
                className={`flex items-center gap-2 px-2 py-1.5 rounded border text-xs cursor-pointer ${
                  isActive
                    ? 'bg-[#353945] border-[#3b82f6] text-white'
                    : 'bg-[#1e1f23] hover:bg-[#2b2d34] border-[#2e3038] text-[#d1d5db]'
                }`}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    s.updateLayer(layer.id, { visible: !layer.visible });
                  }}
                  className="text-[#9ca3af] hover:text-white cursor-pointer"
                >
                  {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-[#ef4444]" />}
                </button>

                <div className="w-7 h-6 rounded-xs bg-[#18191d] border border-[#3c3f49] flex items-center justify-center shrink-0 overflow-hidden">
                  {layer.kind === 'raster' && layer.rasterDataUrl ? (
                    <img src={layer.rasterDataUrl} alt="" className="w-full h-full object-contain" />
                  ) : layer.kind === 'text' ? (
                    <Type className="w-3.5 h-3.5 text-[#a78bfa]" />
                  ) : layer.kind === 'shape' ? (
                    <Square className="w-3.5 h-3.5 text-[#60a5fa]" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5 text-[#9ca3af]" />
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
                    className="flex-1 bg-[#18191d] px-1 rounded border border-[#3b82f6] text-xs outline-none min-w-0"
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
                  className="text-[#9ca3af] hover:text-white cursor-pointer"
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
                    className="text-[#9ca3af] hover:text-white disabled:opacity-20 cursor-pointer"
                  >
                    <ArrowUp className="w-2.5 h-2.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      s.moveLayerOrder(layer.id, 1);
                    }}
                    disabled={idx === s.layers.length - 1}
                    className="text-[#9ca3af] hover:text-white disabled:opacity-20 cursor-pointer"
                  >
                    <ArrowDown className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Layer Footer Actions */}
        <div className="h-9 bg-[#1f2024] border-t border-[#34363e] px-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={() => s.addRasterLayer()}
              className="p-1.5 rounded hover:bg-[#32343c] text-[#d1d5db] cursor-pointer"
              title="Yeni Katman (Ctrl+Shift+N)"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => s.duplicateActiveLayer()}
              className="p-1.5 rounded hover:bg-[#32343c] text-[#d1d5db] cursor-pointer"
              title="Katmanı Çoğalt (Ctrl+J)"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => activeLayer && s.mergeDown(activeLayer.id)}
              className="p-1.5 rounded hover:bg-[#32343c] text-[#d1d5db] cursor-pointer"
              title="Aşağı Birleştir (Ctrl+E)"
            >
              <Merge className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            onClick={() => activeLayer && s.deleteLayer(activeLayer.id)}
            disabled={s.layers.length <= 1}
            className="p-1.5 rounded hover:bg-[#ef4444] text-[#d1d5db] hover:text-white disabled:opacity-30 cursor-pointer"
            title="Katmanı Sil"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
