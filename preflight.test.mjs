import test from 'node:test';import {Readable} from 'node:stream';import {createHmac} from 'node:crypto';import assert from 'node:assert/strict';import handler from './api/wa-staging-preflight.js';
const branch='wa-sandbox-preflight-20261206';const token='x'.repeat(40);const challenge={'hub.mode':'subscribe','hub.verify_token':token,'hub.challenge':'12345'};
function run(env='preview',ref=branch,method='GET',query={},verify=undefined){process.env.VERCEL_ENV=env;process.env.VERCEL_GIT_COMMIT_REF=ref;if(verify===undefined)delete process.env.GVS_WA_VERIFY_TOKEN;else process.env.GVS_WA_VERIFY_TOKEN=verify;const r={setHeader(){},status(s){this.code=s;return this},json(b){this.body=b;return this},send(b){this.body=b;return this}};handler({method,query},r);return r;}
test('production denied',()=>assert.equal(run('production').code,503));test('wrong branch denied',()=>assert.equal(run('preview','main').code,503));test('preflight no secrets',()=>{const r=run();assert.equal(r.code,200);assert.equal(r.body.whatsapp_send,false);assert.equal(r.body.openai_calls,false);assert.equal(r.body.database_writes,false);});test('post blocked',()=>assert.equal(run('preview',branch,'POST').code,405));test('missing token denied',()=>assert.equal(run('preview',branch,'GET',challenge).code,503));test('matching token echoes challenge',()=>assert.equal(run('preview',branch,'GET',challenge,token).body,'12345'));test('bad token denied',()=>assert.equal(run('preview',branch,'GET',{...challenge,'hub.verify_token':'z'.repeat(40)},token).code,403));test('non numeric challenge denied',()=>assert.equal(run('preview',branch,'GET',{...challenge,'hub.challenge':'<script>'},token).code,403));
test('tracking query stays health check',()=>{const r=run('preview',branch,'GET',{utm_source:'chatgpt.com',path:'wa-staging-preflight'});assert.equal(r.code,200);assert.equal(r.body.diagnostic_revision,3);assert.equal(r.body.webhook_verify_configured,false);});
test('partial hub query fails closed',()=>assert.equal(run('preview',branch,'GET',{'hub.mode':'subscribe'},token).code,403));
test('short token not ready',()=>assert.equal(run('preview',branch,'GET',{},'short').body.webhook_verify_configured,false));

function post(raw,signature,{enabled=true,secret='a'.repeat(32),stream=true}={}){
 process.env.VERCEL_ENV='preview';process.env.VERCEL_GIT_COMMIT_REF=branch;process.env.GVS_WA_SHADOW_INGRESS=enabled?'1':'0';process.env.GVS_WA_APP_SECRET=secret;process.env.GVS_WA_VERIFY_TOKEN=token;
 const req=stream?Readable.from([Buffer.from(raw)]):{};req.method='POST';req.headers={'x-hub-signature-256':signature};
 const r={setHeader(){},status(s){this.code=s;return this},json(b){this.body=b;return this},send(b){this.body=b;return this}};
 return Promise.resolve(handler(req,r)).then(()=>r).finally(()=>{delete process.env.GVS_WA_SHADOW_INGRESS;delete process.env.GVS_WA_APP_SECRET;});
}
const fixture=JSON.stringify({object:'whatsapp_business_account',entry:[{id:'1140996528436581',changes:[{field:'messages',value:{metadata:{phone_number_id:'1473781245814642'}}}]}]});
const sign=b=>'sha256='+createHmac('sha256','a'.repeat(32)).update(b).digest('hex');
test('signed raw stream accepted',async()=>assert.equal((await post(fixture,sign(fixture))).code,200));
test('modified raw stream denied',async()=>assert.equal((await post(fixture+' ',sign(fixture))).code,403));
test('no raw stream fails closed',async()=>assert.equal((await post(fixture,sign(fixture),{stream:false})).code,400));
test('disabled signed ingress refuses POST',async()=>assert.equal((await post(fixture,sign(fixture),{enabled:false})).code,405));
