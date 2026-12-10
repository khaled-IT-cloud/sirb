(function () {
  const $ = id => document.getElementById(id);
  const SV = { web: "موقع/تطبيق", social: "إدارة سوشال", content: "محتوى وريلز", ads: "إعلانات ممولة", other: "غير هيك" };
  const BU = { lt100: "أقل من 100 دينار", "100-300": "100–300 دينار", "300-700": "300–700 دينار", gt700: "أكثر من 700 دينار", unsure: "مش متأكد" };
  const TL = { asap: "بأسرع وقت", month: "خلال شهر", months: "خلال كم شهر", flex: "مش مستعجل" };
  const CATS = { watches: "ساعات", perfumes: "عطور", fashion: "أزياء", electronics: "إلكترونيات", other: "أخرى" };
  const TONES = { friendly: "متفاهم وودود", jordanian: "أردني عفوي", formal: "رسمي واحترافي", sales: "بائع مقنع", custom: "مخصص" };
  const fmt = new Intl.DateTimeFormat("ar-JO-u-nu-latn", { timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short" });

  let items = [], filter = "all";
  let stores = [], activeProdStoreId = null, storeProducts = [];
  let aiData = { plans: [], orders: [], users: [], config: {} };

  async function call(path, opts) {
    const o = Object.assign({ headers: {} }, opts || {});
    if (o.body || (o.method && o.method !== "GET" && o.method !== "DELETE")) o.headers["content-type"] = "application/json";
    const r = await fetch(path, o);
    let j = {}; try { j = await r.json(); } catch {}
    return { status: r.status, ok: r.ok && j.ok !== false, j };
  }
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function waLink(phone) {
    let d = String(phone || "").replace(/\D/g, "");
    if (d.startsWith("00")) d = d.slice(2);
    if (d.startsWith("07") && d.length === 10) d = "962" + d.slice(1);
    else if (d.startsWith("7") && d.length === 9) d = "962" + d;
    return d.length >= 8 ? "https://wa.me/" + d : "";
  }
  function igLink(v) {
    v = String(v || "").trim();
    if (/^https?:\/\//i.test(v)) return v;
    const h = v.replace(/^@/, "").replace(/^(www\.)?instagram\.com\//i, "").split(/[/?#\s]/)[0];
    return h ? "https://instagram.com/" + encodeURIComponent(h) : "";
  }
  function row(k, v) { return v ? `<dt>${k}</dt><dd>${v}</dd>` : ""; }
  function phoneHtml(p) {
    const w = waLink(p);
    return `<a href="tel:${esc(p.replace(/[^\d+]/g, ""))}" dir="ltr">${esc(p)}</a>` + (w ? ` · <a href="${w}" target="_blank" rel="noopener">واتساب</a>` : "");
  }

  // ==================== MAIN TABS ====================
  $("mainTabs").addEventListener("click", e => {
    const b = e.target.closest(".mtab"); if (!b) return;
    document.querySelectorAll(".mtab").forEach(x => x.classList.toggle("on", x === b));
    document.querySelectorAll(".tab-pane").forEach(p => p.classList.toggle("hide", p.id !== b.dataset.tab));
  });

  // ==================== TAB 1: REQUESTS ====================
  function renderRequests() {
    const list = $("list");
    const vis = items.filter(it => filter === "all" || (filter === "open" ? !it.done : it.type === filter));
    const openCount = items.filter(i => !i.done).length;
    $("badgeReq").textContent = openCount;
    $("nAll").textContent = items.length;
    $("nOpen").textContent = openCount;
    $("nAudit").textContent = items.filter(i => i.type === "audit").length;
    $("nProject").textContent = items.filter(i => i.type === "project").length;
    $("summary").textContent = items.length ? `${items.length} طلب · ${openCount} لسا ما خلصت` : "";
    $("empty").classList.toggle("hide", vis.length > 0);
    list.innerHTML = vis.map(it => {
      const d = it.data || {}, a = it.type === "audit";
      const ig = a ? igLink(d.instagram) : "";
      const body = a
        ? row("المحل", esc(d.shop)) + row("إنستغرام", ig ? `<a href="${esc(ig)}" target="_blank" rel="noopener" dir="ltr">${esc(d.instagram)}</a>` : esc(d.instagram)) + row("الهاتف", phoneHtml(d.phone || "")) + row("نوع البزنس", esc(d.btype)) + row("ملاحظة", esc(d.note))
        : row("الاسم", esc(d.name)) + row("المشروع/المحل", esc(d.business)) + row("الهاتف", phoneHtml(d.phone || "")) + row("الخدمات", esc((d.services || []).map(s => SV[s] || s).join("، "))) + row("الميزانية", esc(BU[d.budget] || "")) + row("متى", esc(TL[d.timeline] || "")) + row("التفاصيل", esc(d.details));
      return `<article class="item ${it.type}${it.done ? " done" : ""}" data-id="${it.id}">
        <div class="top"><span class="kind">${a ? "تحليل حساب مجاني" : "طلب مشروع"}</span><span class="when">${fmt.format(new Date(it.created))}${it.lang === "en" ? " · EN" : ""}</span></div>
        <div class="title">${esc(a ? d.shop : d.name)}</div>
        <dl>${body}</dl>
        <div class="acts"><label class="chk"><input type="checkbox" data-act="done" ${it.done ? "checked" : ""}> خلصت</label><button class="btn danger sm" type="button" data-act="del">حذف</button></div>
      </article>`;
    }).join("");
  }

  $("reqFilters").addEventListener("click", e => {
    const b = e.target.closest(".f"); if (!b) return;
    filter = b.dataset.f;
    document.querySelectorAll("#reqFilters .f").forEach(x => x.classList.toggle("on", x === b));
    renderRequests();
  });
  $("list").addEventListener("change", async e => {
    if (e.target.dataset.act !== "done") return;
    const el = e.target.closest(".item"), id = el.dataset.id, done = e.target.checked;
    const r = await call("/api/requests/" + id, { method: "PATCH", body: JSON.stringify({ done }) });
    if (r.ok) { const it = items.find(i => i.id === id); if (it) it.done = done; renderRequests(); }
    else { e.target.checked = !done; if (r.status === 401) showLogin(); }
  });
  $("list").addEventListener("click", async e => {
    const b = e.target.closest("[data-act=del]"); if (!b) return;
    const el = b.closest(".item"), id = el.dataset.id;
    if (!confirm("أكيد بدك تحذف هالطلب؟ ما بترجع.")) return;
    b.disabled = true;
    const r = await call("/api/requests/" + id, { method: "DELETE" });
    if (r.ok) { items = items.filter(i => i.id !== id); renderRequests(); }
    else { b.disabled = false; if (r.status === 401) showLogin(); }
  });

  // ==================== TAB 2: SIRB STORES ====================
  function openStoreForm(st) {
    $("storeFormCard").classList.remove("hide");
    $("sfMsg").textContent = "";
    if (st) {
      $("storeFormTitle").textContent = "تعديل متجر: " + st.name_ar;
      $("sfId").value = st.id;
      $("sfNameAr").value = st.name_ar || "";
      $("sfNameEn").value = st.name_en || "";
      $("sfSlug").value = st.slug || "";
      $("sfCat").value = st.category || "other";
      $("sfType").value = st.store_type || "builtin";
      $("sfExtUrl").value = st.external_url || "";
      $("sfDescAr").value = st.description_ar || "";
      $("sfBadge").value = st.badge_ar || "";
      $("sfWa").value = st.whatsapp || "962789608250";
      $("sfLogo").value = st.logo_url || "";
      $("sfCover").value = st.cover_url || "";
      $("sfActive").checked = !!st.active;
    } else {
      $("storeFormTitle").textContent = "إضافة متجر جديد";
      $("sfId").value = "";
      $("storeForm").reset();
      $("sfWa").value = "962789608250";
      $("sfActive").checked = true;
    }
    $("sfExtWrap").classList.toggle("hide", $("sfType").value !== "external");
  }
  $("newStoreToggle").addEventListener("click", () => openStoreForm(null));
  $("cancelStoreForm").addEventListener("click", () => $("storeFormCard").classList.add("hide"));
  $("sfType").addEventListener("change", () => $("sfExtWrap").classList.toggle("hide", $("sfType").value !== "external"));

  function renderStores() {
    $("badgeStores").textContent = stores.length;
    $("storesEmpty").classList.toggle("hide", stores.length > 0);
    $("storesList").innerHTML = stores.map(s => {
      const isExt = s.store_type === "external";
      const url = isExt ? s.external_url : ("/store/" + s.slug);
      return `<article class="item${s.active ? "" : " done"}" data-sid="${esc(s.id)}">
        <div class="top">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="kind">${esc(CATS[s.category] || s.category)}</span>
            <span class="kind gold">${isExt ? "رابط خارجي" : `متجر مدمج · ${s.product_count || 0} منتج`}</span>
            ${s.active ? "" : '<span class="kind bad">مخفي</span>'}
          </div>
          <span class="when" dir="ltr">${esc(url)}</span>
        </div>
        <div class="title">${esc(s.name_ar)} ${s.name_en ? `<small class="muted">(${esc(s.name_en)})</small>` : ""}</div>
        ${s.description_ar ? `<p class="muted" style="margin-bottom:8px">${esc(s.description_ar)}</p>` : ""}
        <div class="acts">
          <a class="btn ghost sm" href="${esc(url)}" target="_blank" rel="noopener">فتح المتجر ↗</a>
          ${!isExt ? `<button class="btn sm" type="button" data-sact="prods">إدارة المنتجات (${s.product_count || 0})</button>` : ""}
          <button class="btn ghost sm" type="button" data-sact="edit">تعديل</button>
          <button class="btn ghost sm" type="button" data-sact="toggle">${s.active ? "إخفاء" : "تفعيل"}</button>
          <button class="btn danger sm" type="button" data-sact="del">حذف</button>
        </div>
      </article>`;
    }).join("");
  }

  $("storeForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("sfMsg").textContent = ""; $("sfSaveBtn").disabled = true;
    const id = $("sfId").value;
    const payload = {
      name_ar: $("sfNameAr").value,
      name_en: $("sfNameEn").value,
      slug: $("sfSlug").value,
      category: $("sfCat").value,
      store_type: $("sfType").value,
      external_url: $("sfExtUrl").value,
      description_ar: $("sfDescAr").value,
      badge_ar: $("sfBadge").value,
      whatsapp: $("sfWa").value,
      logo_url: $("sfLogo").value,
      cover_url: $("sfCover").value,
      active: $("sfActive").checked
    };
    const r = id
      ? await call("/api/admin/stores/" + id, { method: "PATCH", body: JSON.stringify(payload) })
      : await call("/api/admin/stores", { method: "POST", body: JSON.stringify(payload) });
    $("sfSaveBtn").disabled = false;
    if (!r.ok) {
      $("sfMsg").className = "msg bad";
      $("sfMsg").textContent = (r.j.error && r.j.error.ar) || "ما زبط الحفظ";
      return;
    }
    $("storeFormCard").classList.add("hide");
    await loadStores();
  });

  $("storesList").addEventListener("click", async e => {
    const b = e.target.closest("[data-sact]"); if (!b) return;
    const card = b.closest("[data-sid]"); if (!card) return;
    const sid = card.dataset.sid;
    const st = stores.find(x => x.id === sid); if (!st) return;
    const act = b.dataset.sact;
    if (act === "edit") { openStoreForm(st); $("storeFormCard").scrollIntoView({ behavior: "smooth" }); }
    else if (act === "toggle") {
      await call("/api/admin/stores/" + sid, { method: "PATCH", body: JSON.stringify({ active: !st.active }) });
      await loadStores();
    } else if (act === "del") {
      if (!confirm(`أكيد بدك تحذف متجر "${st.name_ar}" وكل منتجاته؟`)) return;
      await call("/api/admin/stores/" + sid, { method: "DELETE" });
      if (activeProdStoreId === sid) $("prodMgrCard").classList.add("hide");
      await loadStores();
    } else if (act === "prods") {
      activeProdStoreId = sid;
      $("prodMgrTitle").textContent = "منتجات متجر: " + st.name_ar;
      $("prodMgrSub").textContent = "الرابط المباشر: /store/" + st.slug;
      $("prodMgrCard").classList.remove("hide");
      await loadStoreProducts(sid);
      $("prodMgrCard").scrollIntoView({ behavior: "smooth" });
    }
  });

  $("closeProdMgr").addEventListener("click", () => { activeProdStoreId = null; $("prodMgrCard").classList.add("hide"); });

  async function loadStoreProducts(sid) {
    const r = await call("/api/admin/stores/" + sid + "/products");
    if (!r.ok) return;
    storeProducts = r.j.products || [];
    const el = $("storeProdsList");
    if (!storeProducts.length) {
      el.innerHTML = `<p class="empty" style="padding:18px">لسا ما في منتجات بهالمتجر. أضف أول منتج بالأعلى.</p>`;
      return;
    }
    el.innerHTML = storeProducts.map(p => `<div class="item" data-pid="${esc(p.id)}" style="padding:12px 14px">
      <div class="top">
        <strong>${esc(p.name_ar)} · <span style="color:var(--gold)">${Number(p.price_jod)} د.أ</span></strong>
        <button class="btn danger sm" type="button" data-pact="del">حذف</button>
      </div>
      ${p.description_ar ? `<p class="muted">${esc(p.description_ar)}</p>` : ""}
    </div>`).join("");
  }

  $("prodAddForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!activeProdStoreId) return;
    $("pfMsg").textContent = ""; $("pfAddBtn").disabled = true;
    const r = await call("/api/admin/stores/" + activeProdStoreId + "/products", {
      method: "POST",
      body: JSON.stringify({
        name_ar: $("pfName").value,
        price_jod: $("pfPrice").value,
        image_url: $("pfImg").value,
        description_ar: $("pfDesc").value
      })
    });
    $("pfAddBtn").disabled = false;
    if (!r.ok) { $("pfMsg").className = "msg bad"; $("pfMsg").textContent = (r.j.error && r.j.error.ar) || "خطأ"; return; }
    $("prodAddForm").reset();
    $("pfMsg").className = "msg ok"; $("pfMsg").textContent = "تمت الإضافة ✓";
    await loadStoreProducts(activeProdStoreId);
    await loadStores();
  });

  $("storeProdsList").addEventListener("click", async e => {
    const b = e.target.closest("[data-pact=del]"); if (!b) return;
    const pid = b.closest("[data-pid]").dataset.pid;
    await call("/api/admin/products/" + pid, { method: "DELETE" });
    await loadStoreProducts(activeProdStoreId);
    await loadStores();
  });

  // ==================== TAB 3: SIRB AI ====================
  function renderAi() {
    const plans = aiData.plans || [];
    const orders = aiData.orders || [];
    const users = aiData.users || [];
    const cfg = aiData.config || {};

    $("badgeAiOrders").textContent = orders.filter(o => o.status === "pending").length;

    // 1. Plans
    $("aiPlansGrid").innerHTML = plans.map(p => `<form class="plan-edit" data-plan-id="${esc(p.id)}">
      <h3>${esc(p.name_ar)} (${esc(p.name_en)})</h3>
      <div class="fld"><label>السعر (د.أ / شهر)</label><input name="price_jod" type="number" step="0.5" min="0" dir="ltr" value="${Number(p.price_jod)}"></div>
      <div class="fld"><label>عدد الرسائل / شهر</label><input name="msg_limit" type="number" min="1" dir="ltr" value="${Number(p.msg_limit)}"></div>
      <div class="fld"><label>الشارة</label><input name="badge_ar" value="${esc(p.badge_ar)}"></div>
      <button class="btn sm" type="submit">حفظ الباقة ✓</button>
      <span class="msg" data-pmsg></span>
    </form>`).join("");

    // 2. Orders
    $("aiOrdersEmpty").classList.toggle("hide", orders.length > 0);
    $("aiOrdersList").innerHTML = orders.map(o => {
      const stCls = o.status === "approved" ? "" : (o.status === "rejected" ? " rejected" : " pending");
      const stTxt = o.status === "approved" ? "تم التفعيل ✓" : (o.status === "rejected" ? "مرفوض" : "بانتظار الموافقة");
      const wa = waLink(o.contact || "");
      return `<article class="item${stCls}" data-oid="${esc(o.id)}">
        <div class="top">
          <span class="kind ${o.status === "pending" ? "gold" : (o.status === "rejected" ? "bad" : "")}">${stTxt}</span>
          <span class="when">${fmt.format(new Date(o.created_at))}</span>
        </div>
        <div class="title">${esc(o.business_name || "متجر")} — باقة ${esc(o.plan_name_ar || o.plan_id)} (${Number(o.price_jod)} د.أ · ${Number(o.msg_limit).toLocaleString("en-US")} رسالة)</div>
        <dl>
          ${row("إنستغرام", o.ig_handle ? `<a href="${esc(igLink(o.ig_handle))}" target="_blank" rel="noopener" dir="ltr">@${esc(o.ig_handle)}</a>` : "")}
          ${row("التواصل", esc(o.contact || "") + (wa ? ` · <a href="${wa}" target="_blank" rel="noopener">واتساب</a>` : ""))}
          ${row("الدفع", esc(o.payment_method))}
          ${row("ملاحظة", esc(o.note))}
        </dl>
        ${o.status === "pending" ? `<div class="acts">
          <button class="btn ok sm" type="button" data-oact="approve">تفعيل الاشتراك ✓</button>
          <button class="btn danger sm" type="button" data-oact="reject">رفض</button>
        </div>` : ""}
      </article>`;
    }).join("");

    // 3. Users
    $("aiUsersEmpty").classList.toggle("hide", users.length > 0);
    $("aiUsersList").innerHTML = users.map(u => {
      const pct = u.messages_limit > 0 ? Math.min(100, Math.round((u.messages_used / u.messages_limit) * 100)) : 0;
      const pName = u.plan_id === "trial" ? "تجربة مجانية (200)" : (plans.find(x => x.id === u.plan_id)?.name_ar || u.plan_id);
      return `<article class="item${u.plan_status === "paused" ? " done" : ""}" data-uid="${esc(u.id)}">
        <div class="top">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="kind">${esc(pName)}</span>
            <span class="kind ${u.plan_status === "active" ? "" : "gold"}">${u.plan_status === "active" ? "مفعّل" : (u.plan_status === "paused" ? "متوقف" : "معلّق")}</span>
            <span class="kind gold">${u.has_ig_token && u.ig_page_id ? "IG مربوط ✓" : "IG غير مربوط"}</span>
          </div>
          <span class="when">${fmt.format(new Date(u.created_at))}</span>
        </div>
        <div class="title">${esc(u.business_name)} <small class="muted" dir="ltr">${u.ig_handle ? "@" + esc(u.ig_handle) : ""} · ${esc(u.contact)}</small></div>
        <div style="font-size:13.5px;color:var(--muted)">
          الرسائل: <b>${u.messages_used}</b> / <b>${u.messages_limit}</b> (${pct}%) · الشخصية: <b>${esc(TONES[u.bot_tone] || u.bot_tone)}</b> · المنتجات المحفوظة: <b>${u.product_count || 0}</b>
        </div>
        <div class="bar-mini"><i style="width:${pct}%"></i></div>
        <div class="acts">
          <button class="btn ghost sm" type="button" data-uact="toggle">${u.plan_status === "active" ? "إيقاف مؤقت" : "تفعيل"}</button>
          <button class="btn ghost sm" type="button" data-uact="reset">تصفير عدّاد الرسائل</button>
          <button class="btn danger sm" type="button" data-uact="del">حذف الحساب</button>
        </div>
      </article>`;
    }).join("");

    // 4. Config
    if (cfg.webhook_url) $("webhookUrl").textContent = cfg.webhook_url;
    $("cfgEndpoint").value = cfg.ai_endpoint || "https://api.openai.com/v1/chat/completions";
    $("cfgModel").value = cfg.ai_model || "gpt-4o-mini";
    $("cfgVerifyHint").textContent = cfg.has_verify_token ? `مضبوط (${cfg.verify_token_hint})` : "غير مضبوط";
    $("cfgKeyHint").textContent = cfg.has_api_key ? `مضبوط (${cfg.api_key_hint})` : "غير مضبوط";
  }

  $("aiPlansGrid").addEventListener("submit", async e => {
    const f = e.target.closest(".plan-edit"); if (!f) return;
    e.preventDefault();
    const pid = f.dataset.planId;
    const msg = f.querySelector("[data-pmsg]");
    msg.textContent = "";
    const r = await call("/api/admin/ai/plans/" + pid, {
      method: "PATCH",
      body: JSON.stringify({
        price_jod: f.elements.price_jod.value,
        msg_limit: f.elements.msg_limit.value,
        badge_ar: f.elements.badge_ar.value
      })
    });
    if (r.ok) { msg.className = "msg ok"; msg.textContent = "تم الحفظ ✓"; await loadAi(); }
    else { msg.className = "msg bad"; msg.textContent = "ما زبط الحفظ"; }
  });

  $("aiOrdersList").addEventListener("click", async e => {
    const b = e.target.closest("[data-oact]"); if (!b) return;
    const oid = b.closest("[data-oid]").dataset.oid;
    const act = b.dataset.oact;
    b.disabled = true;
    const r = await call(`/api/admin/ai/orders/${oid}/${act}`, { method: "POST", body: "{}" });
    if (r.ok) await loadAi(); else b.disabled = false;
  });

  $("aiUsersList").addEventListener("click", async e => {
    const b = e.target.closest("[data-uact]"); if (!b) return;
    const uid = b.closest("[data-uid]").dataset.uid;
    const u = (aiData.users || []).find(x => x.id === uid); if (!u) return;
    const act = b.dataset.uact;
    if (act === "toggle") {
      await call("/api/admin/ai/users/" + uid, { method: "PATCH", body: JSON.stringify({ plan_status: u.plan_status === "active" ? "paused" : "active" }) });
    } else if (act === "reset") {
      await call("/api/admin/ai/users/" + uid, { method: "PATCH", body: JSON.stringify({ reset_usage: true }) });
    } else if (act === "del") {
      if (!confirm(`أكيد بدك تحذف حساب "${u.business_name}"؟`)) return;
      await call("/api/admin/ai/users/" + uid, { method: "DELETE" });
    }
    await loadAi();
  });

  $("copyWebhookBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("webhookUrl").textContent); $("copyWebhookBtn").textContent = "تم النسخ ✓"; setTimeout(() => $("copyWebhookBtn").textContent = "نسخ الرابط", 1800); } catch {}
  });

  $("aiConfigForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("cfgMsg").textContent = ""; $("saveCfgBtn").disabled = true;
    const payload = {
      ai_endpoint: $("cfgEndpoint").value,
      ai_model: $("cfgModel").value
    };
    if ($("cfgVerify").value.trim()) payload.meta_verify_token = $("cfgVerify").value.trim();
    if ($("cfgApiKey").value.trim()) payload.ai_api_key = $("cfgApiKey").value.trim();
    const r = await call("/api/admin/ai/config", { method: "PUT", body: JSON.stringify(payload) });
    $("saveCfgBtn").disabled = false;
    if (r.ok) {
      $("cfgVerify").value = ""; $("cfgApiKey").value = "";
      $("cfgMsg").className = "msg ok"; $("cfgMsg").textContent = "تم حفظ الإعدادات بنجاح ✓";
      await loadAi();
    } else {
      $("cfgMsg").className = "msg bad"; $("cfgMsg").textContent = (r.j.error && r.j.error.ar) || "خطأ بالحفظ";
    }
  });

  // ==================== LOADERS & AUTH ====================
  async function loadRequests() {
    const r = await call("/api/requests");
    if (r.status === 401) return showLogin();
    if (r.ok) { items = r.j.items || []; renderRequests(); }
  }
  async function loadStores() {
    const r = await call("/api/admin/stores");
    if (r.ok) { stores = r.j.stores || []; renderStores(); }
  }
  async function loadAi() {
    const r = await call("/api/admin/ai/overview");
    if (r.ok) { aiData = r.j; renderAi(); }
  }
  async function loadAll() {
    await Promise.all([loadRequests(), loadStores(), loadAi()]);
  }

  function showLogin() {
    $("panel").classList.add("hide");
    $("logout").classList.add("hide");
    $("loginBox").classList.remove("hide");
    setTimeout(() => $("pw").focus(), 50);
  }
  function showPanel() {
    $("loginBox").classList.add("hide");
    $("panel").classList.remove("hide");
    $("logout").classList.remove("hide");
    loadAll();
  }

  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault(); $("loginMsg").textContent = ""; $("loginBtn").disabled = true;
    const r = await call("/api/login", { method: "POST", body: JSON.stringify({ password: $("pw").value }) });
    $("loginBtn").disabled = false;
    if (r.ok) { $("pw").value = ""; showPanel(); }
    else $("loginMsg").textContent = (r.j.error && r.j.error.ar) || "ما زبط الدخول";
  });
  $("logout").addEventListener("click", async () => { await call("/api/logout", { method: "POST", body: "{}" }); items = []; stores = []; showLogin(); });
  $("refresh").addEventListener("click", loadRequests);
  $("refreshAi").addEventListener("click", loadAi);

  call("/api/me").then(r => (r.j && r.j.admin) ? showPanel() : showLogin()).catch(showLogin);
})();
