// Aggregate learning signals. No customer text, ID, or booking data leaves the classifier.
function classifyLearning(input){
 const lang=["ru","en","vi"].includes(input.language)?input.language:"other";
 const q=typeof input.text==="string"?input.text.normalize("NFKC").toLowerCase().replace(/ё/g,"е").slice(0,1500):"";
 const knownTopics=["bana","cham","hoian","hue","airport","visa","phuquoc","cruise","combo","price","booking","policy","medicine","contact","transport","money","esim","hotel"];
 const topic=knownTopics.includes(input.topic)?input.topic:"other";
 const act=String(input.action||"");
 const outcome=input.delivered===false ? "delivery_failed"
  : ["fallback","ai_first_unavailable","catalog_handoff"].includes(act) ? "unanswered"
  : act==="pending_followup" ? "followup_processed"
  : act==="ai_first_answer"||act==="public_verified_local"||/^(consultation_|knowledge_guide|intent_)/.test(act) ? "answer_attempted"
  : ["greeting","welcome_v8","menu"].includes(act) ? "greeting" : "other";
 // Suppress only the negated fragment, not a later explicit correction.
 const feedback=q.replace(/(?:^|[^\p{L}])(?:не (?:неверно|неправильно|ошибка)|not (?:incorrect|inaccurate|wrong)|không (?:sai|nhầm))(?!\p{L})/gu," ");
 const correction=/(?:^|[^\p{L}])(?:вы ошиблись|это не так|no,\s*that[’']s wrong|not correct|incorrect|inaccurate|wrong answer|not helpful|does not answer|you (?:mixed up|got .{1,30} wrong)|неверно|неправильно|это ошибка|вы перепутали|не помог\p{L}*|не ответ\p{L}*|sai rồi|không đúng|bạn nhầm|nhầm ngày)(?!\p{L})/u;
 // Narrow Chinese date/time corrections; keep storage enums and six-field payload unchanged.
 // Whole-message assertion only: do not classify questions, quoted or negated phrases as corrections.
 const zhCorrection=/^(?:(?:你|您)(?:弄|搞|[記记]|[說说]|[寫写])[錯错](?:了)?(?:日期|[時时][間间])(?:了)?|(?:你|您)把(?:日期|[時时][間间])(?:弄|搞|[記记]|[說说]|[寫写])[錯错]了)[。！!.\s]*$/u;
 const kind=q.startsWith("/")?"command":
  (correction.test(feedback)||zhCorrection.test(q))?"negative_feedback":
  /^(thanks|thank you|спасибо|благодарю|cảm ơn)[.! ]*$/.test(q)?"positive_feedback":
  /^(actually|in fact|just to let you know|на самом деле|к сведению|вообще-то|thực ra)(?!\p{L})/u.test(q)?"customer_information":
  /^(and|what about|how about|а|còn|nếu)\s/u.test(q)?"followup":
  /\?|^(how|what|where|when|why|which|can|could|is|are|do|does|will|сколько|где|как|когда|почему|можно|что|какой|bao nhiêu|ở đâu|khi nào|tại sao)(?!\p{L})/u.test(q)?"question":"statement";
 // Aggregate categories only. Never put raw text, identities, dates, or amounts in an event.
 const priority=outcome==="delivery_failed"||outcome==="unanswered"||kind==="negative_feedback"?"review":kind==="customer_information"?"verify":kind==="positive_feedback"?"reinforce":"observe";
 return {v:1,language:lang,topic,kind,outcome,priority};
}
async function recordLearning(input){
 const event=classifyLearning(input);
 // Off until a verified privacy notice, retention policy and destination are configured.
 if(process.env.GVS_LEARNING_MODE!=="anonymous_log"&&process.env.GVS_LEARNING_MODE!=="database")return false;
 if(process.env.GVS_LEARNING_MODE==="anonymous_log"){console.info("GVS_LEARNING_V1",JSON.stringify(event));return true;}
 const url=process.env.GVS_LEARNING_SUPABASE_URL,key=process.env.GVS_LEARNING_SERVER_KEY;
 if(!url||!key)return false;
 try{const base=new URL(url);if(base.protocol!=="https:"||!base.hostname.endsWith(".supabase.co"))return false;
 const response=await fetch(new URL("/rest/v1/gvs_learning_events",base),{method:"POST",redirect:"error",headers:{"apikey":key,"Authorization":"Bearer "+key,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(event),signal:AbortSignal.timeout(500)});
 if(!response.ok)console.warn("GVS_LEARNING_WRITE_FAILED",response.status);return response.ok;
 }catch{console.warn("GVS_LEARNING_WRITE_FAILED");return false;}
}
// AI-first collection is separately off by default, even if legacy learning
// is active. Only the existing six-field aggregate can leave this module.
async function recordAiTurn(input) {
 if (process.env.GVS_AI_FIRST_LEARNING_ENABLED !== "1") return false;
 if (!["ai_first_unavailable","ai_first_answer","catalog_handoff"].includes(input.action)) return false;
 return recordLearning(input);
}
globalThis.GVS_LEARNING={classifyLearning,recordLearning,recordAiTurn};
