// Optional shared Redis quota guard. No configured store = no paid request.
const lua="local d=tonumber(redis.call('GET',KEYS[1]) or '0')\nlocal m=tonumber(redis.call('GET',KEYS[2]) or '0')\nif not d or not m or d<0 or m<0 then return 0 end\nif d>=tonumber(ARGV[1]) or m>=tonumber(ARGV[2]) then return 0 end\nredis.call('INCR',KEYS[1])\nredis.call('EXPIRE',KEYS[1],172800)\nredis.call('INCR',KEYS[2])\nredis.call('EXPIRE',KEYS[2],3456000)\nreturn 1";
async function reserveAIQuota(env,fetcher=fetch,now=new Date()){
 try{
 const url=env.UPSTASH_REDIS_REST_URL||"";
 if(!/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/i.test(url)||!env.UPSTASH_REDIS_REST_TOKEN)return false;
 const day=now.toISOString().slice(0,10),month=day.slice(0,7);
 const signal=typeof AbortSignal!=="undefined"?AbortSignal.timeout(2500):undefined;
 // Shared namespace across instances and deployments; no user data sent.
 const r=await fetcher(url,{method:"POST",redirect:"error",headers:{Authorization:"Bearer "+env.UPSTASH_REDIS_REST_TOKEN,"Content-Type":"application/json"},body:JSON.stringify(["EVAL",lua,2,"gvs:ai:daily:"+day,"gvs:ai:monthly:"+month,30,300]),signal});
 if(!r.ok)return false;
 const body=await r.json();
 return body.result===1&&!body.error;
 }catch{return false;}
}
export {reserveAIQuota};
