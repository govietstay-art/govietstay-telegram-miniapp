import { timingSafeEqual } from "node:crypto";

function matches(provided, expected) {
  if (typeof provided !== "string" || !expected) return false;
  const a = Buffer.from(provided), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a,b);
}

// Disabled unless explicitly configured. Never discard pending Telegram updates.
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if (req.method !== "POST") return res.status(405).json({ok:false,error:"Method not allowed"});
  const admin = process.env.TELEGRAM_SETUP_ADMIN_SECRET;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const endpoint = process.env.TELEGRAM_WEBHOOK_URL;
  if (!admin || !token || !secret || !endpoint) return res.status(503).json({ok:false,error:"Setup disabled"});
  if (!matches(req.headers?.authorization, "Bearer "+admin)) return res.status(403).json({ok:false,error:"Forbidden"});
  if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret)) return res.status(503).json({ok:false,error:"Invalid webhook configuration"});
  try {
    const url = new URL(endpoint);
    if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/api/telegram") return res.status(503).json({ok:false,error:"Invalid webhook configuration"});
    const response = await fetch("https://api.telegram.org/bot"+token+"/setWebhook",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({url:url.href,secret_token:secret,allowed_updates:["message"],drop_pending_updates:false})
    });
    const data=await response.json();
    return res.status(response.ok&&data.ok?200:502).json({ok:Boolean(response.ok&&data.ok)});
  } catch (_) {
    return res.status(502).json({ok:false,error:"Webhook setup failed"});
  }
}
