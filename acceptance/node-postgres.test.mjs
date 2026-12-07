import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import pg from 'pg';
import { PostgresStore, initial } from '../store.mjs';
const socket=process.env.GVS_TEST_SOCKET;
if(!socket||!/^\/tmp\/[A-Za-z0-9._-]+\/socket$/.test(socket)||!existsSync(socket+'/.s.PGSQL.5432'))throw Error('Disposable local Unix socket required');
const makePool=()=>new pg.Pool({host:socket,port:5432,database:'gvs_wa_acceptance',user:'gvs_wa_worker',ssl:false,max:8,connectionTimeoutMillis:3000,application_name:'gvs_wa_ci',options:'-c statement_timeout=5000'});
test('real Node pool and exact adapter store acceptance',async t=>{
 const pool=makePool();
 t.after(()=>pool.end());
 const store=new PostgresStore(pool);
 const identity=await pool.query("SELECT current_database() AS db,current_user AS role,rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user");
 assert.deepEqual(identity.rows[0],{db:'gvs_wa_acceptance',role:'gvs_wa_worker',rolsuper:false,rolbypassrls:false});
 await t.test('initial disabled state',async()=>assert.deepEqual(await store.tx(s=>structuredClone(s)),initial()));
 await t.test('concurrent duplicate claims only once',async()=>{
  const claims=await Promise.all(Array.from({length:8},()=>store.tx(s=>{if(Object.hasOwn(s.seen,'m:synthetic'))return false;s.seen['m:synthetic']=1;s.daily.test={count:1};return true})));
  assert.equal(claims.filter(Boolean).length,1);
 });
 await t.test('parallel updates do not lose reservations',async()=>{
  await Promise.all(Array.from({length:8},()=>store.tx(s=>{s.daily.test.count++})));
  assert.equal(await store.tx(s=>s.daily.test.count),9);
 });
 await t.test('callback failure rolls back',async()=>{
  await assert.rejects(store.tx(s=>{s.enabled=true;throw Error('fixture failure')}),/fixture failure/);
  assert.equal(await store.tx(s=>s.enabled),false);
 });
 await t.test('invalid state mutation rolls back',async()=>{
  await assert.rejects(store.tx(s=>{s.peers=[]}),/Invalid state/);
  assert.deepEqual(await store.tx(s=>s.peers),{});
 });
 await t.test('second pool sees committed state',async()=>{
  const other=makePool();
  try{assert.equal(await new PostgresStore(other).tx(s=>s.daily.test.count),9)}finally{await other.end()}
 });
 await t.test('restricted role cannot delete or insert',async()=>{
  await assert.rejects(pool.query('DELETE FROM gvs_wa_sandbox.state'),{code:'42501'});
  await assert.rejects(pool.query("INSERT INTO gvs_wa_sandbox.state VALUES(2,'{}')"),{code:'42501'});
 });
 await t.test('cleanup leaves disabled state',async()=>{
  await store.tx(s=>Object.assign(s,initial()));
  assert.deepEqual(await store.tx(s=>structuredClone(s)),initial());
 });
});
