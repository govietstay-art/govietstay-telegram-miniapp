import { timingSafeEqual } from 'node:crypto';
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'wa-sandbox-preflight-20261206') return res.status(503).json({error:'preview_only'});
  if (req.method !== 'GET') return res.status(405).json({error:'no_message_ingestion'});
  const q = req.query || {};
  if (!['hub.mode','hub.verify_token','hub.challenge'].some(k => Object.prototype.hasOwnProperty.call(q,k))) return res.status(200).json({ok:true,mode:'preview_preflight',adapter:'0.5',diagnostic_revision:2,webhook_verify_configured: Boolean(process.env.GVS_WA_VERIFY_TOKEN?.length >= 32),message_ingestion:false,whatsapp_send:false,openai_calls:false,database_writes:false});
  const token = process.env.GVS_WA_VERIFY_TOKEN;
  const given = q['hub.verify_token'];
  const challenge = q['hub.challenge'];
  if (!token || token.length < 32) return res.status(503).json({error:'verify_not_configured'});
  if (q['hub.mode'] !== 'subscribe' || typeof given !== 'string' || typeof challenge !== 'string' || !/^\d{1,32}$/.test(challenge)) return res.status(403).json({error:'forbidden'});
  const a=Buffer.from(token), b=Buffer.from(given);
  if (a.length !== b.length || !timingSafeEqual(a,b)) return res.status(403).json({error:'forbidden'});
  return res.status(200).send(challenge);
}
