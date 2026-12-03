// Pure, deterministic retrieval. External records require human approval.
export function normalizeKnowledge(value) {
  return String(value ?? "").normalize("NFKC").toLowerCase().replace(/ё/g,"е")
    .replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ");
}
export function validateRecord(r) {
  const e=[];
  if(!r||typeof r!=="object")return ["not_object"];
  if(!/^[a-z0-9][a-z0-9-]{0,63}$/.test(r.id||""))e.push("id");
  if(typeof r.destination!=="string"||!r.destination.trim())e.push("destination");
  if(!Array.isArray(r.aliases)||!r.aliases.length||r.aliases.some(x=>typeof x!=="string"||normalizeKnowledge(x).length<3))e.push("aliases");
  if(!["en","ru"].every(l=>typeof r.answer?.[l]==="string"&&r.answer[l].trim().length>20&&r.answer[l].length<=2500))e.push("bilingual_answer");
  if(!["en","ru"].every(l=>typeof r.title?.[l]==="string"&&r.title[l].trim()))e.push("bilingual_title");
  if(!["candidate","approved_guidance","rejected"].includes(r.status))e.push("status");
  if(typeof r.source_type!=="string"||!r.source_type.trim())e.push("provenance");
  if(r.status==="approved_guidance"){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(r.reviewed_on||"")||!Number.isFinite(Date.parse(r.reviewed_on)))e.push("review_date");
    if(r.visibility!=="public_guidance")e.push("visibility");
    if(r.requires_live_confirmation!==true)e.push("confirmation_policy");
  }
  if(r.public_url&&!/^https:\/\/(?:[a-z0-9-]+\.)*govietstay\.com(?:\/[a-zA-Z0-9/_%-]*)?$/.test(r.public_url))e.push("public_url");
  return e;
}
export function validateDataset(records){
  if(!Array.isArray(records))throw Error("records_must_be_array");
  const seen=new Set();
  return records.map(r=>{const errors=validateRecord(r);if(seen.has(r?.id))errors.push("duplicate_id");seen.add(r?.id);return{id:r?.id,errors};}).filter(x=>x.errors.length);
}
export function retrieveKnowledge(records,query,{lang="en",destination=null,limit=3,today=new Date().toISOString().slice(0,10)}={}){
  const q=normalizeKnowledge(query).slice(0,1500);
  if(!q||!["en","ru","vi"].includes(lang))return [];
  const cutoff=Date.parse(today)-180*86400000,seen=new Set(),matches=[];
  for(const r of records){
    if(validateRecord(r).length||r.status!=="approved_guidance"||seen.has(r.id))continue;
    seen.add(r.id);
    if(Date.parse(r.reviewed_on)<cutoff||r.reviewed_on>today||(r.expires_on&&r.expires_on<today)||!r.answer[lang])continue;
    const found=[...new Set(r.aliases.map(normalizeKnowledge).filter(a=>(" "+q+" ").includes(" "+a+" ")))];
    if(!found.length)continue;
    const score=Math.max(...found.map(a=>a.split(" ").length*3))+Math.min(found.length,3)+(destination===r.destination?2:0);
    matches.push({id:r.id,destination:r.destination,score,answer:r.answer[lang],public_url:r.public_url||null,reviewed_on:r.reviewed_on});
  }
  return matches.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,Math.max(1,Math.min(3,limit)));
}
export function prepareCandidates(records){
  if(!Array.isArray(records))throw Error("records_must_be_array");
  return records.map(r=>({...r,status:"candidate",reviewed_on:null,visibility:"review_only"}));
}
