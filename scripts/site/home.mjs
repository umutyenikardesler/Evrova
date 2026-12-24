// mobirota.com ana sayfası: uygulamanın verisinden (araçlar, fiyatlar, haberler, şarj, vergi) geniş ekran sitesi üretir.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CHARGERS } from '../../src/data/chargerData.ts';
import { NEWS_DATA } from '../../src/data/newsData.ts';
import { KDV, KW_LIMIT, MATRAH_LIMIT, MTV, OTV } from '../../src/data/taxes.ts';
import { LIST_MONTH, VEHICLES } from '../../src/data/vehicles.ts';
import { MONTHLY_PRICES } from '../../src/data/monthlyPrices.ts';
import en from '../../src/i18n/en.ts';
import tr from '../../src/i18n/tr.ts';
const dict = { tr, en };

// Uygulama mağazalarda yayınlanınca bunları uygulamanın kendi sayfasıyla değiştir.
const APP_STORE_URL = 'https://www.apple.com/app-store/';
const PLAY_STORE_URL = 'https://play.google.com/store/apps';

const APPLE_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M17.05 12.54c-.03-2.81 2.3-4.16 2.4-4.23-1.31-1.91-3.34-2.17-4.06-2.2-1.73-.18-3.37 1.02-4.25 1.02-.87 0-2.23-.99-3.66-.97-1.88.03-3.62 1.1-4.59 2.78-1.96 3.4-.5 8.43 1.41 11.19.93 1.35 2.04 2.86 3.5 2.81 1.4-.06 1.93-.91 3.63-.91 1.69 0 2.17.91 3.66.88 1.51-.03 2.47-1.37 3.39-2.73 1.07-1.56 1.51-3.08 1.54-3.16-.03-.01-2.94-1.13-2.97-4.48zM14.27 4.3c.77-.94 1.29-2.24 1.15-3.54-1.11.05-2.46.74-3.26 1.67-.72.83-1.34 2.15-1.17 3.42 1.24.1 2.5-.63 3.28-1.55z"/></svg>';
const PLAY_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#00d2ff" d="M3 2.5v19l9.6-9.5z"/><path fill="#00f076" d="M3 2.5 12.6 12l3.2-3.2L4.6 2.4C4 2 3.400 2.100 3 2.5z"/><path fill="#ff3a44" d="M3 21.5c.4.4 1 .5 1.600.1l11.2-6.4L12.6 12z"/><path fill="#ffc900" d="m15.8 8.8-3.2 3.2 3.2 3.2 4.3-2.45c1.2-.7 1.2-1.6 0-2.3z"/></svg>';
const storeLink = (url, store, icon) => `<a class="btn ghost store" href="${url}" target="_blank" rel="noopener" aria-label="Mobirota · ${store}" title="${store}">${icon}<span>Mobirota</span></a>`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const T = {
  tr: {
    lead: 'Elektrikli araç ve motosiklet fiyatları, aylık değişimler, haberler, şarj noktaları ve vergi hesapları tek yerde.',
    explore: 'Fiyatları incele', nav: { fiyatlar: 'Fiyatlar', degisim: 'Aylık değişim', karsilastir: 'Karşılaştır', sarj: 'Şarj', vergi: 'MTV / ÖTV', haberler: 'Haberler' },
    stats: ['araç ve versiyon', 'marka', 'şarj noktası', 'güncel haber'],
    prices: 'Araç ve motosiklet fiyatları', pricesSub: '{month} liste fiyatları. Kampanya ve bayi farkları olabilir; satın almadan önce yetkili satıcıdan doğrulayın.',
    search: 'Marka veya model ara', all: 'Tüm türler', types: { car: 'Otomobil', moto: 'Motosiklet', van: 'Ticari' }, vehicle: 'Araç', range: 'Menzil', price: 'Liste fiyatı',
    change: 'Aylık fiyat değişimleri', changeSub: '{prev} listesinden {month} listesine fiyatı değişen araçlar.', up: 'En çok artanlar', down: 'En çok düşenler', none: 'Bu ay değişiklik yok.',
    compare: 'Menzil ve teknik karşılaştırmalar', compareSub: 'İki, üç veya dört aracı yan yana koyun. Her satırdaki en iyi değer vurgulanır.',
    cmp: { count: 'Araç sayısı', type: 'Tür', types: { car: 'Otomobil', moto: 'Motosiklet', commercial: 'Ticari' }, change: 'Aylık değişim', same: 'Değişmedi', range: 'Menzil (WLTP)', battery: 'Batarya', power: 'Motor gücü', use: 'Tahmini tüketim', perKm: 'Menzil km’si başına fiyat', otv: 'ÖTV oranı', tax: 'Fiyattaki ÖTV + KDV', mtv: 'Yıllık MTV (1–3 yaş)', note: 'Tüketim batarya ÷ menzil ile, vergiler 2026 oranlarıyla liste fiyatından tahmin edilir. ÖTV ve MTV yalnızca otomobiller için hesaplanır.' },
    charging: 'Şarj istasyonları ve tarifeler', chargingSub: 'Şehir, ilçe veya işletmeci arayın. Liste OpenStreetMap verisine dayanır ve eksik olabilir. Güncel tarife ve müsaitlik için işletmecinin uygulamasına bakın.',
    csearch: 'Örn. İzmir, Kadıköy, ZES', station: 'İşletmeci', place: 'İlçe / il', kind: 'Tip', directions: 'Yol tarifi', stations: '{n} istasyon (ilk 100 gösteriliyor)', fast: 'Hızlı (DC)', slow: 'Yavaş (AC)',
    news: 'Elektrikli araç haberleri', newsSub: 'Kaynaklarından özetlenen son gelişmeler.', read: 'Kaynağı oku', photo: 'Fotoğraf',
    featured: 'Öne çıkan modeller', from: 'başlayan fiyat',
  },
  en: {
    lead: 'Electric car and motorcycle prices, monthly changes, news, charging points and Turkish tax calculations in one place.',
    explore: 'See prices', nav: { fiyatlar: 'Prices', degisim: 'Monthly changes', karsilastir: 'Compare', sarj: 'Charging', vergi: 'Taxes', haberler: 'News' },
    stats: ['vehicles and versions', 'brands', 'charging points', 'recent stories'],
    prices: 'Car and motorcycle prices', pricesSub: 'Turkish list prices for {month}. Promotions and dealer differences may apply; confirm with an authorised seller.',
    search: 'Search brand or model', all: 'All types', types: { car: 'Car', moto: 'Motorcycle', van: 'Commercial' }, vehicle: 'Vehicle', range: 'Range', price: 'List price',
    change: 'Monthly price changes', changeSub: 'Vehicles whose price changed from the {prev} list to the {month} list.', up: 'Biggest increases', down: 'Biggest decreases', none: 'No changes this month.',
    compare: 'Range and technical comparison', compareSub: 'Put two, three or four vehicles side by side. The best value in each row is highlighted.',
    cmp: { count: 'Vehicles', type: 'Type', types: { car: 'Car', moto: 'Motorcycle', commercial: 'Commercial' }, change: 'Monthly change', same: 'No change', range: 'Range (WLTP)', battery: 'Battery', power: 'Motor power', use: 'Estimated consumption', perKm: 'Price per km of range', otv: 'ÖTV rate', tax: 'ÖTV + VAT in the price', mtv: 'Annual MTV (age 1–3)', note: 'Consumption is estimated as battery ÷ range; taxes are estimated from the list price at 2026 rates. ÖTV and MTV are calculated for cars only.' },
    charging: 'Charging stations and tariffs', chargingSub: 'Search by city, district or operator. The list is based on OpenStreetMap data and may be incomplete. Check the operator’s app for current tariffs and availability.',
    csearch: 'e.g. İzmir, Kadıköy, ZES', station: 'Operator', place: 'District / province', kind: 'Type', directions: 'Directions', stations: '{n} stations (first 100 shown)', fast: 'Fast (DC)', slow: 'Slow (AC)',
    news: 'Electric vehicle news', newsSub: 'The latest developments, summarised from their sources.', read: 'Read the source', photo: 'Photo',
    featured: 'Featured models', from: 'from',
  },
};

