// Gerçek uygulama ekran görüntülerinden (assets/images/screen-shot-app/<sürüm> <ad>/*.PNG)
// mağaza için "taslaklı" ekran görüntüleri üretir: feature graphic'teki neon yol zemini +
// üstte 1-2 satır başlık (beyaz/lime, siyah gölgeli) + altta yuvarlak köşeli ekran görüntüsü
// (iOS durum çubuğu — saat/sinyal/wifi/şarj — kırpılmış).
//   node scripts/build-store-screenshots.mjs
// Kaynak klasör: assets/images/screen-shot-app/ altındaki tek alt klasör (ör. "1.0.0 Mobirota").
// Üretilenler (store-assets/):
//   android/screenshots/NN.png        1179x2556, alfasız
//   ios/screenshots-6.1/NN.png        1179x2556 — App Store Connect'in 6.1" ekran için kabul ettiği tam boyut
//   ios/screenshots-6.3/NN.png        1206x2622 — App Store Connect'in 6.3" ekran için kabul ettiği tam boyut
// Tasarım 1320x2868 "master" üzerinde kurulur, diğer boyutlar bundan ölçeklenir (en-boy oranları
// birbirine çok yakın olduğu için gözle fark edilir bir bozulma olmaz).
import { mkdirSync, readdirSync } from 'node:fs';
import sharp from 'sharp';

const INK = '#101827';
const LIME = '#B9F227';
const SRC_ROOT = 'assets/images/screen-shot-app';
const srcDir = `${SRC_ROOT}/${readdirSync(SRC_ROOT, { withFileTypes: true }).find((d) => d.isDirectory()).name}`;

// iOS durum çubuğu yüksekliği (saat/sinyal/wifi/şarj) — kaynak görüntülerin hepsi aynı cihazdan,
// bu yüzden tek bir piksel değeri hepsinde güvenle işe yarıyor (bkz. statusbar_check*.png denemeleri).
const STATUS_BAR_H = 150;

// Mağazalarda gösterilecek ekranlar, sırayla: kaynak dosya, dosya adı, 1-2 satırlık başlık.
// 13 numaralı kare (Profil) kullanıcının gerçek adını/e-postasını gösterdiği için BİLİNÇLİ OLARAK dışarıda bırakıldı.
const SELECTION = [
  { file: '1.PNG', name: 'giris', lines: ['Elektrikli araç fiyatlarını', 'takip etmeye başla'] },
  { file: '2.PNG', name: 'ana-sayfa', lines: ['Tüm bilgiler', 'tek ekranda'] },
  { file: '3.PNG', name: 'araclar', lines: ['30\'dan fazla marka,', 'tek yerde'] },
  { file: '4.PNG', name: 'paketler', lines: ['Model ve paketleri', 'karşılaştır'] },
  { file: '5.PNG', name: 'arac-detay', lines: ['Fiyat ve teknik', 'detaylar bir arada'] },
  { file: '12.PNG', name: 'fiyat-gecmisi', lines: ['Fiyat değişince', 'anında haberin olsun'] },
  { file: '6.PNG', name: 'haberler', lines: ['Elektrikli mobilite', 'gündemini kaçırma'] },
  { file: '8.PNG', name: 'sarj-liste', lines: ['Yakındaki şarj', 'noktalarını bul'] },
  { file: '9.PNG', name: 'sarj-harita', lines: ['Haritada şarj', 'istasyonlarını gör'] },
  { file: '10.PNG', name: 'vergi-rehberi', lines: ['ÖTV ve MTV\'yi', 'kolayca hesapla'] },
];

const OUT = {
  android: 'store-assets/android/screenshots',
  ios61: 'store-assets/ios/screenshots-6.1',
  ios63: 'store-assets/ios/screenshots-6.3',
};
for (const d of Object.values(OUT)) mkdirSync(d, { recursive: true });

const MANROPE = (weightDir) => `node_modules/@expo-google-fonts/manrope/${weightDir}/Manrope_${weightDir}.ttf`;
const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

