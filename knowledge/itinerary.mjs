// Portable itinerary draft builder. No inventory, fare or confirmed-booking claims.
const catalog={
 phuquoc:[
  {id:"pq-coast",title:{en:"Public coast and sunset",ru:"Общедоступное побережье и закат",vi:"Bờ biển công cộng và hoàng hôn"},area:"central",kind:"independent",effort:"light",tags:["nature","relax"],weather:"outdoor"},
  {id:"pq-market",title:{en:"Duong Dong and night market",ru:"Зыонгдонг и ночной рынок",vi:"Dương Đông và chợ đêm"},area:"central",kind:"independent",effort:"light",tags:["food","culture"],weather:"mixed"},
  {id:"pq-safari",title:{en:"Safari visit",ru:"Посещение Safari",vi:"Tham quan Safari"},area:"north",kind:"ticket",effort:"medium",tags:["family","nature"],weather:"outdoor"},
  {id:"pq-vinwonders",title:{en:"VinWonders visit",ru:"Посещение VinWonders",vi:"Tham quan VinWonders"},area:"north",kind:"ticket",effort:"high",tags:["family","fun"],weather:"mixed"},
  {id:"pq-grandworld",title:{en:"Grand World walk",ru:"Прогулка по Grand World",vi:"Dạo Grand World"},area:"north",kind:"independent",effort:"light",tags:["culture","food"],weather:"mixed"},
  {id:"pq-honthom",title:{en:"Hon Thom cable car",ru:"Канатная дорога Хон Тхом",vi:"Cáp treo Hòn Thơm"},area:"south",kind:"ticket",effort:"medium",tags:["family","nature"],weather:"outdoor"},
  {id:"pq-sunset",title:{en:"Sunset Town walk",ru:"Прогулка по Sunset Town",vi:"Dạo Sunset Town"},area:"south",kind:"independent",effort:"light",tags:["culture","relax"],weather:"mixed"}
 ],
 danang:[
  {id:"dn-coast",title:{en:"My Khe public beach walk",ru:"Прогулка по пляжу Микхе",vi:"Dạo biển Mỹ Khê"},area:"coast",kind:"independent",effort:"light",tags:["nature","relax"],weather:"outdoor"},
  {id:"dn-river",title:{en:"Han River waterfront and Dragon Bridge",ru:"Набережная Хан и Мост Дракона",vi:"Bờ sông Hàn và cầu Rồng"},area:"city",kind:"independent",effort:"light",tags:["culture","relax"],weather:"outdoor"},
  {id:"dn-museum",title:{en:"Cham sculpture museum",ru:"Музей чамской скульптуры",vi:"Bảo tàng Điêu khắc Chăm"},area:"city",kind:"ticket",effort:"light",tags:["culture","family"],weather:"indoor"},
  {id:"dn-bana",title:{en:"Ba Na Hills",ru:"Бана Хиллс",vi:"Bà Nà Hills"},area:"west",kind:"ticket",effort:"high",tags:["family","fun"],weather:"mixed"},
  {id:"dn-linhung",title:{en:"Linh Ung Pagoda, Son Tra",ru:"Пагода Линь Унг, Шонча",vi:"Chùa Linh Ứng Sơn Trà"},area:"coast",kind:"independent",effort:"medium",tags:["culture","nature"],weather:"outdoor"}
 ],
 hoian:[
  {id:"ha-oldtown",title:{en:"Old Town walk; check ticketed sites",ru:"Прогулка по старому городу; уточните платные объекты",vi:"Dạo phố cổ; kiểm tra điểm cần vé"},area:"town",kind:"independent",effort:"light",tags:["culture","food"],weather:"mixed"},
  {id:"ha-food",title:{en:"Local food and cafes",ru:"Местная кухня и кафе",vi:"Ẩm thực địa phương và cà phê"},area:"town",kind:"independent",effort:"light",tags:["food","relax"],weather:"mixed"},
  {id:"ha-coconut",title:{en:"Cam Thanh basket boat, conditions permitting",ru:"Лодки-корзины Камтхань при подходящих условиях",vi:"Thuyền thúng Cẩm Thanh nếu điều kiện phù hợp"},area:"camthanh",kind:"ticket",effort:"medium",tags:["family","nature"],weather:"outdoor"},
  {id:"ha-beach",title:{en:"An Bang public beach walk",ru:"Прогулка по пляжу Анбанг",vi:"Dạo biển An Bàng"},area:"coast",kind:"independent",effort:"light",tags:["relax","nature"],weather:"outdoor"}
 ]};
