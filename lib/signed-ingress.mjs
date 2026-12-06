import {createHmac,timingSafeEqual} from 'node:crypto';
// Preview-only inspection: no storage, outbound calls, or message processing.
export const MAX_BODY=262144;
const WABA='1140996528436581', PHONE='1473781245814642';
const response=(status,error)=>Response.json(error?{error}:{ok:true},{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
export async function inspectSignedPost(request,env={}){
 if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='wa-sandbox-preflight-20261206'||env.GVS_WA_SHADOW_INGRESS!=='1')return response(503,'disabled');
 if(request.method!=='POST')return response(405,'method');
 const secret=env.GVS_WA_APP_SECRET;
 if(typeof secret!=='string'||!/^[a-f0-9]{32}$/i.test(secret)||secret===env.GVS_WA_VERIFY_TOKEN)return response(503,'secret_not_ready');
 const sig=request.headers.get('x-hub-signature-256');
 if(!sig||!/^sha256=[a-f0-9]{64}$/i.test(sig))return response(403,'forbidden');
 const len=request.headers.get('content-length');
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>MAX_BODY))return response(413,'size');
 if(!request.body)return response(400,'payload');
 const reader=request.body.getReader();let chunks=[],n=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>MAX_BODY){await reader.cancel();return response(413,'size');}chunks.push(Buffer.from(value));}}
 catch{return response(400,'payload');}finally{reader.releaseLock();}
 const raw=Buffer.concat(chunks,n), mac=createHmac('sha256',secret).update(raw).digest();
 if(!timingSafeEqual(mac,Buffer.from(sig.slice(7),'hex')))return response(403,'forbidden');
 let payload;try{payload=JSON.parse(raw.toString('utf8'));}catch{return response(400,'payload');}
 if(payload?.object!=='whatsapp_business_account'||!Array.isArray(payload.entry))return response(400,'payload');
 // Do not persist or echo any customer data. Ignore all other accounts/fields.
 for(const e of payload.entry){if(e?.id!==WABA||!Array.isArray(e.changes))continue;for(const c of e.changes){if(c?.field!=='messages'||c.value?.metadata?.phone_number_id!==PHONE)continue;/* signed sandbox notification recognized; deliberately discard */}}
 return response(200);
}
