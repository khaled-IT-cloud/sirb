/* سِرب — legal pages: language toggle + header state (shares i18n.js with the home page) */
(function () {
  const doc = document.documentElement, EN = window.SIRB_EN || {};
  const $$ = q => Array.from(document.querySelectorAll(q));
  const T = new Map(), A = new Map();
  $$('[data-i18n]').forEach(el => T.set(el, el.innerHTML));
  $$('[data-i18n-aria]').forEach(el => A.set(el, el.getAttribute('aria-label')));
  const meta = document.querySelector('meta[name="description"]'), arDesc = meta ? meta.content : '';
  function setLang(l, save) {
    const en = l === 'en';
    T.forEach((v, el) => { const k = el.dataset.i18n; el.innerHTML = en && EN[k] != null ? EN[k] : v; });
    A.forEach((v, el) => { const k = el.dataset.i18nAria; el.setAttribute('aria-label', en && EN[k] != null ? EN[k] : v); });
    doc.lang = en ? 'en' : 'ar'; doc.dir = en ? 'ltr' : 'rtl';
    document.title = en ? doc.dataset.titleEn : doc.dataset.titleAr;
    if (meta) meta.content = en ? (doc.dataset.descEn || arDesc) : arDesc;
    doc.classList.remove('pre-en');
    if (save) { try { localStorage.setItem('sirb_lang', en ? 'en' : 'ar'); } catch (e) {} }
  }
  setLang(doc.lang === 'en' ? 'en' : 'ar', false);
  const btn = document.getElementById('langBtn');
  if (btn) btn.addEventListener('click', () => { const y = scrollY; setLang(doc.lang === 'en' ? 'ar' : 'en', true); scrollTo(0, y); });
  const bar = document.querySelector('.progress i'), top = document.querySelector('.topbar');
  let tick = false;
  function onScroll() {
    tick = false;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    if (top) top.classList.toggle('scrolled', y > 20);
  }
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();
