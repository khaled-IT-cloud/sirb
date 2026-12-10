/* سِرب — one-line storage notice (information only: the site has no tracking). Dismissal remembered in localStorage "sirb_notice". */
(function () {
  const KEY = 'sirb_notice';
  try { if (localStorage.getItem(KEY) === '1') return; } catch (e) {}
  const doc = document.documentElement;
  const T = {
    ar: { t: 'الموقع بيستخدم تخزين ضروري بس، بدون تتبع.', l: 'سياسة الكوكيز', b: 'تمام', a: 'تنبيه عن التخزين' },
    en: { t: 'This site uses essential storage only, no tracking.', l: 'Cookie Policy', b: 'OK', a: 'Storage notice' }
  };
  const el = document.createElement('div');
  el.className = 'cnote'; el.setAttribute('role', 'region');
  function render() {
    const s = T[doc.lang === 'en' ? 'en' : 'ar'];
    el.setAttribute('aria-label', s.a);
    el.innerHTML = '<p>' + s.t + ' <a href="/cookies">' + s.l + '</a></p><button type="button" class="cnote-ok">' + s.b + '</button>';
  }
  render();
  el.addEventListener('click', e => {
    if (!e.target.closest('.cnote-ok')) return;
    try { localStorage.setItem(KEY, '1'); } catch (_) {}
    el.classList.add('out');
    setTimeout(() => el.remove(), 260);
  });
  new MutationObserver(render).observe(doc, { attributes: true, attributeFilter: ['lang'] });
  document.body.appendChild(el);
})();
