// سِرب · SIRB Digital — 3-Pillar Ecosystem Worker (Agency + SIRB Stores + SIRB AI + Admin + Meta IG Webhook)
const PW_HASH = "pbkdf2$100000$crmc2CRy28NZiXaoe9JdbA==$ph3zf7GwJ+Om/+GJT5ASPEx40Zi1IR9dbhZU/Xlit3g=";
const COOKIE = "sirb_adm";
const AI_COOKIE = "sirb_ai_sess";
const SESSION_DAYS = 14;
const SERVICES = ["web", "social", "content", "ads", "other"];
const BUDGETS = ["", "lt100", "100-300", "300-700", "gt700", "unsure"];
const TIMELINES = ["", "asap", "month", "months", "flex"];
const STORE_CATS = ["watches", "perfumes", "fashion", "electronics", "other"];
const BOT_TONES = {
  friendly: "متفاهم وودود: رد بدفء ولطف واهتمام حقيقي بالزبون، واختم بسؤال مساعد يسهّل الطلب.",
  jordanian: "أردني عفوي: احكي بلهجة أردنية طبيعية لطيفة وقريبة من القلب (مثل: هلا والله، يا غالي، أبشر، بنوصلك إياها لحد باب البيت) بدون مبالغة.",
  formal: "رسمي واحترافي: استخدم عربية فصحى سلسة أو أسلوباً مهنياً راقياً وواضحاً يعكس فخامة العلامة التجارية.",
  sales: "بائع مقنع: ركّز على إبراز القيمة والجودة والعروض، قدّم بدائل مناسبة، وشجّع الزبون بلطف على إتمام الطلب وإرسال اسمه ورقمه وعنوانه.",
  custom: "مخصص: التزم بدقة بتعليمات المتجر المخصصة أدناه."
};
const DEFAULT_WA = "962789608250";
const TRIAL_LIMIT = 200;

const DEFAULT_PLANS = [
  {
    id: "standard",
    name_ar: "العادي",
    name_en: "Standard",
    price_jod: 15,
    msg_limit: 500,
    badge_ar: "مثالي للبداية",
    badge_en: "Starter",
    features_json: JSON.stringify([
      { ar: "500 رسالة ذكاء اصطناعي شهرياً", en: "500 AI replies / month" },
      { ar: "رد تلقائي 24/7 على رسائل إنستغرام", en: "24/7 Instagram DM auto-replies" },
      { ar: "تخصيص شخصية البوت وكتالوج منتجاتك وأسعارك", en: "Custom bot personality & product catalog" },
      { ar: "لوحة تحكم لمتابعة الاستهلاك", en: "Live usage dashboard" }
    ]),
    sort_order: 1
  },
  {
    id: "pro",
    name_ar: "البرو",
    name_en: "Pro",
    price_jod: 35,
    msg_limit: 2000,
    badge_ar: "الأكثر طلباً",
    badge_en: "Most Popular",
    features_json: JSON.stringify([
      { ar: "2,000 رسالة ذكاء اصطناعي شهرياً", en: "2,000 AI replies / month" },
      { ar: "رد تلقائي على الرسائل والتعليقات 24/7", en: "24/7 DM & comment auto-replies" },
      { ar: "ذاكرة كاملة لكتالوج منتجاتك وأسعارك والتوصيل", en: "Full product catalog, pricing & delivery knowledge" },
      { ar: "أولوية في الدعم وتحديثات فورية", en: "Priority support & instant prompt updates" }
    ]),
    sort_order: 2
  },
  {
    id: "max",
    name_ar: "الماكس",
    name_en: "Max",
    price_jod: 75,
    msg_limit: 6000,
    badge_ar: "للمتاجر الكبيرة",
    badge_en: "High Volume",
    features_json: JSON.stringify([
      { ar: "6,000 رسالة ذكاء اصطناعي شهرياً", en: "6,000 AI replies / month" },
      { ar: "مثالي للحملات الإعلانية والضغط العالي", en: "Built for high-traffic ad campaigns" },
      { ar: "تخصيص متقدم لسيناريوهات البيع وإغلاق الطلب", en: "Advanced sales flows & order qualification" },
      { ar: "إعداد ومراجعة مباشرة من فريق سِرب", en: "Direct onboarding & tuning by SIRB team" }
    ]),
    sort_order: 3
  }
];

