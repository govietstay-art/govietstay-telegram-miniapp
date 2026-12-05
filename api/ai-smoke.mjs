// No paid model invocation, no secrets returned. Preview readiness only.
import {identityPresent,probeSupabaseQuota} from "../ai-quota-supabase.mjs";
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(410).json({smoke_test_retired:true,paid_request:false});
 const preview=process.env.VERCEL_ENV==="preview"&&process.env.VERCEL_GIT_COMMIT_REF==="feature/openai-pilot-20261205";
 const token=req.headers?.["x-vercel-oidc-token"];
 const identity=preview&&identityPresent(token);
 // Probe only invokes the quota RPC with null, never reserves or spends.
 const quota=identity?await probeSupabaseQuota(token):false;
 return res.status(200).json({diagnostic_revision:6,smoke_test_retired:true,preview_ok:preview,quota_identity_present:identity,quota_ready:quota,paid_request:false});
}
