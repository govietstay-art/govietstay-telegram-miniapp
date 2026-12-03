// Public reference-rate utility. Reuses Admin's official source and nominal convention.
const FX_SOURCE="https://www.cbr.ru/eng/currency_base/daily/";
function parseReferenceRate(xml,{now=Date.now()}={}){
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
async function getReferenceRate({fetcher=fetch,now=Date.now(),useCache=true,makeSignal=()=>AbortSignal.timeout(3500)}={}){
 if(useCache&&cache&&now>=cache.at&&now-cache.at<15*60000)return cache.rate;
 try{
  const r=await fetcher("https://www.cbr.ru/scripts/XML_daily.asp",{signal:makeSignal(),redirect:"error"});
  if(!r.ok)return null;
  const rate=parseReferenceRate(await r.text(),{now});
  if(rate&&useCache)cache={at:now,rate};
  return rate;
 }catch{return null;}
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 if(req.method!=="GET")return res.status(405).json({ok:false,error:"method_not_allowed"});
 const rate=await getReferenceRate();
 if(!rate)return res.status(503).json({ok:false,error:"reference_unavailable",source:"https://www.cbr.ru/eng/currency_base/daily/"});
 res.setHeader("Cache-Control","public, s-maxage=300, max-age=60");
 return res.status(200).json({ok:true,...rate});
}
