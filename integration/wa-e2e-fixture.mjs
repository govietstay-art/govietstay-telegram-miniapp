// CI-only: signed synthetic events, real disposable DB, simulated provider and delivery.
import {createHmac,createHash,timingSafeEqual} from 'node:crypto';
import {createWAFirstShadow} from './wa-ai-first-shadow.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
export const peerKey=s=>hash('wa-peer:'+s);
const deny=reason=>({action:'handoff',reason});
export function inNight(t,start,end){
 if(!Number.isFinite(t)||![start,end].every(x=>Number.isInteger(x)&&x>=0&&x<1440)||start===end)return false;
 const d=new Date(t+7*3600000),m=d.getUTCHours()*60+d.getUTCMinutes();
 return start>end?m>=start||m<end:m>=start&&m<end;
}
export function worker({store,reserveSynthetic,simulateModel,simulateDelivery,now,secret,nightStart,nightEnd}){
 if(!secret?.startsWith('fixture-only:')||secret.length<32||typeof now!=='function'||typeof simulateDelivery!=='function')throw Error('CI only');
 const answer=createWAFirstShadow({reserveSynthetic,simulateModel,now});
 return async(raw,sig)=>{
  if(!Buffer.isBuffer(raw)||raw.length>16384||typeof sig!=='string'||!/^sha256=[a-f0-9]{64}$/.test(sig)||!timingSafeEqual(createHmac('sha256',secret).update(raw).digest(),Buffer.from(sig.slice(7),'hex')))return deny('signature');
  let e;
  try{const p=JSON.parse(raw),entry=p.entry[0],c=entry.changes[0],v=c.value;
   if(p.object!=='whatsapp_business_account'||p.entry.length!==1||entry.id!=='fixture-waba'||entry.changes.length!==1||c.field!=='messages'||v.messaging_product!=='whatsapp'||v.metadata.phone_number_id!=='fixture-phone'||v.messages.length!==1)return deny('account');
   e=v.messages[0];
  }catch{return deny('format')}
  if(![e.id,e.from].every(x=>typeof x==='string'&&/^synthetic:[A-Za-z0-9_-]{1,100}$/.test(x))||e.type!=='text'||typeof e.text?.body!=='string'||e.text.body.length>800||!e.text.body.trim()||!/^\d{10}$/.test(e.timestamp))return deny('event');
  const age=now()-Number(e.timestamp)*1000;
  if(age< -60000||age>300000)return deny('stale');
  const peer=peerKey(e.from),key=hash('wa-event:'+e.id);
  const allowed=s=>s.enabled&&s.peers[peer]?.consented===true&&s.peers[peer].takeover===false&&inNight(now(),nightStart,nightEnd);
  let p;
  try{p=await store.tx(s=>{
   if(Object.hasOwn(s.seen,key))return {reason:'duplicate'};
   s.seen[key]={status:allowed(s)?'claimed':'handoff',at:now()};
   return allowed(s)?{lang:s.peers[peer].lang,trip:s.peers[peer].trip,context:s.peers[peer].context}:{reason:'policy'};
  })}catch{return deny('storage')}
  if(p.reason)return deny(p.reason);
  const status=async v=>store.tx(s=>{s.seen[key].status=v});
  try{
   const r=await answer({channel:'whatsapp',synthetic:true,verified:true,consented:true,night:true,humanTakeover:false,eventId:e.id,lang:p.lang,trip:p.trip,context:p.context,text:e.text.body});
   if(r.action!=='reply'){await status('handoff');return r}
   const send=await store.tx(s=>{const ok=allowed(s);s.seen[key].status=ok?'delivery_attempted':'handoff';return ok});
   if(!send)return deny('policy_changed');
   await simulateDelivery({peer,eventKey:key,text:r.text});
   await status('simulated_delivered');return {action:'simulated_delivered',reason:r.reason};
  }catch{try{await status('uncertain_no_retry')}catch{}return deny('uncertain_no_retry')}
 }
}
