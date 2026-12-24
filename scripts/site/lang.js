// Dil seçimi: seçilen dil hatırlanır; sayfanın diğer dildeki karşılığına gidilir.
(() => {
  const menu = document.getElementById('lang');
  const page = document.documentElement.lang;
  const links = [...menu.querySelectorAll('a[hreflang]')];
  const go = (lang) => location.replace(links.find((a) => a.hreflang === lang).getAttribute('href') + location.hash);
  const save = (v) => { try { localStorage.setItem('lang', v); } catch { /* depolama kapalı */ } };
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch { /* depolama kapalı */ }
  for (const a of links) a.onclick = (e) => { e.preventDefault(); save(a.hreflang); go(a.hreflang); };
  // Menü dışına tıklanınca veya Esc ile kapanır.
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menu.open = false; });
  if ((saved === 'tr' || saved === 'en') && saved !== page) go(saved);
})();