let ready = null;
async function init(env) {
  if (!ready) {
    const stmts = [
      // Existing tables (preserved intact)
      env.DB.prepare("CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, type TEXT NOT NULL, created INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, lang TEXT, data TEXT NOT NULL)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS requests_created ON requests (created)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS attempts (k TEXT NOT NULL, at INTEGER NOT NULL)"),

      // SIRB Stores tables
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS stores (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        name_ar TEXT NOT NULL,
        name_en TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'other',
        description_ar TEXT NOT NULL DEFAULT '',
        description_en TEXT NOT NULL DEFAULT '',
        store_type TEXT NOT NULL DEFAULT 'builtin',
        external_url TEXT NOT NULL DEFAULT '',
        logo_url TEXT NOT NULL DEFAULT '',
        cover_url TEXT NOT NULL DEFAULT '',
        whatsapp TEXT NOT NULL DEFAULT '',
        badge_ar TEXT NOT NULL DEFAULT '',
        active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      )`),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS stores_slug_idx ON stores (slug)"),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS store_products (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        name_ar TEXT NOT NULL,
        name_en TEXT NOT NULL DEFAULT '',
        description_ar TEXT NOT NULL DEFAULT '',
        price_jod REAL NOT NULL DEFAULT 0,
        image_url TEXT NOT NULL DEFAULT '',
        in_stock INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      )`),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS store_products_store_idx ON store_products (store_id)"),

      // SIRB AI tables
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_plans (
        id TEXT PRIMARY KEY,
        name_ar TEXT NOT NULL,
        name_en TEXT NOT NULL,
        price_jod REAL NOT NULL,
        msg_limit INTEGER NOT NULL,
        badge_ar TEXT NOT NULL DEFAULT '',
        badge_en TEXT NOT NULL DEFAULT '',
        features_json TEXT NOT NULL DEFAULT '[]',
        active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_users (
        id TEXT PRIMARY KEY,
        contact TEXT UNIQUE NOT NULL,
        business_name TEXT NOT NULL,
        ig_handle TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        plan_id TEXT NOT NULL DEFAULT 'trial',
        plan_status TEXT NOT NULL DEFAULT 'active',
        messages_used INTEGER NOT NULL DEFAULT 0,
        messages_limit INTEGER NOT NULL DEFAULT 200,
        bot_tone TEXT NOT NULL DEFAULT 'friendly',
        bot_prompt TEXT NOT NULL DEFAULT '',
        business_hours TEXT NOT NULL DEFAULT '',
        pricing_info TEXT NOT NULL DEFAULT '',
        ig_page_id TEXT NOT NULL DEFAULT '',
        ig_access_token TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      )`),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS ai_users_ig_page_idx ON ai_users (ig_page_id)"),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_user_products (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        price_jod REAL NOT NULL DEFAULT 0,
        details TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      )`),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS ai_user_products_user_idx ON ai_user_products (user_id)"),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires INTEGER NOT NULL
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        plan_id TEXT NOT NULL,
        plan_name_ar TEXT NOT NULL DEFAULT '',
        price_jod REAL NOT NULL DEFAULT 0,
        msg_limit INTEGER NOT NULL DEFAULT 0,
        payment_method TEXT NOT NULL DEFAULT 'cliq',
        note TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS ai_orders_user_idx ON ai_orders (user_id)"),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_config (
        k TEXT PRIMARY KEY,
        v TEXT NOT NULL DEFAULT '',
        updated_at INTEGER NOT NULL
      )`)
    ];
    for (const p of DEFAULT_PLANS) {
      stmts.push(
        env.DB.prepare(
          "INSERT OR IGNORE INTO ai_plans (id,name_ar,name_en,price_jod,msg_limit,badge_ar,badge_en,features_json,active,sort_order) VALUES (?,?,?,?,?,?,?,?,1,?)"
        ).bind(p.id, p.name_ar, p.name_en, p.price_jod, p.msg_limit, p.badge_ar, p.badge_en, p.features_json, p.sort_order)
      );
    }
    ready = env.DB.batch(stmts).then(async () => {
      try { await env.DB.prepare("ALTER TABLE ai_users ADD COLUMN bot_tone TEXT NOT NULL DEFAULT 'friendly'").run(); } catch {}
    }).catch(e => { ready = null; throw e; });
  }
  return ready;
}

const SEC = { "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" };
const J = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SEC, ...extra }
});
const err = (ar, en, status = 400) => J({ ok: false, error: { ar, en } }, status);
const rid = (n = 12) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, "0")).join(""); };
const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const clip = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, n);
const asciiDigits = s => String(s || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const cleanSlug = s => String(s || "").toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const safeUrl = s => {
  const v = clip(s, 500);
  if (!v) return "";
  if (/^https?:\/\//i.test(v) || v.startsWith("/")) return v;
  return "";
};

function timingSafeStrEq(a, b) {
  const ea = new TextEncoder().encode(String(a || ""));
  const eb = new TextEncoder().encode(String(b || ""));
  if (ea.length !== eb.length) return false;
  let r = 0;
  for (let i = 0; i < ea.length; i++) r |= ea[i] ^ eb[i];
  return r === 0;
}

async function hashPassword(pw) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pw || "").slice(0, 200)), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256));
  return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}

async function verifyHash(pw, encoded) {
  try {
    const parts = String(encoded || "").split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
    const [, iter, salt, hash] = parts;
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pw || "").slice(0, 200)), "PBKDF2", false, ["deriveBits"]);
    const got = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(salt), iterations: parseInt(iter, 10) }, key, 256));
    const want = unb64(hash);
    if (got.length !== want.length) return false;
    let r = 0;
    for (let i = 0; i < got.length; i++) r |= got[i] ^ want[i];
    return r === 0;
  } catch {
    return false;
  }
}

async function verifyAdminPassword(pw) {
  return verifyHash(pw, PW_HASH);
}

function getCookie(req, name) {
  const c = req.headers.get("cookie") || "";
  for (const part of c.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return null;
}

async function adminSession(req, env) {
  const t = getCookie(req, COOKIE);
  if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  const row = await env.DB.prepare("SELECT expires FROM sessions WHERE token=?").bind(t).first();
  if (!row || row.expires < Date.now()) return null;
  return t;
}

async function aiSessionUser(req, env) {
  const t = getCookie(req, AI_COOKIE);
  if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  const row = await env.DB.prepare("SELECT user_id, expires FROM ai_sessions WHERE token=?").bind(t).first();
  if (!row || row.expires < Date.now()) return null;
  const u = await env.DB.prepare("SELECT * FROM ai_users WHERE id=?").bind(row.user_id).first();
  return u || null;
}

async function rateLimit(env, key, max, ttl) {
  const now = Date.now();
  await env.DB.prepare("DELETE FROM attempts WHERE at < ?").bind(now - 3600 * 1000).run();
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM attempts WHERE k=? AND at > ?").bind(key, now - ttl * 1000).first();
  if (r && r.n >= max) return false;
  await env.DB.prepare("INSERT INTO attempts (k,at) VALUES (?,?)").bind(key, now).run();
  return true;
}

async function readJson(req, maxBytes = 65536) {
  const len = parseInt(req.headers.get("content-length") || "0", 10);
  if (len > maxBytes) return null;
  try {
    const t = await req.text();
    if (t.length > maxBytes) return null;
    return JSON.parse(t);
  } catch {
    return null;
  }
}

async function getAiConfigMap(env) {
  const rows = await env.DB.prepare("SELECT k, v FROM ai_config").all();
  const m = {};
  for (const r of (rows.results || [])) m[r.k] = r.v || "";
  return m;
}

function maskSecret(v) {
  const s = String(v || "");
  if (!s) return "";
  if (s.length <= 4) return "••••";
  return "••••" + s.slice(-4);
}

function safeUserDto(u) {
  return {
    id: u.id,
    contact: u.contact,
    business_name: u.business_name,
    ig_handle: u.ig_handle,
    plan_id: u.plan_id,
    plan_status: u.plan_status,
    messages_used: u.messages_used,
    messages_limit: u.messages_limit,
    bot_tone: u.bot_tone || "friendly",
    bot_prompt: u.bot_prompt || "",
    business_hours: u.business_hours || "",
    pricing_info: u.pricing_info || "",
    ig_page_id: u.ig_page_id || "",
    has_ig_token: Boolean(u.ig_access_token && u.ig_access_token.length > 0),
    created_at: u.created_at
  };
}

function mapPlan(p) {
  let features = [];
  try { features = JSON.parse(p.features_json || "[]"); } catch {}
  return {
    id: p.id,
    name_ar: p.name_ar,
    name_en: p.name_en,
    price_jod: Number(p.price_jod),
    msg_limit: Number(p.msg_limit),
    badge_ar: p.badge_ar || "",
    badge_en: p.badge_en || "",
    features,
    active: !!p.active,
    sort_order: p.sort_order
  };
}

function parseSubmission(b) {
  const type = b.type === "audit" ? "audit" : b.type === "project" ? "project" : null;
  if (!type) return { e: ["نوع الطلب غير معروف", "Unknown request type"] };
  const phone = clip(asciiDigits(b.phone), 30);
  const pd = phone.replace(/\D/g, "");
  if (pd.length < 7 || pd.length > 15) return { e: ["اكتب رقم هاتف صحيح", "Please enter a valid phone number"] };
  if (type === "audit") {
    const shop = clip(b.shop, 100), instagram = clip(b.instagram, 200);
    if (!shop) return { e: ["اكتب اسم المحل", "Please enter the shop name"] };
    if (!instagram) return { e: ["اكتب رابط أو يوزر الإنستغرام", "Please enter the Instagram link or username"] };
    return { type, data: { shop, instagram, phone, btype: clip(b.btype, 60), note: clip(b.note, 600) } };
  }
  const name = clip(b.name, 80);
  if (!name) return { e: ["اكتب اسمك", "Please enter your name"] };
  const services = (Array.isArray(b.services) ? b.services : []).map(s => String(s)).filter(s => SERVICES.includes(s));
  if (!services.length) return { e: ["اختار خدمة وحدة على الأقل", "Please choose at least one service"] };
  const budget = BUDGETS.includes(String(b.budget || "")) ? String(b.budget || "") : "";
  const timeline = TIMELINES.includes(String(b.timeline || "")) ? String(b.timeline || "") : "";
  return { type, data: { name, business: clip(b.business, 100), phone, services: [...new Set(services)], budget, timeline, details: clip(b.details, 2000) } };
}

function buildSystemPrompt(user, userProducts) {
  const toneKey = BOT_TONES[user.bot_tone] ? user.bot_tone : "friendly";
  const sysParts = [
    `أنت موظف مبيعات وخدمة عملاء ذكي تمثّل متجر/مشروع "${user.business_name}".`,
    "رد دائماً بأسلوب واضح ومختصر يناسب رسائل إنستغرام، بنفس لغة العميل (عربي أو إنجليزي).",
    "لا تخترع أسعاراً أو منتجات غير موجودة؛ إذا سأل العميل عن شي غير مذكور اطلب منه رقمه أو بلّغه إن الفريق رح يرجعله فوراً.",
    `شخصية وأسلوب الرد: ${BOT_TONES[toneKey]}`
  ];
  if (user.bot_prompt) sysParts.push("تعليمات إضافية من صاحب المتجر:\n" + user.bot_prompt);
  if (Array.isArray(userProducts) && userProducts.length) {
    const lines = userProducts.map(p => `- ${p.name}: ${Number(p.price_jod)} دينار أردني` + (p.details ? ` (${p.details})` : ""));
    sysParts.push("كتالوج المنتجات والأسعار:\n" + lines.join("\n"));
  }
  if (user.pricing_info) sysParts.push("معلومات إضافية عن الأسعار والتوصيل:\n" + user.pricing_info);
  if (user.business_hours) sysParts.push("ساعات العمل والموقع:\n" + user.business_hours);
  return sysParts.join("\n\n");
}

function buildLocalPreviewReply(user, userProducts, sample) {
  const q = String(sample || "").toLowerCase();
  const tone = user.bot_tone || "friendly";
  const opener = tone === "jordanian"
    ? `هلا والله يا غالي في ${user.business_name}! 🤍`
    : tone === "formal"
    ? `أهلاً وسهلاً بك في ${user.business_name}. يسعدنا خدمتك.`
    : tone === "sales"
    ? `أهلاً بك في ${user.business_name}! ✨ اختيار رائع وإن شاء الله بتطلع مبسوط.`
    : `أهلاً بك في ${user.business_name}! 👋`;

  const lines = [opener];
  const matched = (userProducts || []).filter(p =>
    p.name && (q.includes(p.name.toLowerCase()) || p.name.toLowerCase().split(/\s+/).some(w => w.length > 2 && q.includes(w)))
  );
  if (matched.length) {
    lines.push("بخصوص اللي سألت عنه:");
    matched.slice(0, 4).forEach(p => lines.push(`• ${p.name} — ${Number(p.price_jod)} د.أ` + (p.details ? ` (${p.details})` : "")));
  } else if ((userProducts || []).length && /(سعر|بكم|قديش|قائمة|منتج|عروض|price|how much|menu|list)/i.test(q)) {
    lines.push("هاي أبرز منتجاتنا وأسعارها حالياً:");
    userProducts.slice(0, 5).forEach(p => lines.push(`• ${p.name} — ${Number(p.price_jod)} د.أ` + (p.details ? ` (${p.details})` : "")));
  } else if (user.business_hours && /(دوام|ساعات|مفتوح|تفتح|تسكر|موقع|عنوان|وين|hours|open|location)/i.test(q)) {
    lines.push(`ساعات الدوام والموقع: ${user.business_hours}`);
  } else if (user.pricing_info) {
    lines.push(user.pricing_info.slice(0, 260));
  } else if ((userProducts || []).length) {
    lines.push("تفضل أبرز المتوفر عنا:");
    userProducts.slice(0, 3).forEach(p => lines.push(`• ${p.name} — ${Number(p.price_jod)} د.أ`));
  }

  if (user.business_hours && !lines.some(l => l.includes(user.business_hours))) {
    lines.push(`⏰ الدوام: ${user.business_hours}`);
  }
  const closer = tone === "sales"
    ? "ابعتلي اسمك ورقمك والمدينة وبنثبّت طلبك فوراً 🚀"
    : tone === "jordanian"
    ? "احكيلي أي قطعة عجبتك وبنجهزلك إياها عالسريع!"
    : tone === "formal"
    ? "نرجو تزويدنا بالمنتج المطلوب لتأكيد الطلب."
    : "خبرني كيف بقدر أساعدك أكثر أو شو حابب تطلب 😊";
  lines.push(closer);
  if (user.bot_prompt) lines.push(`[أسلوبك المخصص مأخوذ بالاعتبار: "${user.bot_prompt.slice(0, 80)}${user.bot_prompt.length > 80 ? "…" : ""}"]`);
  return lines.join("\n");
}

async function generateAiReply(cfg, user, userProducts, incomingText) {
  const endpoint = (cfg.ai_endpoint || "https://api.openai.com/v1/chat/completions").trim();
  const model = (cfg.ai_model || "gpt-4o-mini").trim();
  const apiKey = (cfg.ai_api_key || "").trim();
  if (!apiKey) return { ok: false, reason: "no_api_key" };

  const sysPrompt = buildSystemPrompt(user, userProducts);
  const r = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", "authorization": `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0.55,
      max_tokens: 340,
      messages: [
        { role: "system", content: sysPrompt },
        { role: "user", content: String(incomingText || "").slice(0, 1000) }
      ]
    })
  });
  if (!r.ok) return { ok: false, reason: `ai_http_${r.status}` };
  const j = await r.json();
  const reply = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
  if (!reply) return { ok: false, reason: "empty_ai_reply" };
  return { ok: true, reply: String(reply).trim().slice(0, 950) };
}

