/* ================================================================
   الإعدادات: غيّر طرق التواصل من هون بس
   - whatsapp: رقم الوكالة بالصيغة الدولية بدون + أو أصفار (مثال للشكل فقط: 9627XXXXXXXX)
   - instagram: اسم الحساب بدون @
   - email: الإيميل
   إذا رقم الواتساب فاضي: زر الواتساب العائم وكل أزرار الواتساب بتنزّل الزائر على فورم «اطلب مشروعك».
   إنستغرام/إيميل فاضي = الزر ما بيظهر.
   ================================================================ */
const CONTACT = { whatsapp: "962789608250", instagram: "", email: "" };
const SITE = { name: "سِرب · SIRB Digital" };

(function () {
  const doc = document.documentElement;
  const $ = (q, r) => (r || document).querySelector(q);
  const $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const EN = window.SIRB_EN || {};
  const MSG = window.SIRB_MSG || { ar: {}, en: {} };
  let lang = doc.lang === 'en' ? 'en' : 'ar';
  const msg = k => (MSG[lang] && MSG[lang][k]) || (MSG.ar && MSG.ar[k]) || '';

  $$('[data-brand]').forEach(el => { el.textContent = SITE.name; });

  /* ---------- AR / EN ---------- */
  const AR = { text: new Map(), ph: new Map(), alt: new Map(), aria: new Map() };
  $$('[data-i18n]').forEach(el => AR.text.set(el, el.innerHTML));
  $$('[data-i18n-ph]').forEach(el => AR.ph.set(el, el.getAttribute('placeholder')));
  $$('[data-i18n-alt]').forEach(el => AR.alt.set(el, el.getAttribute('alt')));
  $$('[data-i18n-aria]').forEach(el => AR.aria.set(el, el.getAttribute('aria-label')));
  const metaDesc = $('meta[name="description"]');
  const arTitle = 'سِرب · SIRB Digital | برمجة وتسويق رقمي من عمّان';
  const arDesc = metaDesc ? metaDesc.content : '';
  function setLang(l, save) {
    lang = l === 'en' ? 'en' : 'ar';
    const en = lang === 'en';
    AR.text.forEach((v, el) => { const k = el.dataset.i18n; el.innerHTML = en && EN[k] != null ? EN[k] : v; });
    AR.ph.forEach((v, el) => { const k = el.dataset.i18nPh; el.setAttribute('placeholder', en && EN[k] != null ? EN[k] : v); });
    AR.alt.forEach((v, el) => { const k = el.dataset.i18nAlt; el.setAttribute('alt', en && EN[k] != null ? EN[k] : v); });
    AR.aria.forEach((v, el) => { const k = el.dataset.i18nAria; el.setAttribute('aria-label', en && EN[k] != null ? EN[k] : v); });
    doc.lang = lang; doc.dir = en ? 'ltr' : 'rtl';
    document.title = en ? EN.title : arTitle;
    if (metaDesc) metaDesc.content = en ? EN.desc : arDesc;
    doc.classList.remove('pre-en');
    if (save) { try { localStorage.setItem('sirb_lang', lang); } catch (e) {} }
    wireContact();
  }
  $('#langBtn').addEventListener('click', () => {
    const y = scrollY;
    setLang(lang === 'en' ? 'ar' : 'en', true);
    scrollTo(0, y);
  });

  /* ---------- Contact / WhatsApp ---------- */
  const wa = String(CONTACT.whatsapp || '').replace(/\D/g, '');
  const ig = String(CONTACT.instagram || '').trim().replace(/^@/, '');
  const em = String(CONTACT.email || '').trim();
  function goForm(e) {
    e.preventDefault();
    const sec = $('#request');
    sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    const first = $('#projectForm input[name="name"]');
    setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (_) { first.focus(); } }, reduce ? 0 : 700);
    if (history.replaceState) history.replaceState(null, '', '#request');
  }
  function wireContact(lastName) {
    $$('[data-wa]').forEach(a => {
      if (wa) {
        const txt = a.classList.contains('wa-follow') && lastName ? msg('wa_text') + lastName : (lang === 'en' ? 'Hi, I saw SIRB Digital\'s site and I\'d like to talk.' : 'هلا، شفت موقع سِرب وبدي أحكي معكم 👋');
        a.href = 'https://wa.me/' + wa + (txt ? '?text=' + encodeURIComponent(txt) : '');
        a.target = '_blank'; a.rel = 'noopener';
        a.removeEventListener('click', goForm);
      } else {
        a.setAttribute('href', '#request'); a.removeAttribute('target');
        a.removeEventListener('click', goForm); a.addEventListener('click', goForm);
        if (a.classList.contains('wa-follow')) a.hidden = true;
      }
    });
    const i = $('#cInstagram'), m = $('#cEmail');
    if (ig) { i.href = 'https://instagram.com/' + encodeURIComponent(ig); i.hidden = false; }
    if (em) { m.href = 'mailto:' + em; m.hidden = false; }
  }
  if (lang === 'en') setLang('en', false); else wireContact();

  /* ---------- reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) reveals.forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target, sibs = el.parentElement ? Array.from(el.parentElement.children).filter(c => c.classList.contains('reveal')) : [];
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 70 + 'ms';
        el.classList.add('in'); io.unobserve(el);
        setTimeout(() => { el.style.transitionDelay = ''; }, 1400);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    reveals.forEach(e => io.observe(e));
  }

  /* ---------- counters ---------- */
  const counters = $$('.count');
  if (!reduce && 'IntersectionObserver' in window) {
    counters.forEach(c => { c.textContent = '0'; });
    const co = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return; co.unobserve(en.target);
      const el = en.target, to = +el.dataset.to, t0 = performance.now(), dur = 1400 + to * 4;
      const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: 0.5 });
    counters.forEach(c => co.observe(c));
  }

  /* ---------- 3D tilt + magnetic (desktop pointers only) ---------- */
  if (fine && !reduce) {
    $$('.tilt, .tilt-soft').forEach(card => {
      const max = card.classList.contains('tilt-soft') ? 5 : 9;
      let raf = 0;
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateZ(0)`;
          card.style.setProperty('--gx', x * 100 + '%'); card.style.setProperty('--gy', y * 100 + '%');
        });
      });
      card.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); card.style.transform = ''; });
    });
    $$('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ---------- scroll: progress, topbar, parallax, showcase 3D ---------- */
  const bar = $('.progress i'), topbar = $('.topbar'), hero = $('.hero'), copy = $('.hero-copy'), shots = $('.shots'), orb = $('.audit-orb');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    topbar.classList.toggle('scrolled', y > 20);
    if (reduce) return;
    const hh = hero.offsetHeight;
    if (y < hh * 1.2) { copy.style.transform = `translate3d(0,${y * 0.18}px,0)`; copy.style.opacity = String(Math.max(0, 1 - y / (hh * 0.75))); }
    if (shots) {
      const r = shots.getBoundingClientRect(), p = Math.min(1, Math.max(0, 1 - (r.top - innerHeight * 0.25) / (innerHeight * 0.75)));
      shots.style.transform = `perspective(1400px) rotateX(${(1 - p) * 24}deg) scale(${0.9 + p * 0.1}) translateY(${(1 - p) * 40}px)`;
    }
    if (orb) { const r = orb.parentElement.getBoundingClientRect(); orb.style.transform = `translate3d(0,${r.top * -0.15}px,0)`; }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- FAQ: one open at a time ---------- */
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('.faq details').forEach(o => { if (o !== d) o.open = false; }); }));

  /* ---------- 3D hero (lazy, WebGL only) ---------- */
  function webgl() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  function boot3d() {
    const canvas = $('#swarm');
    if (!canvas || !webgl()) return;
    import('/vendor/hero3d.js').then(m => {
      const r = m.start(canvas, { reduce, host: hero, scroll: () => Math.min(1, scrollY / (hero.offsetHeight * 0.9)) });
      if (r) hero.classList.add('has3d');
    }).catch(() => {});
  }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  if (document.readyState === 'complete') idle(boot3d, { timeout: 1200 }); else addEventListener('load', () => idle(boot3d, { timeout: 1200 }));

  /* ---------- forms ---------- */
  const digits = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  $$('form.form').forEach(form => {
    const out = $('.form-msg', form), btn = $('button[type="submit"]', form), done = $('.done', form);
    form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f) f.classList.remove('bad'); out.textContent = ''; out.classList.remove('err'); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.disabled) return;
      out.textContent = ''; out.classList.remove('err');
      const fd = new FormData(form), data = { type: form.dataset.type, lang };
      for (const [k, v] of fd.entries()) { if (k === 'services') continue; data[k] = String(v).trim(); }
      if (form.dataset.type === 'project') data.services = fd.getAll('services');
      if (data.phone) data.phone = digits(data.phone);
      let bad = null;
      $$('[required]', form).forEach(inp => { if (!String(inp.value).trim()) { inp.closest('.field').classList.add('bad'); bad = bad || inp; } });
      const pd = (data.phone || '').replace(/\D/g, '');
      let why = bad ? 'req' : '';
      if (!why && (pd.length < 7 || pd.length > 15)) { why = 'phone'; bad = $('[name="phone"]', form); bad.closest('.field').classList.add('bad'); }
      if (!why && form.dataset.type === 'project' && !data.services.length) { why = 'svc'; bad = $('.chips input', form); }
      if (why) { out.textContent = msg(why); out.classList.add('err'); try { bad.focus(); } catch (_) {} return; }
      btn.disabled = true; btn.classList.add('busy'); out.textContent = msg('sending');
      try {
        const res = await fetch('/api/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || !j.ok) { out.textContent = res.status === 429 ? msg('rate') : (j.error && j.error[lang]) || msg('net'); out.classList.add('err'); return; }
        out.textContent = '';
        form.classList.add('sent'); done.hidden = false;
        wireContact(data.name || data.shop || '');
        if (wa) $$('.wa-follow', form).forEach(a => { a.hidden = false; });
        done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      } catch (err) {
        out.textContent = msg('net'); out.classList.add('err');
      } finally { btn.disabled = false; btn.classList.remove('busy'); }
    });
  });
})();