const prevMonth = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7); };
const monthName = (ym, lang) => new Date(ym + '-15T00:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** assets/vehicles kapak görselleri (atıflarıyla) web/img altına kopyalanır. */
function featured(out) {
  const src = readFileSync('src/data/vehicleImages.ts', 'utf8');
  const re = /"([^"|]+)\|([^"|]+)": \{ src: require\('\.\.\/\.\.\/([^']+)'\), author: ("(?:[^"\\]|\\.)*"), license: ("[^"]*"), page: ("[^"]*")/g;
  const wanted = ['Togg|T10X', 'Tesla|Model Y', 'Renault|Megane E-Tech', 'Hyundai|INSTER', 'Togg|T10F', 'Ford|Mustang Mach-E', 'MG|MG4', 'Hyundai|IONIQ 3'];
  const found = new Map();
  for (const m of src.matchAll(re)) found.set(`${m[1]}|${m[2]}`, { brand: m[1], model: m[2], path: m[3], author: JSON.parse(m[4]), license: JSON.parse(m[5]), page: JSON.parse(m[6]) });
  mkdirSync(`${out}/img`, { recursive: true });
  return wanted.filter((k) => found.has(k)).slice(0, 8).map((k, i) => {
    const f = found.get(k);
    const versions = VEHICLES.filter((v) => v.brand === f.brand && v.model === f.model);
    if (!versions.length) return null;
    const file = `img/model-${i}.jpg`;
    copyFileSync(f.path, `${out}/${file}`);
    return { ...f, file, price: Math.min(...versions.map((v) => v.prices.at(-1))) };
  }).filter(Boolean);
}

/** MTV/ÖTV bölümü: mobil uygulamadaki hesaplayıcı, ÖTV ve MTV tabloları ve notlar (metinler i18n'den). */
function taxSection(lang) {
  const x = (lang === 'en' ? en : tr).tax;
  const locale = lang === 'en' ? 'en-GB' : 'tr-TR';
  const num = (n) => (n === null ? '—' : n.toLocaleString(locale));
  const pct = (n) => (lang === 'en' ? `${Math.round(n * 100)}%` : `%${Math.round(n * 100)}`);
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const limit = `₺${num(MATRAH_LIMIT)}`;
  const otvRow = (label, key) => `<tr><th scope="row">${esc(label)}</th>${OTV[key].map((r, i) => `<td class="num rate" data-otv="${key}-${i}">${pct(r)}</td>`).join('')}</tr>`;
  const mtvRows = MTV.map(([max, a, b, c], i) => {
    const min = i === 0 ? 0 : MTV[i - 1][0] + 1;
    const label = max === Infinity ? fill(x.kwOver, { min }) : i === 0 ? fill(x.kwUnder, { max }) : `${min}–${max} kW`;
    return `<tr data-min="${min}" data-max="${Number.isFinite(max) ? max : ''}"><th scope="row">${esc(label)}</th><td class="num">${num(a)}</td><td class="num">${num(b)}</td><td class="num">${num(c)}</td></tr>`;
  }).join('');
  return `<section id="vergi" class="tax"><div class="wrap"><h2>${esc(x.title)}</h2><p class="sub">${esc(x.intro)}</p>
<div class="two">
<div class="card"><h3>${esc(x.calcTitle)}</h3><p class="muted">${esc(x.calcSub)}</p>
<div class="fields"><label>${esc(x.priceField)}<input id="tprice" type="text" inputmode="numeric" autocomplete="off" value="${(1499000).toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR')}"></label><label>${esc(x.powerField)}<input id="tkw" type="number" min="0" inputmode="numeric" value="150"></label></div>
<dl id="taxout"></dl><p class="muted" id="taxhint">${esc(x.calcHint)}</p></div>
<div class="card"><h3>${esc(x.otvTitle)}</h3><p class="muted">${esc(x.otvSub)}</p>
<div class="xscroll"><table><thead><tr><th>${esc(x.colPower)}</th><th class="num">≤ ${limit}</th><th class="num">&gt; ${limit}</th></tr></thead><tbody>${otvRow(fill(x.upTo, { kw: KW_LIMIT }), 'low')}${otvRow(fill(x.above, { kw: KW_LIMIT }), 'high')}</tbody></table></div>
<ul class="notes">${[x.note1, x.note2, x.note3].map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>
</div>
<div class="card" style="margin-top:16px"><h3>${esc(x.mtvTitle)}</h3><p class="muted">${esc(x.mtvSub)}</p>
<div class="xscroll"><table id="mtvtable"><thead><tr><th>${esc(x.colPower)}</th><th class="num">${esc(x.age13)}</th><th class="num">${esc(x.age46)}</th><th class="num">${esc(x.age711)}</th></tr></thead><tbody>${mtvRows}</tbody></table></div></div>
</div></section>`;
}

/** Karşılaştırma fotoğrafları: varsa pakete özel, yoksa model kapağı (atıfıyla) web/img altına kopyalanır. */
function photoFinder(out) {
  const src = readFileSync('src/data/vehicleImages.ts', 'utf8');
  const re = /"([^"]+)": \{ src: require\('\.\.\/\.\.\/([^']+)'\), author: ("(?:[^"\\]|\\.)*"), license: ("[^"]*"), page: ("[^"]*")/g;
  const images = new Map([...src.matchAll(re)].map((m) => [m[1], { path: m[2], author: JSON.parse(m[3]), license: JSON.parse(m[4]), page: JSON.parse(m[5]) }]));
  return (v) => {
    const img = images.get(`${v.brand}|${v.model}|${v.trim}`) ?? images.get(`${v.brand}|${v.model}`);
    if (!img) return null;
    const file = 'img/' + img.path.replace('assets/vehicles/', '').replaceAll('/', '-');
    copyFileSync(img.path, `${out}/${file}`);
    return ['/' + file, `${img.author} · ${img.license}`, img.page];
  };
}

