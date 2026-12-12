import {test} from 'node:test'
import assert from 'node:assert/strict'
import {project,readAtlas} from '../discovery-feed.mjs'
const make=()=>({version:1,destinations:[{id:'da-nang'}],community:[{text:'private'}],points:[
 {id:'da-nang.dad',destination:'da-nang',slug:'dad',title:{ru:'Дананг'},category:'transport-hub',locales:{ru:'reviewed'},verification:{status:'verified',sources:[{}],verifiedAt:'2026-12-12',reviewDays:10}}
]})
test('only fresh reviewed place links, never claims or community',()=>{
 const now=Date.parse('2026-12-13')
 assert.deepEqual(project(make(),now),[{key:'ru_map_da-nang_dad',title:'Дананг',url:'https://www.govietstay.com/ru/map/da-nang/dad'}])
 for(const status of ['pending','stale','partially-verified','retired']){
 const f=make();f.points[0].verification.status=status;assert.deepEqual(project(f,now),[])
 }
 assert.deepEqual(project(make(),Date.parse('2027-02-01')),[])
 const f=make();f.points[0].slug='../other';assert.deepEqual(project(f,now),[])
})
test('offline keeps the current welcome intact',async t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw Error('offline')})
 assert.deepEqual(await readAtlas(),[])
})
