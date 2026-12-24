// Ana sayfadaki etkileşimler: fiyat tablosu, karşılaştırma, vergi hesaplayıcı, şarj istasyonu araması.
const D = JSON.parse(document.getElementById('data').textContent);
const $ = (id) => document.getElementById(id);
const locale = document.documentElement.lang === 'en' ? 'en-GB' : 'tr-TR';
const money = (n) => '₺' + Math.round(n).toLocaleString(locale);
const fold = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const match = (hay, q) => fold(q).split(/\s+/).filter(Boolean).every((w) => fold(hay).includes(w));

function prices() {
  const q = $('pq').value, type = $('ptype').value;
  const rows = D.vehicles.filter((v) => (!type || v.type === type) && match(v.name, q)).sort((a, b) => a.price - b.price);
  $('pbody').replaceChildren(...rows.map((v) => {
    const tr = document.createElement('tr');
    tr.append(el('td', v.name), el('td', v.range ? v.range + ' km' : '—', 'num'), el('td', money(v.price), 'num'));
    return tr;
  }));
}
$('pq').oninput = $('ptype').onchange = prices;
prices();

// Liste fiyatından vergi tahmini (hesaplayıcı ve karşılaştırma aynı hesabı kullanır).
function taxOf(total, kw) {
  const power = kw > D.tax.kwLimit ? 'high' : 'low';
  const [lo, hi] = D.tax.otv[power];
  const k = 1 + D.tax.kdv;
  const second = total / (1 + lo) / k > D.tax.matrahLimit;
  const rate = second ? hi : lo;
  const base = total / (1 + rate) / k, otv = base * rate;
  return { power, second, rate, base, otv, kdv: (base + otv) * D.tax.kdv, mtv: D.tax.mtv.find((r) => r[0] === null || kw <= r[0])[1] };
}

const C = D.t.cmp;
const num = (n, digits = 1) => n.toLocaleString(locale, { maximumFractionDigits: digits });
const percent = (n) => (document.documentElement.lang === 'en' ? num(n) + '%' : '%' + num(n));
const sorted = [...D.vehicles].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
// İlk açılışta her markanın verisi en dolu olan sürümü gösterilir.
const filled = (v) => [v.range, v.battery, v.kw].filter(Boolean).length;
const picked = ['togg', 'tesla', 'byd', 'hyundai'].map((brand, i) => (sorted.filter((v) => v.id.startsWith(brand)).sort((x, y) => filled(y) - filled(x))[0] || sorted[i]).id);
// Telefonda iki, geniş ekranda üç araçla açılır.
let count = matchMedia('(max-width: 600px)').matches ? 2 : 3;
for (const b of document.querySelectorAll('[data-count]')) b.setAttribute('aria-pressed', +b.dataset.count === count);

const carTax = (v) => (v.type === 'car' && v.kw ? taxOf(v.price, v.kw) : null);
// [başlık, sayı değeri, yazı, hangisi iyi: 1 = büyük, -1 = küçük, 0 = vurgulanmaz]
const ROWS = [
  [D.t.price, (v) => v.price, money, -1],
  [C.change, (v) => (v.prev ? ((v.price - v.prev) / v.prev) * 100 : null), (n) => (n === 0 ? C.same : (n > 0 ? '+' : '−') + percent(Math.abs(n))), 0],
  [C.type, (v) => v.type, (x) => C.types[x] || x, 0],
  [C.range, (v) => v.range, (n) => num(n) + ' km', 1],
  [C.battery, (v) => v.battery, (n) => num(n) + ' kWh', 1],
  [C.power, (v) => v.kw, (n) => num(n) + ' kW (' + num(n * 1.36, 0) + ' ' + (locale === 'tr-TR' ? 'BG' : 'hp') + ')', 1],
  [C.use, (v) => (v.battery && v.range ? (v.battery / v.range) * 100 : null), (n) => num(n) + ' kWh/100 km', -1],
  [C.perKm, (v) => (v.range ? v.price / v.range : null), money, -1],
  [C.otv, (v) => carTax(v)?.rate ?? null, (r) => percent(r * 100), -1],
  [C.tax, (v) => { const x = carTax(v); return x ? x.otv + x.kdv : null; }, money, -1],
  [C.mtv, (v) => carTax(v)?.mtv ?? null, money, -1],
];