export function buildHome({ out, shell }) {
  const models = featured(out);
  const photoOf = photoFinder(out);
  // Yalnızca kaydedilmiş (gerçek) ayların farkı gösterilir.
  const prev = prevMonth(LIST_MONTH);
  const changes = VEHICLES.flatMap((v) => {
    const now = MONTHLY_PRICES[LIST_MONTH]?.[v.id], before = MONTHLY_PRICES[prev]?.[v.id];
    return now && before && now !== before ? [{ v, now, pct: ((now - before) / before) * 100 }] : [];
  });
  const brands = new Set(VEHICLES.map((v) => v.brand)).size;

  for (const lang of ['tr', 'en']) {
    const t = T[lang];
    const money = (n) => '₺' + Math.round(n).toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR');
    const pct = (n) => (lang === 'en' ? `${n}%` : `%${n}`);
    // İngilizce sayfada paket adları da çevrilir (tagline.en).
    const nameOf = (v) => (lang === 'en' ? [v.brand, v.model, v.trim && v.tagline.en].filter(Boolean).join(' ') : v.name);
    const fill = (s) => s.replace('{month}', monthName(LIST_MONTH, lang)).replace('{prev}', monthName(prev, lang));
    const tax = taxSection(lang);
    const head = (id, title, sub) => `<section id="${id}"><div class="wrap"><h2>${esc(title)}</h2><p class="sub">${esc(sub)}</p>`;
    const changeTable = (title, rows, cls) => `<div class="card"><h3>${esc(title)}</h3>${rows.length
      ? `<table>${rows.map((c) => `<tr><td>${esc(nameOf(c.v))}</td><td class="num">${money(c.now)}</td><td class="num ${cls}">${c.pct > 0 ? '+' : '−'}${pct(Math.abs(c.pct).toFixed(1))}</td></tr>`).join('')}</table>`
      : `<p class="muted">${esc(t.none)}</p>`}</div>`;
    const news = [...NEWS_DATA].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 8);

    const data = {
      t: { price: t.price, vehicle: t.vehicle, photo: t.photo, cmp: t.cmp, tax: (lang === 'en' ? en : tr).tax, stations: t.stations, directions: t.directions, charging: dict[lang].charging },
      tax: { kwLimit: KW_LIMIT, matrahLimit: MATRAH_LIMIT, kdv: KDV, otv: OTV, mtv: MTV.map((r) => [Number.isFinite(r[0]) ? r[0] : null, r[1]]) },
      vehicles: VEHICLES.map((v) => ({ id: v.id, name: nameOf(v), type: v.type, range: v.rangeKm ?? null, price: v.prices.at(-1), battery: v.batteryKwh ?? null,
        kw: parseFloat(v.specs.find((s) => s.label.tr === 'Motor gücü')?.value.en) || null, prev: MONTHLY_PRICES[prev]?.[v.id] ?? null, photo: photoOf(v),
        extra: v.specs.filter((s) => !['Menzil (WLTP)', 'Batarya', 'Motor gücü'].includes(s.label.tr)).map((s) => [s.label[lang], s.value[lang]]) })),
      chargers: CHARGERS.map((c) => [c.name, c.operator, [c.district, c.city].filter(Boolean).join(', '), c.dc ? t.fast : t.slow, c.lat, c.lon]),
    };

    const body = `<div class="wrap hero">
<h1>MOBI<span>ROTA</span></h1><p class="slogan">${esc(dict[lang].auth.tagline)}</p><p class="kicker">${esc(dict[lang].auth.platform)}</p>
<p class="lead">${esc(t.lead)}</p>
<div class="row"><a class="btn" href="#fiyatlar">${esc(t.explore)}</a>${storeLink(APP_STORE_URL, 'App Store', APPLE_ICON)}${storeLink(PLAY_STORE_URL, 'Google Play', PLAY_ICON)}</div>
<div class="stats">${[VEHICLES.length, brands, CHARGERS.length, NEWS_DATA.length].map((n, i) => `<div class="card stat"><b>${n}</b>${esc(t.stats[i])}</div>`).join('')}</div>
</div>

<section><div class="wrap"><h2>${esc(t.featured)}</h2><div class="grid">${models.map((m) => `<article class="card"><img class="photo" src="/${m.file}" alt="${esc(`${m.brand} ${m.model}`)}" loading="lazy"><h3>${esc(`${m.brand} ${m.model}`)}</h3><p><b>${money(m.price)}</b> <span class="muted">${esc(t.from)}</span></p><a class="muted small" href="${esc(m.page)}" target="_blank" rel="noopener">${esc(t.photo)}: ${esc(m.author)} · ${esc(m.license)}</a></article>`).join('')}</div></div></section>

${head('fiyatlar', t.prices, fill(t.pricesSub))}<div class="card"><div class="filters"><input id="pq" type="search" placeholder="${esc(t.search)}" aria-label="${esc(t.search)}"><select id="ptype" aria-label="${esc(t.kind)}"><option value="">${esc(t.all)}</option>${Object.entries(t.types).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></div>
<div class="scroll"><table><thead><tr><th>${esc(t.vehicle)}</th><th class="num">${esc(t.range)}</th><th class="num">${esc(t.price)}</th></tr></thead><tbody id="pbody"></tbody></table></div></div></div></section>

${head('degisim', t.change, fill(t.changeSub))}<div class="two">${changeTable(t.up, changes.filter((c) => c.pct > 0).sort((a, b) => b.pct - a.pct).slice(0, 8), 'up')}${changeTable(t.down, changes.filter((c) => c.pct < 0).sort((a, b) => a.pct - b.pct).slice(0, 8), 'down')}</div></div></section>

<section id="karsilastir"><div class="wrap"><div class="cmphead"><div><h2>${esc(t.compare)}</h2><p class="sub">${esc(t.compareSub)}</p></div>
<div class="seg" role="group" aria-label="${esc(t.cmp.count)}"><span>${esc(t.cmp.count)}</span>${[2, 3, 4].map((n) => `<button type="button" data-count="${n}" aria-pressed="${n === 3}">${n}</button>`).join('')}</div></div>
<div class="card xscroll"><table id="cmptable"></table></div><p class="muted small">${esc(t.cmp.note)}</p></div></section>

${head('sarj', t.charging, t.chargingSub)}<div class="card"><div class="filters"><input id="cq" type="search" placeholder="${esc(t.csearch)}" aria-label="${esc(t.csearch)}"><button type="button" class="btn" id="cloc">${esc(dict[lang].charging.useLocation)}</button></div><p class="muted small" id="cstatus">${esc(dict[lang].charging.locationHint)}</p><p class="muted small" id="ccount"></p>
<div class="scroll"><table><thead><tr><th>${esc(t.station)}</th><th>${esc(t.place)}</th><th>${esc(t.kind)}</th><th class="num" id="cdist" hidden>${esc(dict[lang].charging.straight)}</th><th></th></tr></thead><tbody id="cbody"></tbody></table></div><p class="muted small">© OpenStreetMap (ODbL)</p></div></div></section>

${tax}

${head('haberler', t.news, t.newsSub)}<div class="grid">${news.map((n) => `<article class="card">${n.photo ? `<img class="photo" src="${esc(n.photo.url)}" alt="" loading="lazy">` : ''}<span class="tag">${esc(new Date(n.published).toLocaleDateString(lang === 'en' ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))}</span><h3>${esc(n.title[lang])}</h3><p class="muted">${esc(n.body[lang][0].slice(0, 160))}…</p>${n.source ? `<a href="${esc(n.source.url)}" target="_blank" rel="noopener">${esc(t.read)} →</a>` : ''}${n.photo ? `<br><a class="muted small" href="${esc(n.photo.page)}" target="_blank" rel="noopener">${esc(t.photo)}: ${esc(n.photo.author)} · ${esc(n.photo.license)}</a>` : ''}</article>`).join('')}</div></div></section>

<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script src="/site.js" defer></script>`;

    const dir = lang === 'en' ? `${out}/en` : out;
    mkdirSync(dir, { recursive: true });
    const nav = Object.entries(t.nav).map(([id, label]) => `<a href="#${id}">${esc(label)}</a>`).join('');
    writeFileSync(`${dir}/index.html`, shell({ lang, title: `Mobirota — ${lang === 'en' ? 'Move Smarter.' : 'Akıllı Hareket Et.'}`, description: t.lead, nav, selfHref: lang === 'en' ? '/en/' : '/', otherHref: lang === 'en' ? '/' : '/en/', body }));
  }
}
