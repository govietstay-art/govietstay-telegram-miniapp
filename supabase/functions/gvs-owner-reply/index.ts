// Owner reply brain broker: Vercel OIDC (production only) -> gvs_owner_reply RPC.
// No OpenAI calls here. Callers are the GoVietStay Telegram webhook (owner mode) and, later, the WhatsApp adapter.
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
const OPS=new Set(["context","save_draft","set_msg","sent_as_is","final_by_msg","promote"]);
const reply=(status:number,body:object)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function verify(token:string){
 if(token.length<50||token.length>10000)return false;
 try{
  const untrusted=decodeJwt(token);
  const issuer=untrusted.iss||"";
  // Owner data: production deployments only.
  if(untrusted.environment!=="production"||!keys.has(issuer))return false;
  const {payload}=await jwtVerify(token,keys.get(issuer)!,{
   issuer,audience:"https://vercel.com/"+team,
   subject:"owner:"+team+":project:"+project+":environment:production",
   algorithms:["RS256","ES256"],requiredClaims:["exp","iat","nbf"],
   maxTokenAge:"65 minutes",clockTolerance:10
  });
  return payload.owner===team&&payload.owner_id===teamId&&payload.project===project&&payload.environment==="production"&&typeof payload.project_id==="string"&&payload.project_id.startsWith("prj_");
 }catch{return false;}
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply(405,{ok:false});
 const match=req.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_.-]+)$/);
 if(!match||!await verify(match[1]))return reply(401,{ok:false});
 try{
  const reader=req.body?.getReader();if(!reader)return reply(400,{ok:false});
  let total=0;const decoder=new TextDecoder();let raw="";
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>32768){await reader.cancel();return reply(413,{ok:false});}raw+=decoder.decode(value,{stream:true});}
  raw+=decoder.decode();
  const body=JSON.parse(raw);
  if(!body||typeof body!=="object"||!OPS.has(body.op))return reply(400,{ok:false});
  const secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default;
  const legacy=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const key=secret||legacy;
  const base=Deno.env.get("SUPABASE_URL");
  if(!base||!key)return reply(503,{ok:false});
  const headers:Record<string,string>={apikey:key,"Content-Type":"application/json"};
  if(!secret)headers.Authorization="Bearer "+key;
  const upstream=await fetch(base+"/rest/v1/rpc/gvs_owner_reply",{
   method:"POST",headers,redirect:"error",body:JSON.stringify({p:body}),signal:AbortSignal.timeout(6000)
  });
  if(!upstream.ok)return reply(503,{ok:false});
  const result=await upstream.json();
  return reply(200,result&&typeof result==="object"?result:{ok:false});
 }catch{return reply(503,{ok:false});}
});
