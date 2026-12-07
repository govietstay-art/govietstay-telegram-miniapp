import {createWAFirstShadow,upstream} from '../integration/wa-ai-first-shadow.mjs';
// Public Preview has a fixed synthetic fixture only. Never read request input, secrets, or contact data.
// No external I/O. Existing Meta webhook remains independent and discards signed notifications.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='wa-sandbox-preflight-20261206')return res.status(503).json({error:'preview_only'});
 if(req.method!=='GET')return res.status(405).json({error:'method'});
 try{
  let reservations=0,modelCalls=0,matched=false;
  const answer=createWAFirstShadow({now:()=>Date.parse('2026-12-07T04:00:00Z'),reserveSynthetic:async()=>{reservations++;return true},simulateModel:async body=>{
   modelCalls++;
   const input=JSON.parse(body.input);
   matched=input.language==='ru'&&input.question==='Где супермаркет в Дананге?'&&input.verified_evidence?.some(x=>x.id==='P2-S3-010');
   return {ok:true,json:async()=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Это синтетический тест.'}]}]})};
  }});
  const base={channel:'whatsapp',synthetic:true,verified:true,consented:true,night:true,humanTakeover:false,eventId:'synthetic:preview-smoke',lang:'ru'};
  const reply=await answer({...base,text:'Где супермаркет в Дананге?'});
  const social=await answer({...base,text:'Спасибо!'});
  const day=await answer({...base,night:false,text:'Где супермаркет в Дананге?'});
  const booking=await answer({...base,lang:'en',text:'I want to book Ba Na Hills'});
  const pass=reply.action==='reply'&&matched&&social.reason==='free_social'&&day.action==='handoff'&&booking.action==='handoff'&&reservations===1&&modelCalls===1;
  return res.status(pass?200:503).json({ok:pass,mode:'fixed_synthetic_smoke',upstream:upstream.commit,core_version:upstream.version,knowledge_match:matched,free_social:social.reason==='free_social',daytime_blocked:day.action==='handoff',booking_handoff:booking.action==='handoff',simulated_model_calls:modelCalls,simulated_reservations:reservations,whatsapp_send:false,openai_calls:false,database_writes:false});
 }catch{return res.status(503).json({ok:false,error:'smoke_failed'});}
}
