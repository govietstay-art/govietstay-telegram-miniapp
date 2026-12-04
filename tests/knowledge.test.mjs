import test from "node:test";
import assert from "node:assert/strict";
import "../knowledge.js";
const kb=globalThis.GVS_KNOWLEDGE;
test("unique bilingual guides",()=>{assert.equal(kb.guides.length,83);assert.equal(new Set(kb.guides.map(g=>g.id)).size,kb.guides.length);for(const g of kb.guides){assert.ok(g.en&&g.ru&&g.e.length&&g.r.length);}});
for(const [q,l,id] of [["Where can I withdraw cash with Mir in Phu Quoc?","en","p2-mir-pq"],["Где снять деньги с карты Мир в Дананге?","ru","p2-mir-dn"],["Какие комиссии карты Мир?","ru","p2-mir-fees"],["How do I exchange rubles?","en","p2-rub-exchange"],["How to get from Noi Bai airport by bus?","en","p2-hn-airport-bus"],["Как оплатить Grab картой?","ru","p2-ride-app"],["Book a tour for 4 people","en",null],["Mir ATM in Da Nang or Phu Quoc","en",null],["Where can I withdraw cash with a Mir card in Hue?","en","p2-mir-hue"],["Где снять деньги с карты Мир в Нячанге?","ru","p2-mir-nt"]])test(q,()=>assert.equal(kb.lookup(q,l)?.id||null,id));
