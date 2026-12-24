// mobirota.com için statik web sayfaları (mağaza şartı: gizlilik politikası, destek, hesap silme; ek olarak kullanım koşulları).
//   npm run build:web   -> web/ (site; sayfalar /privacy, /terms, /support, /delete-account ve /en/...)
// web/ klasörünün içeriği olduğu gibi sunucuya (mobirota.com kök dizini) yüklenir.
// Sayfa metinleri uygulamadaki src/i18n/legal.ts'ten gelir; metni orada değiştirip bu betiği yeniden çalıştır.
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { CONTACT_EMAIL, legalDoc } from '../src/i18n/legal.ts';
import { buildHome } from './site/home.mjs';

const OUT = 'web';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const section = (h, body) => `<h2>${esc(h)}</h2>\n${body}`;
const mail = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;
const linkMail = (s) => esc(s).replaceAll(CONTACT_EMAIL, mail);

const fromLegal = (lang, id) => {
  const d = legalDoc(lang, id);
  return {
    title: d.title,
    body: `${d.updated ? `<p class="muted">${esc(d.updated)}</p>\n` : ''}<p>${linkMail(d.intro)}</p>\n` +
      d.sections.map((s) => section(s.h, s.p.map((p) => `<p>${linkMail(p)}</p>`).join('\n'))).join('\n'),
  };
};

const L = {
  tr: {
    nav: { privacy: 'Gizlilik Politikası', terms: 'Kullanım Koşulları', support: 'Destek', 'delete-account': 'Hesap Silme' },
  },
  en: {
    nav: { privacy: 'Privacy Policy', terms: 'Terms of Use', support: 'Support', 'delete-account': 'Delete Account' },
  },
};

/** Tüm sayfaların ortak iskeleti (üst menü + alt bilgi). */
// Bayraklar satır içi SVG: Windows'ta bayrak emojileri görünmüyor.
const FLAGS = {
  tr: '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><path fill="#e30a17" d="M0 0h30v20H0z"/><circle cx="10" cy="10" r="5" fill="#fff"/><circle cx="11.25" cy="10" r="4" fill="#e30a17"/><path fill="#fff" d="m13.6 10 4.52-1.47-2.79 3.85V7.62l2.79 3.85z"/></svg>',
  en: '<svg class="flag" viewBox="0 0 60 40" aria-hidden="true"><path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="m0 0 60 40M60 0 0 40"/><path stroke="#c8102e" stroke-width="3.5" d="m0 0 60 40M60 0 0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/></svg>',
};
const NAMES = { tr: 'Türkçe', en: 'English' };

function langMenu(lang, selfHref, otherHref) {
  const other = lang === 'en' ? 'tr' : 'en';
  const hrefs = { [lang]: selfHref, [other]: otherHref };
  const items = ['tr', 'en'].map((l) => `<a href="${hrefs[l]}" hreflang="${l}" title="${NAMES[l]}" aria-label="${NAMES[l]}"${l === lang ? ' aria-current="true"' : ''}>${FLAGS[l]}</a>`).join('');
  return `<details id="lang" class="lang"><summary aria-label="${lang === 'en' ? 'Language' : 'Dil'}: ${NAMES[lang]}">${FLAGS[lang]}<span class="arrow" aria-hidden="true"></span></summary><div>${items}</div></details>`;
}

function shell({ lang, title, description = '', nav, selfHref, otherHref, body }) {
  const t = L[lang], base = lang === 'en' ? '/en' : '';
  const legal = Object.entries(t.nav).map(([s, label]) => `<a href="${base}/${s}">${label}</a>`).join('');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">` : ''}
<link rel="icon" href="/favicon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="${base || '/'}">MOBI<span>ROTA</span></a><nav>${nav ?? legal}</nav>${langMenu(lang, selfHref, otherHref)}</div></header>
${body}
<footer><div class="wrap"><div class="row">${legal}</div><div>© ${new Date().getFullYear()} Mobirota · ${lang === 'en' ? 'Move Smarter.' : 'Akıllı Hareket Et.'} · ${mail}</div></div></footer>
<script src="/lang.js"></script>
</body>
</html>
`;
}

function page(lang, slug, { title, body }) {
  const otherHref = lang === 'en' ? `/${slug}` : `/en/${slug}`;
  return shell({ lang, title: `${title} | Mobirota`, selfHref: lang === 'en' ? `/en/${slug}` : `/${slug}`, otherHref, body: `<main class="doc">\n<h1>${esc(title)}</h1>\n${body}\n</main>` });
}

// web/ her seferinde baştan üretilir.
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
copyFileSync('assets/favicon.png', `${OUT}/favicon.png`);
mkdirSync(OUT, { recursive: true });
copyFileSync('scripts/site/style.css', `${OUT}/style.css`);
copyFileSync('scripts/site/site.js', `${OUT}/site.js`);
copyFileSync('scripts/site/lang.js', `${OUT}/lang.js`);
buildHome({ out: OUT, shell });
let count = 0;
for (const lang of ['tr', 'en']) {
  const pages = { privacy: fromLegal(lang, 'privacy'), terms: fromLegal(lang, 'terms'), support: fromLegal(lang, 'support'), 'delete-account': fromLegal(lang, 'delete-account') };
  for (const [slug, content] of Object.entries(pages)) {
    const dir = [OUT, lang === 'en' ? 'en' : '', slug].filter(Boolean).join('/');
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/index.html`, page(lang, slug, content));
    count++;
  }
}
console.log(`${OUT} üretildi (${count} sayfa).`);
