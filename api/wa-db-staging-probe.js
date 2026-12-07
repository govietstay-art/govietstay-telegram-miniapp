// Fixed staging-only health request. No customer input, no paid model, no writes.
const endpoint='https://chzwudzcocljcadlayus.supabase.co/functions/v1/gvs-wa-staging-probe';
export async function probe(req,env,fetcher=fetch){
 const no=(status,error)=>({status,body:{ok:false,error}});
 if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='wa-sandbox-preflight-20261206')return no(503,'preview_only');
 if(req.method!=='GET')return no(405,'method');
 const token=req.headers?.['x-vercel-oidc-token'];
 if(typeof token!=='string'||token.length<50||token.length>10000||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return no(503,'oidc_unavailable');
 try{
  const r=await fetcher(endpoint,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000)});
  if(!r.ok)return no(503,r.status===401?'oidc_denied':'upstream_failed');
  const b=await r.json();
  if(b.ok!==true||b.oidc_verified!==true||b.database_marker!==true||b.scope!=='staging_read_only'||b.database_writes!==false||b.openai_calls!==false||b.whatsapp_send!==false)return no(503,'invalid_contract');
  return {status:200,body:{ok:true,mode:'staging_read_only',oidc_verified:true,database_marker:true,database_writes:false,openai_calls:false,whatsapp_send:false}};
 }catch{return no(503,'upstream_unavailable')}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');
 const r=await probe(req,process.env);return res.status(r.status).json(r.body);
}
