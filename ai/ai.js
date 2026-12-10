(function(){
  const WA_NUM = "962789608250";
  const doc = document.documentElement;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const isEn = () => doc.lang === "en";

  let plans = [];
  let currentUser = null;
  let userProducts = [];
  let userOrders = [];
  let sysStatus = { ai_ready: false, webhook_ready: false, live_ready: false };
  let preselectedPlan = "pro";

  const EN = {
    nav_home: "Home", nav_agency: "SIRB", nav_stores: "SIRB Stores", nav_ai: "SIRB AI", nav_dash: "Start Free",
    hero_free_badge: "Try 200 Free Messages on Signup",
    hero_h1: "Your 24/7 Instagram AI Sales Assistant — Sounds Just Like You",
    hero_p: "Stop losing late-night Instagram buyers. Connect your business account to SIRB AI — it knows your catalog, prices, hours, and tone, replying in seconds.",
    hero_cta1: "Start 200 Free Messages →",
    hero_cta2: "View Plans (Standard · Pro · Max)",
    hf1: "Custom brand tone & personality", hf2: "Structured products & prices catalog", hf3: "Official Meta Graph API",
    demo_live_lbl: "Interactive Preview · SIRB AI Active", demo_send: "Send",
    how_k: "How SIRB AI Works", how_h: "Live in 3 Simple Steps",
    st1_h: "Sign Up & Get 200 Free Messages", st1_p: "Create your account in seconds with 200 free trial replies included, then upgrade anytime to Standard, Pro, or Max.",
    st2_h: "Set Your Tone, Catalog & IG Account", st2_p: "Pick your bot personality (Friendly, Casual Jordanian, Formal, Sales Closer, or Custom), add your products & JOD prices, and link Instagram.",
    st3_h: "AI Replies to Customers 24/7", st3_p: "Every customer DM gets an instant, accurate answer with a live quota meter tracking used and remaining messages.",
    pl_k: "Monthly Plans", pl_h: "Choose Your Monthly Message Quota",
    pl_p: "Every new account starts with 200 free trial messages automatically — upgrade anytime as your volume grows.",
    db_k: "Subscriber Workspace", db_h: "SIRB AI Dashboard",
    auth_reg_tab: "Create Account (200 Free Msgs)", auth_log_tab: "Log In", auth_trial_pill: "🎁 200 Free Messages Instant",
    f_biz: "Store / Business Name", f_ig: "Instagram Handle", f_contact: "Phone or Email", f_pass: "Password (6+ chars)", f_pass2: "Password",
    reg_submit: "Create Account & Claim 200 Free Messages 🚀", log_submit: "Log In",
    logout: "Log Out", quota_lbl: "AI Message Quota (Used / Remaining)",
    dt_tone: "🎭 Bot Personality & Settings", dt_cat: "🛍️ Products & Prices", dt_test: "💬 Test Your Bot", dt_up: "⚡ Upgrade Plan",
    tone_h: "Bot Personality & Tone", tone_p: "Choose how your AI speaks with Instagram customers:"
  };
  const AR = {};
  document.querySelectorAll("[data-t]").forEach(el => { AR[el.dataset.t] = el.textContent; });

  function applyLang(l, save) {
    const en = l === "en";
    doc.lang = en ? "en" : "ar";
    doc.dir = en ? "ltr" : "rtl";
    $("langBtn").textContent = en ? "AR" : "EN";
    document.querySelectorAll("[data-t]").forEach(el => {
      const k = el.dataset.t;
      el.textContent = en && EN[k] ? EN[k] : AR[k];
    });
    if (save) { try { localStorage.setItem("sirb_lang", en ? "en" : "ar"); } catch(e){} }
    renderStatus();
    renderPlans();
    if (currentUser) renderDashboard();
  }
  $("langBtn").addEventListener("click", () => applyLang(isEn() ? "ar" : "en", true));

  async function api(path, opts) {
    const o = Object.assign({ headers: {} }, opts || {});
    if (o.body) o.headers["content-type"] = "application/json";
    const r = await fetch(path, o);
    let j = {}; try { j = await r.json(); } catch {}
    return { status: r.status, ok: r.ok && j.ok !== false, j };
  }

  // ==================== INTERACTIVE HERO DEMO ====================
  const DEMOS = {
    watches: {
      name: "متجر ساعات سِرب", av: "س",
      welcome: "أهلاً بك في متجر ساعات سِرب! ⌚ كيف بقدر أساعدك اليوم؟",
      prompts: ["كم سعر ساعة الكرونوغراف؟", "في توصيل لإربد؟", "شو ساعات الدوام؟"],
      reply(q) {
        if (/سعر|بكم|كرونوغراف|قديش|price/i.test(q)) return "ساعة الكرونوغراف الستيل الأسود سعرها 45 د.أ، مع كفالة سنة وعلبة هدية فخمة ⌚✨ بتحب أجهزلك إياها؟";
        if (/توصيل|إربد|اربد|شحن|delivery/i.test(q)) return "أكيد! التوصيل متوفر لكل محافظات الأردن — عمّان 2 د.أ وإربد وباقي المحافظات 3 د.أ خلال 24 ساعة 🚚";
        if (/دوام|ساعات|مفتوح|وين|موقع/i.test(q)) return "نستقبل الطلبات 24/7 على إنستغرام، والتجهيز يومياً من 10 صباحاً حتى 10 مساءً في عمّان 🕒";
        return "أكيد يا غالي! عنا تشكيلة ساعات ستيل وجلد تبدأ من 35 د.أ مع كفالة سنة. ابعتلي الموديل أو اللون اللي ببالك وبساعدك فوراً 😊";
      }
    },
    perfumes: {
      name: "بيرسنت للعطور", av: "ب",
      welcome: "أهلاً فيك في بيرسنت للعطور الفاخرة ✨ بتدور على عطر صيفي ولا شتوي؟",
      prompts: ["شو أفضل عطر عود؟", "قديش الثبات؟", "كيف أطلب؟"],
      reply(q) {
        if (/عود|شتوي|أفضل|افضل/i.test(q)) return "أقوى خيار عنا حالياً «جولدن عود 100ml» بسعر 38 د.أ — فواح وثباته بيدوم أكثر من 24 ساعة 🔥";
        if (/ثبات|فوحان|تركيز/i.test(q)) return "كل عطورنا تركيز Extrait de Parfum بثبات عالي جداً ومضمون ✨";
        if (/طلب|أطلب|اطلب|توصيل/i.test(q)) return "الطلب سهل جداً! ابعتلي اسم العطر، اسمك، رقمك، والمدينة وبنوصله لباب بيتك مع الدفع عند الاستلام 🚚";
        return "عنا تشكيلة عطور نيش فاخرة تبدأ من 28 د.أ مع توصيل مجاني لطلبين فأكثر! خبرني ذوقك وبرشّحلك الأنسب 💫";
      }
    },
    cafe: {
      name: "روست كافيه · عمّان", av: "ر",
      welcome: "هلا والله في روست كافيه ☕ شو حابب تطلب اليوم؟",
      prompts: ["عندكم سبانش لاتيه؟", "متى بتسكروا؟", "وين موقعكم؟"],
      reply(q) {
        if (/سبانش|لاتيه|قهوة|سعر/i.test(q)) return "طبعاً! السبانش لاتيه المثلج بسعر 3.25 د.أ، وعنا بوكس 6 كاسات للجمعات بـ 16 د.أ ☕❄️";
        if (/دوام|تسكر|مفتوح|ساعات/i.test(q)) return "مفتوحين يومياً من 7:30 صباحاً لحد 12 بالليل 🌙";
        if (/موقع|وين|عنوان/i.test(q)) return "موقعنا بعمّان — عبدون، جنب الدوار الرئيسي. وبنوصل عبر الطلب المباشر خلال 30 دقيقة 📍";
        return "حياك الله! عنا قهوة مختصة، حلويات طازجة يومياً، وبوكسات للمكاتب. خبرني شو نفسك فيه وبنجهزه فوراً 😊";
      }
    }
  };

  function loadDemo(key) {
    const d = DEMOS[key] || DEMOS.watches;
    $("demoShopName").textContent = d.name;
    $("demoAv").textContent = d.av;
    $("demoChat").innerHTML = `<div class="bbl bbl-out">${esc(d.welcome)}</div>`;
    $("demoPrompts").innerHTML = d.prompts.map(p => `<button type="button" data-q="${esc(p)}">${esc(p)}</button>`).join("");
  }
  function sendDemoQ(q) {
    q = String(q || "").trim(); if (!q) return;
    const d = DEMOS[$("demoPreset").value] || DEMOS.watches;
    const chat = $("demoChat");
    chat.insertAdjacentHTML("beforeend", `<div class="bbl bbl-in">${esc(q)}</div>`);
    chat.scrollTop = chat.scrollHeight;
    setTimeout(() => {
      chat.insertAdjacentHTML("beforeend", `<div class="bbl bbl-out">${esc(d.reply(q))}</div>`);
      chat.scrollTop = chat.scrollHeight;
    }, 320);
  }
  $("demoPreset").addEventListener("change", e => loadDemo(e.target.value));
  $("demoPrompts").addEventListener("click", e => {
    const b = e.target.closest("[data-q]"); if (b) sendDemoQ(b.dataset.q);
  });
  $("demoForm").addEventListener("submit", e => {
    e.preventDefault();
    const inp = $("demoInput");
    sendDemoQ(inp.value);
    inp.value = "";
  });
  loadDemo("watches");

  // ==================== STATUS & PLANS ====================
  function renderStatus() {
    const en = isEn();
    const el = $("sysStatusText");
    const note = $("igConnectNote");
    const hint = $("dSystemHint");
    if (sysStatus.live_ready) {
      el.textContent = en ? "Meta API & AI Active" : "النظام مفعّل وجاهز للربط الرسمي مع Meta API";
      if (note) note.textContent = en ? "Meta Webhook & AI engine are configured. Paste your Instagram Business ID and Token below." : "مفتاح الذكاء وربط Meta مفعّلين على المنصة. أضف معرّف حسابك التجاري والتوكن لتشغيل الرد الفوري.";
      if (hint) hint.textContent = en ? "Live AI engine active" : "محرك الذكاء الاصطناعي مفعّل ✓";
    } else {
      const txtAr = "جاهز للربط — يتطلب تفعيل Meta API ومفتاح الذكاء من لوحة الإدارة";
      const txtEn = "Ready to connect — requires Meta API & AI key activation in Admin";
      el.textContent = en ? txtEn : txtAr;
      if (note) note.textContent = en ? txtEn : txtAr + " (تقدر تحفظ بيانات متجرك ومنتجاتك الآن وتجرب البوت محلياً).";
      if (hint) hint.textContent = en ? txtEn : txtAr;
    }
  }

  function renderPlans() {
    const grid = $("plansGrid");
    const en = isEn();
    if (!plans.length) return;
    grid.innerHTML = plans.map(p => {
      const pop = p.id === "pro";
      const name = en ? p.name_en : p.name_ar;
      const badge = en ? p.badge_en : p.badge_ar;
      const feats = (p.features || []).map(f => `<li>${esc(en ? (f.en || f.ar) : f.ar)}</li>`).join("");
      return `<article class="plan-card${pop ? " popular" : ""}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <h3 style="font-size:24px;color:#fff">${esc(name)}</h3>
          ${badge ? `<span class="pill ${pop ? "pill-gold" : ""}" style="font-size:12px;padding:4px 10px">${esc(badge)}</span>` : ""}
        </div>
        <div class="plan-price"><b>${Number(p.price_jod)}</b><span>${en ? "JOD / month" : "د.أ / شهرياً"}</span></div>
        <div class="plan-quota">⚡ ${Number(p.msg_limit).toLocaleString("en-US")} ${en ? "AI replies / mo" : "رسالة AI / شهرياً"}</div>
        <ul class="plan-feats">${feats}</ul>
        <button class="btn ${pop ? "btn-gold" : "btn-mint"} btn-block" type="button" data-pick-plan="${esc(p.id)}">
          ${en ? `Choose ${name}` : `اشترك في باقة ${name}`}
        </button>
      </article>`;
    }).join("");

    // Populate upgrade dropdown too
    const sel = $("ordPlan");
    if (sel) {
      sel.innerHTML = plans.map(p => `<option value="${esc(p.id)}">${esc(p.name_ar)} (${p.price_jod} د.أ — ${Number(p.msg_limit).toLocaleString("en-US")} رسالة/شهر)</option>`).join("");
      if (preselectedPlan) sel.value = preselectedPlan;
    }
  }

  $("plansGrid").addEventListener("click", e => {
    const b = e.target.closest("[data-pick-plan]"); if (!b) return;
    preselectedPlan = b.dataset.pickPlan;
    if ($("ordPlan")) $("ordPlan").value = preselectedPlan;
    if (currentUser) {
      openDashTab("pUpgrade");
    }
    $("dashboard").scrollIntoView({ behavior: "smooth" });
  });

  // ==================== AUTH TABS & SUBMIT ====================
  function showAuthTab(mode) {
    const isReg = mode === "reg";
    $("tabReg").classList.toggle("on", isReg);
    $("tabLog").classList.toggle("on", !isReg);
    $("registerForm").hidden = !isReg;
    $("loginForm").hidden = isReg;
  }
  $("tabReg").addEventListener("click", () => showAuthTab("reg"));
  $("tabLog").addEventListener("click", () => showAuthTab("log"));

  $("registerForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("regMsg").textContent = ""; $("regMsg").className = "msg";
    $("regBtn").disabled = true;
    const r = await api("/api/ai/register", {
      method: "POST",
      body: JSON.stringify({
        business_name: $("regBiz").value,
        ig_handle: $("regIg").value,
        contact: $("regContact").value,
        password: $("regPass").value
      })
    });
    $("regBtn").disabled = false;
    if (!r.ok) {
      $("regMsg").className = "msg bad";
      $("regMsg").textContent = (r.j.error && r.j.error.ar) || "تأكد من البيانات وحاول مرة ثانية";
      return;
    }
    currentUser = r.j.user;
    userProducts = r.j.products || [];
    userOrders = r.j.orders || [];
    renderDashboard();
  });

  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("logMsg").textContent = ""; $("logMsg").className = "msg";
    $("logBtn").disabled = true;
    const r = await api("/api/ai/login", {
      method: "POST",
      body: JSON.stringify({ contact: $("logContact").value, password: $("logPass").value })
    });
    $("logBtn").disabled = false;
    if (!r.ok) {
      $("logMsg").className = "msg bad";
      $("logMsg").textContent = (r.j.error && r.j.error.ar) || "بيانات الدخول غلط";
      return;
    }
    await loadMe();
  });

  $("logoutBtn").addEventListener("click", async () => {
    await api("/api/ai/logout", { method: "POST", body: "{}" });
    currentUser = null; userProducts = []; userOrders = [];
    $("dashSection").hidden = true;
    $("authSection").hidden = false;
    $("topDashBtn").textContent = isEn() ? "Start Free" : "ابدأ مجاناً";
  });

  // ==================== DASHBOARD ====================
  function openDashTab(panelId) {
    document.querySelectorAll("#dashNav .dash-tab").forEach(b => b.classList.toggle("on", b.dataset.panel === panelId));
    document.querySelectorAll(".dash-pane").forEach(p => { p.hidden = p.id !== panelId; });
  }
  $("dashNav").addEventListener("click", e => {
    const b = e.target.closest(".dash-tab"); if (b) openDashTab(b.dataset.panel);
  });

  function planLabel(pid) {
    if (pid === "trial") return isEn() ? "Free Trial (200 msgs)" : "تجربة مجانية (200 رسالة)";
    const p = plans.find(x => x.id === pid);
    return p ? (isEn() ? p.name_en : "باقة " + p.name_ar) : pid;
  }

  function renderDashboard() {
    if (!currentUser) {
      $("authSection").hidden = false;
      $("dashSection").hidden = true;
      return;
    }
    $("authSection").hidden = true;
    $("dashSection").hidden = false;
    $("topDashBtn").textContent = isEn() ? "Dashboard" : "لوحة التحكم";

    const u = currentUser;
    $("dBizName").textContent = u.business_name;
    $("dPlanBadge").textContent = planLabel(u.plan_id);
    const stMap = { active: ["مفعّل ✓", "st-active"], pending: ["بانتظار التفعيل", "st-pending"], paused: ["متوقف مؤقتاً", "st-paused"] };
    const [stTxt, stCls] = stMap[u.plan_status] || ["قيد المراجعة", "st-pending"];
    $("dStatusBadge").textContent = stTxt;
    $("dStatusBadge").className = "st-badge " + stCls;
    $("dSubMeta").textContent = `${u.ig_handle ? "@" + u.ig_handle + " · " : ""}${u.contact}`;

    const used = Number(u.messages_used) || 0;
    const lim = Number(u.messages_limit) || 0;
    const rem = Math.max(0, lim - used);
    const pct = lim > 0 ? Math.min(100, Math.round((used / lim) * 100)) : 0;
    $("dQuotaNumbers").textContent = `${used.toLocaleString("en-US")} مستخدمة · ${rem.toLocaleString("en-US")} متبقية (من ${lim.toLocaleString("en-US")})`;
    $("dQuotaBar").style.width = pct + "%";
    $("dQuotaRemaining").textContent = pct >= 90 ? "اقترب رصيدك من الانتهاء — رقّي باقتك حتى ما يوقف الرد." : `مستهلك ${pct}% من الرصيد الحالي.`;

    // Populate settings form
    $("setBiz").value = u.business_name || "";
    $("setIg").value = u.ig_handle || "";
    $("setPrompt").value = u.bot_prompt || "";
    $("setHours").value = u.business_hours || "";
    $("setPricing").value = u.pricing_info || "";
    $("setPageId").value = u.ig_page_id || "";
    $("setToken").value = "";
    $("tokenSavedHint").textContent = u.has_ig_token ? "(محفوظ ✓)" : "";
    setToneUI(u.bot_tone || "friendly");

    renderUserProducts();
    renderUserOrders();
    renderStatus();
  }

  function setToneUI(t) {
    $("setTone").value = t;
    document.querySelectorAll("#toneGrid .tone-opt").forEach(b => b.classList.toggle("on", b.dataset.tone === t));
  }
  $("toneGrid").addEventListener("click", e => {
    const b = e.target.closest(".tone-opt"); if (b) setToneUI(b.dataset.tone);
  });

  $("settingsForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("settingsMsg").textContent = ""; $("saveSettingsBtn").disabled = true;
    const payload = {
      business_name: $("setBiz").value,
      ig_handle: $("setIg").value,
      bot_tone: $("setTone").value,
      bot_prompt: $("setPrompt").value,
      business_hours: $("setHours").value,
      pricing_info: $("setPricing").value,
      ig_page_id: $("setPageId").value
    };
    if ($("setToken").value.trim()) payload.ig_access_token = $("setToken").value.trim();
    const r = await api("/api/ai/settings", { method: "PATCH", body: JSON.stringify(payload) });
    $("saveSettingsBtn").disabled = false;
    if (!r.ok) {
      $("settingsMsg").className = "msg bad";
      $("settingsMsg").textContent = (r.j.error && r.j.error.ar) || "ما زبط الحفظ";
      return;
    }
    currentUser = r.j.user;
    renderDashboard();
    $("settingsMsg").className = "msg ok";
    $("settingsMsg").textContent = "تم حفظ شخصية البوت وإعداداتك بنجاح ✓";
  });

  // ==================== USER PRODUCTS & PRICES CATALOG ====================
  function renderUserProducts() {
    const list = $("userProdList");
    if (!userProducts.length) {
      list.innerHTML = `<p style="color:var(--muted);text-align:center;padding:18px;border:1px dashed var(--line);border-radius:14px">ما أضفت منتجات بعد. أضف أول منتج بالأعلى حتى يعرف البوت أسعارك وتفاصيلك.</p>`;
      return;
    }
    list.innerHTML = userProducts.map(p => `<div class="cat-row" data-upid="${esc(p.id)}">
      <div>
        <strong>${esc(p.name)}</strong> <span class="price-tag">· ${Number(p.price_jod)} د.أ</span>
        ${p.details ? `<small>${esc(p.details)}</small>` : ""}
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" type="button" data-act="edit">تعديل</button>
        <button class="btn btn-danger btn-sm" type="button" data-act="del">حذف</button>
      </div>
    </div>`).join("");
  }

  function resetProdForm() {
    $("editProdId").value = "";
    $("pName").value = "";
    $("pPrice").value = "";
    $("pDetails").value = "";
    $("pSaveBtn").textContent = "+ إضافة منتج للبوت";
    $("pCancelEdit").hidden = true;
  }
  $("pCancelEdit").addEventListener("click", resetProdForm);

  $("prodForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("prodMsg").textContent = ""; $("pSaveBtn").disabled = true;
    const editId = $("editProdId").value;
    const body = JSON.stringify({
      name: $("pName").value,
      price_jod: $("pPrice").value,
      details: $("pDetails").value
    });
    const r = editId
      ? await api("/api/ai/products/" + editId, { method: "PATCH", body })
      : await api("/api/ai/products", { method: "POST", body });
    $("pSaveBtn").disabled = false;
    if (!r.ok) {
      $("prodMsg").className = "msg bad";
      $("prodMsg").textContent = (r.j.error && r.j.error.ar) || "تأكد من بيانات المنتج";
      return;
    }
    if (editId) {
      userProducts = userProducts.map(x => x.id === editId ? r.j.product : x);
    } else {
      userProducts.unshift(r.j.product);
    }
    resetProdForm();
    renderUserProducts();
    $("prodMsg").className = "msg ok";
    $("prodMsg").textContent = editId ? "تم تحديث المنتج ✓" : "تمت إضافة المنتج لكتالوج البوت ✓";
  });

  $("userProdList").addEventListener("click", async e => {
    const btn = e.target.closest("[data-act]"); if (!btn) return;
    const row = btn.closest("[data-upid]"); if (!row) return;
    const pid = row.dataset.upid;
    if (btn.dataset.act === "edit") {
      const p = userProducts.find(x => x.id === pid); if (!p) return;
      $("editProdId").value = p.id;
      $("pName").value = p.name;
      $("pPrice").value = p.price_jod;
      $("pDetails").value = p.details || "";
      $("pSaveBtn").textContent = "حفظ التعديل ✓";
      $("pCancelEdit").hidden = false;
      $("pName").focus();
    } else if (btn.dataset.act === "del") {
      btn.disabled = true;
      const r = await api("/api/ai/products/" + pid, { method: "DELETE" });
      if (r.ok) { userProducts = userProducts.filter(x => x.id !== pid); renderUserProducts(); }
      else btn.disabled = false;
    }
  });

  // ==================== TEST YOUR BOT ====================
  $("testForm").addEventListener("submit", async e => {
    e.preventDefault();
    const inp = $("testInput");
    const q = inp.value.trim(); if (!q) return;
    inp.value = "";
    const box = $("testChat");
    box.insertAdjacentHTML("beforeend", `<div class="bbl bbl-in">${esc(q)}</div>`);
    box.scrollTop = box.scrollHeight;
    $("testSendBtn").disabled = true;
    const r = await api("/api/ai/test", { method: "POST", body: JSON.stringify({ message: q }) });
    $("testSendBtn").disabled = false;
    if (!r.ok) {
      box.insertAdjacentHTML("beforeend", `<div class="bbl bbl-out" style="color:#fda4af">${esc((r.j.error && r.j.error.ar) || "صار خطأ بالاختبار")}</div>`);
      return;
    }
    box.insertAdjacentHTML("beforeend", `<div class="bbl bbl-out">${esc(r.j.reply)}</div>`);
    box.scrollTop = box.scrollHeight;
    $("testModeNote").textContent = r.j.mode === "live"
      ? "✓ رد حي من مزود الذكاء الاصطناعي باستخدام شخصيتك وكتالوج منتجاتك."
      : "ℹ معاينة محلية باستخدام شخصيتك وكتالوج منتجاتك — للرد الحي التلقائي على إنستغرام يجب تفعيل مفتاح AI و Meta API من لوحة الإدارة.";
  });

  // ==================== SUBSCRIPTION ORDERS ====================
  function renderUserOrders() {
    const el = $("userOrdersList");
    if (!userOrders.length) {
      el.innerHTML = `<p style="color:var(--muted);font-size:14px">ما في طلبات ترقية لسا. حسابك شغّال حالياً على الرصيد المجاني (200 رسالة).</p>`;
      return;
    }
    const stL = { pending: ["بانتظار الموافقة", "st-pending"], approved: ["تم التفعيل ✓", "st-active"], rejected: ["مرفوض", "st-rejected"] };
    el.innerHTML = userOrders.map(o => {
      const [txt, cls] = stL[o.status] || [o.status, "st-pending"];
      return `<div class="cat-row">
        <div>
          <strong>باقة ${esc(o.plan_name_ar || o.plan_id)}</strong>
          <span class="price-tag"> · ${Number(o.price_jod)} د.أ (${Number(o.msg_limit).toLocaleString("en-US")} رسالة)</span>
          <small>رقم الطلب: ${esc(o.id)} · الدفع: ${esc(o.payment_method)}</small>
        </div>
        <span class="st-badge ${cls}">${txt}</span>
      </div>`;
    }).join("");
  }

  $("orderForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("ordMsg").textContent = ""; $("ordBtn").disabled = true;
    const r = await api("/api/ai/orders", {
      method: "POST",
      body: JSON.stringify({
        plan_id: $("ordPlan").value,
        payment_method: $("ordPay").value,
        note: $("ordNote").value
      })
    });
    $("ordBtn").disabled = false;
    if (!r.ok) {
      $("ordMsg").className = "msg bad";
      $("ordMsg").textContent = (r.j.error && r.j.error.ar) || "ما قدرنا نسجّل الطلب";
      return;
    }
    const o = r.j.order;
    userOrders.unshift(o);
    renderUserOrders();
    $("ordNote").value = "";
    $("ordMsg").className = "msg ok";
    $("ordMsg").textContent = "تم تسجيل طلبك ✓";
    const waTxt = `مرحباً خالد، قدمت طلب اشتراك في سِرب AI:\n• المتجر: ${currentUser.business_name}\n• إنستغرام: @${currentUser.ig_handle || "-"}\n• الباقة: ${o.plan_name_ar} (${o.price_jod} د.أ / ${o.msg_limit} رسالة)\n• طريقة الدفع: ${o.payment_method}\n• رقم الطلب: ${o.id}`;
    $("ordWaLink").href = `https://wa.me/${WA_NUM}?text=${encodeURIComponent(waTxt)}`;
    $("ordWaBox").hidden = false;
  });

  // ==================== INIT ====================
  async function loadMe() {
    const r = await api("/api/ai/me");
    if (r.ok && r.j.user) {
      currentUser = r.j.user;
      userOrders = r.j.orders || [];
      userProducts = r.j.products || [];
    } else {
      currentUser = null;
    }
    renderDashboard();
  }

  Promise.all([api("/api/ai/plans"), api("/api/ai/status"), loadMe()]).then(([pRes, sRes]) => {
    if (pRes.ok && pRes.j.plans) plans = pRes.j.plans;
    if (sRes.ok) sysStatus = sRes.j;
    if (isEn()) applyLang("en", false); else { renderStatus(); renderPlans(); if (currentUser) renderDashboard(); }
  });
})();
