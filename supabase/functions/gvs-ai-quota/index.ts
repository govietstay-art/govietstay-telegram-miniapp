// Restricted service-to-service quota broker. No OpenAI calls, no customer data.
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
  // Unverified claims are used only to select from fixed, trusted issuers.
  const untrusted=decodeJwt(token);
  const issuer=untrusted.iss||"";
  const env=untrusted.environment;
  if((env!=="preview"&&env!=="production")||!keys.has(issuer))return false;
  const {payload}=await jwtVerify(token,keys.get(issuer)!,{
   issuer,audience:"https://vercel.com/"+team,
   subject:"owner:"+team+":project:"+project+":environment:"+env,
   algorithms:["RS256","ES256"],requiredClaims:["exp","iat","nbf"],
   maxTokenAge:"65 minutes",clockTolerance:10
  });
  return payload.owner===team&&payload.owner_id===teamId&&payload.project===project&&payload.environment===env&&typeof payload.project_id==="string"&&payload.project_id.startsWith("prj_");
 }catch{return false;}
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply(405,{ok:false});
 const match=req.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_.-]+)$/);
 if(!match||!await verify(match[1]))return reply(401,{ok:false});
 try{
  // Bound request size even for authenticated callers.
  const reader=req.body?.getReader();if(!reader)return reply(400,{ok:false});
  let total=0;const decoder=new TextDecoder();let raw="";
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>256){await reader.cancel();return reply(413,{ok:false});}raw+=decoder.decode(value,{stream:true});}
  raw+=decoder.decode();
  const body=JSON.parse(raw);
  const probe=body?.op==="check"&&Object.keys(body).length===1;
  const reserve=body?.op==="reserve"&&Object.keys(body).length===2&&Number.isSafeInteger(body.update_id)&&body.update_id>=0;
  if(!probe&&!reserve)return reply(400,{ok:false});
  const secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default;
  const legacy=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const key=secret||legacy;
  const base=Deno.env.get("SUPABASE_URL");
  if(!base||!key)return reply(503,{ok:false});
  const headers:Record<string,string>={apikey:key,"Content-Type":"application/json"};
  if(!secret)headers.Authorization="Bearer "+key;
  const upstream=await fetch(base+"/rest/v1/rpc/gvs_ai_reserve_quota",{
   method:"POST",headers,redirect:"error",body:JSON.stringify({p_update_id:probe?null:body.update_id}),signal:AbortSignal.timeout(3000)
  });
  if(!upstream.ok)return reply(503,{ok:false});
  const result=await upstream.json();
  if(probe)return result===false?reply(200,{ok:true,quota_ready:true,paid_request:false}):reply(503,{ok:false});
  return typeof result==="boolean"?reply(200,{ok:true,reserved:result}):reply(503,{ok:false});
 }catch{return reply(503,{ok:false});}
});
