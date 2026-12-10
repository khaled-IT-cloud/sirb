/* سِرب — motion, sound and extra 3D layer (additive; the site works fully without it) */
(function () {
  const doc = document.documentElement;
  const $ = (q, r) => (r || document).querySelector(q);
  const $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const isEn = () => doc.lang === 'en';

  /* =================== SOUND (synthesised live, off by default) =================== */
  const KEY = 'sirb_sound';
  let soundOn = false;
  try { soundOn = localStorage.getItem(KEY) === '1'; } catch (e) {}
  let ac = null, master = null, noiseBuf = null, verb = null, hum = null, heroVisible = true;
  function audio() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.55;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // tiny feedback-delay "room" for the chime
    verb = ac.createDelay(1); verb.delayTime.value = 0.13;
    const fb = ac.createGain(); fb.gain.value = 0.32; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    verb.connect(lp); lp.connect(fb); fb.connect(verb); const wet = ac.createGain(); wet.gain.value = 0.35; lp.connect(wet); wet.connect(master);
    return ac;
  }
  const ready = () => soundOn && ac && ac.state === 'running';
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function tone(f, type, peak, dec, when, f2, toVerb) {
    const t = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dec);
    env(g, t, 0.005, peak, dec); o.connect(g); g.connect(master); if (toVerb) g.connect(verb);
    o.start(t); o.stop(t + dec + 0.05);
  }
  const SFX = {
    tick() { tone(2100, 'sine', 0.05, 0.05, 0, 1500); },
    click() { tone(520, 'triangle', 0.07, 0.09, 0, 300); tone(1650, 'sine', 0.025, 0.04); },
    soft() { tone(1250, 'sine', 0.022, 0.06, 0, 1000); },
    whoosh() {
      const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(320, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.28); f.frequency.exponentialRampToValueAtTime(900, t + 0.5);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.16); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.6);
    },
    chime() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => { tone(f, 'sine', 0.07, 1.1, i * 0.085, 0, true); tone(f * 2, 'triangle', 0.012, 0.5, i * 0.085); }); },
    on() { tone(660, 'sine', 0.05, 0.12); tone(990, 'sine', 0.05, 0.18, 0.08, 0, true); }
  };
  let lastPlay = {};
  function play(name, gap) {
    if (!ready()) return;
    const now = performance.now(); if (gap && now - (lastPlay[name] || 0) < gap) return; lastPlay[name] = now;
    try { SFX[name](); } catch (e) {}
  }
  function humStart() {
    if (hum || !ready()) return;
    const t = ac.currentTime, out = ac.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.03, t + 2.2);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.7;
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 160; lfo.connect(lg); lg.connect(lp.frequency);
    const oscs = [55, 82.4, 110.3, 164.8].map((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (i - 1.5) * 6; g.gain.value = [0.6, 0.35, 0.22, 0.1][i]; o.connect(g); g.connect(lp); o.start(t); return o; });
    const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const ng = ac.createGain(); ng.gain.value = 0.05; n.connect(ng); ng.connect(lp); n.start(t);
    lp.connect(out); out.connect(master); lfo.start(t);
    hum = { out, nodes: oscs.concat([n, lfo]) };
  }
  function humStop() {
    if (!hum || !ac) return; const h = hum; hum = null; const t = ac.currentTime;
    h.out.gain.cancelScheduledValues(t); h.out.gain.setValueAtTime(Math.max(0.0001, h.out.gain.value), t); h.out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    h.nodes.forEach(n => { try { n.stop(t + 1.3); } catch (e) {} });
  }
  function humSync() { if (ready() && heroVisible && !document.hidden) humStart(); else humStop(); }

  // the toggle (added to the header next to the language button)
  let snd = $('#sndBtn');
  if (!snd) { snd = document.createElement('button'); snd.type = 'button'; snd.className = 'snd'; snd.id = 'sndBtn';
  snd.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="spk" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><g class="w-on"><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.2 6.5a7.5 7.5 0 0 1 0 11"/></g><g class="w-off"><path d="M16 9.5l5 5M21 9.5l-5 5"/></g></svg><span class="snd-eq" aria-hidden="true"><i></i><i></i><i></i></span>';
  const langBtn = $('#langBtn');
  if (langBtn) langBtn.parentNode.insertBefore(snd, langBtn); }
  function label() {
    snd.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    snd.classList.toggle('is-on', soundOn);
    const l = isEn() ? (soundOn ? 'Turn sound off' : 'Turn sound on') : (soundOn ? 'إيقاف الصوت' : 'تشغيل الصوت');
    snd.setAttribute('aria-label', l); snd.title = l;
  }
  label();
  new MutationObserver(label).observe(doc, { attributes: true, attributeFilter: ['lang'] });
  snd.addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(KEY, soundOn ? '1' : '0'); } catch (e) {}
    label();
    if (soundOn) { const a = audio(); if (a) a.resume().then(() => { play('on'); humSync(); }); }
    else humStop();
  });
  // remembered "on": the browser still needs one gesture before audio may start
  const unlock = () => { if (!soundOn) return; const a = audio(); if (a && a.state !== 'running') a.resume().then(humSync).catch(() => {}); };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { humStop(); } else humSync(); });
  const hero = $('.hero');
  if (hero && 'IntersectionObserver' in window) new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; humSync(); }, { threshold: 0.25 }).observe(hero);

  // UI sounds
  document.addEventListener('click', e => {
    const el = e.target.closest('button, .btn, a, summary, .chip, input[type=checkbox]');
    if (!el || el === snd) return;
    if (el.matches('.chip, input[type=checkbox]')) play('tick', 40);
    else if (el.matches('summary')) play('soft', 40);
    else play('click', 60);
  });
  if (fine) document.addEventListener('pointerover', e => { const el = e.target.closest('.btn, .card, .shot, .qa summary, .chip'); if (el && !el.contains(e.relatedTarget)) play('soft', 140); });
  document.addEventListener('focusin', e => { if (e.target.matches('input:not([type=checkbox]), select, textarea')) play('tick', 120); });

  /* =================== RIPPLES =================== */
  document.addEventListener('pointerdown', e => {
    const host = e.target.closest('.btn, .chip span, .lang, .snd, .qa summary');
    if (!host || reduce) return;
    const target = host;
    const r = target.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement('span'); s.className = 'rip';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    target.appendChild(s); setTimeout(() => s.remove(), 750);
  }, { passive: true });

  /* =================== HEADINGS: scramble (EN) / word rise (AR) =================== */
  const GLYPHS = '◆◇▲△■□✦✧<>/\\=+*#%01';
  let langGen = 0;
  new MutationObserver(() => { langGen++; }).observe(doc, { attributes: true, attributeFilter: ['lang'] });
  function scramble(el) {
    if (el.children.length) return; // only plain-text headings
    const final = el.textContent, gen = langGen;
    if (!final.trim()) return;
    if (!isEn()) {
      // Arabic letters join, so animate whole words, not letters
      el.innerHTML = final.split(/(\s+)/).map((w, i) => /\s+/.test(w) ? w : `<span class="wr" style="--i:${i / 2}">${w.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</span>`).join('');
      el.classList.add('wr-go');
      setTimeout(() => { if (gen === langGen) { el.textContent = final; } el.classList.remove('wr-go'); }, 1400);
      return;
    }
    const len = final.length, start = performance.now(), dur = Math.min(1100, 380 + len * 22);
    el.classList.add('scr');
    (function step(now) {
      if (gen !== langGen) { el.classList.remove('scr'); return; }
      const p = Math.min(1, (now - start) / dur);
      let out = '';
      for (let i = 0; i < len; i++) {
        const ch = final[i];
        if (ch === ' ' || i / len < p * 1.15 - 0.15) out += ch;
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = p >= 1 ? final : out;
      if (p < 1) requestAnimationFrame(step); else el.classList.remove('scr');
    })(start);
  }
  const heads = $$('main h2, .sec-head h2');
  if (!reduce && 'IntersectionObserver' in window) {
    const seen = new WeakSet();
    const ho = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting || seen.has(e.target)) return;
        seen.add(e.target); ho.unobserve(e.target);
        setTimeout(() => scramble(e.target), 120);
        play('whoosh', 900);
      });
    }, { threshold: 0.6 });
    heads.forEach(h => ho.observe(h));
  }

  /* =================== CURSOR SWARM TRAIL (desktop) =================== */
  if (fine && !reduce) {
    const c = document.createElement('canvas'); c.className = 'trail'; c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    const ctx = c.getContext('2d'), PR = Math.min(devicePixelRatio || 1, 1.5);
    function fit() { c.width = innerWidth * PR; c.height = innerHeight * PR; }
    fit(); addEventListener('resize', fit, { passive: true });
    const spr = document.createElement('canvas'); spr.width = spr.height = 32;
    const sx = spr.getContext('2d'), gr = sx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(204,251,241,1)'); gr.addColorStop(0.25, 'rgba(45,212,191,.85)'); gr.addColorStop(1, 'rgba(20,184,166,0)');
    sx.fillStyle = gr; sx.fillRect(0, 0, 32, 32);
    const N = 26, birds = [];
    let mx = -100, my = -100, moved = 0, raf = 0, on = false;
    for (let i = 0; i < N; i++) birds.push({ x: -100, y: -100, vx: 0, vy: 0, k: 0.04 + (i / N) * 0.1, ph: Math.random() * 6.28, s: 0.35 + Math.random() * 0.55 });
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      if (!on) birds.forEach(b => { b.x = e.clientX; b.y = e.clientY; });
      mx = e.clientX; my = e.clientY; moved = performance.now(); on = true;
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { on = false; }, { passive: true });
    function tick(now) {
      raf = 0;
      ctx.setTransform(PR, 0, 0, PR, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
      const idle = now - moved, t = now / 1000, live = on && idle < 2500;
      let energy = 0;
      for (const b of birds) {
        const ox = Math.cos(t * 2.2 + b.ph) * (10 + b.s * 16), oy = Math.sin(t * 1.7 + b.ph * 1.3) * (10 + b.s * 14);
        b.vx += (mx + ox - b.x) * b.k; b.vy += (my + oy - b.y) * b.k;
        b.vx *= 0.78; b.vy *= 0.78; b.x += b.vx; b.y += b.vy;
        energy += Math.abs(b.vx) + Math.abs(b.vy);
        const a = live ? Math.min(1, 0.35 + (Math.abs(b.vx) + Math.abs(b.vy)) * 0.08) : Math.max(0, 1 - (idle - 2500) / 600);
        if (a <= 0.01) continue;
        ctx.globalAlpha = a * 0.9; const z = 8 + b.s * 12;
        ctx.drawImage(spr, b.x - z / 2, b.y - z / 2, z, z);
      }
      ctx.globalAlpha = 1;
      if (on && (idle < 3200 || energy > 0.5)) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; } });
  }

  /* =================== SUCCESS BURST + CHIME =================== */
  function burst(x, y) {
    if (reduce) return;
    const c = document.createElement('canvas'); c.className = 'burst'; c.setAttribute('aria-hidden', 'true');
    const PR = Math.min(devicePixelRatio || 1, 1.5); c.width = innerWidth * PR; c.height = innerHeight * PR;
    document.body.appendChild(c);
    const ctx = c.getContext('2d'); ctx.setTransform(PR, 0, 0, PR, 0, 0);
    const cols = ['#5eead4', '#2dd4bf', '#14b8a6', '#99f6e4', '#ffffff', '#fbbf24'];
    const ps = [];
    const n = innerWidth < 600 ? 90 : 150;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9;
      ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: Math.random() * 6.28, vr: (Math.random() - .5) * 0.4, s: 5 + Math.random() * 7, c: cols[i % cols.length], chev: i % 3 === 0 });
    }
    const t0 = performance.now();
    (function f(now) {
      const p = (now - t0) / 1700;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const q of ps) {
        q.vy += 0.28; q.vx *= 0.985; q.vy *= 0.985; q.x += q.vx; q.y += q.vy; q.r += q.vr;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p * p); ctx.translate(q.x, q.y); ctx.rotate(q.r);
        if (q.chev) { ctx.strokeStyle = q.c; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-q.s * .7, q.s * .35); ctx.lineTo(0, -q.s * .35); ctx.lineTo(q.s * .7, q.s * .35); ctx.stroke(); }
        else { ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(0, 0, q.s * 0.32, 0, 6.283); ctx.fill(); }
        ctx.restore();
      }
      if (p < 1) requestAnimationFrame(f); else c.remove();
    })(t0);
  }
  $$('form.form').forEach(form => {
    let was = form.classList.contains('sent');
    new MutationObserver(() => {
      const now = form.classList.contains('sent');
      if (now && !was) {
        play('chime');
        setTimeout(() => { const ic = $('.done-ic', form) || form; const r = ic.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); }, 380);
      }
      was = now;
    }).observe(form, { attributes: true, attributeFilter: ['class'] });
  });
  window.SIRB_FX = { burst, play, audioState: () => (ac ? ac.state : 'none') + (hum ? '+hum' : '') };

  /* =================== MORE 3D (one shared WebGL context) =================== */
  function webgl() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  function boot() {
    if (!webgl()) return;
    import('/vendor/hero3d.js').then(m => {
      if (!m.stage) return;
      const st = m.stage({ reduce });
      $$('#services .card').forEach((card, i) => {
        const cv = document.createElement('canvas'); cv.className = 'obj3d'; cv.setAttribute('aria-hidden', 'true');
        card.appendChild(cv);
        if (!st.card(cv, i % 4, card)) cv.remove(); else card.classList.add('has-obj');
      });
      const scan = $('.scan');
      if (scan) { const cv = document.createElement('canvas'); cv.className = 'orbit3d'; cv.setAttribute('aria-hidden', 'true'); scan.insertBefore(cv, scan.firstChild); if (!st.orbit(cv)) cv.remove(); }
      const gl = $('.globe3d canvas'), contact = $('#contact');
      if (gl && st.globe(gl, () => { const r = contact.getBoundingClientRect(); return Math.max(-1, Math.min(1, 1 - (r.top + r.height / 2) / innerHeight)); })) gl.parentNode.classList.add('on');
    }).catch(() => {});
  }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
  if (document.readyState === 'complete') idle(boot, { timeout: 2000 }); else addEventListener('load', () => idle(boot, { timeout: 2000 }));
})();
