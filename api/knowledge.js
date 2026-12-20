import "../shared-knowledge.js";

export default async function handler(req,res){
 if(req.method!=="GET")return res.status(405).setHeader("Allow","GET").end();
 const {getKnowledge,toKnowledgeScript}=await import("../knowledge-live.mjs");
 const manifest=await getKnowledge();
 res.setHeader("Content-Type","application/javascript; charset=utf-8");
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("X-GVS-Knowledge-Version",manifest.version);
 return res.status(200).send(toKnowledgeScript(manifest));
}
