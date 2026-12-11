// Telegram Bot / Mini App lead capture (ops-hub #12). Writes to the canonical leads table through
// RPC gvs_bot_capture_lead_v1. Caller: the govietstay-telegram-miniapp Vercel project (production),
// authenticated by Vercel OIDC, same verification as gvs-guest-ai-session. No raw chat or PII.
import {createRemoteJWKSet, decodeJwt, jwtVerify} from "npm:jose@6.2.19";
const team="david-tran-s-projects";
const teamId="team_ZqYU4GHyzLa5ANx6JtkC18bz";
const project="govietstay-telegram-miniapp";
const teamIssuer="https://oidc.vercel.com/"+team;
const globalIssuer="https://oidc.vercel.com";
const keys=new Map([
 [teamIssuer,createRemoteJWKSet(new URL(teamIssuer+"/.well-known/jwks"))],
 [globalIssuer,createRemoteJWKSet(new URL(globalIssuer+"/.well-known/jwks"))]
]);
const reply=(status:number,body:object)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function verify(token:string){
 if(token.length<50||token.length>10000)return false;
 try{
  const untrusted=decodeJwt(token);
  const issuer=untrusted.iss||"";
  const env=untrusted.environment;
  if(env!=="production"||!keys.has(issuer))return false;
  const {payload}=await jwtVerify(token,keys.get(issuer)!,{
   issuer,audience:"https://vercel.com/"+team,
   subject:"owner:"+team+":project:"+project+":environment:"+env,
   algorithms:["RS256","ES256"],requiredClaims:["exp","iat","nbf"],
   maxTokenAge:"65 minutes",clockTolerance:10
  });
  return payload.owner===team&&payload.owner_id===teamId&&payload.project===project&&payload.environment===env&&typeof payload.project_id==="string"&&payload.project_id.startsWith("prj_");
 }catch{return false;}
}
const ALLOWED=["actor","channel","service","travel_date","guests","lang","source"];
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply(405,{ok:false});
 const match=req.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_.-]+)$/);
 if(!match||!await verify(match[1]))return reply(401,{ok:false});
 try{
  const raw=await req.text();
  if(raw.length>2048)return reply(413,{ok:false});
  const b=JSON.parse(raw);
  if(!b||typeof b!=="object"||Array.isArray(b)||Object.keys(b).some(k=>!ALLOWED.includes(k)))return reply(400,{ok:false});
  if(!Number.isSafeInteger(b.actor)||b.actor<=0||!["telegram_bot","telegram_miniapp","touch"].includes(b.channel))return reply(400,{ok:false});
  const payload={
   service:typeof b.service==="string"&&/^[a-z0-9_-]{1,40}$/.test(b.service)?b.service:null,
   travel_date:typeof b.travel_date==="string"&&/^[0-9A-Za-z./ -]{1,20}$/.test(b.travel_date)?b.travel_date:null,
   guests:Number.isSafeInteger(b.guests)&&b.guests>0&&b.guests<100?String(b.guests):null,
   lang:["ru","en","vi"].includes(b.lang)?b.lang:null,
   source:b.source==="google_maps"?"google_maps":null
  };
  const secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default;
  const key=secret||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const base=Deno.env.get("SUPABASE_URL");
  if(!base||!key)return reply(503,{ok:false});
  const headers:Record<string,string>={apikey:key,"Content-Type":"application/json"};
  if(!secret)headers.Authorization="Bearer "+key;
  // "touch": guest opened the bot from Google Maps; stores only hashed id + source, never a lead.
  const touch=b.channel==="touch";
  if(touch&&payload.source!=="google_maps")return reply(400,{ok:false});
  const upstream=await fetch(base+"/rest/v1/rpc/"+(touch?"gvs_bot_note_source_v1":"gvs_bot_capture_lead_v1"),{
   method:"POST",headers,redirect:"error",body:JSON.stringify(touch?{p_actor:b.actor,p_source:"google_maps"}:{p_actor:b.actor,p_channel:b.channel,p_payload:payload}),signal:AbortSignal.timeout(3000)
  });
  if(!upstream.ok)return reply(503,{ok:false});
  const result=await upstream.json();
  if(result?.ok!==true)return reply(400,{ok:false});
  return reply(200,{ok:true,deduped:result.deduped===true});
 }catch{return reply(503,{ok:false});}
});
