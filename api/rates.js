import { getReferenceRate } from "../knowledge/fx.mjs";
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 if(req.method!=="GET")return res.status(405).json({ok:false,error:"method_not_allowed"});
 const rate=await getReferenceRate();
 if(!rate)return res.status(503).json({ok:false,error:"reference_unavailable",source:"https://www.cbr.ru/eng/currency_base/daily/"});
 res.setHeader("Cache-Control","public, s-maxage=300, max-age=60");
 return res.status(200).json({ok:true,...rate});
}
