// Preview-only. Each request replays a synthetic guest journey from scratch.
// No free text, Telegram identity, persistent session, model or database.
(()=>{
 const cities=["Da Nang","Hanoi","Nha Trang","Mui Ne","Ho Chi Minh City","Hue"];
 const modes=["normal","switch","clear","expired","revoked","unknown","declined","other","withdraw"];
 const labels=["Hỏi tiếp","Đổi điểm đến","Xóa phiên","Hết 30 phút","Rút nguồn","Ngoài phạm vi","Không đồng ý","Khách khác","Rút đồng ý"];
 const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
 // Offline adapter only. The caller supplies server-owned object identities,
 // never query values. A new request gets a new, empty scope.
 function sessions(engine,readConsent){
  const state=new WeakMap();
  function allowed(identity){
   if(!identity||typeof identity!=="object")return false;
   if(readConsent(identity)===true)return true;
   state.delete(identity);
   return false;
  }
  return {
   remember(identity,text,now){
    if(!allowed(identity))return;
    const trip=engine.prepare(text,state.get(identity),now);
    if(trip)state.set(identity,trip);
    else state.delete(identity);
   },
   read(identity,now){
    if(!allowed(identity))return null;
    const facts=engine.facts(state.get(identity),now);
    if(!facts)state.delete(identity);
    return facts?structuredClone(facts):null;
   },
   clear(identity){state.delete(identity)}
  };
 }
 function run(params,engine,now){
  const city=cities.includes(params.city)?params.city:cities[0];
  const mode=modes.includes(params.mode)?params.mode:"normal";
  const lang=params.lang==="ru"?"ru":"en";
  const first=lang==="ru"?"Планирую поездку в "+city+" на 7 дней.":"I am visiting "+city+" for 7 days.";
  const second=mode==="unknown"?(lang==="ru"?"А там есть планетарий?":"And there, is there a planetarium?"):
   lang==="ru"?"А там есть супермаркет?":"And there, where can I buy groceries?";
  const guest={},other={};
  const consent=new Map([[guest,mode!=="declined"],[other,true]]);
  const session=sessions(engine,id=>consent.get(id));
  session.remember(guest,first,now-(mode==="expired"?1800000:0));
  const change=mode==="switch"?(city==="Hanoi"?"Da Nang":"Hanoi"):null;
  if(change)session.remember(guest,change,now);
  if(mode==="clear")session.clear(guest);
  if(mode==="withdraw")consent.set(guest,false);
  const trip=session.read(mode==="other"?other:guest,now);
  const shared=globalThis.GVS_SHARED_KNOWLEDGE;
  const base={first,second,city,mode,lang,change,destination:trip?.destination,version:shared.version};
  const records=shared.records.filter(r=>r.kind==="local"&&r.category==="supermarket"&&mode!=="revoked");
  const hits=globalThis.GVS_AI_RETRIEVAL.retrieve({question:second,lang,records,version:shared.version,trip,now});
  if(hits.length!==1)return base;
  const hit=hits[0];
  const guide=globalThis.GVS_MERGE_GUIDES([],{version:shared.version,records},now)
    .find(g=>g.sourceIds.includes(hit.id));
  if(!guide||guide.source!==hit.source||guide.checkedOn!==hit.checked||guide.reviewAfter!==hit.reviewBy)return base;
  const article=guide[lang==="ru"?"r":"e"][0];
  if(article!==hit.text)return base;
  return {...base,hit,article};
 }
 function render(params,engine,now){
  const s=run(params,engine,now);
  const options=(key,values,names=values)=>values.map((v,i)=>{
   const q=new URLSearchParams({ci:"1",city:s.city,mode:s.mode,lang:s.lang,[key]:v});
   return '<a href="?'+esc(q)+'" aria-current="'+(s[key]===v)+'">'+esc(names[i])+'</a>';
  }).join("");
  const answer=s.hit?'<section><small>TELEGRAM BOT</small><p>'+esc(s.hit.text)+'</p></section><section><small>MINI APP</small><p>'+esc(s.article)+'</p></section><footer>Khớp nội dung và nguồn · '+esc(s.hit.id)+'<br>Kiểm tra ngày '+s.hit.checked+' · Xem lại trước '+s.hit.reviewBy+'<br><a rel="noreferrer" href="'+esc(s.hit.source)+'">Nguồn công khai ↗</a></footer>':
  '<section><small>KHÔNG ĐƯA RA ĐỊA CHỈ</small><p>'+(s.destination?"Chưa có nguồn phù hợp. Cần người địa phương kiểm tra.":"Không còn thông tin điểm đến. Hãy hỏi khách đang ở thành phố nào.")+'</p></section>';
  return `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GoVietStay · Đối chiếu tri thức</title>
  <style>*{box-sizing:border-box}body{background:#f2f6f3;color:#153a34;font:16px/1.45 system-ui;margin:0 auto;max-width:730px;padding:24px 16px}small{font-size:12px;font-weight:700;letter-spacing:1px;color:#186956}h1{font-size:27px;line-height:1.2;margin:12px 0}p{margin:6px 0}nav{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0}a{color:#105945}nav a{background:white;padding:9px 12px;border-radius:12px;text-decoration:none;font-size:14px}a[aria-current=true]{background:#105945;color:white}section,article{border-radius:16px;padding:16px;background:white;margin:10px 0}article{background:#dcece5}footer{font-size:14px;line-height:1.8}</style>
  <small>GOVIETSTAY · BẢN THỬ NỘI BỘ</small><h1>Một câu hỏi, hai kênh trả lời</h1>
  <p>Chọn điểm đến và tình huống để thử hội thoại mẫu. Không gửi tin cho khách.</p>
  <nav>${options("lang",["en","ru"],["English","Русский"])}</nav><nav>${options("city",cities)}</nav><nav>${options("mode",modes,labels)}</nav>
  <article><small>KHÁCH GIẢ LẬP</small><p>${esc(s.first)}</p>${s.change?"<p>→ "+esc(s.change)+"</p>":""}<p>${esc(s.second)}</p></article>
  <small>ĐIỂM ĐẾN TRONG PHIÊN · ${esc(s.destination||"Trống")}</small>${answer}
  <footer>Phiên giả lập · Dữ liệu công khai ${esc(s.version)} · Không gọi mô hình AI</footer></html>`;
 }
 globalThis.GVS_CI_PREVIEW=Object.freeze({run,render,sessions});
})();
