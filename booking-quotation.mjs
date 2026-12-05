// Reference estimates only. Pinned public website rate snapshot; not live inventory or final quote.
const snapshot=Object.freeze({asOf:"2026-12-05",reviewBy:"2026-12-12",sourceBlob:"a721762ce5cd41e6b4b2c1c3da5df083c2065b5d",salesBlob:"1b741a074850cf4bffa90711dd012966101f4b1f",source:"https://www.govietstay.com/tours/phu-quoc",currency:"VND"});
const rates={
  "PQ-TRIP2": {
    "adult": 650000,
    "child": 450000,
    "name": "South Island Fishing & Snorkeling",
    "cable": false
  },
  "PQ-TRIP3": {
    "adult": 820000,
    "child": 570000,
    "name": "3 Islands by Boat",
    "cable": false
  },
  "PQ-TRIP4": {
    "adult": 1600000,
    "child": 1120000,
    "name": "3 Islands + Hon Thom Cable Car",
    "cable": true
  },
  "PQ-OPTION2": {
    "adult": 430000,
    "child": 300000,
    "name": "Sunset & Night Squid Fishing",
    "cable": false
  },
  "PQ-CANO": {
    "adult": 850000,
    "child": 590000,
    "name": "South Islands by Speedboat",
    "cable": false
  },
  "PQ-CABLE": {
    "adult": 1700000,
    "child": 1190000,
    "name": "4 Islands + Hon Thom Cable Car",
    "cable": true
  },
  "PQ-BBQ": {
    "adult": 1550000,
    "child": 1050000,
    "name": "2 Islands + Snorkeling + Sunset BBQ",
    "cable": false
  },
  "PQ-LUXURY": {
    "adult": 1320000,
    "child": 920000,
    "name": "Luxury 3 Islands by Speedboat",
    "cable": false
  },
  "PQ-ISLAND-LIFE": {
    "adult": 1700000,
    "child": 1190000,
    "name": "Discover Island Life",
    "cable": false
  },
  "PQ-CAMPING": {
    "adult": 1940000,
    "child": 1360000,
    "name": "May Rut Trong Camping 2D1N",
    "cable": false
  },
  "PQ-LAND1": {
    "adult": 620000,
    "child": 430000,
    "name": "South Phu Quoc — Top 8 Sightseeing",
    "cable": false
  },
  "PQ-LAND2": {
    "adult": 990000,
    "child": 690000,
    "name": "North Phu Quoc + Kayaking + Lunch",
    "cable": false
  },
  "PQ-LAND4": {
    "adult": 1480000,
    "child": 1250000,
    "name": "Cable Car + South Phu Quoc",
    "cable": true
  }
};
const privateIds=["PQ-PRIVATE2","PQ-PRIVATE3","PQ-PRIVATE4","PQ-PRIVATE-CUSTOM"];

const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const validDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T00:00:00Z"))&&new Date(Date.parse(x+"T00:00:00Z")).toISOString().slice(0,10)===x;
export function estimatePhuQuoc(input={},now=Date.now()){
 const manual=reason=>({ok:false,status:"manual_quote_required",reason});
 if(!Number.isFinite(now))return manual("invalid_clock");
 const today=new Date(now+7*3600000).toISOString().slice(0,10);
 if(today<snapshot.asOf||today>=snapshot.reviewBy)return manual("rate_review_required");
 const {productCode,format,guideLanguage,date,adults,children,childAges}=input;
 if(privateIds.includes(productCode)||format!=="join_in")return manual("private_or_custom");
 if(!own(rates,productCode))return manual("unknown_product");
 if(guideLanguage!=="en")return manual("guide_language_requires_confirmation");
 if(!validDate(date)||date<today||date>"2027-12-31")return manual("travel_date_requires_confirmation");
 if(!Number.isInteger(adults)||adults<1||!Number.isInteger(children)||children<0||adults+children>40)return manual("party_requires_confirmation");
 if(!Array.isArray(childAges)||childAges.length!==children||childAges.some(a=>!Number.isInteger(a)||a<0||a>17))return manual("child_ages_required");
 const r=rates[productCode];
 if(children>0&&r.cable)return manual("cable_car_child_age_height_review");
 if(childAges.some(a=>a<4||a>9))return manual("child_tariff_requires_confirmation");
 // Do not take prices, discounts, deposits or payment status from model/user input.
 const adultSubtotal=adults*r.adult,childSubtotal=children*r.child,total=adultSubtotal+childSubtotal;
 const estimatedDeposit=Math.round(total*0.30);
 return {ok:true,status:"reference_only",productCode,name:r.name,date,currency:"VND",adults,children,adultRate:r.adult,childRate:r.child,adultSubtotal,childSubtotal,total,estimatedDeposit,estimatedRemaining:total-estimatedDeposit,source:snapshot.source,sourceBlob:snapshot.sourceBlob,asOf:snapshot.asOf,reviewBy:snapshot.reviewBy,availabilityVerified:false,paymentRequested:false,depositPaidVerified:false,requires:["supplier availability","child tariff where applicable","pickup area and surcharges","holiday surcharges","current cancellation terms","final written quote"]};
}
export function quotationCatalog(){return {priced:Object.keys(rates),manual:[...privateIds],snapshot:{...snapshot}};}
