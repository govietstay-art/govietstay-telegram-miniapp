import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import pg from 'pg';
import {PostgresStore,initial} from '../store.mjs';
import {worker,peerKey,inNight} from '../integration/wa-e2e-fixture.mjs';
const socket=process.env.GVS_TEST_SOCKET;
if(!socket||!/^\/tmp\/[A-Za-z0-9._-]+\/socket$/.test(socket)||!existsSync(socket+'/.s.PGSQL.5432'))throw Error('Disposable local socket required');
const pool=new pg.Pool({host:socket,database:'gvs_wa_acceptance',user:'gvs_wa_worker',max:12,connectionTimeoutMillis:3000});
const admin=new pg.Pool({host:socket,database:'gvs_wa_acceptance',user:'postgres',max:12,connectionTimeoutMillis:3000});
const store=new PostgresStore(pool),secret='fixture-only:'+ 'a'.repeat(32),peer=peerKey('synthetic:guest');
let clock,calls,deliveries;
const signed=(id,text='Где супермаркет в Дананге?',patch={})=>{
 const event={id:'synthetic:'+id,from:'synthetic:guest',timestamp:String(Math.floor(clock/1000)),type:'text',text:{body:text},...patch};
 const raw=Buffer.from(JSON.stringify({object:'whatsapp_business_account',entry:[{id:'fixture-waba',changes:[{field:'messages',value:{messaging_product:'whatsapp',metadata:{phone_number_id:'fixture-phone'},messages:[event]}}]}]}));
 return [raw,'sha256='+createHmac('sha256',secret).update(raw).digest('hex')];
};
async function reserve(digest){const c=await admin.connect();try{await c.query('BEGIN');await c.query('SET LOCAL ROLE gvs_quota_broker');const r=await c.query('SELECT public.gvs_ai_reserve_wa_quota($1) AS ok',[digest]);await c.query('COMMIT');return r.rows[0].ok}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
const response={ok:true,json:async()=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Это синтетический ответ.'}]}]})};
const make=(extra={})=>worker({store,reserveSynthetic:reserve,now:()=>clock,secret,nightStart:1320,nightEnd:420,simulateModel:async()=>{calls++;return response},simulateDelivery:async()=>{deliveries++},...extra});
async function reset(){calls=deliveries=0;clock=Date.parse('2026-12-07T16:00:00Z');await store.tx(s=>{Object.assign(s,initial());s.enabled=true;s.peers[peer]={consented:true,takeover:false,lang:'ru'}});await admin.query('TRUNCATE gvs_ai_private.paid_updates,gvs_ai_private.wa_paid_updates');await admin.query("UPDATE gvs_ai_private.quota_state SET day_calls=0,month_calls=0,day_utc=(now() AT TIME ZONE 'UTC')::date,month_utc=date_trunc('month',now() AT TIME ZONE 'UTC')::date")}
test('signed fixture, real DB and shared quota, simulated model and send',async t=>{
 t.after(async()=>{await store.tx(s=>Object.assign(s,initial()));await pool.end();await admin.end()});
 await t.test('Vietnam time boundaries (illustrative hours)',()=>{
 for(const [time,want] of [['2026-12-07T14:59Z',false],['2026-12-07T15:00Z',true],['2026-12-07T23:59Z',true],['2026-12-08T00:00Z',false]])assert.equal(inNight(Date.parse(time),1320,420),want);
 });
 await t.test('bad signature, stale, nonfixture denied',async()=>{await reset();const a=make(),[raw,sig]=signed('a');assert.equal((await a(Buffer.concat([raw,Buffer.from(' ')]),sig)).reason,'signature');assert.equal((await a(...signed('b','hello',{timestamp:String(Math.floor(clock/1000)-3600)}))).reason,'stale');assert.equal((await a(...signed('c','hello',{from:'real-number'}))).reason,'event');assert.equal(calls+deliveries,0)});
 await t.test('eight duplicates use one reservation and one delivery',async()=>{await reset();const a=make(),args=signed('duplicate');const r=await Promise.all(Array.from({length:8},()=>a(...args)));assert.equal(r.filter(x=>x.action==='simulated_delivered').length,1);assert.equal(calls,1);assert.equal(deliveries,1);assert.deepEqual((await admin.query('SELECT day_calls,month_calls FROM gvs_ai_private.quota_state')).rows[0],{day_calls:1,month_calls:1});assert.ok(!JSON.stringify(await store.tx(s=>structuredClone(s))).includes('супермаркет'))});
 await t.test('daytime, takeover, consent, disabled stop model and delivery',async()=>{await reset();const a=make();clock=Date.parse('2026-12-07T04:00:00Z');assert.equal((await a(...signed('day'))).reason,'policy');clock=Date.parse('2026-12-07T16:00:00Z');await store.tx(s=>s.peers[peer].takeover=true);assert.equal((await a(...signed('takeover'))).reason,'policy');await store.tx(s=>{s.peers[peer].takeover=false;s.peers[peer].consented=false});assert.equal((await a(...signed('consent'))).reason,'policy');await store.tx(s=>{s.peers[peer].consented=true;s.enabled=false});assert.equal((await a(...signed('disabled'))).reason,'policy');assert.equal(calls+deliveries,0)});
 await t.test('human takeover during model blocks delivery',async()=>{await reset();const a=make({simulateModel:async()=>{calls++;await store.tx(s=>s.peers[peer].takeover=true);return response}});assert.equal((await a(...signed('race'))).reason,'policy_changed');assert.equal(calls,1);assert.equal(deliveries,0)});
 await t.test('shared cap blocks paid answer, social remains free',async()=>{await reset();await admin.query('UPDATE gvs_ai_private.quota_state SET day_calls=30,month_calls=30');const a=make();assert.equal((await a(...signed('cap'))).reason,'budget');assert.equal(calls,0);assert.equal(deliveries,0);assert.equal((await a(...signed('thanks','Спасибо!'))).action,'simulated_delivered');assert.equal(calls,0);assert.equal(deliveries,1)});
 await t.test('uncertain delivery never retries',async()=>{await reset();const a=make({simulateDelivery:async()=>{deliveries++;throw Error('unknown outcome')}});const args=signed('uncertain');assert.equal((await a(...args)).reason,'uncertain_no_retry');assert.equal((await a(...args)).reason,'duplicate');assert.equal(calls,1);assert.equal(deliveries,1)});
});