const LANGS=["en","ru","vi"];
const dateOK=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const nextDate=(start,i)=>new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10);
export function buildItinerary(input,{today=new Date(Date.now()+7*3600000).toISOString().slice(0,10)}={}){
 const d=input?.destination,lang=LANGS.includes(input?.language)?input.language:"en";
 const missing=[],errors=[];
 if(!catalog[d])errors.push("destination_not_supported");
 if(!Number.isInteger(input?.days)||input.days<1||input.days>14)errors.push("days_1_to_14");
 if(input?.startDate!=null&&(!dateOK(input.startDate)||input.startDate<today))errors.push("invalid_start_date");
 if(input?.adults==null)missing.push("adults");else if(!Number.isInteger(input.adults)||input.adults<1||input.adults>30)errors.push("invalid_adults");
 if(input?.children==null)missing.push("children");else if(!Number.isInteger(input.children)||input.children<0||input.children>15)errors.push("invalid_children");
 const ages=input?.childAges??[];
 if(!Array.isArray(ages)||ages.some(a=>!Number.isInteger(a)||a<0||a>17)||ages.length>(input?.children??15))errors.push("invalid_child_ages");
 if(errors.length)return {status:"invalid",errors,missing};
 if(input.children>ages.length)missing.push("child_ages");
 const style=input.style==="independent"?"independent":input.style==="guided"?"guided":"flexible";
 const budget=input.budget==="low"?"low":input.budget==="comfort"?"comfort":"balanced";
 const young=ages.some(a=>a<6)||input.children>ages.length;
 const slow=young||input.pace==="relaxed"||input.mobilityLimited===true;
 const rainy=input.weather==="rain"; // only user input or verified forecast, never inferred here
 const interests=Array.isArray(input.interests)?input.interests.filter(x=>["nature","relax","food","culture","family","fun"].includes(x)):[];
 const excluded=new Set(Array.isArray(input.excludeIds)?input.excludeIds:[]);
 const used=new Set(),schedule=[];
 const rest={ru:"Свободное время и отдых",en:"Free time and rest",vi:"Thời gian tự do và nghỉ ngơi"}[lang];
 const items=catalog[d].filter(a=>!excluded.has(a.id)&&!(budget==="low"&&a.kind==="ticket")&&!(rainy&&a.weather!=="indoor")&&!(input.mobilityLimited&&a.effort!=="light"));
 function score(a){return interests.filter(t=>a.tags.includes(t)).length*4+(a.kind==="independent"&&style==="independent"?2:0)+(slow&&a.effort==="light"?3:0);}
 for(let i=0;i<input.days;i++){
   const arrival=!!input.arrivalDay&&i===0,departure=!!input.departureDay&&i===input.days-1;
   const available=items.filter(a=>!used.has(a.id)).sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id));
   const selected=[];
   if(!arrival&&!departure&&available.length){
     const main=available[0];selected.push(main);used.add(main.id);
     const extra=available.find(a=>!used.has(a.id)&&a.area===main.area&&a.effort==="light"&&main.effort!=="high");
     if(!slow&&extra){selected.push(extra);used.add(extra.id);}
   }
   schedule.push({day:i+1,date:input.startDate?nextDate(input.startDate,i):null,arrival,departure,activities:selected.map(a=>({id:a.id,title:a.title[lang],area:a.area,kind:a.kind,requiresConfirmation:true})),rest});
 }
 return {status:"draft",destination:d,language:lang,style,budget,missing,schedule,party:{adults:input.adults??null,children:input.children??null,childAges:ages},notes:{en:"Suggested itinerary only. Confirm opening, access, travel time, weather, tickets and suitability. Independent activities may still have expenses.",ru:"Это предварительный маршрут. Уточните доступ, часы работы, дорогу, погоду, билеты и пригодность для вашей семьи. Самостоятельные занятия тоже могут требовать расходов.",vi:"Lịch trình gợi ý, cần xác nhận giờ mở cửa, lối vào, di chuyển, thời tiết, vé và mức phù hợp. Tự đi vẫn có thể phát sinh chi phí."}[lang]};
}
export function prepareServiceRequest(plan,selection,{consent=false}={}){
 if(!plan||plan.status!=="draft"||!Array.isArray(selection)||!selection.length)return {status:"invalid"};
 if(!consent)return {status:"consent_required"};
 if(plan.missing.length||!plan.schedule.every(d=>d.date))return {status:"details_required",missing:[...plan.missing,...(!plan.schedule.every(d=>d.date)?["start_date"]:[])]};
 const allowed=new Set(["transfer","tickets","guide","private_tour"]),activities=plan.schedule.flatMap(d=>d.activities.map(a=>({id:a.id,date:d.date})));
 const selected=[];
 for(const s of selection){if(!allowed.has(s?.service)||!activities.some(a=>a.id===s.activityId&&a.date===s.date))return {status:"invalid_selection"};if(!selected.some(x=>x.activityId===s.activityId&&x.date===s.date&&x.service===s.service))selected.push({activityId:s.activityId,date:s.date,service:s.service});}
 return {status:"quote_request_draft",destination:plan.destination,party:plan.party,selected,price:null,payment:null,requiresHumanConfirmation:true,submitted:false};
}
