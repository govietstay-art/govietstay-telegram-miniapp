import { test } from "node:test";
import assert from "node:assert/strict";
import { understand } from "../knowledge/nlu.mjs";

const cases = [
 ["Russian independent family","Мы прилетаем на Фукуок 15 декабря, нас двое взрослых и ребёнок 7 лет. Хотим сами посмотреть остров, без групповых экскурсий. Что посоветуете?",v=>v.destinations[0]==="phuquoc"&&v.party.adults===2&&v.party.total===3&&v.party.childAges[0]===7&&v.travelStyle==="independent"&&v.date==="2026-12-15"&&v.dateRole==="arrival"&&v.intent==="advice"],
 ["English family","We arrive in Phu Quoc December 15, two adults and one child aged 7 years old. What do you recommend? We want to explore on our own.",v=>v.party.total===3&&v.party.childAges[0]===7&&v.dateRole==="arrival"&&v.travelStyle==="independent"],
 ["Russian count","нас 4 человека",v=>v.party.total===4],
 ["Vietnamese count","2 người lớn và 2 trẻ em 6 tuổi",v=>v.party.total===4&&v.party.childAges[0]===6],
 ["eSIM","Do you offer free eSIM?",v=>v.services.includes("esim")],
 ["transfer","машина с водителем в Хошимин",v=>v.services.includes("transfer")&&v.destinations.includes("saigon")],
 ["cruise","круизный лайнер Фу Ми",v=>v.services.includes("cruise")&&v.destinations.includes("phumy")],
 ["multiple destinations","Da Nang and Hoi An",v=>v.destinations.length===2],
 ["invalid date","31/02/2027",v=>v.date===null],
 ["ISO date","2026-12-20",v=>v.date==="2026-12-20"],
 ["next year","15 января",v=>v.date==="2027-01-15"],
 ["relative date","послезавтра",v=>v.date==="2026-12-05"],
 ["date range","from 15 to 20 December",v=>v.date===null&&v.dateRole==="range"],
 ["English ordinal","20th December",v=>v.date==="2026-12-20"],
 ["Vietnamese date","20 tháng 12",v=>v.date==="2026-12-20"],
 ["negative preference","no private tours please",v=>v.travelStyle===null],
 ["private preference","We want a private tour",v=>v.travelStyle==="private"],
 ["unknown","xyzabc",v=>v.intent==="unknown"&&v.party.total===null],
 ["price","how much for airport transfer?",v=>v.intent==="price"&&v.services.includes("transfer")],
 ["booking","I want to book a private tour",v=>v.intent==="booking"],
 ["Russian inflection","Фукуоке",v=>v.language==="ru"&&v.destinations.includes("phuquoc")],
 ["adult age","2 adults 30 years old",v=>v.party.childAges.length===0],
 ["Vietnamese spelled count","một người lớn và một bé 7 tuổi",v=>v.party.total===2],
 ["explicit singular child","two adults and a child",v=>v.party.total===3],
 ["unspecified child count","two adults and children",v=>v.party.total===null],
];
for (const [name,input,expect] of cases) test(name,()=>assert.ok(expect(understand(input,{today:"2026-12-03"}))));
