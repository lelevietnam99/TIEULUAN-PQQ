'use strict';
const API='https://script.google.com/macros/s/AKfycbwEvQOyxUT1h1O4LcYwvwvSPJyipXVuSqB9RVAjScSz3iu6hiQLRHacfy0GJ7v2fYE90A/exec';
const TITLE='Tên bài Tiểu luận', LINK='Link bài Tiểu luận';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').trim().replace(/\s+/g,' ');
const cmp=(a,b)=>a.localeCompare(b,'vi',{numeric:true});
let clubs=[],session=null,busy=false,limit=24,loading=false,updatedAt='',loadError=false;
const lists=new Map();
function drive(value){
 try{
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
  const g=u.hostname==='drive.google.com' && (/^\/file\/(?:u\/\d+\/)?d\/[\w-]+/.test(u.pathname)||(/^\/(open|uc)$/.test(u.pathname)&&/^[\w-]+$/.test(u.searchParams.get('id')||'')));
  const d=u.hostname==='docs.google.com'&&/^\/(document|presentation|spreadsheets|drawings)\/(?:u\/\d+\/)?d\/[\w-]+/.test(u.pathname);
  return g||d?u.href:'';
 }catch{return ''}
}
function photo(s){
 const id=s.match(/(?:\/d\/|[?&]id=|^)([\w-]{20,})(?:[/?&#]|$)/)?.[1];
 if(id)return 'https://drive.google.com/thumbnail?sz=w240&id='+id;
 return /^https:\/\/(?:[\w-]+\.)*googleusercontent\.com\//i.test(s)?s:'';
}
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
function refreshBelts(){
 const belts=[...new Set([...lists.values()].flat().map(v=>v.belt))].sort(cmp);
 const current=$('belt').value;
 $('belt').replaceChildren(new Option('Tất cả cấp đai',''),...belts.map(b=>new Option(b,b)));
 if(belts.includes(current))$('belt').value=current;
}
function person(r){
 return '<div class="person"><span class="avatar">'+(r.image?'<img src="'+esc(r.image)+'" loading="lazy" alt="">':'')+'<span '+(r.image?'hidden':'')+'>'+esc(r.name.split(' ').pop()[0]||'?')+'</span></span><div><strong>'+esc(r.name)+'</strong><div class="meta">'+esc(r.club)+'<br>Cấp đai môn phái · '+esc(r.belt)+'</div></div></div>';
}
document.addEventListener('error',e=>{if(e.target.matches?.('.avatar img')){e.target.nextElementSibling.hidden=false;e.target.remove()}},true);
const book='<svg width="58" height="50" viewBox="0 0 60 50" fill="none" stroke="currentColor" stroke-width="2"><path d="M30 14Q20 6 5 9V39Q21 36 30 43Q39 36 55 39V9Q40 6 30 14V43M12 17q6-1 12 2m-12 6q6-1 12 2m12-8q6-3 12-2m-12 10q6-3 12-2"/></svg>';
function catalog(){
 const q=fold($('query').value),c=$('club').value,b=$('belt').value;
 const all=[...lists.values()].flat();
 all.sort((x,y)=>cmp(x.title,y.title)||cmp(x.name,y.name));
 const results=all.filter(r=>(!c||r.cid===c)&&(!b||r.belt===b)&&(!q||fold(r.name).includes(q)||fold(r.title).includes(q)));
 const filtered=Boolean(q||c||b);
 return {results,filtered,all};
}
function show(){
 const {results,all,filtered}=catalog();
 $('excel').disabled=loading||!all.length;
 $('excel').title=loading?'Đang tải danh sách tiểu luận':all.length?'Tải danh sách tiểu luận (.xlsx)':'Chưa có bài để xuất';
 $('count').textContent=results.length;
 const partial=loadError&&!updatedAt;
 const version=updatedAt?'Cập nhật '+new Date(updatedAt).toLocaleString('vi-VN')+' · '+clubs.length+' võ đường':'';
 $('progress').textContent=loading?'Đang tải danh sách…':loadError?(version?version+' · Không tải được bản mới, đang giữ bản trước.':'Không tải được danh sách. Hãy thử lại.'):version;
 $('meter').hidden=!loading;
 const out=$('result');out.replaceChildren();$('more').replaceChildren();
 if(!results.length){
  const wait=loading,filter=filtered;
  const heading=wait?'Đang tải danh sách…':partial?'Chưa kết nối được thư viện':filter?'Chưa có bài phù hợp':'Chưa có bài tiểu luận';
  const detail=wait?'':partial?'Vui lòng kiểm tra kết nối và thử lại.':filter?'Thử đổi từ khóa hoặc bỏ bộ lọc.':'Danh sách công khai hiện chưa có bài. Quản trị viên có thể thêm bài rồi cập nhật dữ liệu.';
  if(wait){out.innerHTML='<div class="empty">'+book+'<h3>'+heading+'</h3></div>';return}
  out.innerHTML='<div class="empty">'+book+'<h3>'+heading+'</h3><p>'+detail+'</p><button id="emptyAction">'+(filter?'Xóa bộ lọc':partial&&!wait?'Thử lại':'+ Thêm tiểu luận')+'</button></div>';
  $('emptyAction').onclick=filter?()=>{$('query').value=$('club').value=$('belt').value='';reset()}:partial&&!wait?()=>sync():manage;
 }
 for(const r of results.slice(0,limit)){
  const a=document.createElement('button');a.className='card';
  a.innerHTML='<div class="bar">TIỂU LUẬN <span>↗</span></div><h3>'+esc(r.title||'Tiểu luận của '+r.name)+'</h3>'+person(r);
  a.onclick=()=>detailView(r);out.append(a);
 }
 if(results.length>limit){
  const more=document.createElement('button');more.textContent='Xem thêm';more.onclick=()=>{limit+=24;show()};$('more').append(more);
 }
}
// Mở trang và làm mới chỉ đọc bản công khai, không truy vấn từng CLB.
async function sync(){
 if(loading)return;
 loading=true;$('reload').disabled=true;show();
 try{
  const response=await fetch('./data.json',{cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error();
  const d=await response.json();
  if(d.status!=='success'||!Array.isArray(d.clubs)||!d.clubs.length||!Array.isArray(d.data)||!Number.isFinite(Date.parse(d.updatedAt)))throw Error();
  const next=d.clubs.sort((a,b)=>cmp(a.name,b.name));
  const names=new Map(next.map(c=>[String(c.id),c.name]));
  const groups=new Map(next.map(c=>[String(c.id),[]]));
  for(const r of d.data){
   const cid=String(r.cid);
   if(!groups.has(cid)||!r.name||!drive(r.url))throw Error();
   groups.get(cid).push({...r,cid,club:names.get(cid),image:photo(r.image||'')});
  }
  const prev=$('club').value;
  clubs=next;
  lists.clear();
  for(const [id,entries] of groups)lists.set(id,entries);
  $('club').replaceChildren(new Option('Tất cả võ đường',''),...clubs.map(c=>new Option(c.name,c.id)));
  if(names.has(prev))$('club').value=prev;
  updatedAt=d.updatedAt;loadError=false;
  refreshBelts();
 }catch{loadError=true}
 finally{loading=false;$('reload').disabled=false;show()}
}
function reset(){limit=24;show()}
$('query').oninput=reset;$('club').onchange=reset;$('belt').onchange=reset;$('reload').onclick=()=>sync();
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
function detailView(r){
 const link=drive(r.url);
 panel(r.title||'Tiểu luận của '+r.name,person(r)+(link?'<p>Liên kết Google Drive</p><a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">'+esc(link)+'</a><div class="actions"><a class="btn" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">Mở bài trên Drive ↗</a><button id="copy" class="soft">Sao chép</button></div>':'<p>Liên kết chưa hợp lệ. Hãy liên hệ quản trị võ đường để cập nhật.</p>'));
 if(link)$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('copy').textContent='Đã sao chép'}catch{$('err').textContent='Hãy chọn và sao chép đường dẫn phía trên.'}};
}
let expiry;
function logout(){clearTimeout(expiry);session=null;dialog.close()}
function manage(){
 if(session){editor();return}
 if(!clubs.length){panel('Quản lý bài','<p>Vui lòng tải danh sách võ đường trước khi đăng nhập.</p><button id="retry">Tải danh sách</button>');$('retry').onclick=()=>{dialog.close();sync()};return}
 panel('Quản lý tiểu luận','<p>Dùng mật khẩu quản trị của võ đường để thêm, sửa hoặc gỡ bài.</p><form id="signin"><label>Võ đường<select id="which" required><option value="">Chọn võ đường</option></select></label><label>Mật khẩu quản trị<input type="password" id="pw" autocomplete="current-password" required></label><button>Đăng nhập</button></form>');
 for(const c of clubs)$('which').add(new Option(c.name,c.id));
 $('which').value=$('club').value;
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
 panel('Quản lý tiểu luận','<div class="bar"><b>'+esc(club.name)+'</b><button id="logout" class="soft">Đăng xuất</button></div><p role="status">'+esc(msg)+'</p><label>Tìm võ sinh<input id="find" type="search" placeholder="Nhập họ tên…"></label><label>Võ sinh<select id="who"></select></label><div id="form"></div>');
 $('logout').onclick=logout;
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
  const r=rows.find(x=>x.id&&x.id===$('who').value);
  if(!r){$('form').innerHTML='<p>'+( $('who').options.length===1?'Không có võ sinh phù hợp.':'Dấu ✓ cho biết võ sinh đã có bài.')+'</p>';return}
  $('form').innerHTML=person(r)+'<form id="save"><label>Tên bài tiểu luận<input required maxlength="300" id="title" value="'+esc(r.title)+'"></label><label>Link bài Tiểu luận<input type="url" id="link" required maxlength="500" placeholder="https://drive.google.com/file/d/…" value="'+esc(r.url)+'"></label><p>Tên, ảnh, cấp đai, võ đường và liên kết bài sẽ hiện công khai. Chỉ lưu bài được phép chia sẻ. Trang không thay đổi quyền Drive.</p><div class="actions"><button>'+(r.url?'Lưu thay đổi':'Thêm tiểu luận')+'</button>'+(r.url||r.title?'<button type="button" class="danger" id="remove">Gỡ bài</button>':'')+'</div></form>';
  $('save').onsubmit=e=>{
   e.preventDefault();
   const title=$('title').value.trim(),link=drive($('link').value.trim());
   if(!title||/^[=+@-]/.test(title)||!link){$('err').textContent='Nhập tên bài hợp lệ và liên kết HTTPS của một tệp Google Drive hoặc Google Docs.';return}
   write(r,title,link);
  };
  if($('remove'))$('remove').onclick=()=>{if(confirm('Gỡ tên bài và liên kết của '+r.name+'? Hồ sơ võ sinh và tệp Drive vẫn được giữ nguyên.'))write(r,'','')};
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
  notice.innerHTML='Đã ghi vào bảng võ đường. Để thay đổi xuất hiện trong thư viện, hãy vào <a href="admin.html" target="_blank" rel="noopener">Quản trị dữ liệu</a> và cập nhật.';
  $('panel').querySelector('[role=status]').after(notice);
 }catch(e){$('err').textContent=e.message+' Nếu dữ liệu đã đổi, hãy đăng xuất rồi đăng nhập lại.'}
 finally{lock(false)}
}
$('admin').onclick=manage;
sync();



$('excel').onclick=()=>{
 const {results,all,filtered}=catalog();
 if(loading||!all.length)return;
 panel('Xuất danh sách Excel',
  '<p>Tệp .xlsx gồm tên bài, họ tên võ sinh, võ đường, cấp đai môn phái và liên kết mở bài trên Google Drive.</p>'+
  '<div class="download-options">'+
  (filtered?'<button id="filteredExport" '+(results.length?'':'disabled')+'>Tải kết quả đã lọc ('+results.length+' bài)</button>':'')+
  '<button id="allExport" class="'+(filtered&&results.length?'soft':'')+'">Tải toàn bộ ('+all.length+' bài)</button></div>');
 async function download(rows,subset){
  if(busy)return;
  lock(true);
  try{
   const {saveExcel}=await import('./excel.js?v=1');
   saveExcel(rows.map(r=>({name:r.name,title:r.title,club:r.club,belt:r.belt,url:drive(r.url)})),subset,[]);
   dialog.close();
  }catch{
   $('err').textContent='Chưa tạo được tệp Excel. Vui lòng tải lại trang và thử lại.';
  }finally{lock(false);if(filtered&&!results.length)$('filteredExport').disabled=true}
 }
 $('allExport').onclick=()=>download(all,false);
 if(filtered)$('filteredExport').onclick=()=>download(results,true);
};