async function handleIgWebhook(req, env, url) {
  const cfg = await getAiConfigMap(env);
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge") || "";
    const expected = (cfg.meta_verify_token || "").trim();
    if (mode === "subscribe" && expected && token && timingSafeStrEq(token, expected)) {
      return new Response(challenge, { status: 200, headers: { "content-type": "text/plain; charset=utf-8", ...SEC } });
    }
    return new Response("Forbidden", { status: 403, headers: SEC });
  }
  if (req.method === "POST") {
    const payload = await readJson(req, 262144);
    if (!payload || !Array.isArray(payload.entry)) return J({ ok: true, processed: 0 });
    let processed = 0;
    for (const entry of payload.entry) {
      const messaging = Array.isArray(entry.messaging) ? entry.messaging : [];
      for (const ev of messaging) {
        const senderId = ev && ev.sender && ev.sender.id;
        const recipientId = ev && ev.recipient && ev.recipient.id;
        const msg = ev && ev.message;
        if (!senderId || !recipientId || !msg || msg.is_echo || !msg.text) continue;

        const user = await env.DB.prepare(
          "SELECT * FROM ai_users WHERE ig_page_id=? AND plan_status='active' AND messages_used < messages_limit LIMIT 1"
        ).bind(String(recipientId)).first();
        if (!user || !user.ig_access_token || !cfg.ai_api_key) continue;

        const reserve = await env.DB.prepare(
          "UPDATE ai_users SET messages_used = messages_used + 1 WHERE id=? AND plan_status='active' AND messages_used < messages_limit"
        ).bind(user.id).run();
        if (!reserve.meta || !reserve.meta.changes) continue;

        try {
          const prodsR = await env.DB.prepare("SELECT name, price_jod, details FROM ai_user_products WHERE user_id=? ORDER BY created_at DESC LIMIT 60").bind(user.id).all();
          const aiRes = await generateAiReply(cfg, user, prodsR.results || [], msg.text);
          if (!aiRes.ok) {
            await env.DB.prepare("UPDATE ai_users SET messages_used = MAX(0, messages_used - 1) WHERE id=?").bind(user.id).run();
            continue;
          }
          const sendRes = await fetch("https://graph.instagram.com/v21.0/me/messages", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "authorization": `Bearer ${user.ig_access_token}`
            },
            body: JSON.stringify({
              recipient: { id: String(senderId) },
              message: { text: aiRes.reply }
            })
          });
          if (!sendRes.ok) {
            await env.DB.prepare("UPDATE ai_users SET messages_used = MAX(0, messages_used - 1) WHERE id=?").bind(user.id).run();
          } else {
            processed++;
          }
        } catch {
          await env.DB.prepare("UPDATE ai_users SET messages_used = MAX(0, messages_used - 1) WHERE id=?").bind(user.id).run();
        }
      }
    }
    return J({ ok: true, processed });
  }
  return err("طريقة غير مدعومة", "Method not allowed", 405);
}

