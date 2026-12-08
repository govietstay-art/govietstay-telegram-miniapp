// GoVietStay service catalog for the AI consultant.
// Distilled from real operated bookings (2026-09 .. 2027-04), anonymized:
// no guest names, hotels, phone numbers or booking codes. No prices here:
// prices stay on the deterministic legacy route and are confirmed by the team.
// Russian/English/Vietnamese wording: pending native review.
(() => {
const CHECKED = "2026-12-08";
const REVIEW_BY = "2027-03-08";
const SOURCE = "https://www.govietstay.com/";
const records = [
 {
  id: "cat-contact", city: "any", topic: "contact",
  en: "Guests reach the GoVietStay team by writing in this chat or tapping the 'Contact GoVietStay on WhatsApp' button shown under this answer. The team replies personally and confirms itinerary, price and availability before anything is booked.",
  ru: "Связаться с командой GoVietStay можно прямо в этом чате или кнопкой «Связаться в WhatsApp» под этим ответом. Команда отвечает лично и до бронирования подтверждает программу, цену и наличие мест.",
  vi: "Khách liên hệ đội ngũ GoVietStay bằng cách nhắn trong chat này hoặc bấm nút 'Liên hệ GoVietStay qua WhatsApp' bên dưới câu trả lời. Đội ngũ trả lời trực tiếp và xác nhận lịch trình, giá, chỗ trước khi đặt."
 },
 {
  id: "cat-overview", city: "any", topic: "overview",
  en: "GoVietStay is a local team based in Da Nang that specializes in private trips tailored to each guest. Services we operate: private cars and airport transfers; private and small-group day tours with English, Russian, Italian or Chinese-speaking guides (guide language confirmed per date); custom day-by-day itineraries; shore excursions for cruise guests at Chan May port; ticket and hotel stay support; help for independent travelers. Main areas: Da Nang, Hoi An, Hue, Phu Quoc, Saigon, Mui Ne, Ho Tram, Long Thanh airport and the Chan May and Phu My cruise ports; Hanoi on request.",
  ru: "GoVietStay — местная команда из Дананга, специализируемся на индивидуальных поездках под каждого гостя. Что мы организуем: машины с водителем и трансферы из аэропорта; индивидуальные и мини-групповые экскурсии с гидом на английском, русском, итальянском или китайском (язык гида подтверждаем на дату); программы по дням под вас; экскурсии для круизных туристов из порта Тянмай; помощь с билетами и проживанием; советы для самостоятельных путешественников. Направления: Дананг, Хойан, Хюэ, Фукуок, Сайгон, Муйне, Хочам, аэропорт Лонгтхань, круизные порты Тянмай и Фуми; Ханой — по запросу.",
  vi: "GoVietStay là đội ngũ địa phương tại Đà Nẵng, chuyên tổ chức tour riêng theo từng khách. Dịch vụ bên mình: xe riêng và đưa đón sân bay; tour riêng và tour nhóm nhỏ với HDV tiếng Anh, Nga, Ý hoặc Trung (xác nhận theo ngày); lịch trình riêng theo từng ngày; tour cho khách tàu biển cập cảng Chân Mây; hỗ trợ vé và lưu trú; tư vấn khách tự túc. Khu vực: Đà Nẵng, Hội An, Huế, Phú Quốc, Sài Gòn, Mũi Né, Hồ Tràm, sân bay Long Thành, cảng tàu Chân Mây và Phú Mỹ; Hà Nội theo yêu cầu."
 },
 {
  id: "cat-danang", city: "dn", topic: "tours",
  en: "Our Da Nang / Hoi An day trips: Ba Na Hills and Golden Bridge (group tour, or private car with cable-car tickets and buffet lunch); Linh Ung Lady Buddha + Marble Mountains + Hoi An; Hoi An old town + Bay Mau coconut forest with basket boat; Cham Island speedboat with snorkeling and lunch (weather and port permission dependent); private car for Da Nang city and Hai Van Pass. We also have 2–3 day combos mixing mountains, sea, Hoi An and Hue. Russian-speaking guide can be requested.",
  ru: "Наши экскурсии из Дананга и Хойана: Бана Хиллс и Золотой мост (групповая или на отдельной машине с билетами на канатку и обедом-буфетом); Леди Будда Линь Ынг + Мраморные горы + Хойан; старый Хойан + кокосовый лес Бай Мау с лодками-корзинами; остров Чам на скоростном катере со снорклингом и обедом (зависит от погоды и разрешения порта); отдельная машина по Данангу и через перевал Хайван. Есть комбо на 2–3 дня: горы, море, Хойан и Хюэ. Русскоговорящего гида можно запросить.",
  vi: "Tour trong ngày ở Đà Nẵng / Hội An: Bà Nà Hills và Cầu Vàng (tour ghép hoặc xe riêng kèm vé cáp treo, buffet trưa); Linh Ứng + Ngũ Hành Sơn + Hội An; phố cổ Hội An + rừng dừa Bảy Mẫu đi thuyền thúng; Cù Lao Chàm cano, lặn ngắm san hô, ăn trưa (tùy thời tiết và cảng); xe riêng tham quan Đà Nẵng và đèo Hải Vân. Có combo 2–3 ngày kết hợp núi, biển, Hội An, Huế. Có thể yêu cầu HDV tiếng Nga."
 },
 {
  id: "cat-hue", city: "hue", topic: "tours",
  en: "Our Hue day tour runs from Da Nang or Hoi An through the Hai Van tunnel: Imperial City, Thien Mu Pagoda on the Perfume River, often Khai Dinh tomb, with lunch of local specialities. Options: full tour with guide (Russian, English and Italian groups operated), or private car with driver only if you prefer to explore yourself. Hue involves walking; tell us about mobility needs.",
  ru: "Наша экскурсия в Хюэ — из Дананга или Хойана через туннель Хайван: Императорский город, пагода Тхьен Му на Ароматной реке, часто гробница Кхай Динь, обед с местными блюдами. Варианты: полная программа с гидом (водили группы на русском, английском и итальянском) или только машина с водителем, если хотите гулять сами. В Хюэ много ходьбы — сообщите, если нужна адаптация.",
  vi: "Tour Huế trong ngày từ Đà Nẵng hoặc Hội An qua hầm Hải Vân: Đại Nội, chùa Thiên Mụ bên sông Hương, thường có lăng Khải Định, ăn trưa đặc sản. Có 2 lựa chọn: tour trọn gói có HDV (đã phục vụ khách Nga, Anh, Ý) hoặc chỉ xe riêng và tài xế để khách tự tham quan. Huế đi bộ nhiều, khách có hạn chế vận động nên báo trước."
 },
 {
  id: "cat-cruise", city: "cruise", topic: "tours",
  en: "For cruise guests at Chan May port we run private shore excursions timed to the ship: Hue (Imperial City, Thien Mu, Khai Dinh), or Da Nang (Marble Mountains, My Khe beach) via the Hai Van tunnel, with photo stops at Lap An lagoon and Lang Co bay. Driver meets you at the port main gate (about 350 m walk from the ship). Cars from 4 to 16 seats, guide optional. We plan a safe buffer before all-aboard time.",
  ru: "Для круизных туристов в порту Тянмай делаем индивидуальные экскурсии под расписание лайнера: Хюэ (Императорский город, Тхьен Му, Кхай Динь) или Дананг (Мраморные горы, пляж Микхе) через туннель Хайван, с остановками у лагуны Лап Ан и залива Ланг Ко. Водитель встречает у главных ворот порта (около 350 м пешком от судна). Машины от 4 до 16 мест, гид по желанию. Возвращаемся с запасом до отправления судна.",
  vi: "Khách tàu biển cập cảng Chân Mây: tour riêng canh theo giờ tàu — Huế (Đại Nội, Thiên Mụ, Khải Định) hoặc Đà Nẵng (Ngũ Hành Sơn, biển Mỹ Khê) qua hầm Hải Vân, dừng chụp ảnh đầm Lập An, vịnh Lăng Cô. Tài xế đón ở cổng chính cảng (khách đi bộ khoảng 350 m). Xe 4–16 chỗ, HDV tùy chọn. Luôn về cảng sớm, có thời gian dự phòng."
 },
 {
  id: "cat-phuquoc", city: "pq", topic: "tours",
  en: "Our Phu Quoc tours: South — Hon Thom cable car (Aquatopia, beach time), Sunset Town, Kiss Bridge and the Kiss of the Sea evening show; North — Starfish Beach (short canoe from Rach Vem), Ganh Dau, Grand World, Soc Nau mud bath, basket boat at Cua Can; 3 or 4 islands speedboat with snorkeling; sunset and night squid fishing; culture and history day (fish sauce house, pepper farm, sim wine, pearl farm, Ho Quoc Pagoda, Phu Quoc prison); VinWonders and Safari; private airport car. Private car with English, Russian or Chinese-speaking guide, or a guide only.",
  ru: "Наши экскурсии на Фукуоке: юг — канатная дорога на Хон Тхом (аквапарк Aquatopia, пляж), Sunset Town, Мост поцелуев и вечернее шоу Kiss of the Sea; север — пляж Морских звёзд (короткий катер от Рач Вем), Ганьзау, Grand World, грязевые ванны Сок Нау, лодки-корзины в Куа Кан; 3 или 4 острова на скоростном катере со снорклингом; закат и ночная рыбалка на кальмаров; день культуры и истории (фабрика рыбного соуса, перечная ферма, вино из сима, жемчужная ферма, пагода Хо Куок, тюрьма Фукуока); VinWonders и Сафари; трансфер из аэропорта. Отдельная машина с гидом на английском, русском или китайском — или только гид.",
  vi: "Tour Phú Quốc bên mình: Nam đảo — cáp treo Hòn Thơm (Aquatopia, tắm biển), Sunset Town, Cầu Hôn, show Kiss of the Sea; Bắc đảo — Bãi Sao Biển (cano ngắn từ Rạch Vẹm), Gành Dầu, Grand World, tắm bùn Sóc Nâu, thuyền thúng Cửa Cạn; cano 3 hoặc 4 đảo lặn ngắm san hô; ngắm hoàng hôn và câu mực đêm; tour văn hóa lịch sử (nhà thùng nước mắm, vườn tiêu, rượu sim, ngọc trai, chùa Hộ Quốc, nhà tù Phú Quốc); VinWonders và Safari; xe đón sân bay. Xe riêng với HDV tiếng Anh, Nga, Trung, hoặc chỉ thuê HDV."
 },
 {
  id: "cat-transfer", city: "any", topic: "transfer",
  en: "Private cars with driver: airport pickups in Da Nang, Hoi An, Hue and Phu Quoc (a short supermarket stop can be added), city-to-city transfers such as Da Nang–Hoi An or Da Nang–Hue, and full-day cars for your own route. 4, 7 and 16-seat vehicles; we count luggage and the guide seat when choosing the car. Price depends on route, vehicle and time, and is confirmed by our team.",
  ru: "Машины с водителем: встреча в аэропортах Дананга, Хойана, Хюэ и Фукуока (можно добавить короткую остановку в супермаркете), трансферы между городами, например Дананг–Хойан или Дананг–Хюэ, и машина на весь день по вашему маршруту. Машины на 4, 7 и 16 мест; при выборе учитываем багаж и место гида. Цена зависит от маршрута, машины и времени — её подтверждает команда.",
  vi: "Xe riêng có tài xế: đón sân bay Đà Nẵng, Hội An, Huế, Phú Quốc (có thể ghé siêu thị ngắn), đưa đón liên tỉnh như Đà Nẵng–Hội An, Đà Nẵng–Huế, và thuê xe trọn ngày theo lịch trình riêng. Xe 4, 7, 16 chỗ; tính cả hành lý và ghế HDV khi chọn xe. Giá tùy tuyến, loại xe, thời gian và do đội ngũ xác nhận."
 },
 {
  id: "cat-hanoi", city: "hn", topic: "tours",
  en: "In Hanoi we have operated a city tour with a Russian-speaking guide. Other northern trips are arranged on request; our team confirms what is possible for your dates.",
  ru: "В Ханое мы проводили обзорную экскурсию с русскоговорящим гидом. Другие поездки по северу организуем по запросу — команда подтвердит, что возможно на ваши даты.",
  vi: "Ở Hà Nội bên mình đã làm city tour với HDV tiếng Nga. Các tuyến miền Bắc khác làm theo yêu cầu; đội ngũ sẽ xác nhận theo ngày của khách."
 },
 {
  id: "cat-south", city: "south", topic: "tours",
  en: "In southern Vietnam we organize private trips built around each guest: Saigon (city, food and culture, Cu Chi tunnels or Mekong Delta day trips), Mui Ne (sand dunes at sunrise, fishing village, Fairy Stream, jeep tours, kitesurf beaches), Ho Tram (quiet beach, forest, Binh Chau hot springs), transfers between them, and the new Long Thanh airport (arrivals, transfers, last-day experiences before a flight). Choose independent travel with our help, a private driver, or a private guided day.",
  ru: "На юге Вьетнама мы организуем индивидуальные поездки под каждого гостя: Сайгон (город, еда и культура, туннели Кучи или дельта Меконга), Муйне (дюны на рассвете, рыбацкая деревня, Красный ручей, джип-туры, пляжи для кайта), Хочам (тихий пляж, лес, горячие источники Биньтяу), трансферы между ними и новый аэропорт Лонгтхань (встреча, трансферы, последний день перед вылетом). Самостоятельно с нашей помощью, с личным водителем или с гидом.",
  vi: "Ở miền Nam bên mình chuyên tổ chức chuyến đi riêng theo từng khách: Sài Gòn (thành phố, ẩm thực, văn hóa, Củ Chi hoặc miền Tây), Mũi Né (đồi cát lúc bình minh, làng chài, Suối Tiên, tour jeep, biển lướt ván diều), Hồ Tràm (biển yên tĩnh, rừng, suối nước nóng Bình Châu), đưa đón giữa các nơi và sân bay Long Thành mới (đón khách, đưa đón, trải nghiệm ngày cuối trước chuyến bay). Khách tự đi có hỗ trợ, thuê xe riêng hoặc tour riêng có HDV."
 },
 {
  id: "cat-phumy", city: "pm", topic: "tours",
  en: "For cruise passengers at Phu My / Cai Mep and Phuoc An ports we arrange independent private shore excursions and transfers through one local contact: Saigon for longer calls (the port is about 80 km from the city), or Vung Tau and the coast for shorter calls. Berth, guide language, vehicle and price are confirmed for each call, with a safe return before all-aboard time.",
  ru: "Для круизных пассажиров в портах Фуми / Каймеп и Фыокан организуем индивидуальные экскурсии и трансферы через одного местного координатора: Сайгон при долгой стоянке (порт примерно в 80 км от города) или Вунгтау и побережье при короткой. Причал, язык гида, машина и цена подтверждаются под каждую стоянку, возвращаемся с запасом до отправления.",
  vi: "Khách tàu biển cập cảng Phú Mỹ / Cái Mép và Phước An: bên mình tổ chức tour riêng và đưa đón qua một đầu mối địa phương — Sài Gòn nếu tàu đậu lâu (cảng cách trung tâm khoảng 80 km), hoặc Vũng Tàu và vùng biển nếu đậu ngắn. Bến, ngôn ngữ HDV, xe và giá xác nhận theo từng chuyến, luôn về tàu sớm."
 },
 {
  id: "cat-other-areas", city: "other", topic: "tours",
  en: "In Nha Trang we do not have a fixed tour list yet. We can still help with private cars, transfers and a custom day plan on request; our team checks and confirms each request.",
  ru: "В Нячанге у нас пока нет фиксированного списка экскурсий. Но по запросу поможем с машиной, трансфером и программой на день — команда проверит и подтвердит запрос.",
  vi: "Ở Nha Trang bên mình chưa có danh sách tour cố định. Vẫn hỗ trợ xe riêng, đưa đón và lịch trình riêng theo yêu cầu; đội ngũ kiểm tra và xác nhận từng yêu cầu."
 }
];
const cities = [
 ["dn", /da\s*nang|đà nẵng|дананг|hoi\s*an|hội an|хойан|ba\s*na|bà nà|бана|golden bridge|золот\S* мост|cầu vàng|cham island|cù lao chàm|острова? чам|marble|ngũ hành|мраморн|hai\s*van|hải vân|хайван|coconut|rừng dừa|кокосов/iu],
 ["hue", /\bhue\b|huế|хюэ|imperial city|đại nội|императорск/iu],
 ["cruise", /cruise|chan\s*may|chân mây|тянмай|чан май|круиз|лайнер|tàu biển|du thuyền|shore excursion/iu],
 ["pq", /phu\s*quoc|phú quốc|фукуок|hon\s*thom|hòn thơm|хон тхом|sunset town|grand world|vinwonders|safari|сафари|squid|кальмар|câu mực/iu],
 ["hn", /hanoi|ha noi|hà nội|ханой/iu],
 ["pm", /phu\s*my|phú mỹ|cai\s*mep|cái mép|phuoc\s*an|phước an|фуми|фу ми|каймеп|фыокан|vung\s*tau|vũng tàu|вунгтау/iu],
 ["south", /mui\s*ne|mũi né|муйн|saigon|sài gòn|ho chi minh|hồ chí minh|hcmc|хошимин|сайгон|phan thiet|phan thiết|фантьет|ho\s*tram|hồ tràm|хочам|хо трам|long\s*thanh|long thành|лонгтхань|лонг тхань|cu\s*chi|củ chi|кучи|mekong|mê kông|меконг|miền tây/iu],
 ["other", /nha\s*trang|нячанг/iu]
];
const serviceWords = /tour|excursion|trip|day trip|itinerary|guide|private car|car with driver|driver|transfer|pick ?up|airport|what (?:do|can) you (?:offer|do)|your services|govietstay|go viet stay|interesting|what (?:can|should) (?:we|i) (?:do|see|visit)|how (?:do|can) (?:we|i) get to|экскурс|тур(?![а-я])|туры|тура|добрат|доехать|что (?:можно )?(?:посмотреть|посетить|сделать)|куда (?:съездить|сходить)|гид|машин|водител|трансфер|встрет|аэропорт|что (?:вы )?(?:предлага|можете)|ваши услуг|интересн|программ|tour|tua|hướng dẫn viên|hdv|xe riêng|đưa đón|sân bay|lịch trình|dịch vụ|có gì|thú vị|đi đâu|chơi gì|nên đi|đi .{1,20} thế nào/iu;
const transferWords = /transfer|pick ?up|airport|private car|car with driver|driver|трансфер|аэропорт|машин|водител|đưa đón|sân bay|xe riêng|thuê xe/iu;
const contactWords = /contact|reach (?:you|the team)|whatsapp|talk to (?:a )?(?:human|person|team)|how (?:do|can) i book|связат|контакт|написать (?:вам|менеджер)|как (?:с вами|забронировать)|liên hệ|liên lạc|gặp người|đặt (?:tour|như thế nào)|book (?:with|through) you/iu;
const sensitive = /passport|credit card|card number|password|otp\b|паспорт|номер карты|парол|hộ chiếu|số thẻ|mật khẩu/iu;
function retrieve({question, lang, trip = null, now = Date.now()}) {
 if (!["en", "ru", "vi"].includes(lang) || typeof question !== "string" || question.length > 800 || sensitive.test(question)) return [];
 const today = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
 if (today < CHECKED || today >= REVIEW_BY) return [];
 const q = question.normalize("NFC").replace(/ё/gi, "е");
 const wantsContact = contactWords.test(q);
 const wantsService = serviceWords.test(q) || cities[2][1].test(q) || /phu\s*my|phú mỹ|cai\s*mep|cái mép|phuoc\s*an|phước an|фуми|каймеп|фыокан/iu.test(q);
 let hits = cities.filter(([, r]) => r.test(q)).map(([id]) => id);
 if (!hits.length && wantsService && typeof trip?.destination === "string") {
  hits = cities.filter(([, r]) => r.test(trip.destination)).map(([id]) => id);
 }
 if (hits.includes("pm")) hits = hits.filter(c => c !== "cruise");
 const pick = [];
 const add = id => { const r = records.find(x => x.id === id); if (r && !pick.includes(r)) pick.push(r); };
 if (wantsService || wantsContact) {
  if (hits.length) {
   if (transferWords.test(q)) add("cat-transfer");
   for (const city of hits.slice(0, 2)) add(records.find(x => x.city === city && x.topic === "tours")?.id);
  } else if (wantsService) {
   add(transferWords.test(q) ? "cat-transfer" : "cat-overview");
  }
  if (wantsContact) add("cat-contact");
 }
 return pick.slice(0, 3).map(r => ({id: r.id, text: r[lang], source: SOURCE, checked: CHECKED, reviewBy: REVIEW_BY, catalog: true}));
}
globalThis.GVS_SERVICE_CATALOG = Object.freeze({version: "20261209-catalog-v2", records: Object.freeze(records.map(r => Object.freeze({...r}))), retrieve});
})();