// Seçili araç adı kutuya tek satırda sığana kadar yazı küçültülür.
const ruler = document.createElement('canvas').getContext('2d');
function fitSelects() {
  for (const select of document.querySelectorAll('#cmptable select')) {
    select.style.fontSize = '';
    const style = getComputedStyle(select);
    const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    ruler.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const width = ruler.measureText(select.selectedOptions[0].text).width;
    if (width > room) select.style.fontSize = Math.floor(parseFloat(style.fontSize) * (room / width) * 9.6) / 10 + 'px';
  }
}
addEventListener('resize', fitSelects);
// Yazı tipi sonradan yüklenirse genişlik değişir.
document.fonts.ready.then(fitSelects);

function compare() {
  const list = picked.slice(0, count).map((id) => D.vehicles.find((v) => v.id === id));
  const head = document.createElement('tr');
  head.append(document.createElement('td'));
  list.forEach((v, i) => {
    const th = document.createElement('th'), select = document.createElement('select');
    select.setAttribute('aria-label', D.t.vehicle + ' ' + (i + 1));
    select.append(...sorted.map((x) => new Option(x.name, x.id)));
    select.value = v.id;
    select.onchange = () => { picked[i] = select.value; compare(); };
    th.append(select);
    if (v.photo) {
      const [src, credit, page] = v.photo;
      const img = document.createElement('img'), a = el('a', D.t.photo + ': ' + credit, 'muted small');
      img.className = 'photo';
      img.src = src;
      img.alt = v.name;
      a.href = page;
      a.target = '_blank';
      a.rel = 'noopener';
      th.append(img, a);
    } else th.append(el('div', '', 'photo'));
    head.append(th);
  });
  const row = (title, cells) => {
    const tr = document.createElement('tr');
    tr.append(el('th', title), ...cells);
    return tr;
  };
  const rows = ROWS.map(([title, value, text, better]) => {
    const values = list.map(value);
    const known = values.filter((x) => typeof x === 'number');
    const best = better && known.length > 1 && new Set(known).size > 1 ? Math[better > 0 ? 'max' : 'min'](...known) : null;
    return row(title, values.map((x) => el('td', x === null ? '—' : text(x), best !== null && x === best ? 'best' : '')));
  });
  for (const title of new Set(list.flatMap((v) => v.extra.map((e) => e[0])))) {
    rows.push(row(title, list.map((v) => el('td', v.extra.find((e) => e[0] === title)?.[1] ?? '—'))));
  }
  $('cmptable').style.setProperty('--n', count);
  $('cmptable').style.minWidth = 160 + count * 190 + 'px';
  $('cmptable').replaceChildren(head, ...rows);
  fitSelects();
}
for (const button of document.querySelectorAll('[data-count]')) {
  button.onclick = () => {
    count = +button.dataset.count;
    for (const b of document.querySelectorAll('[data-count]')) b.setAttribute('aria-pressed', b === button);
    compare();
  };
}
compare();

