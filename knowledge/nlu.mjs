// Portable, deterministic NLU foundation. No hosting or model API dependency.
const DESTINATIONS={
 phuquoc:/\bph[uú]\s*qu[oố]c\b|фукуок|фу\s*куок/iu,
 danang:/\bda\s*nang\b|đà\s*nẵng|дананг/iu,
 hoian:/\bhoi\s*an\b|hội\s*an|хой\s*ан/iu,
 hue:/\bhue\b|huế|хюэ|хуэ/iu,
 saigon:/\b(?:saigon|ho chi minh|hcmc)\b|sài gòn|hồ chí minh|хошимин|сайгон/iu,
 muine:/\bmui\s*ne\b|mũi né|муй\s*не|фантьет|phan thiet/iu,
 longthanh:/\blong thanh\b|long thành|лонг\s*тхан[ьх]/iu,
 phumy:/\bphu my\b|phú mỹ|фу\s*ми/iu,
 phuocan:/\bphuoc an\b|phước an|фыок\s*ан/iu,
 chanmay:/\bchan may\b|chân mây|чан\s*май/iu,
 tiensa:/\btien sa\b|tiên sa|тьен\s*са/iu,
 halong:/\bha\s*long\b|hạ long|халонг/iu,
 vungtau:/\bvung tau\b|vũng tàu|вунгтау/iu,
 hotram:/\bho tram\b|hồ tràm|хо\s*чам/iu
};
const SERVICES={
 esim:/\be[\s-]?sim\b|сим[\s-]*карт|бесплатн\p{L}*\s+сим/iu,
 cruise:/\b(?:shore excursion|cruise ship|cruise port|all.aboard)\b|лайнер|круизн|tàu biển/iu,
 transfer:/\b(?:transfer|private car|airport pickup|car with driver|limousine)\b|трансфер|машин\p{L}*\s+с водител|xe riêng|đón sân bay/iu,
 accommodation:/\b(?:hotel|accommodation|rent|apartment|long stay)\b|отел|аренд|снять|жиль[ея]|khách sạn|thuê phòng/iu,
 tickets:/\b(?:tickets?|admission)\b|билет|vé tham quan/iu,
 private_tour:/\bprivate tours?\b|индивидуальн\p{L}*\s+(?:тур|экскурс)|частн\p{L}*\s+тур|tour riêng/iu,
 visa:/\b(?:visa|evisa|passport)\b|виз[ауые]|паспорт|thị thực|hộ chiếu/iu,
 price:/\b(?:price|cost|how much|quote)\b|сколько стоит|стоимост|цен[аыу]|bao nhiêu|báo giá/iu
};
const NUMS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,"один":1,"одна":1,"два":2,"две":2,"двое":2,"три":3,"трое":3,"четыре":4,"четверо":4,"пять":5,"шесть":6,"семь":7,"восемь":8,"девять":9,"десять":10,"một":1,"hai":2,"ba":3,"bốn":4,"năm":5,"sáu":6,"bảy":7,"tám":8,"chín":9,"mười":10};
const NUM="(?:\\d{1,2}|"+Object.keys(NUMS).join("|")+")";
const quantity=s=>/^\d+$/.test(s)?Number(s):NUMS[s];
function countFor(t,unit){const m=t.match(new RegExp("(?:^|[^\\p{L}\\p{N}])("+NUM+")\\s*(?:"+unit+")(?!\\p{L})","iu"));const n=m?quantity(m[1].toLowerCase()):null;return n!==null&&n>=0&&n<=50?n:null;}
const MONTHS={january:1,february:2,march:3,april:4,may:5,june:6,july:7,august:8,september:9,october:10,november:11,december:12,"января":1,"февраля":2,"марта":3,"апреля":4,"мая":5,"июня":6,"июля":7,"августа":8,"сентября":9,"октября":10,"ноября":11,"декабря":12};
const M=Object.keys(MONTHS).join("|");
function validDate(y,m,d){if(y<2000||y>2100||m<1||m>12||d<1||d>31)return null;const z=new Date(Date.UTC(y,m-1,d));return z.getUTCMonth()===m-1&&z.getUTCDate()===d?z.toISOString().slice(0,10):null;}
export function parseNaturalDate(t,today){
 const yr=Number(today.slice(0,4));let m,y,d,match;
 const iso=t.match(/(?<!\d)(20\d{2})-(\d{1,2})-(\d{1,2})(?!\d)/u);
 if(iso){[,y,m,d]=iso.map(Number);return validDate(y,m,d);}
 const rel=/day after tomorrow|послезавтра|ngày kia/iu.test(t)?2:/\btomorrow\b|завтра|ngày mai/iu.test(t)?1:/\btoday\b|сегодня|hôm nay/iu.test(t)?0:null;
 if(rel!==null){const dt=new Date(today+"T00:00:00Z");dt.setUTCDate(dt.getUTCDate()+rel);return dt.toISOString().slice(0,10);}
 match=t.match(new RegExp("(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?\\s+("+M+")(?:\\s+(20\\d{2}))?(?!\\p{L})","iu"));
 if(match){d=+match[1];m=MONTHS[match[2].toLowerCase()];y=match[3]?+match[3]:null;}
 else if((match=t.match(new RegExp("(?<!\\p{L})("+M+")\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?(?!\\d)","iu")))){m=MONTHS[match[1].toLowerCase()];d=+match[2];y=match[3]?+match[3]:null;}
 else if((match=t.match(/(?<!\d)(\d{1,2})\s*(?:\/|\.|tháng\s*)(\d{1,2})(?:[/.](20\d{2}))?(?!\d)/iu))){d=+match[1];m=+match[2];y=match[3]?+match[3]:null;}
 else return null;
 if(y!==null)return validDate(y,m,d);
 const thisYear=validDate(yr,m,d);if(!thisYear)return null;
 return thisYear<today?validDate(yr+1,m,d):thisYear;
}
export function understand(raw,{today=new Date(Date.now()+7*3600000).toISOString().slice(0,10),language=null}={}){
 const t=String(raw??"").normalize("NFKC").toLowerCase().replace(/ё/g,"е").slice(0,2000);
 const detected=/[\p{Script=Cyrillic}]/u.test(t)?"ru":/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệịỉĩọỏốồổỗộớờởỡợụủứừửữựỵỷỹ]/u.test(t)?"vi":language||"en";
 const destinations=Object.entries(DESTINATIONS).filter(([,r])=>r.test(t)).map(([k])=>k);
 const services=Object.entries(SERVICES).filter(([,r])=>r.test(t)).map(([k])=>k);
 const adults=countFor(t,"adults?|grown.?ups?|взросл(?:ый|ых|ые|ого)|người lớn");
 let children=countFor(t,"children|child|kids?|реб[её]н(?:ок|ка|ку)|детей|дети|ребят|trẻ em|bé");
 // Infer one child only from an explicit singular conjunction, not an age or generic plural mention.
 if(children===null&&/(?:\band (?:a|one) child\b|и\s+ребенок(?!\p{L})|và\s+một\s+(?:bé|trẻ em))/iu.test(t))children=1;
 let total=countFor(t,"people|persons?|guests?|человек(?:а)?|гост(?:ей|я)|người|khách");
 if(adults!==null&&children!==null)total=adults+children;
 if(total===null){const n=t.match(new RegExp("(?:^|\\s)(?:we are|there are|нас|chúng tôi có)\\s+("+NUM+")(?![\\p{L}\\p{N}])","iu"));if(n)total=quantity(n[1]);}
 const ages=[];
 for(const a of t.matchAll(/(?<!\d)(\d{1,2})\s*(?:years?\s*old|лет|года?|tuổi)(?!\p{L})/giu)){const age=+a[1];if(age<=17)ages.push(age);}
 const childMention=children!==null||/child|kid|ребен|дет[ие]|trẻ em|bé/iu.test(t);
 const independent=/\b(?:independent(?:ly)?|self.guided|on our own|by ourselves|without group tours?|no group tours?)\b|самостоятельн|сами\s+(?:посмотр|путешеств|хотим)|без\s+группов|tự khám phá|tự túc|không đi tour ghép/iu.test(t);
 const privateStyle=/(?:\bprivate tours?\b|индивидуальн\p{L}*\s+(?:тур|экскурс)|tour riêng)/iu.test(t);
 const negPrivate=/\b(?:no|not|without|don't want)\s+(?:a\s+)?private tours?\b|без\s+индивидуальн|не\s+хотим\s+индивидуальн|không\s+(?:muốn\s+)?(?:đi\s+)?tour riêng/iu.test(t);
 const booking=/\b(?:want to book|would like to book|reserve|book a|book the)\b|хочу\s+забронировать|хотим\s+заказать|забронируйте|muốn đặt|đặt giúp/iu.test(t);
 const advice=/\b(?:recommend|suggest|what to do|itinerary|plan a trip|what can we do)\b|посовет|рекоменд|что\s+посмотр|маршрут|tư vấn|gợi ý|lịch trình/iu.test(t);
 const arrival=/\b(?:arriv(?:e|es|ing|al)|fly in|landing)\b|прилет|приезжа|прибыва|đến vào|hạ cánh/iu.test(t);
 const date=parseNaturalDate(t,today);
 // Multiple dates are deliberately not collapsed into one booking date.
 const multiDate=/\b(?:from|between)\s+\d{1,2}\s*(?:to|and|[-–])\s*\d{1,2}|(?:с|от)\s+\d{1,2}\s*(?:по|до|[-–])\s*\d{1,2}|từ\s+\d{1,2}\s*(?:đến|[-–])\s*\d{1,2}/iu.test(t);
 return {language:detected,destinations,services,intent:booking?"booking":advice?"advice":services.includes("price")?"price":services.length?"information":"unknown",party:{adults,children,total:total!==null&&total>0&&total<=50?total:null,childAges:childMention?[...new Set(ages)]:[]},date:multiDate?null:date,dateRole:multiDate?"range":date?(arrival?"arrival":"unspecified"):null,travelStyle:independent?"independent":privateStyle&&!negPrivate?"private":null};
}