// --- 1.PNG (giriş) özel rötuşları: gerçek uygulama ekranında görünen, mağaza görseli için
// istenmeyen üç öğe — LoginBackground'ın arkadan sızan düz çizgisi, "AKILLI HAREKET ET." yazısı
// (kaldırılacak) ve "MOBİLİTE BİLGİ PLATFORMU" yazısı (yeşile boyanacak). Koordinatlar bu dosyanın
// 1179x2556'lık orijinaline göre, statusbar kırpılmadan ÖNCEki haliyle.
const GIRIS_FIXES = {
  file: '1.PNG',
  // Çizginin tam genişliği (165-171) — "HIZ" kartındaki "km/s" yazısının "k" (156-157) ve "m"
  // (162-165 / 171-174) harflerine dokunmamak için dar tutulur.
  healLine: { left: 165, top: 335, width: 6, height: 205, sampleX: 350 },
  // MOBIROTA (y 206-247), "AKILLI HAREKET ET." (y 276-300) ve eski "MOBİLİTE BİLGİ PLATFORMU"
  // (y 312-342) konumlarının tümünü kapsayan geniş, temiz bölge. İkon x<197'de bittiği için
  // bu kutu x≥215'te başlar, ikona dokunmaz.
  eraseBlock: { left: 215, top: 198, width: 460, height: 150 },
  // MOBIROTA, "AKILLI"nın eski yerini (tek satır) kapatacak kadar aşağı kaydırılır.
  mobirotaSource: { left: 230, top: 200, width: 305, height: 55 },
  mobirotaShiftDown: 19,
  // Platform yazısı orijinal konumundan kırpılıp yeşile boyanır, biraz büyütülür ve
  // MOBIROTA'nın hemen altına taşınır — ikisi birlikte ikonla (y 208-339, merkez 273) dikey ortalanır.
  platformSource: { left: 225, top: 312, width: 400, height: 30 },
  platformScale: 1.3,
  platformNewTop: 288,
};
const BG_HEX = '#101827';

