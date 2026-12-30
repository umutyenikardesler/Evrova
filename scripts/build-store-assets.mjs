// Play Store / App Store mağaza görsellerini üretir (ikon + feature graphic).
//   npm run store-assets
// Üretilenler (store-assets/):
//   android/play-icon-512.png      512x512, 32-bit PNG (alfa kanallı) — Play Console "Uygulama simgesi"
//   android/feature-graphic.png    1024x500, 24-bit PNG (alfasız) — Play Console "Öne çıkan görsel"
// Not: Apple App Store ikonu ayrıca yüklenmez; app.json'daki assets/icon.png paketten otomatik alınır
// (bkz. https://docs.expo.dev/guides/store-assets/). Ekran görüntüleri gerçek uygulamadan alınmalı,
// bu script onları üretmez.
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const INK = '#101827';
const LIME = '#B9F227';
const OUT_DIR = 'store-assets/android';
mkdirSync(OUT_DIR, { recursive: true });

const MANROPE = (weight) => `node_modules/@expo-google-fonts/manrope/${weight}/Manrope_${weight}.ttf`;

// Uygulamadaki "zap" ikonuyla aynı yol (24x24 görünüm kutusu) — scripts/build-icons.mjs ile aynı.
const BOLT =
  'M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z';
const bolt = (box, color, strokeWidth = 2.2) => {
  const s = box / 24;
  return `<g transform="scale(${s})"><path d="${BOLT}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
};

async function write(file, img) {
  await img.png({ compressionLevel: 9 }).toFile(`${OUT_DIR}/${file}`);
  console.log('✔', file);
}

/** Pango/fontconfig isim çözümlemesine güvenmeden, TTF dosyasını doğrudan vererek metni istenen renkte çizer. */
async function colorText(text, fontWeightDir, dpi, hexColor) {
  const mask = await sharp({
    text: { text, font: `Manrope ${fontWeightDir.replace(/^\d+/, '')}`, fontfile: MANROPE(fontWeightDir), rgba: true, dpi },
  }).png().toBuffer();
  const { width, height } = await sharp(mask).metadata();
  const { r, g, b } = hexToRgb(hexColor);
  return sharp({ create: { width, height, channels: 4, background: { r, g, b, alpha: 1 } } })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png().toBuffer();
}
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

// --- Play Store ikonu: 512x512, 32-bit PNG, alfa kanallı (build-icons.mjs'teki icon.png ile aynı tasarım) ---
await write(
  'play-icon-512.png',
  sharp(Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
      <rect width="512" height="512" fill="${LIME}"/>
      <g transform="translate(106 106)">${bolt(300, INK)}</g>
    </svg>`,
  )),
);

// --- Feature graphic: 1024x500, giriş ekranındaki neon ızgara + araba motifiyle ---
const W = 1024, H = 500;
const roadTopY = H * 0.30;
const roadBottomW = W * 1.6;
const roadTopW = 120;
const vCount = 15;
const vLines = Array.from({ length: vCount }, (_, i) => {
  const t = i / (vCount - 1);
  const topX = W / 2 - roadTopW / 2 + t * roadTopW;
  const botX = W / 2 - roadBottomW / 2 + t * roadBottomW;
  return `<line x1="${topX}" y1="${roadTopY}" x2="${botX}" y2="${H}" stroke="${LIME}" stroke-opacity="0.22" stroke-width="1.5"/>`;
}).join('');
const hCount = 6;
const hLines = Array.from({ length: hCount }, (_, i) => {
  const t = Math.pow((i + 1) / hCount, 1.6);
  const y = roadTopY + t * (H - roadTopY);
  const halfW = (roadTopW / 2) + t * ((roadBottomW - roadTopW) / 2);
  return `<line x1="${W / 2 - halfW}" y1="${y}" x2="${W / 2 + halfW}" y2="${y}" stroke="${LIME}" stroke-opacity="0.22" stroke-width="1.5"/>`;
}).join('');

// LoginBackground.tsx'teki Car() ile aynı yol verisi, lime konturlu.
const CAR = `
  <g transform="translate(-30 -55) scale(1.9)">
    <rect x="1" y="22" width="5" height="16" rx="2" fill="#0b111c"/>
    <rect x="54" y="22" width="5" height="16" rx="2" fill="#0b111c"/>
    <rect x="1" y="78" width="5" height="16" rx="2" fill="#0b111c"/>
    <rect x="54" y="78" width="5" height="16" rx="2" fill="#0b111c"/>
    <path d="M30 2C44 2 52 8 53 20l2 24v48c0 10-7 16-25 16S5 102 5 92V44l2-24C8 8 16 2 30 2z" fill="${INK}" stroke="${LIME}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12 34c6-5 30-5 36 0l-3 16c-7-3-23-3-30 0z" fill="rgba(185,242,39,.18)" stroke="${LIME}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="15" y="53" width="30" height="28" rx="6" fill="rgba(185,242,39,.08)" stroke="${LIME}" stroke-width="1.6"/>
    <path d="M15 85c7 2 23 2 30 0l2 11c-9 3-25 3-34 0z" fill="rgba(185,242,39,.14)" stroke="${LIME}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10 13l10-5M50 13l-10-5" stroke="${LIME}" stroke-width="3" stroke-linecap="round"/>
  </g>`;

const sceneSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${LIME}" stop-opacity="0.35"/>
      <stop offset="1" stop-color="${LIME}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="roadClip"><rect x="0" y="${roadTopY}" width="${W}" height="${H - roadTopY}"/></clipPath>
  </defs>
  <rect width="${W}" height="${H}" fill="${INK}"/>
  <ellipse cx="${W / 2}" cy="${roadTopY}" rx="420" ry="170" fill="url(#glow)"/>
  <line x1="0" y1="${roadTopY}" x2="${W}" y2="${roadTopY}" stroke="${LIME}" stroke-opacity="0.5" stroke-width="1.5"/>
  <g clip-path="url(#roadClip)">${vLines}${hLines}</g>
  <g transform="translate(${W / 2} ${roadTopY + (H - roadTopY) * 0.56})">${CAR}</g>
  <g transform="translate(60 56)">${bolt(46, LIME, 3.4)}</g>
</svg>`;

const wordmark = await colorText('MOBIROTA', '800ExtraBold', 500, '#FFFFFF');
const tagline = await colorText('Elektrikli Araç Fiyat Takibi', '600SemiBold', 170, LIME);
const wordmarkMeta = await sharp(wordmark).metadata();

await write(
  'feature-graphic.png',
  sharp(Buffer.from(sceneSvg)).composite([
    { input: wordmark, left: 118, top: 66 },
    { input: tagline, left: 120, top: 66 + wordmarkMeta.height + 6 },
  ]).flatten({ background: INK }).removeAlpha(),
);

console.log(`\n${OUT_DIR}/ üretildi. Apple App Store ikonu ayrıca yüklenmez (assets/icon.png paketten otomatik alınır).`);
console.log('Ekran görüntüleri (Play Store: 4-10 adet, 9:16; App Store: 6.9" 1320x2868 veya 1290x2796, 2-10 adet) gerçek uygulamadan alınmalı — bu script üretmez.');
