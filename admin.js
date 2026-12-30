'use strict';
const $=id=>document.getElementById(id);
const endpoint='https://script.google.com/macros/s/AKfycbxf7EpRIQujZ8w7xT0xWEqXpoRNLdWihfTkwwgUouzV2fq4tb9_CDCMfpgzddNTaXWa/exec';
if(endpoint){ $('access').hidden=false; document.querySelector('details.snapshot').open=false; }
if(!endpoint){
 $('private').hidden=false;
 $('run').closest('section').hidden=true;


const runs='https://api.github.com/repos/lelevietnam99/TIEULUAN-PQQ/actions/workflows/cap-nhat.yml/runs?branch=main&event=workflow_dispatch&per_page=1';
let current='',baseline='',watching=false,previousRun=null,timer,checking=false;
function message(text,kind=''){
 $('state').textContent=text;
 $('state').dataset.kind=kind;
}
async function read(url){
 const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error();
 return r.json();
}
function finish(text,kind){
 watching=false;
 clearInterval(timer);
 message(text,kind);
}
async function check(){
 if(checking)return;
 checking=true;$('check').disabled=true;
 try{
  const d=await read('./data.json?check='+Date.now());
  if(d.status!=='success'||!Array.isArray(d.clubs)||!Array.isArray(d.data)||!Date.parse(d.updatedAt))throw Error();
  current=d.updatedAt;
  $('clubs').textContent=d.clubs.length;
  $('essays').textContent=d.data.length;
  $('last').textContent=new Date(current).toLocaleString('vi-VN');
  if(watching&&baseline&&Date.parse(current)>Date.parse(baseline)){
   finish('Đã công bố danh sách mới. Bạn có thể mở thư viện.','ok');
   return;
  }
  const result=await read(runs).catch(()=>null);
  const run=result?.workflow_runs?.[0];
  if(!watching)previousRun=run?.id;
  if(run&&run.status!=='completed'){
   message('GitHub đang tổng hợp dữ liệu. Bản hiện tại vẫn phục vụ người đọc.');
  }else if(run&&(!watching||run.id!==previousRun)&&run.conclusion!=='success'){
   message('Lượt cập nhật gần nhất chưa hoàn tất. Xem chi tiết trên GitHub trước khi thử lại.','error');
  }else if(watching){
   message(run&&run.id!==previousRun?'Đang chờ GitHub Pages công bố bản mới…':'Chờ xác nhận Run workflow trên GitHub. Trang sẽ tự kiểm tra bản mới.');
  }else message('Thư viện đang sử dụng bản dữ liệu trên.','ok');
 }catch{message('Không đọc được bản công khai. Hãy kiểm tra lại kết nối.','error')}
 finally{checking=false;$('check').disabled=false}
}
$('manual').onclick=()=>{
 baseline=current;watching=true;
 clearInterval(timer);
 const until=Date.now()+15*60*1000;
 message('Hãy xác nhận Run workflow trong tab GitHub, sau đó quay lại đây.');
 timer=setInterval(()=>{
  if(Date.now()>until)finish('Chưa thấy bản mới. Hãy kiểm tra kết quả trên GitHub rồi bấm Kiểm tra lại.','error');
  else if(!document.hidden)check();
 },22000);
};
$('check').onclick=check;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
check();

}else{
let session='',expires,timer,waiting=false,version='',checking=false,epoch=0;
function running(on){
 $('run').disabled=on;$('allow').disabled=on;
 $('run').textContent=on?'Đang cập nhật…':'Cập nhật dữ liệu';
}
function message(text,kind=''){
 $('state').textContent=text;
 $('state').dataset.kind=kind;
}
async function request(action,values={}){
 if(!endpoint)throw Error('Chưa kết nối dịch vụ cập nhật.');
 const response=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',
  body:JSON.stringify({action:'essay.'+action,session,...values}),signal:AbortSignal.timeout(35000)});
 if(!response.ok)throw Error('Không kết nối được máy chủ.');
 const d=await response.json();
 if(!d.ok){
  if(d.code==='SESSION')leave('Phiên đã hết hạn. Vui lòng đăng nhập lại.');
  throw Error(d.error||'Không thực hiện được yêu cầu.');
 }
 return d;
}
function leave(note){
 const old=session;
 epoch++;session='';waiting=false;checking=false;version='';
 clearInterval(timer);clearTimeout(expires);
 $('allow').checked=false;running(false);$('check').disabled=false;
 $('private').hidden=true;$('access').hidden=false;
 $('login').reset();$('feedback').textContent=note;
 if(old)request('logout',{session:old}).catch(()=>{});
}
$('logout').onclick=()=>leave('Đã đăng xuất.');
$('login').onsubmit=async e=>{
 e.preventDefault();
 if($('submit').disabled)return;
 $('submit').disabled=true;$('feedback').textContent='Đang kiểm tra…';
 const password=$('password').value;
 $('password').value='';
 try{
  const d=await request('login',{password});
  if(!d.session||!(d.ttl>0))throw Error();
  session=d.session;
  $('feedback').textContent='';$('access').hidden=true;$('private').hidden=false;
  expires=setTimeout(()=>leave('Phiên đã hết hạn. Vui lòng đăng nhập lại.'),d.ttl*1000);
  message('Đang kiểm tra dữ liệu…');check();
 }catch(e){$('feedback').textContent=e instanceof SyntaxError||e instanceof TypeError?'Không kết nối được máy chủ đăng nhập.':e.message||'Chưa đăng nhập được.'}
 finally{$('submit').disabled=false}
};
function finish(text,kind){
 waiting=false;clearInterval(timer);running(false);message(text,kind);
}
async function check(){
 if(checking||!session)return;
 const now=epoch;
 checking=true;$('check').disabled=true;
 try{
  const r=await fetch('./data.json?check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(14000)});
  const d=await r.json();
  if(now!==epoch)return;
  if(!r.ok||d.status!=='success'||!Array.isArray(d.clubs)||!Array.isArray(d.data)||!Date.parse(d.updatedAt))throw Error();
  $('clubs').textContent=d.clubs.length;$('essays').textContent=d.data.length;
  $('last').textContent=new Date(d.updatedAt).toLocaleString('vi-VN');
  if(waiting&&version&&Date.parse(d.updatedAt)>Date.parse(version)){
   version=d.updatedAt;finish('Đã cập nhật thư viện. Bản mới có '+d.data.length+' bài từ danh sách '+d.clubs.length+' võ đường.','ok');return;
  }
  version=d.updatedAt;
  if(!waiting&&!$('run').disabled)message('Thư viện đang sử dụng bản dữ liệu này.','ok');
  else if(waiting)message('Đang chờ công bố danh sách mới. Bạn có thể đóng trang sau khi yêu cầu đã được tiếp nhận.');
 }catch{if(now===epoch)message('Chưa đọc được bản công khai. Hãy kiểm tra lại.','error')}
 finally{if(now===epoch){checking=false;$('check').disabled=false}}
}
$('check').onclick=check;
$('run').onclick=async()=>{
 if(!session||waiting||$('run').disabled)return;
 const now=epoch;
 const allowEmpty=$('allow').checked;
 if(allowEmpty&&!confirm('Nếu không còn bài nào ở nguồn, thư viện sẽ công bố danh sách trống. Bạn đã chủ động gỡ bài cuối cùng?')){$('allow').checked=false;return}
 $('allow').checked=false;running(true);
 message('Đang gửi yêu cầu…');
 try{
  await request('refresh',{allowEmpty});
  if(now!==epoch)return;
  $('allow').checked=false;waiting=true;
  message('Đã nhận yêu cầu. Đang tổng hợp các võ đường…');
  const until=Date.now()+15*60*1000;
  timer=setInterval(()=>{
   if(Date.now()>until)finish('Chưa thấy bản mới. Hãy kiểm tra lại kết quả trước khi chạy tiếp.','error');
   else if(!document.hidden)check();
  },20000);
 }catch(e){
  if(now!==epoch)return;
  const missing=e.message.includes('Chưa cấu hình quyền cập nhật tiểu luận');
  finish(missing?'Apps Script thiếu ESSAY_ACTIONS_TOKEN. Chủ dự án cần thêm token có quyền Actions đọc và ghi cho TIEULUAN-PQQ. Trong lúc chờ, bạn có thể cập nhật qua GitHub bên dưới.':e instanceof SyntaxError||e instanceof TypeError?'Chưa nhận được phản hồi. Hãy kiểm tra trạng thái trước khi thử lại.':e.message,'error');
  if(missing)document.querySelector('details.snapshot').open=true;
 }
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&waiting)check()});
window.addEventListener('pagehide',()=>{if(session)leave('')});

}
;(()=>{
const API='https://script.google.com/macros/s/AKfycbwEvQOyxUT1h1O4LcYwvwvSPJyipXVuSqB9RVAjScSz3iu6hiQLRHacfy0GJ7v2fYE90A/exec';
const TITLE='Tên bài Tiểu luận', LINK='Link bài Tiểu luận';
let clubs=[],busy=false,session=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').trim().replace(/\s+/g,' ');
const cmp=(a,b)=>a.localeCompare(b,'vi',{numeric:true});
function photo(s){
 const id=s.match(/(?:\/d\/|[?&]id=|^)([\w-]{20,})(?:[/?&#]|$)/)?.[1];
 if(id)return 'https://drive.google.com/thumbnail?sz=w240&id='+id;
 return /^https:\/\/(?:[\w-]+\.)*googleusercontent\.com\//i.test(s)?s:'';
}
function person(r){
 return '<div class="person"><span class="avatar">'+(r.image?'<img src="'+esc(r.image)+'" loading="lazy" alt="">':'')+'<span '+(r.image?'hidden':'')+'>'+esc(r.name.split(' ').pop()[0]||'?')+'</span></span><div><strong>'+esc(r.name)+'</strong><div class="meta">'+esc(r.club)+'<br>Cấp đai môn phái · '+esc(r.belt)+'</div></div></div>';
}
document.addEventListener('error',e=>{if(e.target.matches?.('.avatar img')){e.target.nextElementSibling.hidden=false;e.target.remove()}},true);
const dialog=$('dialog');
function panel(title,html){
 $('err').textContent='';$('panel').innerHTML='<h2>'+esc(title)+'</h2>'+html;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function lock(on){
 busy=on;dialog.querySelectorAll('button,select,input').forEach(el=>el.disabled=on);
}
dialog.oncancel=e=>{if(busy)e.preventDefault()};
$('close').onclick=()=>dialog.close();
dialog.onclose=()=>{$('panel').replaceChildren();lock(false)};
async function api(data){
 const response=await fetch(API,{
  method:'POST',body:JSON.stringify(data),credentials:'omit',signal:AbortSignal.timeout(60000)
 });
 if(!response.ok)throw Error('Máy chủ tạm thời không phản hồi.');
 const d=await response.json();
 if(!d.ok)throw Error(d.error||'Không tải được dữ liệu.');
 return d;
}
function parse(d){
 const fields=d.fields;
 if(![LINK,TITLE].every(k=>fields.some(f=>f.key===k)))throw Error('Võ đường chưa có đủ hai cột tiểu luận.');
 const key=role=>fields.find(f=>f.role===role)?.key;
 return d.rows.map(r=>{
  const get=k=>String(r.values[k]??'').trim();
  return {id:r.id,version:r.version,name:get(key('name')),birth:get(key('birth')).match(/\d{4}/)?.[0]||'',belt:get(key('belt'))||'Chưa cập nhật',club:d.club.name,cid:String(d.club.id),image:photo(get(key('photo'))),title:get(TITLE),url:get(LINK)};
 });
}
let expiry;
function logout(){clearTimeout(expiry);session=null;dialog.close()}
async function manage(){
 if(!clubs.length){
  panel('Quản lý tiểu luận','<p>Đang tải võ đường…</p>');
  lock(true);
  try{
   const d=await (await fetch('./data.json',{cache:'no-store',signal:AbortSignal.timeout(15000)})).json();
   clubs=d.clubs.sort((a,b)=>cmp(a.name,b.name));
  }catch{clubs=[]}finally{lock(false)}
 }
 if(session){editor();return}
 if(!clubs.length){panel('Quản lý bài','<p>Vui lòng tải danh sách võ đường trước khi đăng nhập.</p><button id="retry">Tải danh sách</button>');$('retry').onclick=()=>{manage()};return}
 panel('Quản lý tiểu luận','<p>Dùng mật khẩu quản trị của võ đường để thêm, sửa hoặc gỡ bài.</p><form id="signin"><label>Võ đường<select id="which" required><option value="">Chọn võ đường</option></select></label><label>Mật khẩu quản trị<input type="password" id="pw" autocomplete="current-password" required></label><button>Đăng nhập</button></form>');
 for(const c of clubs)$('which').add(new Option(c.name,c.id));
 $('which').value='';
 $('signin').onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const id=$('which').value,password=$('pw').value;$('pw').value='';lock(true);$('err').textContent='Đang đăng nhập…';
  try{
   const d=await api({action:'login',id,password,withList:true});
   const data=d.list||await api({action:'list',token:d.token});
   if(String(data.club.id)!==id||!d.token)throw Error('Không xác định được phiên võ đường.');
   const rows=parse(data);
   session={token:d.token,rows,club:data.club};
   expiry=setTimeout(()=>{if(!busy)logout();else expiry=setTimeout(logout,65000)},30*60*1000);
   editor();
  }catch(e){$('err').textContent=e.message}
  finally{lock(false)}
 };
}
function editor(selected='',msg=''){
 const {rows,club}=session;
 panel('Quản lý tiểu luận','<div class="bar"><b>'+esc(club.name)+'</b><button id="clubLogout" class="soft">Đăng xuất</button></div><p role="status">'+esc(msg)+'</p><label>Tìm võ sinh<input id="find" type="search" placeholder="Nhập họ tên…"></label><label>Võ sinh<select id="who"></select></label><div id="form"></div>');
 $('clubLogout').onclick=logout;
 function choose(){
  const q=fold($('find').value);
  $('who').replaceChildren(new Option('Chọn võ sinh',''));
  for(const [i,r] of rows.entries())if(fold(r.name).includes(q))$('who').add(new Option((r.url?'✓ ':'')+(i+1)+'. '+r.name+' · '+(r.birth||'—')+' · '+r.belt,r.id));
  if(selected){$('who').value=selected;selected=''}
  if($('who').options.length===2)$('who').selectedIndex=1;
  form();
 }
 function form(){
  $('err').textContent='';
  const r=rows.find(x=>x.id&&String(x.id)===$('who').value);
  if(!r){$('form').innerHTML='<p>'+( $('who').options.length===1?'Không có võ sinh phù hợp.':'Dấu ✓ cho biết võ sinh đã có bài.')+'</p>';return}
  $('form').innerHTML=person(r)+'<form id="save"><label>Tên bài tiểu luận<input required maxlength="300" id="title" value="'+esc(r.title)+'"></label><label>Liên kết bài nộp (tệp, thư mục hoặc trang web)<input type="url" id="link" required maxlength="500" placeholder="https://drive.google.com/drive/folders/…" value="'+esc(r.url)+'"></label><p>Tên, ảnh, cấp đai, võ đường và liên kết bài sẽ hiện công khai. Chỉ lưu bài được phép chia sẻ. Nếu gửi thư mục, hãy kiểm tra quyền xem của tất cả tài liệu bên trong.</p><div class="actions"><button>'+(r.url?'Lưu thay đổi':'Thêm tiểu luận')+'</button>'+(r.url||r.title?'<button type="button" class="danger" id="remove">Gỡ bài</button>':'')+'</div></form>';
  $('save').onsubmit=e=>{
   e.preventDefault();
   const title=$('title').value.trim(),link=$('link').value.trim();
   if(!title||/^[=+@-]/.test(title)||!essayLink(link)){$('err').textContent='Nhập tên bài hợp lệ và liên kết bắt đầu bằng https:// hoặc http://.';return}
   write(r,title,link);
  };
  if($('remove'))$('remove').onclick=()=>{if(confirm('Gỡ tên bài và liên kết của '+r.name+'? Hồ sơ võ sinh và tài liệu gốc vẫn được giữ nguyên.'))write(r,'','')};
 }
 $('find').oninput=choose;$('who').onchange=form;choose();
}
async function write(row,title,url){
 if(busy||!session)return;
 const {token}=session;
 lock(true);$('err').textContent='Đang lưu…';
 try{
  const out=await api({action:'update',token,rowId:row.id,version:row.version,values:{[TITLE]:title,[LINK]:url}});
  if(out.row?.id!==row.id||out.row.values[TITLE]!==title||out.row.values[LINK]!==url)throw Error('Chưa xác minh được kết quả. Đăng nhập lại để kiểm tra.');
  Object.assign(row,{version:out.row.version,title,url});

  editor(row.id,url?'Đã lưu bài của '+row.name+'.':'Đã gỡ bài của '+row.name+'.');
  const notice=document.createElement('p');
  notice.innerHTML='Đã ghi vào bảng võ đường. Để thay đổi xuất hiện trong thư viện, hãy đóng cửa sổ này và chọn Cập nhật thư viện.';
  $('panel').querySelector('[role=status]').after(notice);
 }catch(e){$('err').textContent=e.message+' Nếu dữ liệu đã đổi, hãy đăng xuất rồi đăng nhập lại.'}
 finally{lock(false)}
}
$('admin').onclick=manage;

dialog.addEventListener('close',()=>{clearTimeout(expiry);session=null});
})();


