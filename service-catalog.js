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
// Consulting playbook: how the owner actually advises guests (distilled from real, anonymized
// consultations). Matched by situation, added after the service records.
const playbook = [
 {
  id: "pb-cruise-timing", when: /cruise|chan\s*may|chân mây|тянмай|круиз|лайнер|tàu biển|du thuyền|all.?aboard|phu\s*my|phú mỹ|фуми/iu,
  en: "How we plan cruise days: we work back from the ship's official all-aboard time and keep a safety margin (many guests like to be back an hour early). From Chan May, Hoi An can take close to three hours each way, so for a short call we honestly recommend Hue instead: closer, more time to explore, calmer return. The driver and guide wait outside the main port gate; the walk from the ship is roughly 350–500 m depending on the berth.",
  ru: "Как мы планируем круизный день: считаем назад от официального времени all aboard и оставляем запас (многие гости хотят вернуться за час). Из Тянмая до Хойана бывает почти три часа в одну сторону, поэтому при короткой стоянке честно советуем Хюэ: ближе, больше времени на осмотр, спокойное возвращение. Водитель и гид ждут у главных ворот порта; пешком от судна около 350–500 м в зависимости от причала.",
  vi: "Cách bên mình lên lịch cho khách tàu: tính ngược từ giờ all-aboard chính thức và luôn chừa thời gian dự phòng (nhiều khách muốn về sớm một tiếng). Từ Chân Mây đi Hội An có thể gần ba tiếng mỗi chiều, nên nếu tàu đậu ngắn bên mình thật lòng khuyên đi Huế: gần hơn, tham quan thoải mái, về tàu an toàn. Tài xế và HDV đợi ở cổng chính cảng; khách đi bộ khoảng 350–500 m tùy bến."
 },
 {
  id: "pb-pq-hotel-location", when: /phu\s*quoc|phú quốc|фукуок/iu,
  en: "Phu Quoc planning tip: hotels in the north (Vinpearl, Melia, Grand World area) are far from the southern sights (Hon Thom cable car, Sunset Town). Group tours from the north may add a transfer surcharge, so a private car is often more comfortable. A full south day with Hon Thom, Sunset Town and the Kiss of the Sea show can end around 11 pm. January is high season: book car, guide, cable car and show early.",
  ru: "Совет по Фукуоку: отели на севере (Vinpearl, Melia, район Grand World) далеко от южных мест (канатка на Хон Тхом, Sunset Town). Для групповых туров с севера может быть доплата за трансфер, поэтому отдельная машина часто удобнее. Полный день на юге с Хон Тхомом, Sunset Town и шоу Kiss of the Sea может закончиться около 23:00. Январь — высокий сезон: машину, гида, канатку и шоу лучше бронировать заранее.",
  vi: "Lưu ý Phú Quốc: khách sạn Bắc đảo (Vinpearl, Melia, khu Grand World) cách xa các điểm Nam đảo (cáp treo Hòn Thơm, Sunset Town). Tour ghép đón ở Bắc đảo có thể tính phụ phí đưa đón, nên xe riêng thường thoải mái hơn. Một ngày Nam đảo trọn vẹn với Hòn Thơm, Sunset Town và show Kiss of the Sea có thể kết thúc khoảng 23 giờ. Tháng 1 là mùa cao điểm: nên đặt sớm xe, HDV, cáp treo và vé show."
 },
 {
  id: "pb-non-swimmers", when: /не (?:плава|купа)|без (?:плавания|купания|моря)|don.?t (?:swim|like swimming)|no swimming|not swim|culture|history|культур|истори|không (?:bơi|thích tắm biển)|văn hóa|lịch sử/iu,
  en: "For guests who prefer culture and history to swimming we build days without water activities: in Phu Quoc a culture day (fish sauce house, pepper farm, sim wine, pearl farm, Ho Quoc Pagoda, the historic prison); in Central Vietnam Hue's Imperial City and tombs, Hoi An's crafts and old houses, My Son Cham temples. Hon Thom can be enjoyed for the cable-car views and walks alone.",
  ru: "Тем, кто любит культуру и историю больше моря, собираем дни без воды: на Фукуоке — день культуры (фабрика рыбного соуса, перечная ферма, вино из сима, жемчужная ферма, пагода Хо Куок, историческая тюрьма); в Центральном Вьетнаме — Императорский город и гробницы Хюэ, ремёсла и старые дома Хойана, храмы Мишон. На Хон Тхом можно ехать ради видов с канатки и прогулок, не купаясь.",
  vi: "Khách thích văn hóa, lịch sử hơn tắm biển: bên mình thiết kế ngày không có hoạt động dưới nước — Phú Quốc có tour văn hóa (nhà thùng nước mắm, vườn tiêu, rượu sim, ngọc trai, chùa Hộ Quốc, nhà tù Phú Quốc); miền Trung có Đại Nội và lăng tẩm Huế, làng nghề và nhà cổ Hội An, thánh địa Mỹ Sơn. Hòn Thơm vẫn đáng đi để ngắm cảnh từ cáp treo và dạo bộ."
 },
 {
  id: "pb-multi-city", when: /(?:\d{1,2}|ten|seven|десят|семь|mười|bảy)\s*(?:days|дней|ngày)|whole (?:country|vietnam)|north to south|весь вьетнам|по всему вьетнаму|xuyên việt|ha\s*long|халонг|hạ long|ninh\s*binh|ниньбинь|ninh bình|sleeper train|поезд|tàu hỏa|itinerary|маршрут|lịch trình/iu,
  en: "How we shape a multi-city private trip: Hanoi, Ninh Binh (Trang An boats, Hoa Lu), an overnight Ha Long or Lan Ha cruise (its crew guides on board), then Hue, Hoi An and My Son, ending in Da Nang or back in Hanoi. We add guides only on the key cultural days instead of every day, keep free days for the guests, and avoid tight same-day connections, e.g. Trang An the day before the cruise. Train lovers can take the overnight sleeper Hanoi–Hue and the daytime train Hue–Da Nang over the Hai Van Pass; we also price a flight option.",
  ru: "Как мы строим индивидуальный маршрут по нескольким городам: Ханой, Ниньбинь (лодки Чанган, Хоалы), ночь на круизе в Халонге или Ланха (на борту свои гиды), затем Хюэ, Хойан и Мишон, финиш в Дананге или снова в Ханое. Гида берём только на ключевые культурные дни, а не каждый день, оставляем свободное время и избегаем тесных стыковок — например, Чанган за день до круиза. Любителям поездов — ночной поезд Ханой–Хюэ и дневной Хюэ–Дананг через перевал Хайван; вариант с перелётом тоже считаем.",
  vi: "Cách bên mình thiết kế tour riêng nhiều điểm: Hà Nội, Ninh Bình (thuyền Tràng An, Hoa Lư), một đêm du thuyền Hạ Long hoặc Lan Hạ (trên tàu có hướng dẫn riêng), rồi Huế, Hội An, Mỹ Sơn, kết thúc ở Đà Nẵng hoặc quay về Hà Nội. Chỉ thuê HDV cho những ngày văn hóa quan trọng, giữ ngày tự do cho khách, tránh nối chặng sát giờ — ví dụ đi Tràng An trước ngày lên du thuyền. Khách thích tàu hỏa có thể đi tàu đêm Hà Nội–Huế và tàu ngày Huế–Đà Nẵng qua đèo Hải Vân; bên mình báo thêm phương án máy bay."
 },
 {
  id: "pb-central-rain", when: /(?:october|november|december|октябр|ноябр|декабр|tháng (?:10|11|12)|mùa mưa|rain|дожд)/iu,
  en: "October to December is the rainy season in Central Vietnam (Da Nang, Hoi An, Hue). Heavy rain can slow roads and change plans, so we keep buffers in the schedule, prefer flexible private arrangements and adjust the day order around the weather. Islands and boat trips depend on sea conditions and port permission.",
  ru: "С октября по декабрь в Центральном Вьетнаме (Дананг, Хойан, Хюэ) сезон дождей. Сильный дождь может замедлить дороги и изменить планы, поэтому мы закладываем запас времени, предпочитаем гибкие индивидуальные варианты и меняем порядок дней под погоду. Острова и морские выезды зависят от моря и разрешения порта.",
  vi: "Từ tháng 10 đến tháng 12 là mùa mưa ở miền Trung (Đà Nẵng, Hội An, Huế). Mưa lớn có thể làm đường chậm và thay đổi kế hoạch, nên bên mình luôn chừa thời gian dự phòng, ưu tiên phương án riêng linh hoạt và đổi thứ tự ngày theo thời tiết. Tour đảo và đi biển phụ thuộc sóng gió và cảng."
 },
 {
  id: "pb-options", when: /price|cost|how much|quote|budget|group or private|private or group|цен|стоимост|сколько стоит|бюджет|групп|индивидуальн|giá|bao nhiêu|ngân sách|tour ghép|tour riêng/iu,
  en: "How we usually offer a day: Option 1 — a group tour with an English-speaking guide (best value); Option 2 — a private car with your own guide (more comfort, your pace, flexible stops); Option 3 — a guide in your own language or a small group in that language, when we can confirm one for your dates. Exact price, inclusions and availability are confirmed by our team before you book.",
  ru: "Как мы обычно предлагаем экскурсию: вариант 1 — групповой тур с англоговорящим гидом (выгоднее); вариант 2 — отдельная машина и личный гид (комфорт, свой темп, остановки по желанию); вариант 3 — гид на вашем языке или маленькая группа на нём, если сможем подтвердить на ваши даты. Точную цену, что включено и наличие команда подтверждает до бронирования.",
  vi: "Bên mình thường đưa 3 lựa chọn: 1 — tour ghép với HDV tiếng Anh (tiết kiệm); 2 — xe riêng và HDV riêng (thoải mái, đi theo nhịp của khách, dừng tùy ý); 3 — HDV nói tiếng của khách hoặc nhóm nhỏ cùng ngôn ngữ nếu xác nhận được theo ngày. Giá chính xác, dịch vụ bao gồm và tình trạng chỗ do đội ngũ xác nhận trước khi đặt."
 }
];
// Guest-reported tips: what real guests enjoyed (paraphrased, no names). Venue hours and
// availability change; the team re-checks before recommending a booking.
const tips = [
 {
  id: "tip-danang-food-tw", added: "2026-12-11",
  when: /(?:da\s*nang|đà nẵng|дананг|hoi\s*an|hội an|хойан|峴港|岘港|會安|会安).{0,80}(?:eat|food|restaurant|dinner|lunch|massage|spa|makeup|leather|bag|еда|поесть|ресторан|ужин|обед|массаж|спа|макияж|кож|сумк|ăn|nhà hàng|quán|massage|trang điểm|túi da|吃|餐廳|按摩|化妝|包)|(?:eat|food|restaurant|dinner|massage|spa|makeup|leather|bag|еда|поесть|ресторан|ужин|массаж|макияж|кож|сумк|ăn gì|nhà hàng|quán ngon|massage|trang điểm|túi da|吃|餐廳|按摩|化妝|包包).{0,80}(?:da\s*nang|đà nẵng|дананг|hoi\s*an|hội an|хойан|峴港|岘港|會安|会安)|taiwan|đài loan|тайван|台灣|台湾/iu,
  en: "What our Taiwanese guests loved on a first Da Nang trip: restaurants Bep Cuon (their favourite, every dish good), Pizza 4P's Indochina Da Nang, An Thoi, Luk Lak (great shrimp rolls; snails less so) and Thia Go. Book ahead where possible, they fill up. Daily massages and Grab made the days easy; a makeup artist came to the hotel and was great value; in Hoi An they had a genuine leather bag custom-made. Ask us to book tables, a makeup artist or a tailor.",
  ru: "Что понравилось нашим гостям из Тайваня в первой поездке в Дананг: рестораны Bep Cuon (любимый, вкусно всё), Pizza 4P's Indochina Da Nang, An Thoi, Luk Lak (отличные роллы с креветкой, улитки — так себе) и Thia Go. Где можно — бронируйте заранее, места заканчиваются. Массаж каждый день и Grab сделали отдых лёгким; визажист приезжал в отель — отличное соотношение цены и качества; в Хойане сшили на заказ сумку из натуральной кожи. Можем помочь забронировать столик, визажиста или мастера.",
  vi: "Khách Đài Loan lần đầu đến Đà Nẵng rất thích: nhà hàng Bếp Cuốn (thích nhất, món nào cũng ngon), Pizza 4P's Indochina Đà Nẵng, Ăn Thôi, Luk Lak (chả giò tôm rất ngon, ốc thì bình thường) và Thìa Gỗ. Nơi nào đặt bàn được thì nên đặt trước vì hay hết chỗ. Ngày nào cũng massage và đi Grab nên rất tiện; gọi chuyên viên trang điểm đến khách sạn, rất đáng tiền; ở Hội An đặt may túi da thật theo ý. Bên mình có thể hỗ trợ đặt bàn, gọi trang điểm hoặc thợ may.",
  zh: "台灣旅客第一次來峴港最愛：Bếp Cuốn（最愛，每道都好吃）、Pizza 4P's Indochina Da Nang、Ăn Thôi、Luk Lak（蝦捲很讚，蝸牛普通）、Thìa Gỗ。能訂位的建議先訂位。每天按摩、搭Grab很方便；請化妝師到飯店化妝CP值很高；在會安客製真皮包包。需要訂位、化妝師或訂做，可以請我們協助。"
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
const serviceWords = /\bplan(?:ning)?\b|help (?:us|me)|\d{1,2}\s*(?:days|дней|ngày)|спланир|помогите|lên kế hoạch|tour|excursion|trip|day trip|itinerary|guide|private car|car with driver|driver|transfer|pick ?up|airport|what (?:do|can) you (?:offer|do)|your services|govietstay|go viet stay|interesting|what (?:can|should) (?:we|i) (?:do|see|visit)|how (?:do|can) (?:we|i) get to|экскурс|тур(?![а-я])|туры|тура|добрат|доехать|что (?:можно )?(?:посмотреть|посетить|сделать)|куда (?:съездить|сходить)|гид|машин|водител|трансфер|встрет|аэропорт|что (?:вы )?(?:предлага|можете)|ваши услуг|интересн|программ|tour|tua|hướng dẫn viên|hdv|xe riêng|đưa đón|sân bay|lịch trình|dịch vụ|có gì|thú vị|đi đâu|chơi gì|nên đi|đi .{1,20} thế nào/iu;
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
 // One guest-reported tip when the question is about food, massage, makeup or shopping there.
 const tip = tips.find(t => t.when.test(q));
 if (tip) pick.unshift(tip);
 // One playbook note per answer when the guest's situation matches (cruise timing, hotel location, pace...).
 if (pick.length || wantsService) {
  const pb = playbook.find(p => p.when.test(q));
  if (pb) pick.push(pb);
 }
 return pick.slice(0, 3).map(r => ({id: r.id, text: r[lang], source: SOURCE, checked: CHECKED, reviewBy: REVIEW_BY, catalog: true}));
}
globalThis.GVS_SERVICE_CATALOG = Object.freeze({version: "20261211-catalog-v4-tips", records: Object.freeze(records.map(r => Object.freeze({...r}))), playbook: Object.freeze(playbook.map(r => Object.freeze({...r}))), tips: Object.freeze(tips.map(r => Object.freeze({...r}))), retrieve});
})();
