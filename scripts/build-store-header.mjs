// App Store Connect "Product Page Header and Search Results" görselleri.
//   node scripts/build-store-header.mjs
// Üretilenler (store-assets/ios/):
//   header-3840x1646.png     21:9 "Header" — ürün sayfasının en üstünde
//   universal-5244x2950.png  16:9 "Universal image" — "Use header asset in search results" açıldığında kullanılır
// İkisi de alfasız PNG (Apple şartı). Marka dili feature-graphic.png ile aynı: koyu zemin (#101827),
// lime (#B9F227) neon yol ızgarası, Manrope ExtraBold/SemiBold yazı.
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const INK = '#101827';
const LIME = '#B9F227';
const OUT_DIR = 'store-assets/ios';
mkdirSync(OUT_DIR, { recursive: true });

const MANROPE = (weightDir) => `node_modules/@expo-google-fonts/manrope/${weightDir}/Manrope_${weightDir}.ttf`;
const hexToRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }; };

async function coloredText(text, weightDir, dpi, hex) {
  const raw = await sharp({
    text: { text, font: `Manrope ${weightDir.replace(/^\d+/, '')}`, fontfile: MANROPE(weightDir), rgba: true, dpi, align: 'centre' },
  }).extend({ top: 10, bottom: 10, left: 10, right: 20, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const { width, height } = await sharp(raw).metadata();
  const background = { ...hexToRgb(hex), alpha: 1 };
  const buf = await sharp({ create: { width, height, channels: 4, background } }).composite([{ input: raw, blend: 'dest-in' }]).png().toBuffer();
  return { buf, width, height };
}

const BOLT = 'M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z';
const boltPath = (box, color, strokeWidth) => {
  const s = box / 24;
  return `<g transform="scale(${s})"><path d="${BOLT}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
};
const CAR = `
  <g>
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

/** Yol ızgarası: (roadTopX,roadTopY) civarındaki tek noktadan H'ye kadar yelpazelenir. */
function roadLines(W, H, roadTopY, roadBottomW, vCount, hCount) {
  const vLines = Array.from({ length: vCount }, (_, i) => {
    const t = i / (vCount - 1);
    const botX = W / 2 - roadBottomW / 2 + t * roadBottomW;
    return `<line x1="${W / 2}" y1="${roadTopY}" x2="${botX}" y2="${H}" stroke="${LIME}" stroke-opacity="0.16" stroke-width="2"/>`;
  }).join('');
  const hLines = Array.from({ length: hCount }, (_, i) => {
    const t = Math.pow((i + 1) / hCount, 1.7);
    const y = roadTopY + t * (H - roadTopY);
    const halfW = t * (roadBottomW / 2);
    return `<line x1="${W / 2 - halfW}" y1="${y}" x2="${W / 2 + halfW}" y2="${y}" stroke="${LIME}" stroke-opacity="0.16" stroke-width="2"/>`;
  }).join('');
  return vLines + hLines;
}

async function write(file, img) {
  await img.flatten({ background: INK }).removeAlpha().png({ compressionLevel: 9 }).toFile(`${OUT_DIR}/${file}`);
  console.log('✔', file);
}

// --- 1) Header: 3840x1646 (21:9) — sol: ikon + wordmark + slogan, sağ: yol + araba ---
{
  const W = 3840, H = 1646;
  const roadCx = W * 0.70, roadTopY = H * 0.08, roadBottomW = W * 0.62;
  const wordmark = await coloredText('MOBIROTA', '800ExtraBold', 780, '#FFFFFF');
  const tagline = await coloredText('Elektrikli Araç Fiyat Takibi', '600SemiBold', 290, LIME);

  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <radialGradient id="glow" cx="${(roadCx / W) * 100}%" cy="15%" r="60%">
        <stop offset="0" stop-color="${LIME}" stop-opacity="0.32"/>
        <stop offset="1" stop-color="${LIME}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="clip"><rect x="0" y="${roadTopY}" width="${W}" height="${H - roadTopY}"/></clipPath>
    </defs>
    <rect width="${W}" height="${H}" fill="${INK}"/>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <g clip-path="url(#clip)" transform="translate(${roadCx - W / 2} 0)">${roadLines(W, H, roadTopY, roadBottomW, 19, 7)}</g>
    <g transform="translate(${roadCx} ${H * 0.60}) scale(5.4)">${CAR}</g>
    <g transform="translate(220 ${H / 2 - 230})">${boltPath(300, LIME, 3.4)}</g>
  </svg>`;

  const composite = [
    { input: wordmark.buf, left: 620, top: Math.round(H / 2 - 230) },
    { input: tagline.buf, left: 624, top: Math.round(H / 2 - 230) + wordmark.height + 10 },
  ];
  await write('header-3840x1646.png', sharp(Buffer.from(bg)).composite(composite));
}

// --- 2) Universal image: 5244x2950 (16:9) — üstte wordmark+slogan, altta yol + araba ---
{
  const W = 5244, H = 2950;
  const roadTopY = H * 0.40, roadBottomW = W * 1.5;
  const wordmark = await coloredText('MOBIROTA', '800ExtraBold', 1250, '#FFFFFF');
  const tagline = await coloredText('Elektrikli Araç Fiyat Takibi', '600SemiBold', 460, LIME);
  const wordmarkTop = Math.round(H * 0.16);
  const taglineTop = wordmarkTop + wordmark.height + 20;

  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <radialGradient id="glow" cx="50%" cy="38%" r="55%">
        <stop offset="0" stop-color="${LIME}" stop-opacity="0.30"/>
        <stop offset="1" stop-color="${LIME}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="clip"><rect x="0" y="${roadTopY}" width="${W}" height="${H - roadTopY}"/></clipPath>
    </defs>
    <rect width="${W}" height="${H}" fill="${INK}"/>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <g clip-path="url(#clip)">${roadLines(W, H, roadTopY, roadBottomW, 21, 8)}</g>
    <g transform="translate(${W / 2} ${roadTopY + (H - roadTopY) * 0.55}) scale(8.6)">${CAR}</g>
  </svg>`;

  const composite = [
    { input: wordmark.buf, left: Math.round((W - wordmark.width) / 2), top: wordmarkTop },
    { input: tagline.buf, left: Math.round((W - tagline.width) / 2), top: taglineTop },
  ];
  await write('universal-5244x2950.png', sharp(Buffer.from(bg)).composite(composite));
}

// --- 3) Search Results Asset: 3840x2560 (3:2) — üstte wordmark+slogan, altta yol + araba ---
// (universal image ile aynı düzen, biraz daha kare bir çerçeveye uyarlanmış)
{
  const W = 3840, H = 2560;
  const roadTopY = H * 0.42, roadBottomW = W * 1.4;
  const wordmark = await coloredText('MOBIROTA', '800ExtraBold', 1000, '#FFFFFF');
  const tagline = await coloredText('Elektrikli Araç Fiyat Takibi', '600SemiBold', 370, LIME);
  const wordmarkTop = Math.round(H * 0.15);
  const taglineTop = wordmarkTop + wordmark.height + 16;

  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <radialGradient id="glow" cx="50%" cy="40%" r="55%">
        <stop offset="0" stop-color="${LIME}" stop-opacity="0.30"/>
        <stop offset="1" stop-color="${LIME}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="clip"><rect x="0" y="${roadTopY}" width="${W}" height="${H - roadTopY}"/></clipPath>
    </defs>
    <rect width="${W}" height="${H}" fill="${INK}"/>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <g clip-path="url(#clip)">${roadLines(W, H, roadTopY, roadBottomW, 21, 8)}</g>
    <g transform="translate(${W / 2} ${roadTopY + (H - roadTopY) * 0.55}) scale(6.3)">${CAR}</g>
  </svg>`;

  const composite = [
    { input: wordmark.buf, left: Math.round((W - wordmark.width) / 2), top: wordmarkTop },
    { input: tagline.buf, left: Math.round((W - tagline.width) / 2), top: taglineTop },
  ];
  await write('search-3840x2560.png', sharp(Buffer.from(bg)).composite(composite));
}

console.log('\nApple şartı: alfasız (üretilen dosyalar zaten alfasız). Header 21:9 JPEG/PNG, Universal image ve Search Results 16:9/3:2 PNG kabul ediyor.');
