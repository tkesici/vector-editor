import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Blend,
  Brush,
  ChevronsLeftRight,
  Circle,
  Crop,
  Eraser,
  Hand,
  Lasso,
  Move,
  PaintBucket,
  Pencil,
  Pipette,
  Search,
  Square,
  SquareDashed,
  Type,
  Wand2,
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import { ToolId } from '../types/editor';

export const ToolPalette: React.FC = () => {
  const [doubleCol, setDoubleCol] = useState(true);
  const {
    activeTool,
    setActiveTool,
    fgColor,
    bgColor,
    setFgColor,
    setBgColor,
    swapColors,
    resetColors,
  } = useEditorStore();

  const tools: { id: ToolId; label: string; icon: React.ReactNode }[] = [
    { id: 'move', label: 'Taşı / Dönüştür (V)', icon: <Move className="w-3.5 h-3.5" /> },
    { id: 'marqueeRect', label: 'Dikdörtgen Seçim (M)', icon: <SquareDashed className="w-3.5 h-3.5" /> },
    { id: 'marqueeEllipse', label: 'Elips Seçim', icon: <Circle className="w-3.5 h-3.5" strokeDasharray="3 2" /> },
    { id: 'lasso', label: 'Kement Seçimi (L)', icon: <Lasso className="w-3.5 h-3.5" /> },
    { id: 'wand', label: 'Sihirli Değnek (W)', icon: <Wand2 className="w-3.5 h-3.5" /> },
    { id: 'crop', label: 'Kırp (C)', icon: <Crop className="w-3.5 h-3.5" /> },
    { id: 'eyedropper', label: 'Damlalık / Renk Al (I)', icon: <Pipette className="w-3.5 h-3.5" /> },
    { id: 'brush', label: 'Fırça (B)', icon: <Brush className="w-3.5 h-3.5" /> },
    { id: 'pencil', label: 'Kalem (P)', icon: <Pencil className="w-3.5 h-3.5" /> },
    { id: 'eraser', label: 'Silgi (E)', icon: <Eraser className="w-3.5 h-3.5" /> },
    { id: 'bucket', label: 'Boya Kovası (G)', icon: <PaintBucket className="w-3.5 h-3.5" /> },
    { id: 'gradient', label: 'Gradyan', icon: <Blend className="w-3.5 h-3.5" /> },
    { id: 'shape', label: 'Vektör Şekil (U)', icon: <Square className="w-3.5 h-3.5" /> },
    { id: 'text', label: 'Metin (T)', icon: <Type className="w-3.5 h-3.5" /> },
    { id: 'hand', label: 'El / Kaydır (H)', icon: <Hand className="w-3.5 h-3.5" /> },
    { id: 'zoom', label: 'Yakınlaştır (Z)', icon: <Search className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside
      className={`${
        doubleCol ? 'w-[68px]' : 'w-11'
      } bg-[#2c2c2c] border-r border-[#181818] flex flex-col items-center py-1.5 px-1 shrink-0 overflow-y-auto select-none transition-all`}
    >
      {/* Photoshop CC 1-col / 2-col collapse header */}
      <button
        onClick={() => setDoubleCol(!doubleCol)}
        title="Araç Sütunu Düzeni"
        className="w-full h-5 mb-1 rounded-xs bg-[#242424] hover:bg-[#383838] text-[#9a9a9a] hover:text-white flex items-center justify-center cursor-pointer"
      >
        <ChevronsLeftRight className="w-3 h-3" />
      </button>

      <div className={doubleCol ? 'grid grid-cols-2 gap-1 w-full' : 'flex flex-col gap-1 items-center'}>
        {tools.map((tool) => {
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              onClick={() => setActiveTool(tool.id)}
              title={tool.label}
              className={`h-7 ${doubleCol ? 'w-full' : 'w-8'} rounded-[2px] flex items-center justify-center transition cursor-pointer ${
                active
                  ? 'bg-[#1473e6] text-white shadow-inner'
                  : 'text-[#d4d4d4] hover:bg-[#3b3b3b] hover:text-white'
              }`}
            >
              {tool.icon}
            </button>
          );
        })}
      </div>

      {/* Classic Overlapping Foreground / Background Swatches */}
      <div className="mt-auto pt-3 pb-1 flex flex-col items-center gap-1.5 border-t border-[#3a3a3a] w-full">
        <div className="relative w-9 h-9">
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            title="Arka Plan Rengi"
            className="absolute right-0 bottom-0 w-6 h-6 rounded-[2px] border border-[#181818] cursor-pointer p-0 bg-transparent"
          />
          <input
            type="color"
            value={fgColor}
            onChange={(e) => setFgColor(e.target.value)}
            title="Ön Plan Rengi"
            className="absolute left-0 top-0 w-6 h-6 rounded-[2px] border border-white/85 cursor-pointer p-0 bg-transparent shadow-md"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={swapColors}
            title="Renkleri Değiştir (X)"
            className="text-[#9a9a9a] hover:text-white cursor-pointer"
          >
            <ArrowLeftRight className="w-3 h-3" />
          </button>
          <button
            onClick={resetColors}
            title="Varsayılan Siyah/Beyaz (D)"
            className="w-2.5 h-2.5 bg-black border border-white/80 cursor-pointer"
          />
        </div>
      </div>
    </aside>
  );
};
