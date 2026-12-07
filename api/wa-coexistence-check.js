// Inspection only. No code exchange, registration, Graph requests, storage or customer input.
const host='govietstay-telegram-miniapp-git-wa-0b3793-david-tran-s-projects.vercel.app';
export const config=Object.freeze({appId:'29246775751631623',configId:'3546795248811654',graphVersion:'v27.0',signupVersion:'v5'});
export const html=`<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>GoVietStay — Kiểm tra Coexistence</title>
<style>body{font:16px/1.6 system-ui,sans-serif;background:#f4f7f6;color:#172c26;margin:0}main{max-width:660px;margin:48px auto;padding:24px;background:white;border:1px solid #d4e0da;border-radius:16px}h1{font-size:26px}small{color:#52655b}button{background:#166534;color:white;border:0;border-radius:8px;padding:14px 20px;font:inherit;cursor:pointer}button:disabled{opacity:.45;cursor:default}aside{border-left:4px solid #a16207;padding:8px 16px;background:#fffbeb}#status{min-height:3em}</style></head>
<body><main><small>GOVIETSTAY / PREVIEW / KIỂM TRA</small><h1>WhatsApp Coexistence</h1><p>Chỉ dành cho quản trị viên ứng dụng. Mở giao diện Embedded Signup V5 do Meta cung cấp để xem các lựa chọn. Chưa xác nhận khả năng tương thích của tài khoản.</p>
<aside><strong>Dừng trước khi cấp quyền hoặc kết nối.</strong> Không nhập số kinh doanh, không nhập OTP, không quét QR, không chấp thuận cấp quyền tài sản hoặc đồng bộ lịch sử. Nếu chưa thấy lựa chọn, đóng cửa sổ và báo lại. Trang này không hoàn tất đăng ký.</aside>
<p>App ID: ${config.appId}<br>Configuration ID: ${config.configId}</p>
<label><input id="ack" type="checkbox"> Tôi chỉ kiểm tra giao diện và sẽ không hoàn tất đăng ký.</label>
<p><button id="launch" type="button" disabled>Mở giao diện Meta để kiểm tra</button></p>
<p id="status" role="status">Đang tải SDK chính thức của Meta…</p><small>Không gửi mã đăng nhập đến GoVietStay, không lưu thông tin, không gọi OpenAI.</small></main>
<script>
(function(){
'use strict';
var ready=false,busy=false;
var button=document.getElementById('launch'),ack=document.getElementById('ack'),status=document.getElementById('status');
function update(){button.disabled=!ready||!ack.checked||busy;}
ack.addEventListener('change',update);
window.fbAsyncInit=function(){
try{FB.init({appId:'${config.appId}',cookie:false,xfbml:false,version:'${config.graphVersion}'});ready=true;status.textContent='SDK sẵn sàng. Chỉ kiểm tra giao diện; không cấp quyền.';update();}
catch{status.textContent='SDK không khởi tạo được.';}
};
button.addEventListener('click',function(){
if(!ready||!ack.checked||busy)return;
busy=true;update();status.textContent='Đang mở cửa sổ Meta. Hãy đóng trước bước cấp quyền hoặc kết nối.';
try{FB.login(function(){busy=false;ack.checked=false;update();status.textContent='Cửa sổ Meta đã trả về. Trang này không xử lý mã hoặc hoàn tất kết nối. Nếu đã cấp quyền nhầm, báo ngay để kiểm tra.';},{config_id:'${config.configId}',response_type:'code',override_default_response_type:true,extras:{version:'${config.signupVersion}'}});}
catch{busy=false;update();status.textContent='Meta SDK không mở được cửa sổ. Không thử đăng ký số.';}
});
var script=document.createElement('script');script.src='https://connect.facebook.net/en_US/sdk.js';script.async=true;script.onerror=function(){status.textContent='Không tải được SDK Meta. Kiểm tra trình chặn quảng cáo hoặc mạng.';};document.head.appendChild(script);
})();
</script></body></html>`;
export function decide(req,env){
if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='wa-sandbox-preflight-20261206'||req.headers?.host!==host)return 404;
if(req.method!=='GET')return 405;
return 200;
}
export default function handler(req,res){
res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
const code=decide(req,process.env);
if(code!==200)return res.status(code).send('Inspection only');
res.setHeader('Content-Type','text/html; charset=utf-8');
res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline' https://connect.facebook.net https://*.facebook.com; style-src 'unsafe-inline'; img-src https://*.facebook.com https://*.fbcdn.net data:; frame-src https://*.facebook.com https://facebook.com; connect-src https://*.facebook.com https://facebook.com https://connect.facebook.net; form-action 'none'; base-uri 'none'; frame-ancestors 'none'");
return res.status(200).send(html);
}
