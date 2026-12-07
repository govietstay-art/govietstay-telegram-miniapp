// Offline WhatsApp candidate. Only a synthetic, consented worker may call this.
import {createHash} from 'node:crypto';
import '../ai-first-core.js';
import '../ai-first-retrieval.js';
import '../shared-knowledge.js';
export const upstream=Object.freeze({commit:'c65c47da35e8af8a36bcb9ac04cc893829afae94',version:'20261207-v4'});
const core=globalThis.GVS_AI_FIRST,retrieval=globalThis.GVS_AI_RETRIEVAL;
if(core.VERSION!==upstream.version)throw Error('Core version mismatch');
const handoff=reason=>({action:'handoff',reason});
const noCommitments=/(?:\b(?:I am David|I am Thang|booking confirmed|payment received|refund approved)\b|бронирование подтверждено|оплата получена|đã xác nhận đặt phòng|đã nhận thanh toán)/iu;
// All facts come from trusted worker state, never caller-supplied raw webhook fields.
// No provider credentials, no network fetch, no real send and no production database.
export function createWAFirstShadow({reserveSynthetic,simulateModel,now=Date.now}={}){
 if(typeof reserveSynthetic!=='function'||typeof simulateModel!=='function')throw Error('Synthetic dependencies required');
 return async function answer(req){
  if(req?.channel!=='whatsapp'||req.synthetic!==true||req.verified!==true||req.consented!==true||req.night!==true||req.humanTakeover!==false)return handoff('gate');
  if(typeof req.eventId!=='string'||!/^synthetic:[A-Za-z0-9_-]{1,120}$/.test(req.eventId)||!['ru','en','vi'].includes(req.lang)||typeof req.text!=='string'||!req.text.trim()||req.text.length>800)return handoff('invalid');
  const text=req.text.trim(),lang=req.lang;
  // Booking, direct prices and sensitive questions are for the human team on WhatsApp.
  const route=core.route(text,null);
  if(route!=='ai')return handoff(route);
  const evidence=retrieval.retrieve({question:text,lang,records:globalThis.GVS_SHARED_KNOWLEDGE.records,trip:req.trip,now:now()});
  const digest=createHash('sha256').update('wa:'+req.eventId).digest('hex');
  let modelCalls=0;
  const result=await core.respond({text,lang,context:req.context,evidence,trip:req.trip,env:{OPENAI_API_KEY:'synthetic-only'},reserve:async()=>await reserveSynthetic(digest)===true,fetcher:async(url,init)=>{
   if(++modelCalls!==1||url!=='https://api.openai.com/v1/responses'||init.method!=='POST')throw Error('Unexpected model request');
   const body=JSON.parse(init.body);
   if(body.instructions!==core.RULES||body.store!==false||body.max_output_tokens!==320)throw Error('Shared contract mismatch');
   // Never forward Authorization or request headers to the simulator.
   return simulateModel(body);
  }});
  if(!result.ok||noCommitments.test(result.text||''))return handoff(result.ok?'unsafe_output':result.reason);
  return {action:'reply',text:result.text,reason:result.reason||'synthetic_model',version:core.VERSION,paid:false};
 };
}
