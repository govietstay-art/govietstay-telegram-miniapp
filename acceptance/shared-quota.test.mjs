import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import pg from 'pg';
const socket=process.env.GVS_TEST_SOCKET;
if(!socket||!/^\/tmp\/[A-Za-z0-9._-]+\/socket$/.test(socket)||!existsSync(socket+'/.s.PGSQL.5432'))throw Error('Disposable local Unix socket required');
const pool=new pg.Pool({host:socket,database:'gvs_wa_acceptance',user:'postgres',max:12,connectionTimeoutMillis:3000});
const digest=x=>createHash('sha256').update('wa:synthetic:'+x).digest('hex');
async function call(channel,id,role='gvs_quota_broker'){
 const c=await pool.connect();
 try{await c.query('BEGIN');await c.query('SET LOCAL ROLE '+role);
 const sql=channel==='tg'?'SELECT public.gvs_ai_reserve_quota($1::bigint) AS ok':'SELECT public.gvs_ai_reserve_wa_quota($1::text) AS ok';
 const r=await c.query(sql,[id]);await c.query('COMMIT');return r.rows[0].ok;
 }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}
async function reset(d=0,m=0){await pool.query('TRUNCATE gvs_ai_private.paid_updates,gvs_ai_private.wa_paid_updates');await pool.query("UPDATE gvs_ai_private.quota_state SET day_calls=$1,month_calls=$2,day_utc=(now() at time zone 'UTC')::date,month_utc=date_trunc('month',now() at time zone 'UTC')::date",[d,m])}
async function count(){return (await pool.query('SELECT day_calls,month_calls FROM gvs_ai_private.quota_state')).rows[0]}
test('shared quota against real PostgreSQL; no model requests',async t=>{
 t.after(()=>pool.end());
 assert.equal((await pool.query('SELECT current_database() AS db')).rows[0].db,'gvs_wa_acceptance');
 await t.test('invalid inputs and unauthenticated roles fail closed',async()=>{
 await reset();assert.equal(await call('tg',-1),false);assert.equal(await call('wa','wrong'),false);assert.equal(await call('wa',null),false);
 await assert.rejects(call('wa',digest('blocked'),'anon'),{code:'42501'});
 await assert.rejects(call('tg',1,'authenticated'),{code:'42501'});assert.deepEqual(await count(),{day_calls:0,month_calls:0});
 });
 await t.test('separate namespaces and repeated events consume one each',async()=>{
 await reset();assert.equal(await call('tg',1),true);assert.equal(await call('wa',digest(1)),true);
 const dup=await Promise.all(Array.from({length:8},()=>call('wa',digest(1))));assert.ok(dup.every(x=>!x));assert.equal(await call('tg',1),false);
 assert.deepEqual(await count(),{day_calls:2,month_calls:2});
 });
 await t.test('both channels compete for single daily cap',async()=>{
 await reset(28,100);const attempts=await Promise.all(Array.from({length:12},(_,i)=>call(i%2?'wa':'tg',i%2?digest(i):i)));
 assert.equal(attempts.filter(Boolean).length,2);assert.deepEqual(await count(),{day_calls:30,month_calls:102});
 });
 await t.test('both channels compete for single monthly cap',async()=>{
 await reset(0,299);const attempts=await Promise.all([call('tg',10),call('wa',digest(10))]);assert.equal(attempts.filter(Boolean).length,1);assert.deepEqual(await count(),{day_calls:1,month_calls:300});
 });
 await t.test('day rollover preserves monthly spend',async()=>{
 await reset(30,150);await pool.query("UPDATE gvs_ai_private.quota_state SET day_utc=day_utc-1");assert.equal(await call('wa',digest(11)),true);assert.deepEqual(await count(),{day_calls:1,month_calls:151});
 });
 await t.test('future clock state fails closed',async()=>{
 await reset(3,3);await pool.query("UPDATE gvs_ai_private.quota_state SET day_utc=day_utc+1");assert.equal(await call('tg',99),false);assert.equal(await call('wa',digest(99)),false);assert.deepEqual(await count(),{day_calls:3,month_calls:3});
 });
 await t.test('month rollover resets both counters',async()=>{
 await reset(30,300);await pool.query("UPDATE gvs_ai_private.quota_state SET day_utc=day_utc-1,month_utc=(month_utc-interval '1 month')::date");assert.equal(await call('tg',8),true);assert.deepEqual(await count(),{day_calls:1,month_calls:1});
 });
 await reset();
});
