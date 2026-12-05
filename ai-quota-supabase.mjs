// Sole production quota backend: isolated GoVietStay database via Vercel workload identity.
// No Supabase admin key is present in Vercel or in this module.
const endpoint="https://vscffgnxaexestnayvae.supabase.co/functions/v1/gvs-ai-quota";
function identityPresent(token){return typeof token==="string"&&token.length>=50&&token.length<=10000&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);}
async function callQuota(token,body,fetcher=fetch){
 if(!identityPresent(token))return null;
 try{
  const r=await fetcher(endpoint,{method:"POST",redirect:"error",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),signal:typeof AbortSignal!=="undefined"?AbortSignal.timeout(4500):undefined});
  if(!r.ok)return null;
  return await r.json();
 }catch{return null;}
}
export async function reserveSupabaseQuota(token,updateId,fetcher=fetch){
 if(!Number.isSafeInteger(updateId)||updateId<0)return false;
 const r=await callQuota(token,{op:"reserve",update_id:updateId},fetcher);
 return r?.ok===true&&r.reserved===true;
}
export async function probeSupabaseQuota(token,fetcher=fetch){
 const r=await callQuota(token,{op:"check"},fetcher);
 return r?.ok===true&&r.quota_ready===true&&r.paid_request===false;
}
export {identityPresent};
