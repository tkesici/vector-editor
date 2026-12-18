import React from 'react';
import {
  ArrowLeftRight,
  Blend,
  Brush,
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
    { id: 'move', label: 'Taşı / Dönüştür (V)', icon: <Move className="w-4 h-4" /> },
    { id: 'marqueeRect', label: 'Dikdörtgen Seçim (M)', icon: <SquareDashed className="w-4 h-4" /> },
    { id: 'marqueeEllipse', label: 'Elips Seçim', icon: <Circle className="w-4 h-4" strokeDasharray="3 2" /> },
    { id: 'lasso', label: 'Kement Seçimi (L)', icon: <Lasso className="w-4 h-4" /> },
    { id: 'wand', label: 'Sihirli Değnek (W)', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'crop', label: 'Kırp (C)', icon: <Crop className="w-4 h-4" /> },
    { id: 'eyedropper', label: 'Damlalık / Renk Al (I)', icon: <Pipette className="w-4 h-4" /> },
    { id: 'brush', label: 'Fırça (B)', icon: <Brush className="w-4 h-4" /> },
    { id: 'pencil', label: 'Kalem (P)', icon: <Pencil className="w-4 h-4" /> },
    { id: 'eraser', label: 'Silgi (E)', icon: <Eraser className="w-4 h-4" /> },
    { id: 'bucket', label: 'Boya Kovası (G)', icon: <PaintBucket className="w-4 h-4" /> },
    { id: 'gradient', label: 'Gradyan', icon: <Blend className="w-4 h-4" /> },
    { id: 'shape', label: 'Vektör Şekil (U)', icon: <Square className="w-4 h-4" /> },
    { id: 'text', label: 'Metin (T)', icon: <Type className="w-4 h-4" /> },
    { id: 'hand', label: 'El / Kaydır (H)', icon: <Hand className="w-4 h-4" /> },
    { id: 'zoom', label: 'Yakınlaştır (Z)', icon: <Search className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-12 bg-[#25262b] border-r border-[#34363e] flex flex-col items-center py-2 gap-1 shrink-0 overflow-y-auto">
      {tools.map((tool) => {
        const active = activeTool === tool.id;
        return (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            title={tool.label}
            className={`w-8 h-8 rounded flex items-center justify-center transition cursor-pointer ${
              active
                ? 'bg-[#3b82f6] text-white'
                : 'text-[#b8bcc4] hover:bg-[#32343c] hover:text-white'
            }`}
          >
            {tool.icon}
          </button>
        );
      })}

      {/* Classic Foreground / Background Swatch Stack */}
      <div className="mt-auto pt-3 pb-1 flex flex-col items-center gap-1.5 border-t border-[#34363e] w-9">
        <div className="relative w-8 h-8">
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            title="Arka Plan Rengi"
            className="absolute right-0 bottom-0 w-5 h-5 rounded-xs border border-[#4b4e5b] cursor-pointer p-0 bg-transparent"
          />
          <input
            type="color"
            value={fgColor}
            onChange={(e) => setFgColor(e.target.value)}
            title="Ön Plan Rengi"
            className="absolute left-0 top-0 w-5 h-5 rounded-xs border border-white/80 cursor-pointer p-0 bg-transparent shadow"
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={swapColors}
            title="Renkleri Değiştir (X)"
            className="text-[#9ca3af] hover:text-white cursor-pointer"
          >
            <ArrowLeftRight className="w-3 h-3" />
          </button>
          <button
            onClick={resetColors}
            title="Varsayılan Siyah/Beyaz (D)"
            className="w-2.5 h-2.5 rounded-xs bg-black border border-white/70 cursor-pointer"
          />
        </div>
      </div>
    </aside>
  );
};
