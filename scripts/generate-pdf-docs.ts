import { app, BrowserWindow } from 'electron';
import fs from 'fs';
import path from 'path';

const TEST_USER_DATA = path.resolve('dist-electron/.pdf-userdata');
fs.mkdirSync(TEST_USER_DATA, { recursive: true });
app.setPath('userData', TEST_USER_DATA);

function loadImgDataUri(fileName: string): string {
  const fullPath = path.resolve('docs/screenshots', fileName);
  const b64 = fs.readFileSync(fullPath).toString('base64');
  return `data:image/png;base64,${b64}`;
}

app.whenReady().then(async () => {
  const imgMain = loadImgDataUri('01-ana-calisma-alani.png');
  const imgTransform = loadImgDataUri('02-katman-ve-serbest-donusum.png');
  const imgSelectBrush = loadImgDataUri('03-secim-ve-firca-araclari.png');
  const imgFilter = loadImgDataUri('04-filtre-ve-renk-ayarlari.png');
  const imgExport = loadImgDataUri('05-disa-aktar-penceresi.png');

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>Vector Editor — Kullanım Kılavuzu</title>
  <style>
    @page { size: A4; margin: 15mm 14mm 17mm 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #18181b;
      background: #ffffff;
      font-size: 9.8pt;
      line-height: 1.5;
      margin: 0;
    }
    h1, h2, h3, h4 { color: #111318; margin: 0; font-weight: 700; break-after: avoid; }
    h2 {
      font-size: 13.5pt;
      padding-bottom: 4px;
      border-bottom: 2px solid #262626;
      margin: 14px 0 9px 0;
      display: flex;
      align-items: center;
      gap: 7px;
    }
    h2 .num {
      background: #1473e6;
      color: #ffffff;
      font-size: 8.5pt;
      padding: 2px 7px;
      border-radius: 3px;
    }
    h3 { font-size: 10.5pt; margin: 10px 0 4px 0; color: #1e293b; }
    p { margin: 0 0 7px 0; color: #27272a; }
    ul, ol { margin: 4px 0 9px 0; padding-left: 18px; }
    li { margin-bottom: 3.5px; }
    code, kbd {
      font-family: 'Consolas', monospace;
      font-size: 8.5pt;
      background: #f4f4f5;
      border: 1px solid #d4d4d8;
      border-radius: 3px;
      padding: 1px 4px;
      color: #18181b;
    }
    .page-break { page-break-before: always; }
    .avoid-break { break-inside: avoid; }

    .cover {
      background: #262626;
      color: #f4f4f5;
      border-radius: 6px;
      padding: 18px 22px;
      margin-bottom: 12px;
      border: 1px solid #181818;
    }
    .cover h1 { color: #ffffff; font-size: 19pt; letter-spacing: -0.02em; }
    .cover p { color: #d4d4d8; margin: 5px 0 0 0; font-size: 9.8pt; }
    .badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .badge {
      background: #323232;
      border: 1px solid #404040;
      color: #e4e4e7;
      font-size: 8pt;
      padding: 3px 8px;
      border-radius: 3px;
      font-family: 'Consolas', monospace;
    }
    .badge.accent { background: #1473e6; border-color: #1473e6; color: #fff; font-weight: 600; }

    .shot-box {
      border: 1px solid #d4d4d8;
      border-radius: 6px;
      overflow: hidden;
      background: #1b1b1b;
      margin: 8px 0 10px 0;
      break-inside: avoid;
    }
    .shot-box img { width: 100%; display: block; }
    .shot-caption {
      background: #f4f4f5;
      border-top: 1px solid #d4d4d8;
      padding: 5px 9px;
      font-size: 8.5pt;
      color: #3f3f46;
    }

    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin: 8px 0;
      break-inside: avoid;
    }
    .card {
      border: 1px solid #e4e4e7;
      background: #fafafa;
      border-radius: 5px;
      padding: 8px 10px;
    }
    .card-title { font-weight: 700; font-size: 9.5pt; color: #111827; margin-bottom: 3px; }
    .card p { font-size: 8.8pt; margin: 0; color: #3f3f46; }

    .callout {
      border-left: 3.5px solid #1473e6;
      background: #eff6ff;
      padding: 8px 11px;
      border-radius: 0 5px 5px 0;
      margin: 9px 0;
      font-size: 9.2pt;
      break-inside: avoid;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0 10px 0;
      font-size: 8.7pt;
      break-inside: avoid;
    }
    th {
      background: #262626;
      color: #ffffff;
      text-align: left;
      padding: 5px 7px;
      font-weight: 600;
    }
    td {
      border-bottom: 1px solid #e4e4e7;
      padding: 4.5px 7px;
      vertical-align: top;
    }
    tr:nth-child(even) td { background: #fafafa; }
  </style>
</head>
<body>

  <!-- PAGE 1: COVER + MAIN WORKSPACE -->
  <div class="cover">
    <h1>Vector Editor — Resimli Kullanım Kılavuzu</h1>
    <p>Katman tabanlı klasik masaüstü ve web grafik, afiş, vektör şekil ve fotoğraf düzenleme stüdyosu</p>
    <div class="badges">
      <span class="badge accent">Web: tkesici.github.io/vector-editor</span>
      <span class="badge">Windows (.exe) &amp; macOS (.dmg)</span>
      <span class="badge">HTML5 Canvas 2D • 60 FPS</span>
      <span class="badge">.ved Proje + PNG / JPG / WebP / SVG</span>
    </div>
  </div>

  <p>
    <strong>Vector Editor</strong>; Adobe Photoshop ve Photopea'nın tanıdık karanlık oda (<em>Classic Darkroom</em>) çalışma düzenini hem
    <strong>kurulumsuz tarayıcıda (GitHub Pages)</strong> hem de <strong>Windows / macOS masaüstü uygulaması</strong> olarak sunan açık kaynaklı bir grafik düzenleyicidir.
    Tüm fırça, seçim, filtre, vektör şekil ve katman işlemleri doğrudan cihazınızda sıfır gecikmeyle işlenir.
  </p>

  <h2><span class="num">01</span> Çalışma Alanı ve Arayüz Bölgeleri</h2>

  <div class="shot-box">
    <img src="${imgMain}" alt="Vector Editor Ana Çalışma Alanı" />
    <div class="shot-caption">
      <strong>Şekil 1:</strong> Vector Editor P1 Classic Darkroom arayüzü — Üst Menü &amp; Seçenek Çubuğu, 2 sütunlu Sol Araç Kutusu, Belge Sekmesi, Canlı Lüminans Histogramı, Katman Yığını ve Geçmiş (History).
    </div>
  </div>

  <div class="two-col">
    <div class="card">
      <div class="card-title">1. Üst Menü ve Seçenek Çubuğu</div>
      <p><strong>Dosya, Düzenle, Görüntü, Katman, Filtre, Görünüm</strong> menüleri hemen altında aktif aracın Boyut, Sertlik, Opaklık, Şekil Türü veya Yazı Tipi ayarlarını gösterir.</p>
    </div>
    <div class="card">
      <div class="card-title">2. Çift Sütunlu Araç Kutusu &amp; Renk Çipleri</div>
      <p>Sol üstteki <code>&lt;&gt;</code> düğmesiyle 1 veya 2 sütuna daraltılabilir. En altta Ön Plan / Arka Plan renk kutuları, <code>X</code> takas ve <code>D</code> sıfırlama tuşları yer alır.</p>
    </div>
    <div class="card">
      <div class="card-title">3. Belge Sekmesi ve Tuval Sahnesi</div>
      <p>Tuvalin üstünde belge adı, yakınlaştırma yüzdesi ve yeni belge (<code>+</code>) düğmesi; en altta piksel koordinatları (<code>X/Y</code>) ile zoom çubuğu bulunur.</p>
    </div>
    <div class="card">
      <div class="card-title">4. Canlı Histogram, Katmanlar &amp; Geçmiş</div>
      <p>Sağ üstte belge parlaklık dağılımını gerçek zamanlı çizen <strong>LUMA Histogram</strong> ve renk örnekleri; ortada Karışım Modlu <strong>Katmanlar</strong>; altta tıklanabilir <strong>Geçmiş</strong> adımları bulunur.</p>
    </div>
  </div>

  <!-- PAGE 2: TOOLS + LAYERS & TRANSFORM -->
  <div class="page-break"></div>
  <h2><span class="num">02</span> Araç Kutusu, Katmanlar ve Serbest Dönüşüm</h2>

  <table>
    <thead>
      <tr>
        <th style="width:24%;">Araç &amp; Kısayol</th>
        <th style="width:38%;">Görevi ve Seçenekleri</th>
        <th style="width:38%;">Önerilen Kullanım Alanı</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Taşı / Dönüştür</strong> <code>V</code></td>
        <td>Katmanı sürükler; <code>Ctrl+T</code> ile köşe tutamaçlarından ölçeklendirir.</td>
        <td>Metin, şekil veya yapıştırılan görselleri hizalama</td>
      </tr>
      <tr>
        <td><strong>Seçim Araçları</strong> <code>M</code> / <code>L</code> / <code>W</code></td>
        <td>Dikdörtgen, Elips, Serbest Kement (Çokgen) ve Sihirli Değnek (Tolerans ayarlı).</td>
        <td>Bölgesel silme, kopyalama veya renk seçimi (<code>Delete</code>)</td>
      </tr>
      <tr>
        <td><strong>Kırpma</strong> <code>C</code> &amp; <strong>Damlalık</strong> <code>I</code></td>
        <td><code>Enter</code> ile belgeyi seçilen alana kırpar; tuvalden piksel rengi çeker.</td>
        <td>Fotoğraf kadrajlama ve marka renk kodunu yakalama</td>
      </tr>
      <tr>
        <td><strong>Fırça</strong> <code>B</code>, <strong>Kalem</strong> <code>P</code>, <strong>Silgi</strong> <code>E</code></td>
        <td>Boyut (1–160px), Sertlik ve Opaklık kontrollü piksel boyama; <code>[</code> / <code>]</code> boyut ayarı.</td>
        <td>Serbest çizim, rötüş ve şeffaf maske temizleme</td>
      </tr>
      <tr>
        <td><strong>Kova</strong> <code>G</code> &amp; <strong>Gradyan</strong></td>
        <td>Aynı renkteki bitişik alanı doldurur veya iki renk arası lineer geçiş uygular.</td>
        <td>Arka plan boyama ve yumuşak renk geçişleri oluşturma</td>
      </tr>
      <tr>
        <td><strong>Vektör Şekil</strong> <code>U</code> &amp; <strong>Metin</strong> <code>T</code></td>
        <td>Dikdörtgen, Yuvarlak Kart, Elips, Çizgi ve düzenlenebilir yazı tipi / kalın / italik metin.</td>
        <td>Logo, buton, rozet, afiş başlığı ve UI kart tasarımı</td>
      </tr>
      <tr>
        <td><strong>El</strong> <code>H</code> / <code>Space</code> &amp; <strong>Büyüteç</strong> <code>Z</code></td>
        <td>Tuvali kaydırır ve piksel düzeyinde inceleme için yakınlaştırır / uzaklaştırır.</td>
        <td>Büyük yüksek çözünürlüklü projelerde gezinme</td>
      </tr>
    </tbody>
  </table>

  <div class="shot-box">
    <img src="${imgTransform}" alt="Katman Özellikleri ve Serbest Dönüşüm" />
    <div class="shot-caption">
      <strong>Şekil 2:</strong> <code>Özellikler</code> sekmesinden seçili Metin veya Vektör Şekil katmanlarının yazı tipi, boyutu, dolgusu ve köşe yarıçapı anında güncellenebilir; <code>Ctrl+T</code> ile Serbest Dönüşüm kutusu açılır.
    </div>
  </div>

  <div class="callout">
    <strong>Katman Düzeni İpucu:</strong> Her şekil ve metin bağımsız katman olarak eklenir. Sağ paneldeki <strong>Karışım Modu</strong> açılır menüsünden <code>Multiply</code>, <code>Screen</code>, <code>Overlay</code> gibi efektleri deneyebilir; <strong>Yukarı / Aşağı</strong> oklarıyla sıralamayı değiştirebilirsiniz.
  </div>

  <!-- PAGE 3: WORKED EXAMPLE PROJECT -->
  <div class="page-break"></div>
  <h2><span class="num">03</span> Uygulamalı Örnek: Sıfırdan Kampanya Afişi Tasarlama</h2>
  <p>
    Aşağıdaki adım adım örnekte, Vector Editor içindeki tüm temel araçları kullanarak 5 dakikada çok katmanlı bir banner/afiş tasarımını nasıl oluşturacağınız gösterilmektedir.
  </p>

  <ol>
    <li>
      <strong>Yeni Belge Oluşturma (<code>Ctrl+N</code>):</strong>
      <em>Dosya → Yeni Tuval</em> (veya belge sekmesindeki <code>+</code> simgesi) üzerinden <strong>1280×720</strong> boyutunda ve <strong>Beyaz</strong> arka planlı yeni bir çalışma açın.
    </li>
    <li>
      <strong>Vektör Ana Kart Ekleme (<code>U</code>):</strong>
      Sol araç kutusundan <strong>Vektör Şekil (<code>U</code>)</strong> aracını seçin. Üst seçenek çubuğundan <strong>Yuvarlak</strong> tipini ve sağ paletteki canlı mavi (<code>#1473e6</code>) rengi seçip tuvalin sol tarafına sürükleyerek bir kart çizin.
    </li>
    <li>
      <strong>Vurgu Dairesi Ekleme:</strong>
      Üst seçenekten şekil türünü <strong>Elips</strong>'e çevirin, renk paletinden kehribar (<code>#f59e0b</code>) tonunu seçin ve kartın sağ üstüne güneş/rozet çemberi çizin.
    </li>
    <li>
      <strong>Ayrı Katmanda Fırça Darbesi Boyama (<code>B</code>):</strong>
      Katmanlar paneli altındaki <strong>+ (Yeni Katman / <code>Ctrl+Shift+N</code>)</strong> simgesine tıklayın. <strong>Fırça (<code>B</code>)</strong> aracı ve pembe tonuyla alt kısımda dinamik bir çizgi çekin. Ayrı katmanda olduğu için alt şekillere zarar vermez.
    </li>
    <li>
      <strong>Tipografi Başlığı Ekleme (<code>T</code>):</strong>
      <strong>Metin (<code>T</code>)</strong> aracını alıp beyaz rengi (<code>#ffffff</code>) seçin. Mavi kartın içine tıklayıp açılan kutuya <code>AFİŞ STÜDYO</code> yazın; sağdaki <strong>Özellikler</strong> sekmesinden boyutunu <code>56 px</code> yapıp <code>Ctrl+T</code> ile hizalayın.
    </li>
    <li>
      <strong>Bölgesel Seçim &amp; Rötuş (<code>M</code>):</strong>
      Dikdörtgen Seçim aracıyla belirli bir bölgeyi çevreleyerek (<em>Şekil 3</em>) seçili alan içinde kalan piksel fırça darbelerini sınırlandırabilir veya silebilirsiniz.
    </li>
  </ol>

  <div class="shot-box">
    <img src="${imgSelectBrush}" alt="Seçim Çerçevesi ve Fırça Aracı" />
    <div class="shot-caption">
      <strong>Şekil 3:</strong> Seçim aracı (<code>M</code>) ile belirlenen alan içinde fırça darbeleri maskelenir; sağ üst çubukta beliren <code>Seçimi Kaldır (Ctrl+D)</code> düğmesiyle seçim anında sonlandırılır.
    </div>
  </div>

  <!-- PAGE 4: FILTERS & EXPORT (WEB + DESKTOP) -->
  <div class="page-break"></div>
  <h2><span class="num">04</span> Filtreler, Renk Ayarları ve Dışa Aktarım</h2>
  <p>
    Fotoğraflarınızı veya raster boyama katmanlarınızı <strong>Görüntü</strong> ve <strong>Filtre</strong> menüleriyle düzenleyebilir, ardından web tarayıcısı veya masaüstü üzerinden birden fazla profesyonel biçimde kaydedebilirsiniz.
  </p>

  <div class="two-col">
    <div class="shot-box" style="margin:0;">
      <img src="${imgFilter}" alt="Parlaklık ve Kontrast Penceresi" />
      <div class="shot-caption">
        <strong>Şekil 4:</strong> <em>Görüntü → Parlaklık / Kontrast</em>, <em>Ton / Doygunluk</em> ve <em>Filtre → Gaussian Blur / Pikselleştir</em> pencereleri.
      </div>
    </div>
    <div class="shot-box" style="margin:0;">
      <img src="${imgExport}" alt="Dışa Aktar Penceresi" />
      <div class="shot-caption">
        <strong>Şekil 5:</strong> <em>Dosya → Dışa Aktar (<code>Ctrl+Shift+E</code>)</em> penceresinde PNG, JPG, WebP, SVG ve ICO seçenekleri.
      </div>
    </div>
  </div>

  <h3>Desteklenen Kayıt ve Dışa Aktarım Biçimleri</h3>
  <table>
    <thead>
      <tr>
        <th style="width:20%;">Format</th>
        <th style="width:45%;">Özellikler</th>
        <th style="width:35%;">Tarayıcı (Web) &amp; Masaüstü</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>PNG</strong></td>
        <td>Şeffaf arka plan destekli, kayıpsız yüksek netlik.</td>
        <td>Web'de tek tıkla indirilir; EXE/DMG'de klasör seçer.</td>
      </tr>
      <tr>
        <td><strong>JPG / WebP</strong></td>
        <td>%10–100 kalite sürgülü hafif web ve sosyal medya çıktısı.</td>
        <td>JPG çıktısı otomatik beyaz zeminle düzleştirilir.</td>
      </tr>
      <tr>
        <td><strong>SVG</strong></td>
        <td>Düzenlenebilir vektör şekil ve metin katmanlarını korur.</td>
        <td>Illustrator, Figma ve tarayıcılarla tam uyumludur.</td>
      </tr>
      <tr>
        <td><strong>.ved Proje</strong></td>
        <td>Tüm katmanları, konumları ve ayarları sonradan açılmak üzere saklar.</td>
        <td><code>Ctrl+S</code> ile yerel dosya olarak kaydedilir.</td>
      </tr>
    </tbody>
  </table>

  <div class="callout">
    <strong>GitHub Pages Web Sürümü vs. Masaüstü:</strong> Tarayıcıda açtığınız <code>https://tkesici.github.io/vector-editor/</code> sürümü aynı HTML5 Canvas 2D motorunu kullanır; dosya yükleme ve indirme işlemleri tarayıcınız üzerinden anında çalışır. Çevrimdışı çalışma için üst sağdaki <strong>Masaüstü İndir</strong> bağlantısından Windows (<code>.exe</code>) veya macOS (<code>.dmg</code>) kurulumlarını indirebilirsiniz.
  </div>

  <!-- PAGE 5: KEYBOARD SHORTCUTS -->
  <div class="page-break"></div>
  <h2><span class="num">05</span> Hızlı Klavye Kısayolları Başvuru Tablosu</h2>
  <p>Tasarım hızınızı artırmak için profesyonel grafik düzenleyici standartlarındaki kısayolları kullanabilirsiniz:</p>

  <table>
    <thead>
      <tr>
        <th style="width:22%;">Kısayol</th>
        <th style="width:28%;">İşlev</th>
        <th style="width:22%;">Kısayol</th>
        <th style="width:28%;">İşlev</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><kbd>V</kbd></td><td>Taşı / Hizala Aracı</td><td><kbd>Ctrl + T</kbd></td><td>Serbest Dönüşüm Aç / Kapat</td></tr>
      <tr><td><kbd>M</kbd> / <kbd>L</kbd> / <kbd>W</kbd></td><td>Seçim Araçları (<code>Shift+M</code>: Elips)</td><td><kbd>Ctrl + D</kbd> / <kbd>Ctrl + A</kbd></td><td>Seçimi Kaldır / Tümünü Seç</td></tr>
      <tr><td><kbd>B</kbd> / <kbd>P</kbd> / <kbd>E</kbd></td><td>Fırça / Kalem / Silgi</td><td><kbd>[</kbd> / <kbd>]</kbd></td><td>Fırça Boyutunu Küçült / Büyüt</td></tr>
      <tr><td><kbd>U</kbd> / <kbd>T</kbd> / <kbd>I</kbd></td><td>Vektör Şekil / Metin / Damlalık</td><td><kbd>X</kbd> / <kbd>D</kbd></td><td>Renk Takas / Siyah-Beyaz Sıfırla</td></tr>
      <tr><td><kbd>Alt + ⌫</kbd> / <kbd>Ctrl + ⌫</kbd></td><td>Ön Plan / Arka Planla Doldur</td><td><kbd>Oklar</kbd> / <kbd>Shift+Oklar</kbd></td><td>1px / 10px Hassas Kaydırma (V)</td></tr>
      <tr><td><kbd>Ctrl + ]</kbd> / <kbd>Ctrl + [</kbd></td><td>Katmanı Üste / Alta Taşı (Shift: En Üst/Alt)</td><td><kbd>1</kbd>–<kbd>9</kbd> / <kbd>0</kbd></td><td>Katman Opaklığı %10..%100 (V)</td></tr>
      <tr><td><kbd>Ctrl + N</kbd></td><td>Yeni Belge Penceresi</td><td><kbd>Ctrl + Shift + N</kbd></td><td>Yeni Boş Raster Katman</td></tr>
      <tr><td><kbd>Ctrl + O</kbd> / <kbd>Ctrl + S</kbd></td><td>Görsel veya <code>.ved</code> Aç / Kaydet</td><td><kbd>Ctrl + J</kbd> / <kbd>Ctrl + E</kbd></td><td>Katmanı Çoğalt / Aşağı Birleştir</td></tr>
      <tr><td><kbd>Ctrl + C</kbd> / <kbd>Ctrl + V</kbd></td><td>Katmanı Kopyala / Yapıştır</td><td><kbd>Ctrl + Z</kbd> / <kbd>Ctrl + Shift + Z</kbd></td><td>Geri Al / Yinele</td></tr>
      <tr><td><kbd>Ctrl + 0</kbd> / <kbd>Ctrl + 1</kbd></td><td>Ekrana Sığdır / %100 Boyut</td><td><kbd>Ctrl + '</kbd> / <kbd>?</kbd></td><td>Izgara Aç-Kapat / Kısayol Listesi</td></tr>
    </tbody>
  </table>

  <h3>Sağ Tık Bağlamsal Menüleri &amp; İpuçları</h3>
  <ul>
    <li><strong>Tuvalde Sağ Tık (Fırça Modu):</strong> <code>Fırça (B)</code>, <code>Kalem (P)</code> veya <code>Silgi (E)</code> aktifken tuvale sağ tıklamak Boyut, Sertlik ve Opaklık hızlı ayar penceresini açar.</li>
    <li><strong>Tuvalde Sağ Tık (Seçim &amp; Taşıma Modu):</strong> Seçim varken <em>Ön/Arka Planla Doldur, Sil, Seçime Kırp</em>; seçim yokken imleç altındaki katmanları seçme, <em>Serbest Dönüşüm</em> ve <em>Rasterleştir</em> seçeneklerini getirir.</li>
    <li><strong>Katmanlar Panelinde Sağ Tık:</strong> Katman satırına sağ tıklayarak <em>Çoğalt, Rasterleştir (Vektör/Metin → Piksel), Aşağı Birleştir, Sıralama, Görünürlük, Kilitle, Düzleştir</em> ve <em>Sil</em> komutlarına ulaşabilirsiniz.</li>
  </ul>

</body>
</html>`;

  const outDir = path.resolve('docs');
  fs.mkdirSync(outDir, { recursive: true });
  const pdfPath = path.join(outDir, 'Vector-Editor-Kullanim-Kilavuzu.pdf');
  const htmlTemp = path.join(TEST_USER_DATA, 'manual.html');
  fs.writeFileSync(htmlTemp, html, 'utf8');

  const win = new BrowserWindow({ show: false, width: 1024, height: 1400 });
  await win.loadFile(htmlTemp);
  await new Promise((r) => setTimeout(r, 700));

  const pdfBuffer = await win.webContents.printToPDF({
    pageSize: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: `<div style="font-size:8px; color:#71717a; width:100%; padding:0 14mm; display:flex; justify-content:space-between; font-family:'Segoe UI', sans-serif;"><span>Vector Editor — Kullanım Kılavuzu</span><span>Classic Darkroom P1</span></div>`,
    footerTemplate: `<div style="font-size:8px; color:#71717a; width:100%; padding:0 14mm; display:flex; justify-content:space-between; font-family:'Segoe UI', sans-serif;"><span>https://tkesici.github.io/vector-editor/</span><span>Sayfa <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    margins: { top: 0.62, bottom: 0.68, left: 0.55, right: 0.55 },
  });

  fs.writeFileSync(pdfPath, pdfBuffer);
  console.log('PDF_GENERATED:', pdfPath, pdfBuffer.length, 'bytes');
  win.destroy();
  try { fs.rmSync(TEST_USER_DATA, { recursive: true, force: true }); } catch {}
  app.exit(0);
});
