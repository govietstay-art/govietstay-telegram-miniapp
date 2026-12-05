// Published starting-price snapshot from the pinned GoVietStay website source. No live availability or final quote.
(function(){const catalog={
  "source": "https://github.com/govietstay-art/govietstay-main-website/blob/c5784263e27bd939965398b5f3938168ac9f4fda/app/ru/RussianHomeClient.tsx",
  "asOf": "2026-12-05",
  "currency": "VND",
  "combos": {
    "combo1": {
      "price": 2660000,
      "saving": 140000
    },
    "combo2": {
      "price": 2090000,
      "saving": 110000
    },
    "combo3": {
      "price": 3500000,
      "saving": 250000
    },
    "combo4": {
      "price": 3995000,
      "saving": 255000
    }
  },
  "tours": {
    "bana": {
      "adult": 1550000,
      "child": 1450000
    },
    "cham": {
      "adult": 950000,
      "child": null
    },
    "hoian": {
      "adult": 1250000,
      "child": 1000000
    },
    "hue": {
      "adult": 1450000,
      "child": 1250000
    }
  }
};for(const group of [catalog.combos,catalog.tours]){Object.values(group).forEach(Object.freeze);Object.freeze(group);}globalThis.GVS_PRICE_CATALOG=Object.freeze(catalog);})();

(function(){const source="https://www.govietstay.com/ru",endpoint="https://www.govietstay.com/api/public-prices",ttl=5*60*1000;let live=null,until=0,pending=null;
function validate(d,now=Date.now()){if(!d||d.version!==1||d.currency!=="VND"||d.source!==source||d.quoteType!=="reference_only"||typeof d.generatedAt!=="string")return null;const t=Date.parse(d.generatedAt);if(!Number.isFinite(t)||t>now+60000||now-t>ttl)return null;const out={combos:{},tours:{}};const price=n=>Number.isSafeInteger(n)&&n>0&&n<=100000000;for(const id of ["combo1","combo2","combo3","combo4"]){const a=d.combos?.[id];if(!a||!price(a.price)||!Number.isSafeInteger(a.saving)||a.saving<0||a.saving>a.price)return null;out.combos[id]=Object.freeze({price:a.price,saving:a.saving});}for(const id of ["bana","cham","hoian","hue"]){const a=d.tours?.[id];if(!a||!price(a.adult)||!(a.child===null||price(a.child)))return null;out.tours[id]=Object.freeze({adult:a.adult,child:a.child});}return Object.freeze({combos:Object.freeze(out.combos),tours:Object.freeze(out.tours),generatedAt:d.generatedAt});}
async function refresh({fetcher=fetch,url=endpoint,force=false}={}){if(!force&&current())return live;if(pending)return pending;pending=(async()=>{try{const r=await fetcher(url,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3500)});if(!r.ok)throw Error("unavailable");const d=validate(await r.json());if(!d)throw Error("invalid");live=d;until=Math.min(Date.now()+ttl,Date.parse(d.generatedAt)+ttl);return live;}catch{live=null;until=0;return null;}finally{pending=null;}})();return pending;}
function current(){return live&&Date.now()<until?live:null;}
globalThis.GVS_LIVE_PRICES=Object.freeze({validate,refresh,current,endpoint});})();