async function api(req, env, url) {
  const p = url.pathname, m = req.method;
  const ip = req.headers.get("cf-connecting-ip") || "0";

  // Meta Instagram Webhook — exempt from browser Origin check
  if (p === "/api/ig/webhook") {
    return await handleIgWebhook(req, env, url);
  }

  if (m !== "GET") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return err("طلب مرفوض", "Forbidden", 403);
    if (m !== "DELETE" && !(req.headers.get("content-type") || "").includes("application/json")) {
      return err("صيغة غير مدعومة", "Unsupported content type", 415);
    }
  }

  // ==================== PUBLIC AGENCY FORM ====================
  if (p === "/api/submit" && m === "POST") {
    const b = await readJson(req, 16384);
    if (!b || typeof b !== "object") return err("الطلب كبير أو مش صحيح", "Invalid or too large", 400);
    if (clip(b.website, 200)) return J({ ok: true });
    if (!(await rateLimit(env, "submit:" + ip, 6, 600))) return err("بعتت كثير بوقت قصير، جرّب بعد شوي", "Too many requests, try again later", 429);
    const r = parseSubmission(b);
    if (r.e) return err(r.e[0], r.e[1]);
    const id = rid(8);
    await env.DB.prepare("INSERT INTO requests (id,type,created,done,lang,data) VALUES (?,?,?,0,?,?)")
      .bind(id, r.type, Date.now(), b.lang === "en" ? "en" : "ar", JSON.stringify(r.data)).run();
    return J({ ok: true });
  }

  // ==================== PUBLIC SIRB STORES ====================
  if (p === "/api/stores" && m === "GET") {
    const rows = await env.DB.prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM store_products p WHERE p.store_id = s.id AND p.in_stock = 1) AS product_count
       FROM stores s WHERE s.active = 1 ORDER BY s.sort_order ASC, s.created_at DESC`
    ).all();
    return J({ ok: true, stores: rows.results || [] });
  }
  const storeSlugMatch = p.match(/^\/api\/stores\/([a-z0-9-]+)$/);
  if (storeSlugMatch && m === "GET") {
    const slug = storeSlugMatch[1];
    const store = await env.DB.prepare("SELECT * FROM stores WHERE slug=? AND active=1").bind(slug).first();
    if (!store) return err("المتجر مش موجود", "Store not found", 404);
    const prods = await env.DB.prepare(
      "SELECT * FROM store_products WHERE store_id=? ORDER BY sort_order ASC, created_at DESC"
    ).bind(store.id).all();
    return J({ ok: true, store, products: prods.results || [] });
  }

  // ==================== PUBLIC SIRB AI ====================
  if (p === "/api/ai/plans" && m === "GET") {
    const rows = await env.DB.prepare("SELECT * FROM ai_plans WHERE active=1 ORDER BY sort_order ASC").all();
    return J({ ok: true, plans: (rows.results || []).map(mapPlan), trial_limit: TRIAL_LIMIT });
  }
  if (p === "/api/ai/status" && m === "GET") {
    const cfg = await getAiConfigMap(env);
    const ai_ready = Boolean(cfg.ai_api_key && cfg.ai_api_key.trim());
    const webhook_ready = Boolean(cfg.meta_verify_token && cfg.meta_verify_token.trim());
    return J({ ok: true, ai_ready, webhook_ready, live_ready: ai_ready && webhook_ready, trial_limit: TRIAL_LIMIT });
  }
  if (p === "/api/ai/register" && m === "POST") {
    if (!(await rateLimit(env, "ai_reg:" + ip, 10, 900))) return err("محاولات كثير، جرّب بعد شوي", "Too many attempts, try later", 429);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const contact = clip(asciiDigits(b.contact), 120).toLowerCase();
    const business_name = clip(b.business_name, 100);
    const ig_handle = clip(b.ig_handle, 80).replace(/^@/, "");
    const password = String(b.password || "");
    if (contact.length < 5) return err("اكتب إيميل أو رقم هاتف صحيح", "Enter a valid email or phone");
    if (business_name.length < 2) return err("اكتب اسم المتجر أو المشروع", "Enter your business name");
    if (password.length < 6) return err("كلمة السر لازم تكون 6 خانات على الأقل", "Password must be at least 6 characters");
    const exists = await env.DB.prepare("SELECT id FROM ai_users WHERE contact=?").bind(contact).first();
    if (exists) return err("هاد الإيميل أو الرقم مسجّل من قبل، سجّل دخول", "Account already exists, please log in", 409);

    const id = rid(10);
    const pwHash = await hashPassword(password);
    const now = Date.now();
    // Automatically activate 200 free trial messages for every new user account
    await env.DB.prepare(
      "INSERT INTO ai_users (id,contact,business_name,ig_handle,password_hash,plan_id,plan_status,messages_used,messages_limit,bot_tone,created_at) VALUES (?,?,?,?,?,'trial','active',0,?,'friendly',?)"
    ).bind(id, contact, business_name, ig_handle, pwHash, TRIAL_LIMIT, now).run();

    const t = rid(32);
    await env.DB.prepare("INSERT INTO ai_sessions (token,user_id,expires) VALUES (?,?,?)").bind(t, id, now + SESSION_DAYS * 864e5).run();
    const user = await env.DB.prepare("SELECT * FROM ai_users WHERE id=?").bind(id).first();
    return J({ ok: true, user: safeUserDto(user), products: [], orders: [] }, 200, {
      "set-cookie": `${AI_COOKIE}=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`
    });
  }
  if (p === "/api/ai/login" && m === "POST") {
    if (!(await rateLimit(env, "ai_login:" + ip, 12, 900))) return err("محاولات كثير، جرّب بعد ربع ساعة", "Too many attempts", 429);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const contact = clip(asciiDigits(b.contact), 120).toLowerCase();
    const user = await env.DB.prepare("SELECT * FROM ai_users WHERE contact=?").bind(contact).first();
    if (!user || !(await verifyHash(b.password, user.password_hash))) {
      return err("الإيميل/الرقم أو كلمة السر غلط", "Wrong credentials", 401);
    }
    const t = rid(32);
    const now = Date.now();
    await env.DB.prepare("INSERT INTO ai_sessions (token,user_id,expires) VALUES (?,?,?)").bind(t, user.id, now + SESSION_DAYS * 864e5).run();
    await env.DB.prepare("DELETE FROM ai_sessions WHERE expires < ?").bind(now).run();
    return J({ ok: true, user: safeUserDto(user) }, 200, {
      "set-cookie": `${AI_COOKIE}=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`
    });
  }
  if (p === "/api/ai/logout" && m === "POST") {
    const t = getCookie(req, AI_COOKIE);
    if (t) await env.DB.prepare("DELETE FROM ai_sessions WHERE token=?").bind(t).run();
    return J({ ok: true }, 200, { "set-cookie": `${AI_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
  }
  if (p === "/api/ai/me" && m === "GET") {
    const u = await aiSessionUser(req, env);
    if (!u) return J({ ok: true, user: null });
    const [ordersR, prodsR] = await Promise.all([
      env.DB.prepare("SELECT * FROM ai_orders WHERE user_id=? ORDER BY created_at DESC LIMIT 20").bind(u.id).all(),
      env.DB.prepare("SELECT * FROM ai_user_products WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(u.id).all()
    ]);
    return J({ ok: true, user: safeUserDto(u), orders: ordersR.results || [], products: prodsR.results || [] });
  }
  if (p === "/api/ai/settings" && m === "PATCH") {
    const u = await aiSessionUser(req, env);
    if (!u) return err("سجّل دخول أولاً", "Login required", 401);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const business_name = clip(b.business_name, 100) || u.business_name;
    const ig_handle = clip(b.ig_handle, 80).replace(/^@/, "");
    const bot_tone = BOT_TONES[b.bot_tone] ? b.bot_tone : (u.bot_tone || "friendly");
    const bot_prompt = clip(b.bot_prompt, 3000);
    const business_hours = clip(b.business_hours, 400);
    const pricing_info = clip(b.pricing_info, 3000);
    const ig_page_id = clip(b.ig_page_id, 100);
    const newToken = clip(b.ig_access_token, 600);
    const finalToken = b.clear_ig_token ? "" : (newToken || u.ig_access_token);
    await env.DB.prepare(
      "UPDATE ai_users SET business_name=?, ig_handle=?, bot_tone=?, bot_prompt=?, business_hours=?, pricing_info=?, ig_page_id=?, ig_access_token=? WHERE id=?"
    ).bind(business_name, ig_handle, bot_tone, bot_prompt, business_hours, pricing_info, ig_page_id, finalToken, u.id).run();
    const updated = await env.DB.prepare("SELECT * FROM ai_users WHERE id=?").bind(u.id).first();
    return J({ ok: true, user: safeUserDto(updated) });
  }

  // User Products & Prices Catalog (ai_user_products)
  if (p === "/api/ai/products" && m === "GET") {
    const u = await aiSessionUser(req, env);
    if (!u) return err("سجّل دخول أولاً", "Login required", 401);
    const rows = await env.DB.prepare("SELECT * FROM ai_user_products WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(u.id).all();
    return J({ ok: true, products: rows.results || [] });
  }
  if (p === "/api/ai/products" && m === "POST") {
    const u = await aiSessionUser(req, env);
    if (!u) return err("سجّل دخول أولاً", "Login required", 401);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const name = clip(b.name, 120);
    if (!name) return err("اكتب اسم المنتج أو الخدمة", "Product name required");
    const price = Math.max(0, Number(asciiDigits(b.price_jod)) || 0);
    const details = clip(b.details, 400);
    const id = rid(8);
    await env.DB.prepare("INSERT INTO ai_user_products (id,user_id,name,price_jod,details,created_at) VALUES (?,?,?,?,?,?)")
      .bind(id, u.id, name, price, details, Date.now()).run();
    const prod = await env.DB.prepare("SELECT * FROM ai_user_products WHERE id=?").bind(id).first();
    return J({ ok: true, product: prod });
  }
  const userProdMatch = p.match(/^\/api\/ai\/products\/([a-f0-9]{16})$/);
  if (userProdMatch && m === "PATCH") {
    const u = await aiSessionUser(req, env);
    if (!u) return err("سجّل دخول أولاً", "Login required", 401);
    const cur = await env.DB.prepare("SELECT * FROM ai_user_products WHERE id=? AND user_id=?").bind(userProdMatch[1], u.id).first();
    if (!cur) return err("المنتج غير موجود", "Product not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const name = b.name !== undefined ? clip(b.name, 120) : cur.name;
    if (!name) return err("اكتب اسم المنتج", "Product name required");
    const price = b.price_jod !== undefined ? Math.max(0, Number(asciiDigits(b.price_jod)) || 0) : cur.price_jod;
    const details = b.details !== undefined ? clip(b.details, 400) : cur.details;
    await env.DB.prepare("UPDATE ai_user_products SET name=?, price_jod=?, details=? WHERE id=? AND user_id=?")
      .bind(name, price, details, cur.id, u.id).run();
    const prod = await env.DB.prepare("SELECT * FROM ai_user_products WHERE id=?").bind(cur.id).first();
    return J({ ok: true, product: prod });
  }
  if (userProdMatch && m === "DELETE") {
    const u = await aiSessionUser(req, env);
    if (!u) return err("سجّل دخول أولاً", "Login required", 401);
    await env.DB.prepare("DELETE FROM ai_user_products WHERE id=? AND user_id=?").bind(userProdMatch[1], u.id).run();
    return J({ ok: true });
  }

  if (p === "/api/ai/orders" && m === "POST") {
    const u = await aiSessionUser(req, env);
    if (!u) return err("سجّل دخول أولاً", "Login required", 401);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const plan = await env.DB.prepare("SELECT * FROM ai_plans WHERE id=? AND active=1").bind(String(b.plan_id || "")).first();
    if (!plan) return err("الباقة غير موجودة", "Plan not found", 404);
    const id = rid(8);
    const now = Date.now();
    const payment_method = clip(b.payment_method, 40) || "cliq";
    const note = clip(b.note, 400);
    await env.DB.prepare(
      "INSERT INTO ai_orders (id,user_id,plan_id,plan_name_ar,price_jod,msg_limit,payment_method,note,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,'pending',?,?)"
    ).bind(id, u.id, plan.id, plan.name_ar, plan.price_jod, plan.msg_limit, payment_method, note, now, now).run();
    return J({ ok: true, order: { id, plan_id: plan.id, plan_name_ar: plan.name_ar, price_jod: plan.price_jod, msg_limit: plan.msg_limit, payment_method, status: "pending", created_at: now } });
  }
  if (p === "/api/ai/test" && m === "POST") {
    const u = await aiSessionUser(req, env);
    if (!u) return err("سجّل دخول أولاً", "Login required", 401);
    const b = await readJson(req);
    const sample = clip(b && b.message, 500);
    if (!sample) return err("اكتب رسالة لتجربتها", "Enter a sample message");
    const [cfg, prodsR] = await Promise.all([
      getAiConfigMap(env),
      env.DB.prepare("SELECT name, price_jod, details FROM ai_user_products WHERE user_id=? ORDER BY created_at DESC LIMIT 60").bind(u.id).all()
    ]);
    const prods = prodsR.results || [];
    if (!cfg.ai_api_key) {
      return J({
        ok: true,
        mode: "preview",
        reply: buildLocalPreviewReply(u, prods, sample)
      });
    }
    const aiRes = await generateAiReply(cfg, u, prods, sample);
    if (!aiRes.ok) return err("تعذّر الاتصال بمزود الذكاء الاصطناعي حالياً", "AI provider error", 502);
    return J({ ok: true, mode: "live", reply: aiRes.reply });
  }

  // ==================== ADMIN AUTH ====================
  if (p === "/api/login" && m === "POST") {
    if (!(await rateLimit(env, "login:" + ip, 8, 900))) return err("محاولات كثير، جرّب بعد ربع ساعة", "Too many attempts, try again in 15 minutes", 429);
    const b = (await readJson(req, 4096)) || {};
    if (!(await verifyAdminPassword(b.password))) return err("كلمة السر غلط", "Wrong password", 401);
    const t = rid(32);
    await env.DB.prepare("INSERT INTO sessions (token,expires) VALUES (?,?)").bind(t, Date.now() + SESSION_DAYS * 864e5).run();
    await env.DB.prepare("DELETE FROM sessions WHERE expires < ?").bind(Date.now()).run();
    return J({ ok: true }, 200, { "set-cookie": `${COOKIE}=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}` });
  }
  if (p === "/api/me" && m === "GET") return J({ ok: true, admin: !!(await adminSession(req, env)) });
  const s = await adminSession(req, env);
  if (p === "/api/logout" && m === "POST") {
    if (s) await env.DB.prepare("DELETE FROM sessions WHERE token=?").bind(s).run();
    return J({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
  }
  if (!s) return err("لازم تسجّل دخول", "Login required", 401);

  // ==================== ADMIN: EXISTING REQUESTS ====================
  if (p === "/api/requests" && m === "GET") {
    const rows = await env.DB.prepare("SELECT id,type,created,done,lang,data FROM requests ORDER BY created DESC LIMIT 1000").all();
    const items = (rows.results || []).map(r => {
      let d = {}; try { d = JSON.parse(r.data); } catch {}
      return { id: r.id, type: r.type, created: r.created, done: !!r.done, lang: r.lang, data: d };
    });
    return J({ ok: true, items });
  }
  const mm = p.match(/^\/api\/requests\/([a-f0-9]{16})$/);
  if (mm && m === "PATCH") {
    const b = (await readJson(req, 4096)) || {};
    const res = await env.DB.prepare("UPDATE requests SET done=? WHERE id=?").bind(b.done ? 1 : 0, mm[1]).run();
    if (!res.meta || !res.meta.changes) return err("مش موجود", "Not found", 404);
    return J({ ok: true });
  }
  if (mm && m === "DELETE") {
    const res = await env.DB.prepare("DELETE FROM requests WHERE id=?").bind(mm[1]).run();
    if (!res.meta || !res.meta.changes) return err("مش موجود", "Not found", 404);
    return J({ ok: true });
  }

  // ==================== ADMIN: SIRB STORES ====================
  if (p === "/api/admin/stores" && m === "GET") {
    const rows = await env.DB.prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM store_products p WHERE p.store_id = s.id) AS product_count
       FROM stores s ORDER BY s.sort_order ASC, s.created_at DESC`
    ).all();
    return J({ ok: true, stores: rows.results || [] });
  }
  if (p === "/api/admin/stores" && m === "POST") {
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const name_ar = clip(b.name_ar, 100);
    if (!name_ar) return err("اكتب اسم المتجر بالعربي", "Arabic store name required");
    const name_en = clip(b.name_en, 100);
    const slug = cleanSlug(b.slug || name_en || ("store-" + rid(3)));
    if (!slug) return err("الرابط المختصر (slug) غير صالح، استخدم أحرف إنجليزية وأرقام فقط", "Invalid slug");
    const store_type = b.store_type === "external" ? "external" : "builtin";
    const external_url = store_type === "external" ? safeUrl(b.external_url) : "";
    if (store_type === "external" && !external_url) return err("اكتب رابط المتجر الخارجي (يبدأ بـ https://)", "External URL required");
    const category = STORE_CATS.includes(b.category) ? b.category : "other";
    const dup = await env.DB.prepare("SELECT id FROM stores WHERE slug=?").bind(slug).first();
    if (dup) return err("هاد الرابط المختصر مستخدم لمتجر ثاني", "Slug already exists", 409);
    const id = rid(8);
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO stores (id,slug,name_ar,name_en,category,description_ar,description_en,store_type,external_url,logo_url,cover_url,whatsapp,badge_ar,active,sort_order,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(
      id, slug, name_ar, name_en, category,
      clip(b.description_ar, 500), clip(b.description_en, 500),
      store_type, external_url, safeUrl(b.logo_url), safeUrl(b.cover_url),
      clip(asciiDigits(b.whatsapp), 30).replace(/\D/g, "") || DEFAULT_WA,
      clip(b.badge_ar, 40), b.active === false ? 0 : 1, parseInt(b.sort_order || "0", 10) || 0, now
    ).run();
    const store = await env.DB.prepare("SELECT * FROM stores WHERE id=?").bind(id).first();
    return J({ ok: true, store });
  }
  const admStoreMatch = p.match(/^\/api\/admin\/stores\/([a-f0-9]{16})$/);
  if (admStoreMatch && m === "PATCH") {
    const id = admStoreMatch[1];
    const cur = await env.DB.prepare("SELECT * FROM stores WHERE id=?").bind(id).first();
    if (!cur) return err("المتجر مش موجود", "Store not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const slug = b.slug !== undefined ? cleanSlug(b.slug) : cur.slug;
    if (!slug) return err("slug غير صالح", "Invalid slug");
    if (slug !== cur.slug) {
      const dup = await env.DB.prepare("SELECT id FROM stores WHERE slug=? AND id!=?").bind(slug, id).first();
      if (dup) return err("الـ slug مستخدم", "Slug already used", 409);
    }
    const store_type = b.store_type !== undefined ? (b.store_type === "external" ? "external" : "builtin") : cur.store_type;
    const external_url = store_type === "external" ? (b.external_url !== undefined ? safeUrl(b.external_url) : cur.external_url) : "";
    await env.DB.prepare(
      `UPDATE stores SET slug=?, name_ar=?, name_en=?, category=?, description_ar=?, description_en=?,
       store_type=?, external_url=?, logo_url=?, cover_url=?, whatsapp=?, badge_ar=?, active=?, sort_order=? WHERE id=?`
    ).bind(
      slug,
      b.name_ar !== undefined ? clip(b.name_ar, 100) : cur.name_ar,
      b.name_en !== undefined ? clip(b.name_en, 100) : cur.name_en,
      b.category !== undefined && STORE_CATS.includes(b.category) ? b.category : cur.category,
      b.description_ar !== undefined ? clip(b.description_ar, 500) : cur.description_ar,
      b.description_en !== undefined ? clip(b.description_en, 500) : cur.description_en,
      store_type, external_url,
      b.logo_url !== undefined ? safeUrl(b.logo_url) : cur.logo_url,
      b.cover_url !== undefined ? safeUrl(b.cover_url) : cur.cover_url,
      b.whatsapp !== undefined ? (clip(asciiDigits(b.whatsapp), 30).replace(/\D/g, "") || DEFAULT_WA) : cur.whatsapp,
      b.badge_ar !== undefined ? clip(b.badge_ar, 40) : cur.badge_ar,
      b.active !== undefined ? (b.active ? 1 : 0) : cur.active,
      b.sort_order !== undefined ? (parseInt(b.sort_order, 10) || 0) : cur.sort_order,
      id
    ).run();
    const store = await env.DB.prepare("SELECT * FROM stores WHERE id=?").bind(id).first();
    return J({ ok: true, store });
  }
  if (admStoreMatch && m === "DELETE") {
    const id = admStoreMatch[1];
    await env.DB.batch([
      env.DB.prepare("DELETE FROM store_products WHERE store_id=?").bind(id),
      env.DB.prepare("DELETE FROM stores WHERE id=?").bind(id)
    ]);
    return J({ ok: true });
  }

  const admStoreProds = p.match(/^\/api\/admin\/stores\/([a-f0-9]{16})\/products$/);
  if (admStoreProds && m === "GET") {
    const rows = await env.DB.prepare("SELECT * FROM store_products WHERE store_id=? ORDER BY sort_order ASC, created_at DESC")
      .bind(admStoreProds[1]).all();
    return J({ ok: true, products: rows.results || [] });
  }
  if (admStoreProds && m === "POST") {
    const storeId = admStoreProds[1];
    const st = await env.DB.prepare("SELECT id FROM stores WHERE id=?").bind(storeId).first();
    if (!st) return err("المتجر مش موجود", "Store not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const name_ar = clip(b.name_ar, 120);
    if (!name_ar) return err("اكتب اسم المنتج", "Product name required");
    const price = Math.max(0, Number(asciiDigits(b.price_jod)) || 0);
    const pid = rid(8);
    await env.DB.prepare(
      "INSERT INTO store_products (id,store_id,name_ar,name_en,description_ar,price_jod,image_url,in_stock,sort_order,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)"
    ).bind(
      pid, storeId, name_ar, clip(b.name_en, 120), clip(b.description_ar, 600),
      price, safeUrl(b.image_url), b.in_stock === false ? 0 : 1, parseInt(b.sort_order || "0", 10) || 0, Date.now()
    ).run();
    const prod = await env.DB.prepare("SELECT * FROM store_products WHERE id=?").bind(pid).first();
    return J({ ok: true, product: prod });
  }
  const admProdMatch = p.match(/^\/api\/admin\/products\/([a-f0-9]{16})$/);
  if (admProdMatch && m === "PATCH") {
    const pid = admProdMatch[1];
    const cur = await env.DB.prepare("SELECT * FROM store_products WHERE id=?").bind(pid).first();
    if (!cur) return err("المنتج مش موجود", "Product not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    await env.DB.prepare(
      "UPDATE store_products SET name_ar=?, name_en=?, description_ar=?, price_jod=?, image_url=?, in_stock=? WHERE id=?"
    ).bind(
      b.name_ar !== undefined ? clip(b.name_ar, 120) : cur.name_ar,
      b.name_en !== undefined ? clip(b.name_en, 120) : cur.name_en,
      b.description_ar !== undefined ? clip(b.description_ar, 600) : cur.description_ar,
      b.price_jod !== undefined ? Math.max(0, Number(asciiDigits(b.price_jod)) || 0) : cur.price_jod,
      b.image_url !== undefined ? safeUrl(b.image_url) : cur.image_url,
      b.in_stock !== undefined ? (b.in_stock ? 1 : 0) : cur.in_stock,
      pid
    ).run();
    return J({ ok: true });
  }
  if (admProdMatch && m === "DELETE") {
    await env.DB.prepare("DELETE FROM store_products WHERE id=?").bind(admProdMatch[1]).run();
    return J({ ok: true });
  }

  // ==================== ADMIN: SIRB AI ====================
  if (p === "/api/admin/ai/overview" && m === "GET") {
    const [plansR, ordersR, usersR, cfg] = await Promise.all([
      env.DB.prepare("SELECT * FROM ai_plans ORDER BY sort_order ASC").all(),
      env.DB.prepare(
        `SELECT o.*, u.contact, u.business_name, u.ig_handle
         FROM ai_orders o LEFT JOIN ai_users u ON u.id = o.user_id
         ORDER BY o.created_at DESC LIMIT 200`
      ).all(),
      env.DB.prepare(
        `SELECT u.*, (SELECT COUNT(*) FROM ai_user_products up WHERE up.user_id = u.id) AS product_count
         FROM ai_users u ORDER BY u.created_at DESC LIMIT 200`
      ).all(),
      getAiConfigMap(env)
    ]);
    return J({
      ok: true,
      plans: (plansR.results || []).map(mapPlan),
      orders: ordersR.results || [],
      users: (usersR.results || []).map(u => ({ ...safeUserDto(u), product_count: u.product_count || 0 })),
      config: {
        webhook_url: url.origin + "/api/ig/webhook",
        ai_endpoint: cfg.ai_endpoint || "https://api.openai.com/v1/chat/completions",
        ai_model: cfg.ai_model || "gpt-4o-mini",
        has_api_key: Boolean(cfg.ai_api_key),
        api_key_hint: maskSecret(cfg.ai_api_key),
        has_verify_token: Boolean(cfg.meta_verify_token),
        verify_token_hint: maskSecret(cfg.meta_verify_token)
      }
    });
  }
  const admPlanMatch = p.match(/^\/api\/admin\/ai\/plans\/([a-z0-9_-]+)$/);
  if (admPlanMatch && m === "PATCH") {
    const pid = admPlanMatch[1];
    const cur = await env.DB.prepare("SELECT * FROM ai_plans WHERE id=?").bind(pid).first();
    if (!cur) return err("الباقة غير موجودة", "Plan not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const price = b.price_jod !== undefined ? Math.max(0, Number(asciiDigits(b.price_jod)) || 0) : cur.price_jod;
    const limit = b.msg_limit !== undefined ? Math.max(1, parseInt(asciiDigits(b.msg_limit), 10) || cur.msg_limit) : cur.msg_limit;
    let featuresJson = cur.features_json;
    if (Array.isArray(b.features)) {
      featuresJson = JSON.stringify(b.features.slice(0, 8).map(f => ({
        ar: clip(typeof f === "string" ? f : f.ar, 140),
        en: clip(typeof f === "string" ? f : (f.en || f.ar), 140)
      })).filter(f => f.ar));
    }
    await env.DB.prepare(
      "UPDATE ai_plans SET name_ar=?, name_en=?, price_jod=?, msg_limit=?, badge_ar=?, badge_en=?, features_json=?, active=? WHERE id=?"
    ).bind(
      b.name_ar !== undefined ? clip(b.name_ar, 60) : cur.name_ar,
      b.name_en !== undefined ? clip(b.name_en, 60) : cur.name_en,
      price, limit,
      b.badge_ar !== undefined ? clip(b.badge_ar, 40) : cur.badge_ar,
      b.badge_en !== undefined ? clip(b.badge_en, 40) : cur.badge_en,
      featuresJson,
      b.active !== undefined ? (b.active ? 1 : 0) : cur.active,
      pid
    ).run();
    const updated = await env.DB.prepare("SELECT * FROM ai_plans WHERE id=?").bind(pid).first();
    return J({ ok: true, plan: mapPlan(updated) });
  }
  const admOrderAct = p.match(/^\/api\/admin\/ai\/orders\/([a-f0-9]{16})\/(approve|reject)$/);
  if (admOrderAct && m === "POST") {
    const [, oid, action] = admOrderAct;
    const order = await env.DB.prepare("SELECT * FROM ai_orders WHERE id=?").bind(oid).first();
    if (!order) return err("الطلب غير موجود", "Order not found", 404);
    const now = Date.now();
    if (action === "reject") {
      await env.DB.prepare("UPDATE ai_orders SET status='rejected', updated_at=? WHERE id=?").bind(now, oid).run();
      return J({ ok: true });
    }
    const plan = await env.DB.prepare("SELECT * FROM ai_plans WHERE id=?").bind(order.plan_id).first();
    const quota = plan ? plan.msg_limit : order.msg_limit;
    await env.DB.batch([
      env.DB.prepare("UPDATE ai_orders SET status='approved', updated_at=? WHERE id=?").bind(now, oid),
      env.DB.prepare("UPDATE ai_users SET plan_id=?, plan_status='active', messages_limit=?, messages_used=0 WHERE id=?")
        .bind(order.plan_id, quota, order.user_id)
    ]);
    return J({ ok: true });
  }
  const admUserMatch = p.match(/^\/api\/admin\/ai\/users\/([a-f0-9]{20})$/);
  if (admUserMatch && m === "PATCH") {
    const uid = admUserMatch[1];
    const cur = await env.DB.prepare("SELECT * FROM ai_users WHERE id=?").bind(uid).first();
    if (!cur) return err("المشترك مش موجود", "User not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const status = ["pending", "active", "paused"].includes(b.plan_status) ? b.plan_status : cur.plan_status;
    const planId = ["trial", "standard", "pro", "max"].includes(b.plan_id) ? b.plan_id : cur.plan_id;
    const limit = b.messages_limit !== undefined ? Math.max(0, parseInt(asciiDigits(b.messages_limit), 10) || 0) : cur.messages_limit;
    const used = b.reset_usage ? 0 : (b.messages_used !== undefined ? Math.max(0, parseInt(asciiDigits(b.messages_used), 10) || 0) : cur.messages_used);
    await env.DB.prepare("UPDATE ai_users SET plan_id=?, plan_status=?, messages_limit=?, messages_used=? WHERE id=?")
      .bind(planId, status, limit, used, uid).run();
    return J({ ok: true });
  }
  if (admUserMatch && m === "DELETE") {
    const uid = admUserMatch[1];
    await env.DB.batch([
      env.DB.prepare("DELETE FROM ai_sessions WHERE user_id=?").bind(uid),
      env.DB.prepare("DELETE FROM ai_orders WHERE user_id=?").bind(uid),
      env.DB.prepare("DELETE FROM ai_user_products WHERE user_id=?").bind(uid),
      env.DB.prepare("DELETE FROM ai_users WHERE id=?").bind(uid)
    ]);
    return J({ ok: true });
  }
  if (p === "/api/admin/ai/config" && m === "PUT") {
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const now = Date.now();
    const stmts = [];
    const upsert = (k, v) => env.DB.prepare(
      "INSERT INTO ai_config (k,v,updated_at) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated_at=excluded.updated_at"
    ).bind(k, v, now);
    if (b.ai_endpoint !== undefined) stmts.push(upsert("ai_endpoint", clip(b.ai_endpoint, 300) || "https://api.openai.com/v1/chat/completions"));
    if (b.ai_model !== undefined) stmts.push(upsert("ai_model", clip(b.ai_model, 100) || "gpt-4o-mini"));
    if (b.clear_api_key) stmts.push(upsert("ai_api_key", ""));
    else if (b.ai_api_key && clip(b.ai_api_key, 400)) stmts.push(upsert("ai_api_key", clip(b.ai_api_key, 400)));
    if (b.clear_verify_token) stmts.push(upsert("meta_verify_token", ""));
    else if (b.meta_verify_token && clip(b.meta_verify_token, 200)) stmts.push(upsert("meta_verify_token", clip(b.meta_verify_token, 200)));
    if (stmts.length) await env.DB.batch(stmts);
    return J({ ok: true });
  }

  return err("مش موجود", "Not found", 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        await init(env);
        return await api(req, env, url);
      } catch (e) {
        return err("صار خطأ بالسيرفر", "Server error", 500);
      }
    }
    if (/^\/(_worker|tab-site)/.test(url.pathname)) return new Response("Not found", { status: 404 });
    if (url.pathname === "/admin") return Response.redirect(url.origin + "/admin/", 301);
    if (url.pathname === "/agency") return Response.redirect(url.origin + "/agency/", 301);
    if (url.pathname === "/stores") return Response.redirect(url.origin + "/stores/", 301);
    if (url.pathname === "/ai") return Response.redirect(url.origin + "/ai/", 301);

    // Dynamic built-in store route: /store/<slug> -> serve /store/ template
    let fetchReq = req;
    const isStoreSlug = /^\/store\/[a-z0-9-]+\/?$/.test(url.pathname);
    if (isStoreSlug) {
      fetchReq = new Request(url.origin + "/store/", { method: "GET", headers: req.headers });
    }

    let res = await env.ASSETS.fetch(fetchReq);
    let status = res.status;
    if (status === 404 && !isStoreSlug) {
      const nf = await env.ASSETS.fetch(new Request(url.origin + "/404.html", { method: "GET" }));
      if (nf.ok) res = nf;
    }
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(SEC)) h.set(k, v);
    if (isStoreSlug) h.set("cache-control", "no-store");
    if (url.pathname.startsWith("/admin")) {
      h.set("x-robots-tag", "noindex, nofollow");
      h.set("cache-control", "no-store");
      h.set("x-frame-options", "DENY");
    }
    return new Response(res.body, { status, statusText: res.statusText, headers: h });
  },
};
