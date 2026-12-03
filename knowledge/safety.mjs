// Public emergency directory, kept separately from private data and sales knowledge.
export const DIRECTORY = Object.freeze({
 reviewedOn:"2026-12-03",
 reviewDue:"2027-01-02",
 localSource:"https://www.gov.uk/foreign-travel-advice/vietnam/getting-help",
 consularSource:"https://www.kdmid.ru/info-for-traveling-abroad/kontaktnye-dannye-rossiyskikh-zagranuchrezhdeniy-/",
 officesSource:"https://www.kdmid.ru/docs/vietnam/russian-consular-offices/",
 local:[{number:"112",ru:"Экстренная помощь / спасение",en:"Emergency rescue",vi:"Cứu nạn khẩn cấp"},{number:"113",ru:"Полиция",en:"Police",vi:"Công an"},{number:"114",ru:"Пожарная служба",en:"Fire and rescue",vi:"Cứu hỏa và cứu hộ"},{number:"115",ru:"Скорая помощь",en:"Ambulance",vi:"Cấp cứu y tế"}],
 russian:[{city:"hanoi",number:"+84913237330",site:"https://vietnam.mid.ru/"},{city:"danang",number:"+84947200094",site:"https://rusconsdanang.mid.ru/",address:"22 Trần Phú, Đà Nẵng"},{city:"hcmc",number:"+84903084588",site:"https://rusconshcm.mid.ru/",address:"40 Bà Huyện Thanh Quan, TP.HCM"}]
});
export function safetyKind(raw){
 const t=String(raw||"").toLowerCase().replace(/ё/g,"е");
 if(/(?:\b(?:ambulance|heart attack|can't breathe|cannot breathe|unconscious|drowning|emergency|serious accident)\b|скорая|не дышит|без сознания|утопа|срочная помощь|серьезная авария|cấp cứu|không thở|bất tỉnh|đuối nước|tai nạn nghiêm trọng)/iu.test(t))return "urgent";
 if(/(?:\b(?:lost|stolen|missing) (?:my |a )?passport\b|потер\p{L}*\s+паспорт|украл\p{L}*\s+паспорт|паспорт\s+потер\p{L}*|mất hộ chiếu)/iu.test(t))return "passport";
 if(/(?:\b(?:embassy|consulate|consular)\b|посольств|консульств|консульск|đại sứ quán|lãnh sự quán)/iu.test(t))return "consular";
 if(/(?:\b(?:emergency numbers?|police number|fire service)\b|номер полиции|номер скорой|экстренн\p{L}*\s+номер|số khẩn cấp|số công an)/iu.test(t))return "directory";
 return null;
}
export function safetyReply(kind,lang="en",{today=new Date().toISOString().slice(0,10)}={}){
 if(!["urgent","passport","consular","directory"].includes(kind))return null;
 const l=["en","ru","vi"].includes(lang)?lang:"en";
 const intro={ru:{urgent:"Если есть непосредственная опасность, немедленно звоните в местную экстренную службу. Не ждите ответа в чате.",passport:"При утрате паспорта обратитесь в местную полицию и российское консульство, уточните порядок получения документа для возвращения. Сохраните подтверждение обращения; не публикуйте паспортные данные.",consular:"Граждане России могут обратиться в соответствующее консульское учреждение. Уточните консульский округ и порядок записи на официальном сайте.",directory:"Экстренные службы Вьетнама:"},en:{urgent:"If there is immediate danger, call local emergency services now. Do not wait for a chat response.",passport:"Report a lost passport to local police and contact the relevant Russian consular office for replacement travel-document instructions. Keep the report and do not post passport details publicly.",consular:"Russian citizens can contact the relevant consular office. Confirm jurisdiction and appointment requirements on the official website.",directory:"Vietnam emergency services:"},vi:{urgent:"Nếu có nguy hiểm ngay lúc này, gọi cơ quan cấp cứu địa phương ngay. Không chờ phản hồi trong chat.",passport:"Báo mất hộ chiếu với công an địa phương và liên hệ cơ quan lãnh sự Nga phù hợp để hỏi thủ tục giấy tờ thay thế. Giữ biên nhận; không công khai dữ liệu hộ chiếu.",consular:"Công dân Nga liên hệ cơ quan lãnh sự phù hợp. Kiểm tra địa bàn phụ trách và lịch hẹn trên website chính thức.",directory:"Các số khẩn cấp tại Việt Nam:"}}[l][kind];
 const calls=DIRECTORY.local.map(r=>r.number+" — "+r[l]).join("\n");
 const heading={ru:"Телефоны российских учреждений только для чрезвычайных ситуаций (не для обычной записи):",en:"Russian diplomatic emergency numbers only (not routine appointments):",vi:"Số khẩn cấp của cơ quan đại diện Nga (không dùng đặt lịch thông thường):"}[l];
 const offices=DIRECTORY.russian.map(r=>({ru:{hanoi:"Ханой",danang:"Дананг",hcmc:"Хошимин"},en:{hanoi:"Hanoi",danang:"Da Nang",hcmc:"Ho Chi Minh City"},vi:{hanoi:"Hà Nội",danang:"Đà Nẵng",hcmc:"TP.HCM"}}[l][r.city])+" — "+r.number+" · "+r.site).join("\n");
 const phrase={ru:"Покажите местному жителю: «Xin hãy gọi cấp cứu/công an giúp tôi. Tôi là khách nước ngoài. Địa chỉ của tôi là…»",en:"Show a local person: “Xin hãy gọi cấp cứu/công an giúp tôi. Tôi là khách nước ngoài. Địa chỉ của tôi là…”",vi:"Nhờ người địa phương gọi hỗ trợ và cung cấp vị trí chính xác."}[l];
 const stale=today>=DIRECTORY.reviewDue?({ru:"Контакты требуют повторной проверки на официальном сайте.",en:"Contacts are due for re-verification on the official website.",vi:"Đã đến hạn kiểm tra lại số liên hệ trên trang chính thức."}[l]+"\n"):"";
 return {text:[intro,calls,phrase,heading,stale+offices,DIRECTORY.consularSource].join("\n\n"),showButtons:false,kind};
}
