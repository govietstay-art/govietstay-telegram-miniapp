// Optional quote-only Phu Quoc alternatives. Not a booking, eligibility check or live weather forecast.
(function(){
const rules=[
{id:"bw-pq-01",activities:["sea"],interests:["nature"],sea:true,effort:"high"},
{id:"bw-pq-02",activities:["sea"],interests:["nature","food"],sea:true,effort:"high",minAdults:7},
{id:"bw-pq-03",activities:["beach"],interests:["relax"],sea:true,effort:"light",minAdults:4},
{id:"bw-pq-04",activities:["sea"],interests:["nature","food"],sea:true,effort:"medium"},
{id:"bw-pq-05",activities:["sea"],interests:["nature"],sea:true,effort:"high"},
{id:"bw-pq-06",activities:["honthom","sea"],interests:["family","nature"],sea:true,effort:"high"},
{id:"bw-pq-07",activities:["honthom","sunset"],interests:["culture","family"],effort:"high"},
{id:"bw-pq-08",activities:["sea","beach"],interests:["relax","nature"],sea:true,effort:"medium"},
{id:"bw-pq-09",activities:["sea"],interests:["relax"],sea:true,effort:"high",minAdults:12},
{id:"bw-pq-10",activities:["beach","grand"],interests:["nature","relax"],sea:true,effort:"medium"},
{id:"bw-pq-12",activities:["sea"],interests:["culture","nature"],sea:true,effort:"high"},
{id:"bw-pq-13",activities:["grand","beach"],interests:["nature"],sea:true,effort:"medium",maxGuests:3},
{id:"bw-pq-14",activities:["sea"],interests:["relax"],sea:true,effort:"high"},
{id:"bw-pq-15",activities:["sea","sunset"],interests:["relax","food"],sea:true,effort:"high"},
{id:"bw-pq-17",activities:["beach"],interests:["culture","food"],effort:"medium"}
];
function suggest(p,catalog){if(!p||p.city!=="pq"||p.budget==="low"||p.weather==="rain"||!Array.isArray(p.schedule)||!Array.isArray(p.ages)||!Number.isInteger(p.adults)||p.adults<1)return [];
 const usable=p.schedule.filter((id,i)=>!(p.arrival&&i===0)&&!(p.departure&&i===p.schedule.length-1)&&id!=="rest");
 if(!usable.length)return [];const young=p.ages.some(a=>a<6),guests=p.adults+p.ages.length;
 return rules.filter(r=>r.activities.some(a=>usable.includes(a))&&(!p.easy||r.effort==="light"&&!r.sea)&&(!young||!r.sea&&r.effort!=="high")&&(!r.minAdults||p.adults>=r.minAdults)&&(!r.maxGuests||guests<=r.maxGuests))
 .map(r=>({r,score:(r.interests.includes(p.interest)?5:0)+r.activities.filter(a=>usable.includes(a)).length,record:catalog.find(x=>x.id===r.id)})).filter(x=>x.record).sort((a,b)=>b.score-a.score||a.r.id.localeCompare(b.r.id)).slice(0,3).map(x=>x.record);
}
globalThis.GVS_JOURNEY_PQ=Object.freeze({suggest});})();
