import test from 'node:test';import assert from 'node:assert/strict';import handler from '../api/wa-ai-v4-smoke.js';
const branch='wa-sandbox-preflight-20261206';
async function run(env,ref,method='GET'){process.env.VERCEL_ENV=env;process.env.VERCEL_GIT_COMMIT_REF=ref;const res={setHeader(){},status(s){this.code=s;return this},json(b){this.body=b;return this}};await handler({method,query:{text:'ignored'}},res);return res;}
test('fixed synthetic smoke contract',async()=>{const r=await run('preview',branch);assert.equal(r.code,200);assert.equal(r.body.core_version,'20261207-v4');assert.equal(r.body.knowledge_match,true);assert.equal(r.body.simulated_model_calls,1);assert.equal(r.body.simulated_reservations,1);assert.equal(r.body.free_social,true);assert.equal(r.body.daytime_blocked,true);assert.equal(r.body.booking_handoff,true);for(const k of ['whatsapp_send','openai_calls','database_writes'])assert.equal(r.body[k],false);});
test('production and wrong branch refused',async()=>{assert.equal((await run('production',branch)).code,503);assert.equal((await run('preview','main')).code,503);});
test('POST refused',async()=>assert.equal((await run('preview',branch,'POST')).code,405));
