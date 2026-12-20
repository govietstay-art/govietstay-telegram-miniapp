// Derivative public cache; Supabase remains canonical. No network/write credential.
// Call with a raw scoped projection capture and the last validated public envelope.
// Daily task owns the optimistic Git content update/readback; never publish raw capture.
import { readFileSync,writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {exportSharedKnowledge,parseSharedKnowledgeSource} from "./export-shared-knowledge.mjs";
import {validatePublicFeed} from "../knowledge-live.mjs";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
export function buildPublicSnapshot(payload,prior,{now=Date.now(),baseline}={}){
 const p=payload?.payload??payload;
 if(!p||p.schemaVersion!=="gvs-learning-source-rehearsal-v1"||p.mode!=="read_only_rehearsal"||p.snapshotComplete!==false||p.allowEmptySnapshot!==false||
    !Array.isArray(p.researchRecords)||p.researchRecords.length!==p.candidateCount||p.candidateCount>200||
    !Array.isArray(p.lessonBundles)||p.lessonBundles.length!==0||!Array.isArray(p.revokedIds)||p.revokedIds.some(x=>!id(x))||
    p.researchRecords.some(r=>!id(r.id)||r.review_status!=="approved"||r.ru_review_needed!==false||r.record?.audience!=="public"||r.record?.contains_pii!==false||
      r.id!==r.record?.id||!r.record?.author_staff_id||!r.record?.reviewer_staff_id||r.record.author_staff_id===r.record.reviewer_staff_id))throw Error("source_contract");
 if(prior)validatePublicFeed(prior,Date.parse(prior.publishedAt));
 const before=prior?.manifest??baseline;
 if(!before?.records?.length)throw Error("baseline_required");
 const ids=new Set(p.researchRecords.map(r=>r.id));
 if(ids.size!==p.candidateCount)throw Error("duplicate_candidate");
 // Never carry previously managed rows which disappear from the allowed view.
 const missing=(prior?.managedIds??[]).filter(i=>!ids.has(i));
 const revoked=[...new Set([...p.revokedIds,...missing])];
 const x=exportSharedKnowledge({researchRecords:p.researchRecords,revokedIds:revoked,snapshotComplete:false,existingManifest:before,now});
 if(x.rejected.length)throw Error("candidate_rejected");
 const envelope={schemaVersion:"gvs-public-snapshot-v1",publishedAt:new Date(now).toISOString(),manifest:x.manifest,managedIds:[...ids].filter(i=>x.manifest.records.some(r=>r.id===i)).sort()};
 validatePublicFeed(envelope,now);
 return {envelope,receipt:{version:x.manifest.version,records:x.manifest.records.length,changed:x.changed,added:x.addedIds,removed:x.removedIds,managed:envelope.managedIds.length}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [capture,priorPath,baselinePath,out]=process.argv.slice(2);
 if(!capture||!priorPath||!baselinePath||!out)throw Error("usage: node scripts/publish-knowledge-snapshot.mjs <capture> <prior|-> <baseline.js> <out>");
 const raw=JSON.parse(readFileSync(capture,"utf8"));
 const payload=Array.isArray(raw)?(raw.length===1?raw[0]:null):raw;
 const prior=priorPath==="-"?null:JSON.parse(readFileSync(priorPath,"utf8"));
 const result=buildPublicSnapshot(payload,prior,{baseline:parseSharedKnowledgeSource(readFileSync(baselinePath,"utf8"))});
 writeFileSync(out,JSON.stringify(result.envelope,null,2)+"\n");
 console.log(JSON.stringify(result.receipt));
}
