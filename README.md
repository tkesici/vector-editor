# Vector Editor

Adobe Photoshop ve Photopea tarzı **Classic Darkroom (P1)** arayüzüne sahip, katman tabanlı raster ve vektör görsel düzenleme uygulaması — **tarayıcıda kurulumsuz (Web)** ve **Windows / macOS masaüstü** sürümleriyle.

## Canlı Web Sürümü (GitHub Pages)

- **Tarayıcıda Aç:** **https://tkesici.github.io/vector-editor/**
- **Resimli Kullanım Kılavuzu (PDF):** [Vector-Editor-Kullanim-Kilavuzu.pdf](docs/Vector-Editor-Kullanim-Kilavuzu.pdf)

## Masaüstü İndirme (Windows & macOS)

Çevrimdışı masaüstü kurulum dosyalarını (**Windows `.exe`** ve **macOS `.dmg` / `.zip`**) GitHub Releases üzerinden indirebilirsiniz:

- **[Releases Sayfası](../../releases/latest)**

![Vector Editor Classic Darkroom P1](docs/screenshots/01-ana-calisma-alani.png)

## Özellikler

- **Classic Darkroom P1 Arayüzü:** 1/2 sütunlu daraltılabilir sol araç kutusu, üst belge sekmesi, canlı Lüminans Histogramı (`RGB/8`), Renk Örnekleri (`Swatches`), Katmanlar ve tıklanabilir Geçmiş (`History`) paneli.
- **Klasik Katman Sistemi:** Sınırsız raster, metin ve vektör şekil katmanları, 16 Photoshop karışım modu (`Multiply`, `Screen`, `Overlay` vb.), opaklık, kilitleme, birleştirme ve sürükleyip yeniden sıralama.
- **Araç Seti:** Taşı (`V`), Serbest Dönüşüm (`Ctrl+T`), Dikdörtgen/Elips/Kement/Sihirli Değnek Seçimi (`M`/`L`/`W`), Kırp (`C`), Renk Damlalığı (`I`), Yumuşak/Sert Fırça (`B`), Kalem (`P`), Silgi (`E`), Boya Kovası (`G`), Gradyan, Vektör Şekiller (`U`), Metin (`T`), El (`H` / `Space`) ve Yakınlaştırma (`Z`).
- **Ayarlamalar & Filtreler:** Parlaklık/Kontrast, Ton/Doygunluk, Gaussian Blur, Keskinleştir, Pikselleştir, Siyah-Beyaz, Sepya, Ters Çevir ve 90° Tuval Döndürme.
- **Format Desteği:** PNG, JPG, WebP, GIF, BMP, SVG açma/düzenleme; `.ved` proje kaydetme; **PNG, JPG, WebP, SVG, PDF ve ICO** olarak dışa aktarma (web ve masaüstünde doğrudan dosya kaydetme köprüsü).

## Ekran Görüntüleri

| Katman Özellikleri & Serbest Dönüşüm | Seçim & Fırça Araçları |
|---|---|
| ![Katman Özellikleri](docs/screenshots/02-katman-ve-serbest-donusum.png) | ![Seçim ve Fırça](docs/screenshots/03-secim-ve-firca-araclari.png) |

| Parlaklık / Kontrast Filtresi | Dışa Aktarım Seçenekleri |
|---|---|
| ![Filtre Ayarları](docs/screenshots/04-filtre-ve-renk-ayarlari.png) | ![Dışa Aktar](docs/screenshots/05-disa-aktar-penceresi.png) |

## Geliştirme

```bash
npm install
npm run dev         # Web geliştirme sunucusu
npm run build       # Web + Electron derlemesi
npm run build:exe   # Windows kurulumu (.exe)
npm run build:mac   # macOS paketi (.dmg / .zip)
```
