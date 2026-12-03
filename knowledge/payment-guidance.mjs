// Reuse the existing GoVietStay Admin checkout. This module never creates a payment or fetches a private booking.
export function isRubPaymentQuestion(raw){
 const t=String(raw??"").normalize("NFKC").toLowerCase().replace(/ё/g,"е").slice(0,2000);
 if(/^\/pay(?:@govietstay_travel_bot)?\s*$/i.test(t))return true;
 const rub=/\b(?:rub|rubles?|roubles?|russian bank|sberbank|t-bank|vtb)\b|рубл|сбербанк|сбер\b|т[\s-]?банк|втб|ngân hàng nga|đồng rúp|tiền rúp/iu.test(t);
 const payment=/\b(?:pay|payment|deposit|checkout|booking payment|bank transfer)\b|оплат|предоплат|депозит|платеж|перевод|đặt cọc|thanh toán|chuyển khoản/iu.test(t);
 const generalExchange=/\b(?:atm|withdraw|cash exchange|exchange rate)\b|банкомат|снять налич|обмен валют|rút tiền|đổi tiền|tỷ giá/iu.test(t);
 const booking=/\b(?:booking|deposit|govietstay|tour)\b|брони|предоплат|депозит|говьет|тур|đặt cọc|đặt chỗ/iu.test(t);
 return rub&&payment&&(!generalExchange||booking);
}
export function paymentGuidance(lang="en"){
 const copy={
 ru:"Оплата бронирования GoVietStay\n\nПосле согласования программы, цены и наличия команда создаёт индивидуальную ссылку на оплату в Admin. Обычно предоплата составляет 30%, если в вашем бронировании не указаны другие условия. На официальной странице можно выбрать RUB: сумма в донгах и ориентировочная сумма в рублях рассчитываются по справочному курсу Банка России с указанием даты.\n\nСберБанк, Т-Банк и ВТБ: возможность перевода на наш счёт в MB Bank необходимо отдельно подтвердить у банка и GoVietStay. QR для российских банков и фактическое поступление перевода ещё требуют проверки. Курс и комиссии вашего банка могут отличаться; сумма к зачислению указана в VND.\n\nИспользуйте только индивидуальную ссылку от команды на govietstay.com. Не публикуйте её в группах. Не отправляйте в чат пароль, ПИН, данные карты или одноразовые коды. Оплата подтверждается только после проверки фактического поступления средств.",
 en:"GoVietStay booking payment\n\nOnce the itinerary, price and availability are agreed, our team creates a private payment link in Admin. The usual deposit is 30%, unless your booking specifies different terms. Choose RUB on the official checkout to see the VND amount and an estimated RUB amount using the dated Bank of Russia reference rate.\n\nTransfers from SberBank, T-Bank or VTB to our MB Bank account must be confirmed with your bank and GoVietStay. Russian-bank QR acceptance and actual settlement still require verification. Your bank's rate and fees may differ; the amount due to the recipient remains in VND.\n\nUse only your individual govietstay.com payment link from our team. Do not publish it in groups or share banking passwords, PINs, card details or one-time codes. Payment is confirmed only after actual receipt is verified.",
 vi:"Thanh toán booking GoVietStay\n\nSau khi xác nhận lịch trình, giá và dịch vụ, nhân viên tạo link thanh toán riêng trong Admin. Mức cọc thường là 30%, trừ khi booking có điều khoản khác. Chọn RUB trên trang thanh toán chính thức để xem số VND và số RUB tham khảo theo tỷ giá Ngân hàng Trung ương Nga có ghi ngày.\n\nChuyển tiền từ SberBank, T-Bank hoặc VTB về MB Bank cần được ngân hàng và GoVietStay xác nhận riêng. QR ngân hàng Nga và giao dịch thực nhận vẫn cần kiểm chứng. Tỷ giá, phí ngân hàng có thể khác; số tiền cần nhận tính bằng VND.\n\nChỉ sử dụng link govietstay.com do nhân viên gửi riêng. Không công khai link, mật khẩu, PIN, thông tin thẻ hay OTP trong chat. Chỉ xác nhận thanh toán sau khi kiểm tra tiền thực nhận."
 };
 return {text:copy[lang]||copy.en,showButtons:false};
}
