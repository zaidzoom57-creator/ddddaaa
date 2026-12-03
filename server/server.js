// خادم صغير لتحليل صور الوجبات. المفتاح يبقى هنا ولا يوضع في التطبيق أبدًا.
// التشغيل:  ANTHROPIC_API_KEY=sk-... ALLOWED_ORIGIN=https://your-app-domain node server.js
const http = require("http");
const KEY = process.env.ANTHROPIC_API_KEY;
const ORIGIN = process.env.ALLOWED_ORIGIN || "*";
const MODEL = "claude-sonnet-5-5";
const PROMPT = 'حلّل صورة الوجبة. حدّد كل صنف طعام وقدّر وزنه بالغرام وسعراته ومغذياته. أجب بـ JSON فقط: {"items":[{"name":"","grams":0,"kcal":0,"protein":0,"carbs":0,"fat":0}],"note":""}. إن لم تكن الصورة طعامًا فأعد items فارغة.';
const hits = new Map(); // حدّ بسيط: 30 طلب/ساعة لكل IP
function limited(ip) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  a.push(now); hits.set(ip, a); return a.length > 30;
}
http.createServer(async (req, res) => {
  const cors = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "Content-Type", "Content-Type": "application/json" };
  if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
  if (req.method !== "POST" || req.url !== "/analyze") { res.writeHead(404, cors); return res.end("{}"); }
  if (limited(req.socket.remoteAddress)) { res.writeHead(429, cors); return res.end('{"error":"rate"}'); }
  let body = ""; for await (const c of req) { body += c; if (body.length > 4e6) { res.writeHead(413, cors); return res.end("{}"); } }
  try {
    const { image } = JSON.parse(body);
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODEL, max_tokens: 1000, messages: [{ role: "user", content: [
        { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
        { type: "text", text: PROMPT }] }] })
    });
    const j = await r.json();
    const t = (j.content || []).map(x => x.text || "").join("").replace(/```json|```/g, "").trim();
    res.writeHead(200, cors); res.end(JSON.stringify(JSON.parse(t)));
  } catch (e) { res.writeHead(500, cors); res.end('{"error":"fail"}'); }
}).listen(process.env.PORT || 8787, () => console.log("up"));