/** sampleX'teki 1 piksel genişliğindeki sütunu yatayda gererek dikey bir şeridi "onarır". */
async function healColumn(buf, { left, top, width, height, sampleX }) {
  const col = await sharp(buf).extract({ left: sampleX, top, width: 1, height })
    .resize(width, height, { kernel: 'nearest' }).png().toBuffer();
  return sharp(buf).composite([{ input: col, left, top }]).png().toBuffer();
}
/** Bölgeyi düz bir renkle kapatır (bu bölgedeki arka plan zaten tek renk olduğu için). */
async function flatFill(buf, { left, top, width, height }, hex) {
  const { r, g, b } = hexToRgb(hex);
  const rect = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="rgb(${r},${g},${b})"/></svg>`);
  return sharp(buf).composite([{ input: rect, left, top }]).png().toBuffer();
}
/** Bölgedeki (bg->metin) parlaklık geçişini birebir koruyarak metni başka bir renkte, ayrı bir
 *  PNG parçası olarak döndürür (orijinal anti-aliasing/kenar yumuşatması böylece bozulmadan kalır).
 *  Çağıran bunu istediği konuma composite edebilir (yerinde boyama ya da başka yere taşıma). */
async function recolorSnippet(buf, { left, top, width, height }, bgHex, targetHex, textLum) {
  const { data, info } = await sharp(buf).extract({ left, top, width, height }).raw().toBuffer({ resolveWithObject: true });
  const bg = hexToRgb(bgHex), target = hexToRgb(targetHex);
  const bgLum = 0.299 * bg.r + 0.587 * bg.g + 0.114 * bg.b;
  const out = Buffer.from(data);
  for (let i = 0; i < data.length; i += info.channels) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const t = Math.max(0, Math.min(1, (lum - bgLum) / (textLum - bgLum)));
    out[i] = Math.round(bg.r + t * (target.r - bg.r));
    out[i + 1] = Math.round(bg.g + t * (target.g - bg.g));
    out[i + 2] = Math.round(bg.b + t * (target.b - bg.b));
  }
  return sharp(out, { raw: { width, height, channels: info.channels } }).png().toBuffer();
}

const sourceBufferCache = new Map();
/** Kaynak ekran görüntüsünü, varsa dosyaya özel rötuşlarla birlikte döndürür (önbelleğe alınır). */
async function getSourceBuffer(file) {
  if (sourceBufferCache.has(file)) return sourceBufferCache.get(file);
  let buf = await sharp(`${srcDir}/${file}`).png().toBuffer();
  if (file === GIRIS_FIXES.file) {
    buf = await healColumn(buf, GIRIS_FIXES.healLine);
    // Önce (silinmeden önce) MOBIROTA ve platform yazısı orijinal yerlerinden kırpılır...
    const mobirota = await sharp(buf).extract(GIRIS_FIXES.mobirotaSource).png().toBuffer();
    const platformRaw = await recolorSnippet(buf, GIRIS_FIXES.platformSource, BG_HEX, LIME, 162.6);
    const platform = await sharp(platformRaw)
      .resize(Math.round(GIRIS_FIXES.platformSource.width * GIRIS_FIXES.platformScale), Math.round(GIRIS_FIXES.platformSource.height * GIRIS_FIXES.platformScale), { kernel: 'lanczos3' })
      .png().toBuffer();
    // ...sonra MOBIROTA + "AKILLI HAREKET ET." + eski "MOBİLİTE..." üçü birden temizlenir...
    buf = await flatFill(buf, GIRIS_FIXES.eraseBlock, BG_HEX);
    // ...MOBIROTA biraz aşağı kaydırılmış olarak geri konur...
    buf = await sharp(buf).composite([
      { input: mobirota, left: GIRIS_FIXES.mobirotaSource.left, top: GIRIS_FIXES.mobirotaSource.top + GIRIS_FIXES.mobirotaShiftDown },
    ]).png().toBuffer();
    // ...ve büyütülen yeşil platform yazısı, ikisi birlikte ikonla ortalanacak şekilde altına yerleştirilir.
    buf = await sharp(buf).composite([{ input: platform, left: GIRIS_FIXES.platformSource.left, top: GIRIS_FIXES.platformNewTop }]).png().toBuffer();
  }
  const promise = Promise.resolve(buf);
  sourceBufferCache.set(file, promise);
  return promise;
}

/** Metni verilen TTF ile çizip rengini verir. Vips'in metin kutusu son harfi 1-2 px kesebildiği
 *  için dört yöne de küçük bir boşluk pay eklenir. */
async function textMask(text, weightDir, dpi) {
  const raw = await sharp({
    text: { text, font: `Manrope ${weightDir.replace(/^\d+/, '')}`, fontfile: MANROPE(weightDir), rgba: true, dpi, align: 'centre' },
  }).extend({ top: 10, bottom: 10, left: 10, right: 18, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const { width, height } = await sharp(raw).metadata();
  return { raw, width, height };
}
async function tint(mask, hex) {
  const background = { ...hexToRgb(hex), alpha: 1 };
  return sharp({ create: { width: mask.width, height: mask.height, channels: 4, background } })
    .composite([{ input: mask.raw, blend: 'dest-in' }]).png().toBuffer();
}

/** Durum çubuğu kırpılmış, yuvarlak köşeli ekran görüntüsü. */
async function roundedScreenshot(file, w, h, radius) {
  const srcBuf = await getSourceBuffer(file);
  const srcMeta = await sharp(srcBuf).metadata();
  const cropped = await sharp(srcBuf)
    .extract({ left: 0, top: STATUS_BAR_H, width: srcMeta.width, height: srcMeta.height - STATUS_BAR_H })
    .resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${radius}" fill="#fff"/></svg>`);
  return sharp(cropped).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}

const W = 1320, H = 2868;
const PHONE_RADIUS = 64;
const TOP_PAD = 170;
const LINE_STEP = 152;
const TEXT_AREA_H = 440;
const BOTTOM_PAD = 70;
const PHONE_Y = TOP_PAD + TEXT_AREA_H;
const SHADOW_OFFSET = 6;

