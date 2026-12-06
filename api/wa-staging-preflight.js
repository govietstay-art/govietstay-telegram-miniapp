import { timingSafeEqual } from 'node:crypto';
import { Readable } from 'node:stream';
import { inspectSignedPost } from '../lib/signed-ingress.mjs';

async function handlePost(req,res) {
  if (process.env.GVS_WA_SHADOW_INGRESS !== '1') return res.status(405).json({error:'no_message_ingestion'});
  // Never reconstruct JSON for signature verification. A consumed or unavailable stream fails closed.
  if (!(req instanceof Readable) || req.readableEnded || req.destroyed) return res.status(400).json({error:'raw_body_unavailable'});
  const headers = new Headers();
  for (const name of ['x-hub-signature-256','content-length']) {
    const value = req.headers?.[name];
    if (Array.isArray(value)) return res.status(400).json({error:'invalid_headers'});
    if (typeof value === 'string') headers.set(name,value);
  }
  try {
    const request = new Request('https://sandbox.invalid/webhook',{method:'POST',headers,body:Readable.toWeb(req),duplex:'half'});
    const result = await inspectSignedPost(request,process.env);
    return res.status(result.status).json(await result.json());
  } catch { return res.status(400).json({error:'raw_body_unavailable'}); }
}

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'wa-sandbox-preflight-20261206') return res.status(503).json({error:'preview_only'});
  if (req.method === 'POST') return handlePost(req,res);
  if (req.method !== 'GET') return res.status(405).json({error:'no_message_ingestion'});
  const q = req.query || {};
  if (!['hub.mode','hub.verify_token','hub.challenge'].some(k => Object.prototype.hasOwnProperty.call(q,k))) return res.status(200).json({ok:true,mode:'preview_preflight',adapter:'0.5',diagnostic_revision:3,signed_shadow_enabled:process.env.GVS_WA_SHADOW_INGRESS==='1',app_secret_configured:/^[a-f0-9]{32}$/i.test(process.env.GVS_WA_APP_SECRET||'')&&process.env.GVS_WA_APP_SECRET!==process.env.GVS_WA_VERIFY_TOKEN,webhook_verify_configured: Boolean(process.env.GVS_WA_VERIFY_TOKEN?.length >= 32),message_ingestion:false,whatsapp_send:false,openai_calls:false,database_writes:false});
  const token = process.env.GVS_WA_VERIFY_TOKEN;
  const given = q['hub.verify_token'];
  const challenge = q['hub.challenge'];
  if (!token || token.length < 32) return res.status(503).json({error:'verify_not_configured'});
  if (q['hub.mode'] !== 'subscribe' || typeof given !== 'string' || typeof challenge !== 'string' || !/^\d{1,32}$/.test(challenge)) return res.status(403).json({error:'forbidden'});
  const a=Buffer.from(token), b=Buffer.from(given);
  if (a.length !== b.length || !timingSafeEqual(a,b)) return res.status(403).json({error:'forbidden'});
  return res.status(200).send(challenge);
}