function tax() {
  const total = +$('tprice').value.replace(/\D/g, ''), kw = +$('tkw').value;
  const ready = total > 0 && kw > 0;
  $('taxhint').hidden = ready;
  for (const row of document.querySelectorAll('#mtvtable tbody tr')) {
    row.classList.toggle('on', kw > 0 && kw >= +row.dataset.min && (!row.dataset.max || kw <= +row.dataset.max));
  }
  for (const cell of document.querySelectorAll('[data-otv]')) cell.classList.remove('on');
  if (!ready) return $('taxout').replaceChildren();
  const { power, second, rate, base, otv, kdv, mtv } = taxOf(total, kw);
  document.querySelector('[data-otv="' + power + '-' + (second ? 1 : 0) + '"]').classList.add('on');
  const L = D.t.tax;
  const rows = [
    [L.matrah, base], [L.otv.replace('{rate}', Math.round(rate * 100)), otv], [L.kdv, kdv],
    [L.totalTax.replace('{pct}', Math.round(((otv + kdv) / total) * 100)), otv + kdv], [L.mtvYear, mtv, 'strong'],
  ];
  $('taxout').replaceChildren(...rows.flatMap(([a, b, cls]) => [el('dt', a, cls), el('dd', money(b), cls)]));
}
// Fiyat yazılırken binlik ayraçla gösterilir; imleç aynı rakamın arkasında kalır.
$('tprice').oninput = () => {
  const input = $('tprice');
  let before = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length;
  const digits = input.value.replace(/\D/g, '').slice(0, 12);
  input.value = digits ? Number(digits).toLocaleString(locale) : '';
  let at = 0;
  while (before > 0 && at < input.value.length) if (/\d/.test(input.value[at++])) before--;
  input.setSelectionRange(at, at);
  tax();
};
$('tkw').oninput = tax;
tax();

// Konum yalnızca tarayıcıda kullanılır (sıralama); hiçbir yere gönderilmez.
let here = null;
const metres = (lat, lon) => {
  const r = Math.PI / 180;
  const a = Math.sin(((lat - here.lat) * r) / 2) ** 2 + Math.cos(here.lat * r) * Math.cos(lat * r) * Math.sin(((lon - here.lon) * r) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(a));
};
const distance = (m) => (m < 1000
  ? D.t.charging.m.replace('{d}', Math.round(m / 10) * 10)
  : D.t.charging.km.replace('{d}', (m / 1000).toLocaleString(locale, { maximumFractionDigits: m < 10000 ? 1 : 0 })));

function chargers() {
  const q = $('cq').value;
  let list = D.chargers.filter((c) => match(c.slice(0, 4).join(' '), q)).map((c) => ({ c, d: here ? metres(c[4], c[5]) : null }));
  if (here) list.sort((a, b) => a.d - b.d);
  $('cdist').hidden = !here;
  $('ccount').textContent = D.t.stations.replace('{n}', list.length);
  $('cbody').replaceChildren(...list.slice(0, 100).map(({ c: [name, operator, place, kind, lat, lon], d }) => {
    const tr = document.createElement('tr'), a = el('a', D.t.directions);
    a.href = 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lon;
    a.target = '_blank';
    a.rel = 'noopener';
    const td = el('td', '', 'num');
    td.append(a);
    tr.append(el('td', operator || name), el('td', place || '—'), el('td', kind));
    if (here) tr.append(el('td', distance(d), 'num'));
    tr.append(td);
    return tr;
  }));
}

function locate() {
  const L = D.t.charging;
  if (!navigator.geolocation) return void ($('cstatus').textContent = L.failed);
  $('cstatus').textContent = L.locating;
  navigator.geolocation.getCurrentPosition(
    (p) => {
      here = { lat: p.coords.latitude, lon: p.coords.longitude };
      $('cstatus').textContent = L.nearest;
      $('cloc').hidden = true;
      chargers();
    },
    (e) => { $('cstatus').textContent = e.code === 1 ? L.denied : L.failed; },
    { timeout: 15000, maximumAge: 60000 },
  );
}
$('cloc').onclick = locate;
// Konum, ziyaretçi şarj bölümüne geldiğinde kendiliğinden istenir (sayfa açılır açılmaz değil).
new IntersectionObserver((entries, watcher) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  watcher.disconnect();
  if (!here) locate();
}, { threshold: 0.2 }).observe($('sarj'));
$('cq').oninput = chargers;
chargers();

// Üst menünün yüksekliği ekrana göre değişir; bağlantıların duracağı yer buna göre ayarlanır.
const header = document.querySelector('.top');
new ResizeObserver(() => document.documentElement.style.setProperty('--top', header.offsetHeight + 'px')).observe(header);
