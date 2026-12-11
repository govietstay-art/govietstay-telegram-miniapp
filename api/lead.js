// Mini App lead capture (ops-hub #12). Called only when a guest taps a "request / ask the team"
// WhatsApp action inside the Mini App. Telegram initData is verified with the bot token (HMAC),
// so the Telegram user id cannot be forged; only allowlisted fields go to Edge Function
// gvs-bot-lead (Vercel OIDC), which de-duplicates per guest for 30 days. No chat text or PII.
import crypto from "node:crypto";
const MAX_AGE_S = 24 * 3600;
export function verifyInitData(initData, botToken, now = Date.now()) {
  if (typeof initData !== "string" || initData.length < 20 || initData.length > 4096 || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/.test(hash)) return null;
  params.delete("hash");
  const check = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = crypto.createHmac("sha256", secret).update(check).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(hash, "hex"))) return null;
  const authDate = Number(params.get("auth_date"));
  if (!Number.isSafeInteger(authDate) || now / 1000 - authDate > MAX_AGE_S || authDate - now / 1000 > 300) return null;
  try {
    const id = JSON.parse(params.get("user") || "{}").id;
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch { return null; }
}
export function leadPayload(body, actor) {
  const service = String(body?.service || "").toLowerCase();
  return {
    actor,
    channel: "telegram_miniapp",
    service: /^[a-z0-9_-]{1,40}$/.test(service) ? service : null,
    lang: ["ru", "en", "vi"].includes(body?.lang) ? body.lang : null,
    source: body?.source === "google_maps" ? "google_maps" : null,
  };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  let body = req.body;
  try { if (typeof body === "string") body = JSON.parse(body); } catch { return res.status(400).json({ ok: false }); }
  const actor = verifyInitData(body?.initData, process.env.TELEGRAM_BOT_TOKEN);
  if (!actor) return res.status(401).json({ ok: false });
  const identity = req.headers?.["x-vercel-oidc-token"];
  if (typeof identity !== "string" || identity.length < 50) return res.status(503).json({ ok: false });
  try {
    const r = await fetch("https://vscffgnxaexestnayvae.supabase.co/functions/v1/gvs-bot-lead", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(3000),
      headers: { Authorization: "Bearer " + identity, "Content-Type": "application/json" },
      body: JSON.stringify(leadPayload(body, actor)),
    });
    return res.status(r.ok ? 200 : 503).json({ ok: r.ok });
  } catch { return res.status(503).json({ ok: false }); }
}
