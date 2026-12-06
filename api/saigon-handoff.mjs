// Saigon website handoff: public inquiry reference, never authorization to read customer data.
const messages={
 en:["Welcome to GoVietStay's Saigon support. You can plan independent travel, a private driver or a tailor-made journey.","You can discuss reference","The reference has not been verified here; no booking is confirmed. Our team must check the Admin record and availability.","Your request receipt was not confirmed. Please do not submit it twice; contact our team to check first.","You can fill the trip request on the Saigon website. Further bot conversation is available in English, Russian and Vietnamese."],
 ru:["Добро пожаловать в службу поддержки GoVietStay в Сайгоне! Поможем спланировать самостоятельное путешествие, поездку с водителем или индивидуальный маршрут.","Номер вашего запроса","Номер здесь не проверен; бронирование не подтверждено. Наша команда должна проверить заявку и наличие услуг.","Получение заявки не подтверждено. Не отправляйте её повторно, сначала уточните у нашей команды.","Заполнить заявку можно на сайте Сайгона. Бот поддерживает русский, английский и вьетнамский языки."],
 vi:["Chào mừng đến với GoVietStay Sài Gòn. Chúng tôi hỗ trợ khách quốc tế tự khám phá, thuê xe riêng hoặc thiết kế hành trình.","Mã yêu cầu để đối chiếu","Mã chưa được xác minh tại đây; chưa xác nhận đặt chỗ. Đội ngũ phải kiểm tra yêu cầu trong Admin và khả năng cung ứng.","Chưa xác nhận nhận yêu cầu. Đừng gửi lại ngay; hãy liên hệ đội ngũ để đối chiếu trước.","Bạn có thể điền yêu cầu tại website Sài Gòn. Bot hỗ trợ hội thoại tiếng Anh, Nga và Việt."],
 it:["Benvenuto nel servizio di assistenza GoVietStay a Saigon: viaggi indipendenti, autista privato e itinerari su misura.","Riferimento della richiesta","Il riferimento non è stato verificato qui; nessuna prenotazione è confermata. Il nostro team deve controllare la richiesta e la disponibilità.","La ricezione non è confermata. Contatta il team prima di inviare una nuova richiesta.","Puoi compilare la richiesta sul sito di Saigon. Il bot conversa in inglese, russo e vietnamita."],
 ja:["GoVietStayのサイゴンサポートへようこそ。自由旅行、専用車、オーダーメイド旅行をご相談いただけます。","お問い合わせ番号","この番号はここでは確認されていません。予約は未確定です。担当者が内容と空き状況を確認します。","お問い合わせの受領は未確認です。再送信する前に担当者へご確認ください。","サイゴンのサイトからご相談ください。ボットの会話対応は英語・ロシア語・ベトナム語です。"],
 ko:["GoVietStay 사이공 지원 서비스에 오신 것을 환영합니다. 자유여행, 전용 차량, 맞춤 여행을 상담할 수 있습니다.","문의 번호","이 번호는 여기에서 확인되지 않았으며 예약도 확정되지 않았습니다. 담당자가 문의와 이용 가능 여부를 확인해야 합니다.","문의 접수가 확인되지 않았습니다. 다시 보내기 전에 담당자에게 확인해 주세요.","사이공 웹사이트에서 문의서를 작성할 수 있습니다. 봇의 대화 지원 언어는 영어, 러시아어, 베트남어입니다."],
 "zh-hans":["欢迎使用 GoVietStay 西贡当地支持服务，协助自由行、专车及个性化行程。","咨询编号","此处尚未核实编号，预订尚未确认。工作人员须核查咨询记录及服务情况。","尚未确认收到咨询，请先联系工作人员核实，不要重复提交。","可在西贡网站填写咨询表。机器人对话支持英语、俄语及越南语。"],
 "zh-hant":["歡迎使用 GoVietStay 西貢在地支援服務，協助自由行、包車及客製化行程。","諮詢編號","此處尚未核實編號，訂位尚未確認。工作人員須核對諮詢紀錄及服務狀況。","尚未確認收到諮詢，請先聯絡工作人員核實，不要重複送出。","可在西貢網站填寫諮詢表。機器人對話支援英語、俄語及越南語。"]
};
export function saigonStart(source){
 const m=/^(en|ru|vi|it|ja|ko|zh_hans|zh_hant)_saigon(?:_(unconfirmed|GVS-WEB-\d{8}-[A-F0-9]{5}))?$/.exec(source||"");
 if(!m)return null;
 const locale=m[1].replace("_","-"),ref=m[2],t=messages[locale];
 const lines=[t[0]];
 if(ref==="unconfirmed")lines.push(t[3]);
 else if(ref)lines.push(t[1]+": "+ref,t[2]);
 else lines.push(t[4]);
 if(ref)lines.push(t[4]);
 return {locale,lang:["en","ru","vi"].includes(locale)?locale:"en",text:lines.join("\n\n")+"\nhttps://saigon.govietstay.com/"+locale};
}
