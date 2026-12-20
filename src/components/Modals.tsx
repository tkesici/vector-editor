import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import {
  applyRasterAdjustment,
  exportDocumentToSvg,
  renderDocumentComposite,
} from '../utils/canvasOps';
import { exportImageUniversal } from '../utils/platformBridge';

export const Modals: React.FC = () => {
  const s = useEditorStore();

  // New Document State
  const [newName, setNewName] = useState('Yeni Tasarım');
  const [newW, setNewW] = useState(1920);
  const [newH, setNewH] = useState(1080);
  const [newBg, setNewBg] = useState<'white' | 'black' | 'transparent'>('white');

  // Export State
  const [expFmt, setExpFmt] = useState<'png' | 'jpg' | 'webp' | 'svg' | 'pdf' | 'ico'>('png');
  const [expQuality, setExpQuality] = useState(92);

  // Filter Sliders
  const [val1, setVal1] = useState(0);
  const [val2, setVal2] = useState(0);

  const activeLayer = s.layers.find((l) => l.id === s.activeLayerId) || null;

  const handleExport = async () => {
    if (expFmt === 'svg') {
      const svgText = exportDocumentToSvg(s.width, s.height, s.layers);
      const out = await exportImageUniversal({
        format: 'svg',
        defaultName: s.docName || 'tasarim',
        svgText,
      });
      if (out) s.showToast('SVG olarak dışa aktarıldı.');
      s.setExportModalOpen(false);
      return;
    }

    const comp = renderDocumentComposite(s.width, s.height, s.layers);
    if (expFmt === 'ico') {
      const icoCan = document.createElement('canvas');
      icoCan.width = 256;
      icoCan.height = 256;
      icoCan.getContext('2d')?.drawImage(comp, 0, 0, 256, 256);
      const out = await exportImageUniversal({
        format: 'ico',
        defaultName: s.docName || 'favicon',
        dataUrl: icoCan.toDataURL('image/png'),
      });
      if (out) s.showToast('ICO olarak dışa aktarıldı.');
      s.setExportModalOpen(false);
      return;
    }

    if (expFmt === 'jpg') {
      const flat = document.createElement('canvas');
      flat.width = comp.width;
      flat.height = comp.height;
      const fctx = flat.getContext('2d')!;
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(0, 0, flat.width, flat.height);
      fctx.drawImage(comp, 0, 0);
      const out = await exportImageUniversal({
        format: 'jpg',
        defaultName: s.docName || 'tasarim',
        dataUrl: flat.toDataURL('image/jpeg', expQuality / 100),
      });
      if (out) s.showToast('JPG olarak dışa aktarıldı.');
      s.setExportModalOpen(false);
      return;
    }

    const mime = expFmt === 'webp' ? 'image/webp' : 'image/png';
    const out = await exportImageUniversal({
      format: expFmt,
      defaultName: s.docName || 'tasarim',
      dataUrl: comp.toDataURL(mime, expQuality / 100),
    });
    if (out) s.showToast(`${expFmt.toUpperCase()} olarak dışa aktarıldı.`);
    s.setExportModalOpen(false);
  };

  const applyFilter = () => {
    if (!s.filterModal || !activeLayer || activeLayer.kind !== 'raster') {
      s.showToast('Filtre için bir raster katmanı seçin.');
      s.setFilterModal(null);
      return;
    }
    const url = applyRasterAdjustment(
      activeLayer.id,
      activeLayer.width,
      activeLayer.height,
      s.filterModal,
      val1,
      val2
    );
    s.updateLayer(activeLayer.id, { rasterDataUrl: url }, `Filtre: ${s.filterModal}`);
    setVal1(0);
    setVal2(0);
    s.setFilterModal(null);
  };

  return (
    <>
      {s.newDocModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-96 bg-[#2c2c2c] border border-[#181818] rounded-[3px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#242424] border-b border-[#181818] flex items-center justify-between font-semibold">
              <span>Yeni Belge</span>
              <button onClick={() => s.setNewDocModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="text-[11px] text-[#9ca3af]">Belge Adı</label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full mt-1 bg-[#18191d] border border-[#3c3f49] rounded px-2.5 py-1.5"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {[
                  ['Full HD', 1920, 1080],
                  ['1280×720', 1280, 720],
                  ['Instagram 1:1', 1080, 1080],
                  ['4K UHD', 3840, 2160],
                  ['A4', 1240, 1754],
                ].map(([lbl, w, h]) => (
                  <button
                    key={String(lbl)}
                    onClick={() => {
                      setNewW(Number(w));
                      setNewH(Number(h));
                    }}
                    className="px-2 py-1 rounded bg-[#18191d] hover:bg-[#32343c] border border-[#3c3f49] text-[10px] cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-[#9ca3af]">Genişlik (px)</label>
                  <input
                    type="number"
                    min={16}
                    max={8000}
                    value={newW}
                    onChange={(e) => setNewW(Number(e.target.value))}
                    className="w-full mt-1 bg-[#18191d] border border-[#3c3f49] rounded px-2 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#9ca3af]">Yükseklik (px)</label>
                  <input
                    type="number"
                    min={16}
                    max={8000}
                    value={newH}
                    onChange={(e) => setNewH(Number(e.target.value))}
                    className="w-full mt-1 bg-[#18191d] border border-[#3c3f49] rounded px-2 py-1.5 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-[#9ca3af]">Arka Plan İçeriği</label>
                <select
                  value={newBg}
                  onChange={(e) => setNewBg(e.target.value as any)}
                  className="w-full mt-1 bg-[#18191d] border border-[#3c3f49] rounded px-2 py-1.5"
                >
                  <option value="white">Beyaz</option>
                  <option value="black">Siyah</option>
                  <option value="transparent">Şeffaf (Transparent)</option>
                </select>
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#242424] border-t border-[#181818] flex justify-end gap-2">
              <button
                onClick={() => s.setNewDocModalOpen(false)}
                className="px-3 py-1.5 rounded-[2px] bg-[#3a3a3a] hover:bg-[#464646] cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  s.createNewDocument(newName, newW, newH, newBg);
                  s.setNewDocModalOpen(false);
                }}
                className="px-4 py-1.5 rounded-[2px] bg-[#1473e6] hover:bg-[#2281f2] text-white font-semibold cursor-pointer"
              >
                Oluştur
              </button>
            </div>
          </div>
        </div>
      )}

      {s.exportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-96 bg-[#2c2c2c] border border-[#181818] rounded-[3px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#242424] border-b border-[#181818] flex items-center justify-between font-semibold">
              <span>Dışa Aktar</span>
              <button onClick={() => s.setExportModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="text-[11px] text-[#9ca3af]">Dosya Formatı</label>
                <select
                  value={expFmt}
                  onChange={(e) => setExpFmt(e.target.value as any)}
                  className="w-full mt-1 bg-[#18191d] border border-[#3c3f49] rounded px-2.5 py-1.5"
                >
                  <option value="png">PNG (Şeffaf &amp; Kayıpsız)</option>
                  <option value="jpg">JPG / JPEG</option>
                  <option value="webp">WebP</option>
                  <option value="svg">SVG (Vektör &amp; Katmanlar)</option>
                  <option value="pdf">PDF Belgesi</option>
                  <option value="ico">ICO (256px Favicon)</option>
                </select>
              </div>
              {(expFmt === 'jpg' || expFmt === 'webp') && (
                <div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#9ca3af]">Kalite</span>
                    <span className="font-mono">{expQuality}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={expQuality}
                    onChange={(e) => setExpQuality(Number(e.target.value))}
                    className="w-full mt-1"
                  />
                </div>
              )}
              <div className="text-[11px] text-[#9ca3af] font-mono">
                Çıktı Boyutu: {s.width} × {s.height} px
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#242424] border-t border-[#181818] flex justify-end gap-2">
              <button
                onClick={() => s.setExportModalOpen(false)}
                className="px-3 py-1.5 rounded-[2px] bg-[#3a3a3a] hover:bg-[#464646] cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={handleExport}
                className="px-4 py-1.5 rounded-[2px] bg-[#1473e6] hover:bg-[#2281f2] text-white font-semibold cursor-pointer"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {s.filterModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-80 bg-[#2c2c2c] border border-[#181818] rounded-[3px] shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#242424] border-b border-[#181818] flex items-center justify-between font-semibold">
              <span>
                {s.filterModal === 'brightnessContrast'
                  ? 'Parlaklık / Kontrast'
                  : s.filterModal === 'hueSat'
                    ? 'Ton / Doygunluk'
                    : s.filterModal === 'blur'
                      ? 'Bulanıklık (Gaussian Blur)'
                      : 'Pikselleştir (Mosaic)'}
              </span>
              <button onClick={() => s.setFilterModal(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              {s.filterModal === 'brightnessContrast' && (
                <>
                  <div>
                    <div className="flex justify-between">
                      <span>Parlaklık</span>
                      <span className="font-mono">{val1}</span>
                    </div>
                    <input type="range" min={-80} max={80} value={val1} onChange={(e) => setVal1(Number(e.target.value))} className="w-full" />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>Kontrast</span>
                      <span className="font-mono">{val2}</span>
                    </div>
                    <input type="range" min={-80} max={80} value={val2} onChange={(e) => setVal2(Number(e.target.value))} className="w-full" />
                  </div>
                </>
              )}
              {s.filterModal === 'hueSat' && (
                <>
                  <div>
                    <div className="flex justify-between">
                      <span>Ton (Hue)</span>
                      <span className="font-mono">{val1}°</span>
                    </div>
                    <input type="range" min={-180} max={180} value={val1} onChange={(e) => setVal1(Number(e.target.value))} className="w-full" />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>Doygunluk</span>
                      <span className="font-mono">{val2}%</span>
                    </div>
                    <input type="range" min={-100} max={150} value={val2} onChange={(e) => setVal2(Number(e.target.value))} className="w-full" />
                  </div>
                </>
              )}
              {s.filterModal === 'blur' && (
                <div>
                  <div className="flex justify-between">
                    <span>Yarıçap</span>
                    <span className="font-mono">{Math.max(1, val1)} px</span>
                  </div>
                  <input type="range" min={1} max={30} value={Math.max(1, val1)} onChange={(e) => setVal1(Number(e.target.value))} className="w-full" />
                </div>
              )}
              {s.filterModal === 'pixelate' && (
                <div>
                  <div className="flex justify-between">
                    <span>Piksel Boyutu</span>
                    <span className="font-mono">{Math.max(4, val1 || 10)} px</span>
                  </div>
                  <input type="range" min={4} max={50} value={Math.max(4, val1 || 10)} onChange={(e) => setVal1(Number(e.target.value))} className="w-full" />
                </div>
              )}
            </div>
            <div className="px-4 py-2.5 bg-[#242424] border-t border-[#181818] flex justify-end gap-2">
              <button onClick={() => s.setFilterModal(null)} className="px-3 py-1.5 rounded-[2px] bg-[#3a3a3a] cursor-pointer">
                İptal
              </button>
              <button onClick={applyFilter} className="px-4 py-1.5 rounded-[2px] bg-[#1473e6] text-white font-semibold cursor-pointer">
                Uygula
              </button>
            </div>
          </div>
        </div>
      )}

      {s.shortcutsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => s.setShortcutsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#2c2c2c] border border-[#181818] rounded-[3px] shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2.5 bg-[#242424] border-b border-[#181818] flex items-center justify-between font-semibold">
              <span>Klavye Kısayolları (Photoshop / Photopea Standartları)</span>
              <button onClick={() => s.setShortcutsModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 max-h-[68vh] overflow-y-auto divide-y divide-[#363636]">
              {[
                ['V / M / L / W', 'Taşı / Seçim Çerçevesi / Kement / Sihirli Değnek'],
                ['B / P / E / G', 'Fırça (Shift+B: Kalem) / Kalem / Silgi / Kova (Shift+G: Gradyan)'],
                ['U / T / C / I', 'Vektör Şekil / Metin / Kırpma / Damlalık'],
                ['H / Z / Space+Sürükle', 'El Aracı / Yakınlaştır / Geçici Kaydırma'],
                ['X / D', 'Ön-Arka Plan Renklerini Değiştir / Siyah-Beyaz Sıfırla'],
                ['[ / ]', 'Fırça Boyutunu Küçült / Büyüt'],
                ['Alt+Backspace / Ctrl+Backspace', 'Ön Plan / Arka Plan Rengiyle Doldur'],
                ['Ctrl+T / Enter / Esc', 'Serbest Dönüşüm / Uygula / İptal Et'],
                ['Ctrl+D / Ctrl+A', 'Seçimi Kaldır / Tümünü Seç'],
                ['Ctrl+] / Ctrl+[', 'Katmanı Üste / Alta Taşı (Shift: En Üst / En Alt)'],
                ['Ctrl+J / Ctrl+E / Ctrl+C / Ctrl+V', 'Katmanı Çoğalt / Birleştir / Kopyala / Yapıştır'],
                ['Oklar / Shift+Oklar', 'Taşıma Aracında 1px / 10px Hassas Kaydırma'],
                ['1–9 / 0', 'Taşıma Aracında Katman Opaklığı (%10..%90 / %100)'],
                ["Ctrl+' / Ctrl+0 / Ctrl+1", "Izgarayı Aç-Kapat / Ekrana Sığdır / %100 Boyut"],
                ['Ctrl+Z / Ctrl+Shift+Z / Ctrl+S', 'Geri Al / Yinele / Projeyi Kaydet (.ved)'],
              ].map(([k, d]) => (
                <div key={k} className="py-1.5 flex items-center justify-between gap-4">
                  <span className="text-[#d4d4d4]">{d}</span>
                  <kbd className="px-2 py-0.5 rounded-[2px] bg-[#1e1e1e] border border-[#3a3a3a] font-mono text-[10px] text-white shrink-0">
                    {k}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
