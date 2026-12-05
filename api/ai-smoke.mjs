import { timingSafeEqual } from 'node:crypto';

// Fixed synthetic connectivity test only. No booking, customer data, web tools or chat input.
function equal(a,b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x=Buffer.from(a), y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const secret=process.env.GVS_PILOT_SECRET;
  const correctPreview=process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'feature/openai-pilot-20261205';
  const configured=Boolean(secret && secret.length>=32 && process.env.OPENAI_API_KEY);
  // Read-only preflight, deliberately no values, lengths, suffixes, or OpenAI requests.
  if (req.method === 'GET') return res.status(200).json({
    diagnostic_revision:4,
    preview_ok:correctPreview,
    configuration_ready:correctPreview && configured,
    paid_request:false
  });
  if (req.method !== 'POST') return res.status(405).json({error:'method not allowed'});
  if (!correctPreview || !configured || !equal(req.headers?.authorization,'Bearer '+secret)) {
    return res.status(403).json({error:'pilot unavailable',diagnostic_revision:4});
  }
  if (req.query?.check === 'auth') return res.status(200).json({ok:true,diagnostic_revision:4,paid_request:false});
  const key=process.env.OPENAI_API_KEY;
  if (!key) return res.status(503).json({error:'API key missing'});
  try {
    const upstream=await fetch('https://api.openai.com/v1/responses',{
      method:'POST',
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model:'gpt-6-luna',store:false,reasoning:{effort:'low'},max_output_tokens:400,input:'Reply in Russian with a short greeting and say you can help plan a trip to Vietnam. Do not give prices or current facts.'}),
      signal:AbortSignal.timeout(20000)
    });
    if(!upstream.ok) {
      // Only expose machine-readable diagnostic values after pilot authentication.
      // Never return upstream messages, headers containing credentials, or raw bodies.
      const body=await upstream.json().catch(()=>null);
      const safe=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v)?v:null;
      return res.status(502).json({
        error:'OpenAI request failed',
        upstream_status:upstream.status,
        openai_error_code:safe(body?.error?.code),
        openai_error_type:safe(body?.error?.type),
        request_id:safe(upstream.headers.get('x-request-id')),
        diagnostic_revision:4,
        key_suffix:key.slice(-4),
        deployment:process.env.VERCEL_URL || null
      });
    }
    const data=await upstream.json();
    const answer=(data.output||[]).filter(x=>x.type==='message').flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n').trim();
    if(data.status!=='completed'||!answer) return res.status(502).json({error:'Incomplete model response'});
    const u=data.usage||{};
    return res.status(200).json({ok:true,model:data.model,answer,usage:{input_tokens:u.input_tokens,output_tokens:u.output_tokens},estimated_text_usd:Number.isFinite(u.input_tokens)&&Number.isFinite(u.output_tokens)?(u.input_tokens*.10+u.output_tokens*.50)/1e6:null});
  }catch{return res.status(502).json({error:'Connection failed or timed out'});}
}
