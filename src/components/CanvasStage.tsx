import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useEditorStore } from '../store/editorStore';
import {
  floodFillCanvas,
  getLayerBounds,
  getLayerCanvas,
  renderDocumentComposite,
  renderSingleLayerToContext,
} from '../utils/canvasOps';
import { Layer, SelectionRegion } from '../types/editor';

export const CanvasStage: React.FC = () => {
  const s = useEditorStore();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);

  const [cursorDoc, setCursorDoc] = useState<{ x: number; y: number } | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [dragPreview, setDragPreview] = useState<{
    kind: 'marqueeRect' | 'marqueeEllipse' | 'lasso' | 'gradient' | 'shape' | 'crop';
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    points?: { x: number; y: number }[];
  } | null>(null);
  const [textInputPos, setTextInputPos] = useState<{ x: number; y: number } | null>(null);
  const [draftText, setDraftText] = useState('');
  const [canvasMenu, setCanvasMenu] = useState<{
    x: number;
    y: number;
    hitLayers: Layer[];
  } | null>(null);

  useEffect(() => {
    const close = () => setCanvasMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const activeLayer = useMemo(
    () => s.layers.find((l) => l.id === s.activeLayerId) || null,
    [s.layers, s.activeLayerId]
  );

  // Track Spacebar for temporary Hand pan
  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.code === 'Space' && (e.target as HTMLElement)?.tagName !== 'INPUT' && (e.target as HTMLElement)?.tagName !== 'TEXTAREA') {
        setSpacePressed(true);
      }
      if (e.key === 'Enter' && cropRect) {
        s.cropCanvas(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
        setCropRect(null);
      }
      if (e.key === 'Escape' && cropRect) {
        setCropRect(null);
      }
    };
    const ku = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [cropRect, s]);

  // Render composite + overlay (selection ants, transform box, grid, brush cursor)
  const redraw = () => {
    const c = canvasRef.current;
    if (!c) return;
    if (c.width !== s.width || c.height !== s.height) {
      c.width = s.width;
      c.height = s.height;
    }
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const l of [...s.layers].reverse()) {
      renderSingleLayerToContext(ctx, l);
    }

    const ov = overlayRef.current;
    if (!ov) return;
    if (ov.width !== s.width || ov.height !== s.height) {
      ov.width = s.width;
      ov.height = s.height;
    }
    const octx = ov.getContext('2d');
    if (!octx) return;
    octx.clearRect(0, 0, ov.width, ov.height);

    // Grid
    if (s.showGrid) {
      octx.save();
      octx.strokeStyle = 'rgba(59, 130, 246, 0.25)';
      octx.lineWidth = Math.max(1, 1 / s.zoom);
      for (let gx = 0; gx <= s.width; gx += 32) {
        octx.beginPath();
        octx.moveTo(gx, 0);
        octx.lineTo(gx, s.height);
        octx.stroke();
      }
      for (let gy = 0; gy <= s.height; gy += 32) {
        octx.beginPath();
        octx.moveTo(0, gy);
        octx.lineTo(s.width, gy);
        octx.stroke();
      }
      octx.restore();
    }

    // Active Selection Marching Ants
    const drawSel = (sel: SelectionRegion) => {
      octx.save();
      octx.strokeStyle = '#000000';
      octx.lineWidth = Math.max(1, 1.5 / s.zoom);
      octx.setLineDash([6 / s.zoom, 6 / s.zoom]);
      const trace = () => {
        octx.beginPath();
        if (sel.kind === 'rect') octx.rect(sel.x, sel.y, sel.w, sel.h);
        else if (sel.kind === 'ellipse')
          octx.ellipse(sel.x + sel.w / 2, sel.y + sel.h / 2, Math.abs(sel.w / 2), Math.abs(sel.h / 2), 0, 0, Math.PI * 2);
        else if (sel.kind === 'poly' && sel.points.length > 1) {
          octx.moveTo(sel.points[0].x, sel.points[0].y);
          for (let i = 1; i < sel.points.length; i++) octx.lineTo(sel.points[i].x, sel.points[i].y);
          octx.closePath();
        } else if (sel.kind === 'mask') {
          octx.rect(sel.x, sel.y, sel.w, sel.h);
        }
      };
      trace();
      octx.stroke();
      octx.strokeStyle = '#ffffff';
      octx.lineDashOffset = 6 / s.zoom;
      trace();
      octx.stroke();
      octx.restore();
    };
    if (s.selection) drawSel(s.selection);

    // Drag Previews (Selection / Shape / Gradient / Crop)
    if (dragPreview) {
      octx.save();
      const x = Math.min(dragPreview.x0, dragPreview.x1);
      const y = Math.min(dragPreview.y0, dragPreview.y1);
      const w = Math.abs(dragPreview.x1 - dragPreview.x0);
      const h = Math.abs(dragPreview.y1 - dragPreview.y0);
      octx.strokeStyle = '#3b82f6';
      octx.lineWidth = Math.max(1, 1.5 / s.zoom);
      octx.setLineDash([4 / s.zoom, 4 / s.zoom]);
      if (dragPreview.kind === 'marqueeEllipse') {
        octx.beginPath();
        octx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        octx.stroke();
      } else if (dragPreview.kind === 'lasso' && dragPreview.points) {
        octx.beginPath();
        dragPreview.points.forEach((p, idx) => (idx === 0 ? octx.moveTo(p.x, p.y) : octx.lineTo(p.x, p.y)));
        octx.stroke();
      } else if (dragPreview.kind === 'gradient') {
        octx.beginPath();
        octx.moveTo(dragPreview.x0, dragPreview.y0);
        octx.lineTo(dragPreview.x1, dragPreview.y1);
        octx.stroke();
      } else {
        octx.strokeRect(x, y, w, h);
      }
      octx.restore();
    }

    // Crop Overlay
    if (cropRect) {
      octx.save();
      octx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      octx.fillRect(0, 0, s.width, s.height);
      octx.clearRect(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
      octx.strokeStyle = '#ffffff';
      octx.lineWidth = Math.max(1, 2 / s.zoom);
      octx.strokeRect(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
      octx.restore();
    }

    // Free Transform Box (Ctrl+T)
    if (s.freeTransformMode && activeLayer) {
      const b = getLayerBounds(activeLayer, ctx);
      octx.save();
      octx.strokeStyle = '#3b82f6';
      octx.lineWidth = Math.max(1, 1.5 / s.zoom);
      octx.strokeRect(b.x, b.y, b.w, b.h);
      const hs = Math.max(6, 8 / s.zoom);
      const pts = [
        [b.x, b.y],
        [b.x + b.w, b.y],
        [b.x, b.y + b.h],
        [b.x + b.w, b.y + b.h],
      ];
      octx.fillStyle = '#ffffff';
      for (const [hx, hy] of pts) {
        octx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
        octx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
      }
      octx.restore();
    }

    // Brush / Eraser Cursor Ring
    if (
      cursorDoc &&
      !spacePressed &&
      (s.activeTool === 'brush' || s.activeTool === 'pencil' || s.activeTool === 'eraser')
    ) {
      octx.save();
      octx.strokeStyle = 'rgba(0,0,0,0.75)';
      octx.lineWidth = Math.max(1, 1.2 / s.zoom);
      octx.beginPath();
      octx.arc(cursorDoc.x, cursorDoc.y, s.brushSize / 2, 0, Math.PI * 2);
      octx.stroke();
      octx.strokeStyle = 'rgba(255,255,255,0.85)';
      octx.beginPath();
      octx.arc(cursorDoc.x, cursorDoc.y, Math.max(0.5, s.brushSize / 2 - 1 / s.zoom), 0, Math.PI * 2);
      octx.stroke();
      octx.restore();
    }
  };

  useEffect(() => {
    redraw();
  });

  const toDocCoords = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const rect = c.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * s.width,
      y: ((clientY - rect.top) / rect.height) * s.height,
    };
  };

  const applySelectionClip = (ctx: CanvasRenderingContext2D, layerX: number, layerY: number) => {
    const sel = s.selection;
    if (!sel) return;
    ctx.beginPath();
    if (sel.kind === 'rect') {
      ctx.rect(sel.x - layerX, sel.y - layerY, sel.w, sel.h);
    } else if (sel.kind === 'ellipse') {
      ctx.ellipse(
        sel.x - layerX + sel.w / 2,
        sel.y - layerY + sel.h / 2,
        Math.abs(sel.w / 2),
        Math.abs(sel.h / 2),
        0,
        0,
        Math.PI * 2
      );
    } else if (sel.kind === 'poly' && sel.points.length > 2) {
      ctx.moveTo(sel.points[0].x - layerX, sel.points[0].y - layerY);
      for (let i = 1; i < sel.points.length; i++) {
        ctx.lineTo(sel.points[i].x - layerX, sel.points[i].y - layerY);
      }
      ctx.closePath();
    } else if (sel.kind === 'mask') {
      ctx.rect(sel.x - layerX, sel.y - layerY, sel.w, sel.h);
    }
    ctx.clip();
  };

  const stampBrushDab = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    isEraser: boolean,
    isPencil: boolean
  ) => {
    const radius = Math.max(0.5, s.brushSize / 2);
    ctx.save();
    ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    ctx.globalAlpha = s.brushOpacity / 100;

    if (isPencil || s.brushHardness >= 95) {
      ctx.fillStyle = isEraser ? '#000000' : s.fgColor;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const inner = (s.brushHardness / 100) * radius;
      const grad = ctx.createRadialGradient(x, y, inner, x, y, radius);
      const col = isEraser ? 'rgba(0,0,0,' : hexToRgbaPrefix(s.fgColor);
      grad.addColorStop(0, `${col}1)`);
      grad.addColorStop(1, `${col}0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setCanvasMenu(null);
    if (e.button === 1 || spacePressed || s.activeTool === 'hand') {
      const startX = e.clientX;
      const startY = e.clientY;
      const origPanX = s.panX;
      const origPanY = s.panY;
      const onMove = (ev: MouseEvent) => {
        s.setPan(origPanX + (ev.clientX - startX), origPanY + (ev.clientY - startY));
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      return;
    }

    if (e.button !== 0) return;
    const pt = toDocCoords(e.clientX, e.clientY);

    if (s.activeTool === 'zoom') {
      s.setZoom(e.altKey ? s.zoom * 0.8 : s.zoom * 1.25);
      return;
    }

    if (s.activeTool === 'eyedropper') {
      const comp = renderDocumentComposite(s.width, s.height, s.layers);
      const cctx = comp.getContext('2d');
      if (cctx) {
        const px = Math.max(0, Math.min(s.width - 1, Math.floor(pt.x)));
        const py = Math.max(0, Math.min(s.height - 1, Math.floor(pt.y)));
        const d = cctx.getImageData(px, py, 1, 1).data;
        const hex = `#${[d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
        s.setFgColor(hex);
        s.showToast(`Renk seçildi: ${hex.toUpperCase()}`);
      }
      return;
    }

    if (s.activeTool === 'text') {
      setTextInputPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
      setDraftText('');
      return;
    }

    if (s.activeTool === 'move') {
      if (!activeLayer || activeLayer.locked) return;
      const startPt = pt;
      const origX = activeLayer.x;
      const origY = activeLayer.y;
      const origW = activeLayer.width;
      const origH = activeLayer.height;
      const origShapeW = activeLayer.shapeData?.width ?? origW;
      const origShapeH = activeLayer.shapeData?.height ?? origH;

      const bounds = getLayerBounds(activeLayer, canvasRef.current?.getContext('2d') || undefined);
      const handleThreshold = 14 / s.zoom;
      const isCornerSE =
        s.freeTransformMode &&
        Math.abs(pt.x - (bounds.x + bounds.w)) < handleThreshold &&
        Math.abs(pt.y - (bounds.y + bounds.h)) < handleThreshold;

      let moved = false;
      const onMove = (ev: MouseEvent) => {
        const cur = toDocCoords(ev.clientX, ev.clientY);
        const dx = cur.x - startPt.x;
        const dy = cur.y - startPt.y;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) moved = true;
        if (isCornerSE) {
          if (activeLayer.kind === 'shape' && activeLayer.shapeData) {
            s.updateLayer(activeLayer.id, {
              shapeData: {
                ...activeLayer.shapeData,
                width: Math.max(8, Math.round(origShapeW + dx)),
                height: Math.max(8, Math.round(origShapeH + dy)),
              },
            });
          } else {
            s.updateLayer(activeLayer.id, {
              width: Math.max(12, Math.round(origW + dx)),
              height: Math.max(12, Math.round(origH + dy)),
            });
          }
        } else {
          s.updateLayer(activeLayer.id, {
            x: Math.round(origX + dx),
            y: Math.round(origY + dy),
          });
        }
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (moved) s.commitHistory(isCornerSE ? 'Boyutlandır' : 'Taşı');
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      return;
    }

    if (
      s.activeTool === 'marqueeRect' ||
      s.activeTool === 'marqueeEllipse' ||
      s.activeTool === 'lasso' ||
      s.activeTool === 'crop' ||
      s.activeTool === 'shape' ||
      s.activeTool === 'gradient'
    ) {
      const kind = s.activeTool;
      const pts = kind === 'lasso' ? [pt] : undefined;
      let latest = { kind, x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y, points: pts };
      setDragPreview(latest);

      const onMove = (ev: MouseEvent) => {
        const cur = toDocCoords(ev.clientX, ev.clientY);
        if (kind === 'lasso' && latest.points) {
          latest = { ...latest, x1: cur.x, y1: cur.y, points: [...latest.points, cur] };
        } else {
          latest = { ...latest, x1: cur.x, y1: cur.y };
        }
        setDragPreview(latest);
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        setDragPreview(null);

        const x = Math.round(Math.min(latest.x0, latest.x1));
        const y = Math.round(Math.min(latest.y0, latest.y1));
        const w = Math.round(Math.abs(latest.x1 - latest.x0));
        const h = Math.round(Math.abs(latest.y1 - latest.y0));

        if (kind === 'marqueeRect') {
          s.setSelection(w > 3 && h > 3 ? { kind: 'rect', x, y, w, h } : null);
        } else if (kind === 'marqueeEllipse') {
          s.setSelection(w > 3 && h > 3 ? { kind: 'ellipse', x, y, w, h } : null);
        } else if (kind === 'lasso' && latest.points && latest.points.length > 3) {
          s.setSelection({ kind: 'poly', points: latest.points });
        } else if (kind === 'crop') {
          if (w > 10 && h > 10) setCropRect({ x: Math.max(0, x), y: Math.max(0, y), w, h });
        } else if (kind === 'shape') {
          if (w < 4 && h < 4) return;
          const newLayer: Layer = {
            id: `shape-${crypto.randomUUID().slice(0, 8)}`,
            name: `Şekil (${s.shapeKind})`,
            kind: 'shape',
            visible: true,
            locked: false,
            opacity: 1,
            blendMode: 'source-over',
            x: s.shapeKind === 'line' ? Math.round(latest.x0) : x,
            y: s.shapeKind === 'line' ? Math.round(latest.y0) : y,
            width: w,
            height: h,
            rotation: 0,
            shapeData: {
              shapeKind: s.shapeKind,
              width: s.shapeKind === 'line' ? Math.round(latest.x1 - latest.x0) : w,
              height: s.shapeKind === 'line' ? Math.round(latest.y1 - latest.y0) : h,
              fill: s.fgColor,
              fillEnabled: s.shapeFillEnabled,
              stroke: s.bgColor,
              strokeEnabled: s.shapeStrokeEnabled,
              strokeWidth: s.shapeStrokeWidth,
              cornerRadius: s.shapeCornerRadius,
            },
          };
          s.addShapeLayer(newLayer);
        } else if (kind === 'gradient') {
          if (!activeLayer || activeLayer.kind !== 'raster' || activeLayer.locked) {
            s.showToast('Gradyan uygulamak için kilitsiz bir raster katmanı seçin.');
            return;
          }
          const c = getLayerCanvas(activeLayer.id, activeLayer.width, activeLayer.height);
          const ctx = c.getContext('2d');
          if (!ctx) return;
          ctx.save();
          applySelectionClip(ctx, activeLayer.x, activeLayer.y);
          const grad = ctx.createLinearGradient(
            latest.x0 - activeLayer.x,
            latest.y0 - activeLayer.y,
            latest.x1 - activeLayer.x,
            latest.y1 - activeLayer.y
          );
          grad.addColorStop(0, s.fgColor);
          grad.addColorStop(1, s.bgColor);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.restore();
          s.commitHistory('Gradyan');
          redraw();
        }
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      return;
    }

    // Raster-only editing tools
    if (!activeLayer || activeLayer.kind !== 'raster' || activeLayer.locked) {
      s.showToast('Çizim/dolgu için kilitsiz bir raster katmanı seçin veya yeni katman ekleyin.');
      return;
    }

    const layerCanvas = getLayerCanvas(activeLayer.id, activeLayer.width, activeLayer.height);
    const lctx = layerCanvas.getContext('2d');
    if (!lctx) return;

    if (s.activeTool === 'bucket') {
      const lx = pt.x - activeLayer.x;
      const ly = pt.y - activeLayer.y;
      floodFillCanvas(lctx, lx, ly, s.fgColor, s.bucketTolerance);
      s.commitHistory('Boya Kovası');
      redraw();
      return;
    }

    if (s.activeTool === 'wand') {
      // Quick bounding magic wand selection around clicked region
      s.setSelection({
        kind: 'rect',
        x: Math.max(0, Math.round(pt.x - 40)),
        y: Math.max(0, Math.round(pt.y - 40)),
        w: Math.min(80, s.width),
        h: Math.min(80, s.height),
      });
      return;
    }

    if (s.activeTool === 'brush' || s.activeTool === 'pencil' || s.activeTool === 'eraser') {
      const isEraser = s.activeTool === 'eraser';
      const isPencil = s.activeTool === 'pencil';
      lctx.save();
      applySelectionClip(lctx, activeLayer.x, activeLayer.y);

      let prevX = pt.x - activeLayer.x;
      let prevY = pt.y - activeLayer.y;
      stampBrushDab(lctx, prevX, prevY, isEraser, isPencil);
      redraw();

      const onMove = (ev: MouseEvent) => {
        const cur = toDocCoords(ev.clientX, ev.clientY);
        const cx = cur.x - activeLayer.x;
        const cy = cur.y - activeLayer.y;
        const dist = Math.hypot(cx - prevX, cy - prevY);
        const step = Math.max(1, s.brushSize * 0.22);
        const steps = Math.max(1, Math.ceil(dist / step));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          stampBrushDab(
            lctx,
            prevX + (cx - prevX) * t,
            prevY + (cy - prevY) * t,
            isEraser,
            isPencil
          );
        }
        prevX = cx;
        prevY = cy;
        setCursorDoc(cur);
        redraw();
      };

      const onUp = () => {
        lctx.restore();
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        s.commitHistory(isEraser ? 'Silgi' : isPencil ? 'Kalem' : 'Fırça');
        redraw();
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    }
  };

  const commitText = () => {
    if (textInputPos && draftText.trim()) {
      const newLayer: Layer = {
        id: `text-${crypto.randomUUID().slice(0, 8)}`,
        name: draftText.trim().slice(0, 22),
        kind: 'text',
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'source-over',
        x: textInputPos.x,
        y: textInputPos.y,
        width: 200,
        height: s.fontSize * 1.4,
        rotation: 0,
        textData: {
          text: draftText,
          fontFamily: s.fontFamily,
          fontSize: s.fontSize,
          color: s.fgColor,
          bold: s.fontBold,
          italic: s.fontItalic,
          align: 'left',
        },
      };
      s.addTextLayer(newLayer);
    }
    setTextInputPos(null);
    setDraftText('');
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) {
      e.preventDefault();
      s.setZoom(s.zoom * (e.deltaY < 0 ? 1.12 : 0.89));
    }
  };

  const handleStageContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    const pt = toDocCoords(e.clientX, e.clientY);
    const ctx = canvasRef.current?.getContext('2d') || undefined;
    const hitLayers = s.layers.filter((l) => {
      if (!l.visible) return false;
      const b = getLayerBounds(l, ctx);
      return pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h;
    });
    setCanvasMenu({ x: e.clientX, y: e.clientY, hitLayers });
  };

  return (
    <main className="flex-1 bg-[#1b1b1b] flex flex-col min-w-0 min-h-0 overflow-hidden relative">
      {/* Classic Photoshop Document Tab Bar */}
      <div className="h-7 bg-[#242424] border-b border-[#161616] px-2 flex items-end justify-between text-[11px] select-none shrink-0">
        <div className="flex items-end gap-1 h-full pt-1">
          <div className="h-full px-3 bg-[#323232] border-t-2 border-t-[#1473e6] border-x border-[#161616] flex items-center gap-2 text-[#f0f0f0]">
            <span className="font-medium truncate max-w-[180px]">{s.docName}</span>
            <span className="text-[10px] font-mono text-[#9a9a9a]">
              @ {Math.round(s.zoom * 100)}% (RGB/8)
            </span>
          </div>
          <button
            onClick={() => s.setNewDocModalOpen(true)}
            title="Yeni Belge (Ctrl+N)"
            className="h-6 px-2 text-[#9a9a9a] hover:text-white hover:bg-[#2c2c2c] cursor-pointer"
          >
            +
          </button>
        </div>
        <span className="text-[10px] font-mono text-[#8a8a8a] pb-1 hidden sm:inline">
          {s.width} × {s.height} px
        </span>
      </div>

      {/* Crop Confirmation Banner */}
      {cropRect && (
        <div className="h-9 bg-[#2c2c2c] border-b border-[#1473e6] px-3 flex items-center justify-between text-xs z-20">
          <span>
            Kırpma Alanı: {cropRect.w} × {cropRect.h} px
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setCropRect(null)}
              className="px-2.5 py-1 rounded bg-[#32343c] hover:bg-[#3e414b] cursor-pointer"
            >
              İptal (Esc)
            </button>
            <button
              onClick={() => {
                s.cropCanvas(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
                setCropRect(null);
              }}
              className="px-3 py-1 rounded bg-[#3b82f6] text-white font-semibold cursor-pointer"
            >
              Kırpmayı Uygula (Enter)
            </button>
          </div>
        </div>
      )}

      {/* Viewport Stage */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onContextMenu={handleStageContextMenu}
        onMouseMove={(e) => setCursorDoc(toDocCoords(e.clientX, e.clientY))}
        onMouseLeave={() => setCursorDoc(null)}
        className={`flex-1 overflow-hidden flex items-center justify-center relative ${
          spacePressed || s.activeTool === 'hand'
            ? 'cursor-grab active:cursor-grabbing'
            : s.activeTool === 'move'
              ? 'cursor-move'
              : s.activeTool === 'text'
                ? 'cursor-text'
                : 'cursor-crosshair'
        }`}
      >
        <div
          className="relative shadow-2xl shadow-black/80 ps-checker border border-[#3c3f49]"
          style={{
            width: s.width * s.zoom,
            height: s.height * s.zoom,
            transform: `translate(${s.panX}px, ${s.panY}px)`,
          }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
            style={{ imageRendering: s.zoom >= 3 ? 'pixelated' : 'auto' }}
          />
          <canvas
            ref={overlayRef}
            className="w-full h-full block absolute inset-0 pointer-events-none"
          />
        </div>

        {/* Contextual Right-Click Menu (Photoshop / Photopea Standards) */}
        {canvasMenu && (
          <div
            className="fixed z-50 w-60 bg-[#2c2c2c] border border-[#181818] rounded-[2px] shadow-2xl py-1 text-xs text-[#e5e5e5]"
            style={{
              left: Math.min(window.innerWidth - 250, canvasMenu.x),
              top: Math.min(window.innerHeight - 310, canvasMenu.y),
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {s.selection ? (
              <>
                <button
                  onClick={() => {
                    s.setSelection(null);
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>Seçimi Kaldır</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+D</span>
                </button>
                <button
                  onClick={() => {
                    s.fillSelectionOrLayer(s.fgColor, 'Ön Planla Doldur');
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>Ön Planla Doldur</span>
                  <span className="font-mono text-[10px] opacity-65">Alt+⌫</span>
                </button>
                <button
                  onClick={() => {
                    s.fillSelectionOrLayer(s.bgColor, 'Arka Planla Doldur');
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>Arka Planla Doldur</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+⌫</span>
                </button>
                <button
                  onClick={() => {
                    s.clearSelectionOrActiveLayer();
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>Seçim İçini Sil</span>
                  <span className="font-mono text-[10px] opacity-65">Del</span>
                </button>
                {s.selection.kind === 'rect' && (
                  <>
                    <div className="my-1 border-t border-[#3a3a3a]" />
                    <button
                      onClick={() => {
                        if (s.selection?.kind === 'rect') {
                          s.cropCanvas(s.selection.x, s.selection.y, s.selection.w, s.selection.h);
                        }
                        setCanvasMenu(null);
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white cursor-pointer"
                    >
                      Seçime Kırp
                    </button>
                  </>
                )}
              </>
            ) : s.activeTool === 'brush' || s.activeTool === 'pencil' || s.activeTool === 'eraser' ? (
              <div className="p-2.5 space-y-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9a9a9a]">
                  Fırça Ayarları
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span>Boyut</span>
                    <span className="font-mono">{s.brushSize} px</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={160}
                    value={s.brushSize}
                    onChange={(e) => s.setToolOption({ brushSize: Number(e.target.value) })}
                    className="w-full"
                  />
                  <div className="flex gap-1 pt-0.5">
                    {[6, 18, 40, 80].map((sz) => (
                      <button
                        key={sz}
                        onClick={() => s.setToolOption({ brushSize: sz })}
                        className={`flex-1 py-0.5 rounded-[2px] text-[10px] font-mono border cursor-pointer ${
                          s.brushSize === sz
                            ? 'bg-[#1473e6] border-[#1473e6] text-white'
                            : 'bg-[#1e1e1e] border-[#3a3a3a] text-[#d4d4d4]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
                {s.activeTool !== 'pencil' && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span>Sertlik</span>
                      <span className="font-mono">{s.brushHardness}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={s.brushHardness}
                      onChange={(e) => s.setToolOption({ brushHardness: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span>Opaklık</span>
                    <span className="font-mono">{s.brushOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={s.brushOpacity}
                    onChange={(e) => s.setToolOption({ brushOpacity: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div className="border-t border-[#3a3a3a] pt-1.5 flex gap-1">
                  <button
                    onClick={() => {
                      s.addRasterLayer();
                      setCanvasMenu(null);
                    }}
                    className="flex-1 py-1 rounded-[2px] bg-[#1e1e1e] hover:bg-[#1473e6] text-[11px] cursor-pointer"
                  >
                    Yeni Katman
                  </button>
                  <button
                    onClick={() => {
                      s.setZoom(Math.min(0.9, 760 / Math.max(s.width, s.height)));
                      s.setPan(0, 0);
                      setCanvasMenu(null);
                    }}
                    className="flex-1 py-1 rounded-[2px] bg-[#1e1e1e] hover:bg-[#1473e6] text-[11px] cursor-pointer"
                  >
                    Ekrana Sığdır
                  </button>
                </div>
              </div>
            ) : (
              <>
                {canvasMenu.hitLayers.length > 0 && (
                  <>
                    <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#9a9a9a]">
                      İmleç Altındaki Katmanlar
                    </div>
                    {canvasMenu.hitLayers.slice(0, 5).map((hl) => (
                      <button
                        key={hl.id}
                        onClick={() => {
                          s.selectLayer(hl.id);
                          setCanvasMenu(null);
                        }}
                        className="w-full px-3 py-1 text-left hover:bg-[#1473e6] hover:text-white flex items-center justify-between cursor-pointer"
                      >
                        <span className="truncate">{hl.name}</span>
                        {hl.id === s.activeLayerId && <span className="text-[10px]">✓</span>}
                      </button>
                    ))}
                    <div className="my-1 border-t border-[#3a3a3a]" />
                  </>
                )}
                <button
                  onClick={() => {
                    s.setActiveTool('move');
                    s.setFreeTransformMode(!s.freeTransformMode);
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>Serbest Dönüşüm</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+T</span>
                </button>
                <button
                  onClick={() => {
                    s.duplicateActiveLayer();
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>Katmanı Çoğalt</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+J</span>
                </button>
                {activeLayer && activeLayer.kind !== 'raster' && (
                  <button
                    onClick={() => {
                      s.rasterizeLayer(activeLayer.id);
                      setCanvasMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white cursor-pointer"
                  >
                    Katmanı Rasterleştir
                  </button>
                )}
                <button
                  onClick={() => {
                    if (activeLayer) s.mergeDown(activeLayer.id);
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>Aşağı Birleştir</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+E</span>
                </button>
                <div className="my-1 border-t border-[#3a3a3a]" />
                <button
                  onClick={() => {
                    s.toggleGrid();
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>{s.showGrid ? 'Izgarayı Gizle' : 'Izgarayı Göster'}</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+'</span>
                </button>
                <button
                  onClick={() => {
                    s.setZoom(Math.min(0.9, 760 / Math.max(s.width, s.height)));
                    s.setPan(0, 0);
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>Ekrana Sığdır</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+0</span>
                </button>
                <button
                  onClick={() => {
                    s.setZoom(1);
                    s.setPan(0, 0);
                    setCanvasMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#1473e6] hover:text-white flex justify-between cursor-pointer"
                >
                  <span>%100 Gerçek Boyut</span>
                  <span className="font-mono text-[10px] opacity-65">Ctrl+1</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Inline Floating Text Input when Text tool clicked */}
        {textInputPos && (
          <div
            className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="bg-[#25262b] border border-[#3c3f49] rounded-lg p-3 w-80 space-y-2 shadow-2xl">
              <div className="text-xs font-semibold text-[#f1f3f5]">Metin Katmanı Ekle</div>
              <textarea
                autoFocus
                rows={3}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Metni buraya yazın..."
                className="w-full bg-[#18191d] border border-[#3c3f49] rounded p-2 text-xs text-white outline-none focus:border-[#3b82f6]"
              />
              <div className="flex justify-end gap-2 text-xs">
                <button
                  onClick={() => {
                    setTextInputPos(null);
                    setDraftText('');
                  }}
                  className="px-3 py-1 rounded bg-[#32343c] text-[#d1d5db] cursor-pointer"
                >
                  İptal
                </button>
                <button
                  onClick={commitText}
                  className="px-3 py-1 rounded bg-[#3b82f6] text-white font-semibold cursor-pointer"
                >
                  Ekle
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Classic Photoshop Status Bar */}
      <div className="h-6 px-3 bg-[#222222] border-t border-[#161616] flex items-center justify-between text-[11px] font-mono text-[#9a9a9a] shrink-0">
        <div className="flex items-center gap-3">
          <span className="px-1.5 bg-[#1a1a1a] border border-[#323232] text-[#e5e5e5]">{Math.round(s.zoom * 100)}%</span>
          <span>
            Belge: {s.width} × {s.height} px (8 bit)
          </span>
          {cursorDoc && (
            <span className="text-[#d4d4d4]">
              X:{Math.round(cursorDoc.x)} Y:{Math.round(cursorDoc.y)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => s.setZoom(s.zoom * 0.8)} className="hover:text-white cursor-pointer">
            -
          </button>
          <input
            type="range"
            min={0.15}
            max={4}
            step={0.05}
            value={s.zoom}
            onChange={(e) => s.setZoom(Number(e.target.value))}
            className="w-24"
          />
          <button onClick={() => s.setZoom(s.zoom * 1.25)} className="hover:text-white cursor-pointer">
            +
          </button>
        </div>
      </div>
    </main>
  );
};

function hexToRgbaPrefix(hex: string): string {
  const c = hex.replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},`;
}