/** feature-graphic.png'deki perspektifli neon yol ızgarası — aynı tasarım dili. */
function roadBackgroundSvg() {
  const roadTopY = 0; // çizgiler görselin en üstüne kadar çıkar
  const roadBottomW = W * 1.7;
  const roadTopW = 0; // tek bir kaçış noktasından (üst orta) yelpazelenir
  const vLines = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    const topX = W / 2 - roadTopW / 2 + t * roadTopW;
    const botX = W / 2 - roadBottomW / 2 + t * roadBottomW;
    return `<line x1="${topX}" y1="${roadTopY}" x2="${botX}" y2="${H}" stroke="${LIME}" stroke-opacity="0.16" stroke-width="2"/>`;
  }).join('');
  const hLines = Array.from({ length: 10 }, (_, i) => {
    const t = Math.pow((i + 1) / 10, 1.7);
    const y = roadTopY + t * (H - roadTopY);
    const halfW = (roadTopW / 2) + t * ((roadBottomW - roadTopW) / 2);
    return `<line x1="${W / 2 - halfW}" y1="${y}" x2="${W / 2 + halfW}" y2="${y}" stroke="${LIME}" stroke-opacity="0.16" stroke-width="2"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <radialGradient id="glow" cx="50%" cy="8%" r="55%">
        <stop offset="0" stop-color="${LIME}" stop-opacity="0.30"/>
        <stop offset="1" stop-color="${LIME}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glow2" cx="50%" cy="100%" r="55%">
        <stop offset="0" stop-color="${LIME}" stop-opacity="0.10"/>
        <stop offset="1" stop-color="${LIME}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="roadClip"><rect x="0" y="${roadTopY}" width="${W}" height="${H - roadTopY}"/></clipPath>
    </defs>
    <rect width="${W}" height="${H}" fill="${INK}"/>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <rect width="${W}" height="${H}" fill="url(#glow2)"/>
    <g clip-path="url(#roadClip)">${vLines}${hLines}</g>
  </svg>`;
}

/** Bir satırı siyah gölgeli, verilen renkte çizip master'a eklenecek composite girdilerini döner. */
async function lineLayers(text, color, top) {
  const mask = await textMask(text, '800ExtraBold', 440);
  const [shadow, fill] = await Promise.all([tint(mask, '#000000'), tint(mask, color)]);
  const left = Math.round((W - mask.width) / 2);
  return [
    { input: shadow, left: left + SHADOW_OFFSET, top: top + SHADOW_OFFSET },
    { input: fill, left, top },
  ];
}

async function buildMaster({ file, lines }) {
  const phoneH = H - BOTTOM_PAD - PHONE_Y;
  const srcMeta = await sharp(await getSourceBuffer(file)).metadata();
  const croppedAspectW = srcMeta.width, croppedAspectH = srcMeta.height - STATUS_BAR_H;
  const phoneW = Math.round((phoneH * croppedAspectW) / croppedAspectH);
  const sideMargin = (W - phoneW) / 2;

  const [line1Layers, line2Layers, phone] = await Promise.all([
    lineLayers(lines[0], '#FFFFFF', TOP_PAD),
    lines[1] ? lineLayers(lines[1], LIME, TOP_PAD + LINE_STEP) : [],
    roundedScreenshot(file, phoneW, phoneH, PHONE_RADIUS),
  ]);

  const composite = [...line1Layers, ...line2Layers, { input: phone, left: Math.round(sideMargin), top: PHONE_Y }];

  return sharp(Buffer.from(roadBackgroundSvg())).composite(composite).flatten({ background: INK }).removeAlpha().png().toBuffer();
}

const pad = (i) => String(i + 1).padStart(2, '0');

for (let i = 0; i < SELECTION.length; i++) {
  const item = SELECTION[i];
  const master = await buildMaster(item);
  const base = sharp(master);
  await base.clone().resize(1179, 2556, { fit: 'fill', kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile(`${OUT.android}/${pad(i)}-${item.name}.png`);
  await base.clone().resize(1179, 2556, { fit: 'fill', kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile(`${OUT.ios61}/${pad(i)}-${item.name}.png`);
  await base.clone().resize(1206, 2622, { fit: 'fill', kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile(`${OUT.ios63}/${pad(i)}-${item.name}.png`);
  console.log('✔', pad(i), item.name);
}

console.log(`\n${SELECTION.length} ekran x 3 boyut üretildi:`);
console.log(`  ${OUT.android}/  (Play Store — 1179x2556)`);
console.log(`  ${OUT.ios61}/  (App Store 6.1" — 1179x2556)`);
console.log(`  ${OUT.ios63}/  (App Store 6.3" — 1206x2622)`);
console.log(`\nDışarıda bırakılan: 13.PNG (Profil) — gerçek ad/e-posta gösteriyor. 7.PNG ve 11.PNG tekrar/az görsel olduğu için seçilmedi.`);
