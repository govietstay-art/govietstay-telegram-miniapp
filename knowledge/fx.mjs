// Public reference-rate utility. Reuses Admin's official source and nominal convention.
export const FX_SOURCE="https://www.cbr.ru/eng/currency_base/daily/";
export function parseReferenceRate(xml,{now=Date.now()}={}){
 if(typeof xml!=="string"||xml.length>500000)return null;
 const date=xml.match(/<ValCurs\b[^>]*\bDate=["'](\d{2}\.\d{2}\.\d{4})["']/i)?.[1];
 const row=xml.match(/<Valute\b[^>]*>[\s\S]*?<\/Valute>/gi)?.find(s=>/<CharCode>\s*VND\s*<\/CharCode>/i.test(s));
 if(!date||!row)return null;
 const nominal=Number(row.match(/<Nominal>\s*(\d+)\s*<\/Nominal>/i)?.[1]);
 const value=Number(row.match(/<Value>\s*([\d.,]+)\s*<\/Value>/i)?.[1]?.replace(",","."));
 const [d,m,y]=date.split(".").map(Number),stamp=Date.UTC(y,m-1,d),dt=new Date(stamp);
 if(dt.getUTCDate()!==d||dt.getUTCMonth()!==m-1||dt.getUTCFullYear()!==y||stamp>now+86400000||now-stamp>4*86400000||!Number.isFinite(nominal)||nominal<=0||!Number.isFinite(value)||value<=0)return null;
 return {nominal,value,date,vndPerRub:nominal/value,source:FX_SOURCE,type:"reference_only"};
}
let cache=null;
export async function getReferenceRate({fetcher=fetch,now=Date.now(),useCache=true,makeSignal=()=>AbortSignal.timeout(3500)}={}){
 if(useCache&&cache&&now>=cache.at&&now-cache.at<15*60000)return cache.rate;
 try{
  const r=await fetcher("https://www.cbr.ru/scripts/XML_daily.asp",{signal:makeSignal(),redirect:"error"});
  if(!r.ok)return null;
  const rate=parseReferenceRate(await r.text(),{now});
  if(rate&&useCache)cache={at:now,rate};
  return rate;
 }catch{return null;}
}
export function parseFxQuestion(raw){
 const t=String(raw??"").normalize("NFKC").toLowerCase().trim().slice(0,500);
 if(/^\/(?:fx|rate)(?:@govietstay_travel_bot)?$/.test(t))return {amount:null,from:"RUB"};
 const rub="(?:rub(?:les?)?|₽|руб\\p{L}*|rúp|roubles?)",vnd="(?:vnd|₫|донг\\p{L}*|đồng|dong)";
 if(!new RegExp(rub,"iu").test(t)||!new RegExp(vnd,"iu").test(t)||/оплат|предоплат|депозит|payment|deposit|thanh toán|đặt cọc|банкомат|atm|withdraw|rút tiền/iu.test(t))return null;
 const nums=t.match(/\d+(?:[.,]\d+)*/g)||[];
 if(nums.length>1||nums.some(n=>/[.,]\d{3,}$/.test(n)))return {amount:null,from:"RUB",ambiguous:true};
 const match=t.match(new RegExp("(?<![\\d.,])(\\d{1,12}(?:[.,]\\d{1,2})?)\\s*("+rub+"|"+vnd+")(?!\\p{L})","iu"));
 if(!match&&!/курс|exchange rate|convert|conversion|tỷ giá|quy đổi|сколько.*донг|сколько.*руб/iu.test(t)&&!nums.length)return null;
 if(nums.length&&!match)return {amount:null,from:"RUB",ambiguous:true};
 const n=match?Number(match[1].replace(",",".")):null;
 if(n!==null&&(!Number.isFinite(n)||n<=0||n>1e12||/[-−]\s*\d/.test(t)))return {amount:null,from:"RUB",ambiguous:true};
 return {amount:n,from:match&&new RegExp("^"+vnd+"$","iu").test(match[2])?"VND":"RUB"};
}
export function formatFxReply(request,rate,lang="en"){
 const l=["ru","en","vi"].includes(lang)?lang:"en";
 const w={ru:{title:"Справочный курс Банка России",none:"Сейчас не удалось получить актуальный курс. Проверьте официальный источник.",note:"Это справочный курс, не курс оплаты или обмена. Комиссии и фактическая сумма зависят от банка.",amb:"Введите одну сумму без разделителей тысяч, например 10000 RUB в VND."},en:{title:"Bank of Russia reference rate",none:"A current reference rate is unavailable. Check the official source.",note:"Reference only, not an exchange or payment quote. Bank fees and actual settlement may differ.",amb:"Enter one amount without thousands separators, e.g. 10000 RUB to VND."},vi:{title:"Tỷ giá tham chiếu Ngân hàng Trung ương Nga",none:"Chưa lấy được tỷ giá hiện hành. Vui lòng xem nguồn chính thức.",note:"Chỉ tham khảo, không phải tỷ giá thanh toán hay đổi tiền. Phí và số thực nhận tùy ngân hàng.",amb:"Nhập một số tiền không có dấu phân cách hàng nghìn, ví dụ 10000 RUB sang VND."}}[l];
 if(!rate)return w.none+"\n"+FX_SOURCE;
 const num=(n,d)=>new Intl.NumberFormat(l==="ru"?"ru-RU":l==="vi"?"vi-VN":"en-US",{maximumFractionDigits:d}).format(n);
 const lines=[w.title+" ("+rate.date+")","1 RUB ≈ "+num(rate.vndPerRub,4)+" VND"];
 if(request.ambiguous)lines.push(w.amb);
 else if(request.amount!==null){const v=request.from==="VND"?request.amount/rate.vndPerRub:request.amount*rate.vndPerRub;lines.push(num(request.amount,2)+" "+request.from+" ≈ "+num(v,request.from==="VND"?2:0)+" "+(request.from==="VND"?"RUB":"VND"));}
 return [...lines,w.note,FX_SOURCE].join("\n\n");
}
