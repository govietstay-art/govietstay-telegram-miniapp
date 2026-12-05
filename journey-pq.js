// Optional quote-only Phu Quoc alternatives. Not a booking, eligibility check or live weather forecast.
(function(){
const rules=[
{id:"johns-01",activities:["sea"],interests:["nature"],sea:true,effort:"high"},
{id:"johns-02",activities:["sea"],interests:["nature"],sea:true,effort:"high"},
{id:"johns-03",activities:["sea","honthom"],interests:["nature","family"],sea:true,effort:"high"},
{id:"johns-04",activities:["sea","sunset"],interests:["food","relax"],sea:true,effort:"medium"},
{id:"johns-05",activities:["sea"],interests:["nature"],sea:true,effort:"high"},
{id:"johns-06",activities:["sea","honthom"],interests:["nature","family"],sea:true,effort:"high"},
{id:"johns-07",activities:["sea","sunset"],interests:["food","relax"],sea:true,effort:"high"},
{id:"johns-08",activities:["sea"],interests:["nature","relax"],sea:true,effort:"high"},
{id:"johns-09",activities:["sea","beach"],interests:["relax","nature"],sea:true,effort:"high"},
{id:"johns-11",activities:["beach","sunset"],interests:["culture","food"],effort:"medium"},
{id:"johns-12",activities:["grand","beach"],interests:["nature"],sea:true,effort:"high"},
{id:"johns-13",activities:["honthom"],interests:["family","culture"],effort:"high"}
];
function suggest(p,catalog){if(!p||p.city!=="pq"||p.budget==="low"||p.weather==="rain"||!Array.isArray(p.schedule)||!Array.isArray(p.ages)||!Number.isInteger(p.adults)||p.adults<1)return [];
 const usable=p.schedule.filter((id,i)=>!(p.arrival&&i===0)&&!(p.departure&&i===p.schedule.length-1)&&id!=="rest");
 if(!usable.length)return [];const young=p.ages.some(a=>a<6),guests=p.adults+p.ages.length;
 return rules.filter(r=>r.activities.some(a=>usable.includes(a))&&(!p.easy||r.effort==="light"&&!r.sea)&&(!young||!r.sea&&r.effort!=="high")&&(!r.minAdults||p.adults>=r.minAdults)&&(!r.maxGuests||guests<=r.maxGuests))
 .map(r=>({r,score:(r.interests.includes(p.interest)?5:0)+r.activities.filter(a=>usable.includes(a)).length,record:catalog.find(x=>x.id===r.id)})).filter(x=>x.record).sort((a,b)=>b.score-a.score||a.r.id.localeCompare(b.r.id)).slice(0,3).map(x=>x.record);
}
globalThis.GVS_JOURNEY_PQ=Object.freeze({suggest});})();
