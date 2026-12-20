import "../shared-knowledge.js";
import {getKnowledge,toKnowledgeScript} from "../knowledge-live.mjs";
export default async function handler(req,res){
 if(req.method!=="GET")return res.status(405).setHeader("Allow","GET").end();
 const manifest=await getKnowledge();
 res.setHeader("Content-Type","application/javascript; charset=utf-8");
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("X-GVS-Knowledge-Version",manifest.version);
 return res.status(200).send(toKnowledgeScript(manifest));
}
