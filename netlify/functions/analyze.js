// دالة Netlify لتحليل صور الوجبات بالذكاء الاصطناعي. المفتاح يبقى في متغيرات البيئة ولا يظهر للمستخدم.
// متغيرات البيئة: ANTHROPIC_API_KEY (مطلوب)، FIREBASE_API_KEY (اختياري: يشترط تسجيل الدخول بـ Google)،
// ANTHROPIC_MODEL (اختياري)، ALLOWED_ORIGIN (اختياري)
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const PROMPT = 'حلّل صورة الوجبة. حدّد كل صنف طعام ظاهر وقدّر وزنه بالغرام وسعراته ومغذياته. أجب بـ JSON فقط بدون أي نص آخر: {"items":[{"name":"اسم الصنف بالعربية","grams":0,"kcal":0,"protein":0,"carbs":0,"fat":0}],"note":"ملاحظة قصيرة عن دقة التقدير"}. إن لم تكن الصورة طعامًا فأعد items فارغة.';
const hits = new Map();
const limited = (k) => { const n = Date.now(), a = (hits.get(k) || []).filter(t => n - t < 3600e3); a.push(n); hits.set(k, a); return a.length > 40; };

exports.handler = async (event) => {
  const cors = {
    "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };
  const out = (code, obj) => ({ statusCode: code, headers: cors, body: JSON.stringify(obj) });
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: cors, body: "" };
  if (event.httpMethod !== "POST") return out(405, { error: "method" });
  if (!process.env.ANTHROPIC_API_KEY) return out(500, { error: "no_key" });

  let who = event.headers["x-nf-client-connection-ip"] || event.headers["x-forwarded-for"] || "anon";
  const fk = process.env.FIREBASE_API_KEY;
  if (fk) {
    const m = /^Bearer (.+)$/.exec(event.headers.authorization || event.headers.Authorization || "");
    if (!m) return out(401, { error: "login" });
    try {
      const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + fk, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken: m[1] })
      });
      const j = await r.json();
      if (!r.ok || !j.users || !j.users[0]) return out(401, { error: "login" });
      who = j.users[0].localId;
    } catch (e) { return out(401, { error: "login" }); }
  }
  if (limited(who)) return out(429, { error: "rate" });

  try {
    const { image } = JSON.parse(event.body || "{}");
    if (typeof image !== "string" || image.length < 100 || image.length > 5e6) return out(400, { error: "image" });
    let r, j;
    for (const model of [MODEL, "claude-sonnet-4-6"]) {
      r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model, max_tokens: 1000, messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
          { type: "text", text: PROMPT }] }] })
      });
      j = await r.json();
      if (r.ok || r.status !== 404) break; // جرّب النموذج التالي فقط إذا لم يوجد النموذج
    }
    if (!r.ok) return out(502, { error: "upstream", status: r.status, detail: String((j.error && j.error.message) || "").slice(0, 200) });
    const t = (j.content || []).map(x => x.text || "").join("");
    const m = t.match(/\{[\s\S]*\}/);
    return out(200, JSON.parse(m ? m[0] : '{"items":[]}'));
  } catch (e) { return out(500, { error: "fail", detail: String(e && e.message || e).slice(0, 200) }); }
};
