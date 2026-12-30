'use strict';
const API='https://script.google.com/macros/s/AKfycbwEvQOyxUT1h1O4LcYwvwvSPJyipXVuSqB9RVAjScSz3iu6hiQLRHacfy0GJ7v2fYE90A/exec';
const TITLE='Tên bài Tiểu luận', LINK='Link bài Tiểu luận';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').trim().replace(/\s+/g,' ');
const cmp=(a,b)=>a.localeCompare(b,'vi',{numeric:true});
let clubs=[], session=null, busy=false, limit=24, loading=false, queue=[], failed=new Set();
const lists=new Map(), stamps=new Map();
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
async function api(data,post=false){
 const response=await fetch(API+(post?'':'?'+new URLSearchParams(data)),{
  ...(post?{method:'POST',body:JSON.stringify(data)}:{}),credentials:'omit',signal:AbortSignal.timeout(60000)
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
// Chỉ giữ bài công khai trong tab hiện tại. Mật khẩu và phiên quản trị không ghi vào bộ nhớ trình duyệt.
const cacheName='pqq-thesis-public-v1';
function remember(id,entries){
 try{sessionStorage.setItem(cacheName+':'+id,JSON.stringify({at:Date.now(),entries}))}catch{}
}
function cached(id){
 try{
  const item=JSON.parse(sessionStorage.getItem(cacheName+':'+id));
  if(item && Date.now()-item.at<180000 && Array.isArray(item.entries))return item.entries;
 }catch{}
}
function replaceClub(id,rows,persist=true){
 const entries=rows.filter(r=>r.url).map(({name,club,cid,belt,image,title,url})=>({name,club,cid,belt,image,title,url}));
 lists.set(String(id),entries);
 if(persist)remember(id,entries);
 failed.delete(String(id));
 const belts=[...new Set([...lists.values()].flat().map(v=>v.belt))].sort(cmp);
 const current=$('belt').value;
 $('belt').replaceChildren(new Option('Tất cả cấp đai',''),...belts.map(b=>new Option(b,b)));
 if(belts.includes(current))$('belt').value=current;
 show();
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
 const {results,all,filtered}=catalog(),c=$('club').value;
 $('excel').disabled=loading||!all.length;
 $('excel').title=loading?'Đang tổng hợp danh sách võ đường':all.length?'Tải danh sách tiểu luận (.xlsx)':'Chưa có bài để xuất';
 $('count').textContent=results.length;
 const n=clubs.length,done=lists.size;
 $('progress').textContent=loading?'Đang tổng hợp · '+done+'/'+n+' võ đường':n?'Đã tải '+done+'/'+n+' võ đường'+(failed.size?' · Chưa đọc được '+clubs.filter(t=>failed.has(String(t.id))).map(t=>t.name).join(', ')+'. Hãy thử lại.':''):'Không tải được danh sách võ đường. Hãy thử lại.';
 $('meter').hidden=!loading;
 if(n){$('meter').max=n;$('meter').value=done}
 const out=$('result');out.replaceChildren();$('more').replaceChildren();
 if(!results.length){
  const wait=loading&&(!c||!lists.has(c)),filter=filtered,partial=failed.size||!n;
  const heading=wait?'Đang tìm bài tiểu luận…':filter?'Chưa có bài phù hợp':partial?'Danh sách chưa đầy đủ':'Chưa có bài tiểu luận';
  const detail=wait?'Bạn có thể chọn võ đường để ưu tiên tải hoặc đăng nhập để thêm bài.':filter?'Thử đổi từ khóa hoặc bỏ bộ lọc.':partial?'Một số dữ liệu chưa tải được.':'Chọn võ đường và đăng nhập để gắn bài đầu tiên với hồ sơ võ sinh.';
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
async function worker(){
 while(queue.length){
  const c=queue.shift(),id=String(c.id),stamp=stamps.get(id);
  try{
   const data=await api({action:'view',id});
   if(stamps.get(id)===stamp)replaceClub(id,parse(data));
  }catch{if(stamps.get(id)===stamp)failed.add(id)}
 }
}
async function sync(useCache=false){
 if(loading)return;
 loading=true;$('reload').disabled=true;failed.clear();show();
 try{
  const d=await api({action:'clubs'});
  clubs=d.clubs.sort((a,b)=>cmp(a.name,b.name));
  const prev=$('club').value;
  $('club').replaceChildren(new Option('Tất cả võ đường',''),...clubs.map(c=>new Option(c.name,c.id)));
  if(clubs.some(c=>String(c.id)===prev))$('club').value=prev;
  lists.clear();queue=[];
  for(const c of clubs){
   const entries=useCache?cached(c.id):null;
   if(entries)replaceClub(c.id,entries,false);
   else queue.push(c);
  }
  prioritize();show();
  await Promise.all(Array.from({length:4},worker));
  if(failed.size){
   queue=clubs.filter(c=>failed.has(String(c.id)));
   await Promise.all([worker(),worker()]);
  }
 }catch{clubs=[];lists.clear()}
 finally{loading=false;$('reload').disabled=false;show()}
}
function prioritize(){
 const i=queue.findIndex(c=>String(c.id)===$('club').value);
 if(i>0)queue.unshift(...queue.splice(i,1));
}
function reset(){limit=24;prioritize();show()}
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
   const d=await api({action:'login',id,password,withList:true},true);
   const data=d.list||await api({action:'list',token:d.token},true);
   if(String(data.club.id)!==id||!d.token)throw Error('Không xác định được phiên võ đường.');
   const rows=parse(data);
   session={token:d.token,rows,club:data.club};stamps.set(id,Date.now());replaceClub(id,rows);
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
 const {token,club,rows}=session,id=String(club.id);
 lock(true);$('err').textContent='Đang lưu…';
 try{
  const out=await api({action:'update',token,rowId:row.id,version:row.version,values:{[TITLE]:title,[LINK]:url}},true);
  if(out.row?.id!==row.id||out.row.values[TITLE]!==title||out.row.values[LINK]!==url)throw Error('Chưa xác minh được kết quả. Đăng nhập lại để kiểm tra.');
  Object.assign(row,{version:out.row.version,title,url});
  stamps.set(id,Date.now());replaceClub(id,rows);
  editor(row.id,url?'Đã lưu bài của '+row.name+'.':'Đã gỡ bài của '+row.name+'.');
 }catch(e){$('err').textContent=e.message+' Nếu dữ liệu đã đổi, hãy đăng xuất rồi đăng nhập lại.'}
 finally{lock(false)}
}
$('admin').onclick=manage;
sync(true);



$('excel').onclick=()=>{
 const {results,all,filtered}=catalog();
 if(loading||!all.length)return;
 const missing=clubs.filter(c=>failed.has(String(c.id))).map(c=>c.name);
 const warning=missing.length?'<p class="warning">Danh sách chưa đầy đủ. Chưa tải được '+esc(missing.join(', '))+'. Bạn có thể đóng cửa sổ và bấm Làm mới để thử lại.</p>':'';
 panel('Xuất danh sách Excel',warning+
  '<p>Tệp .xlsx gồm tên bài, họ tên võ sinh, võ đường, cấp đai môn phái và liên kết mở bài trên Google Drive.</p>'+
  '<div class="download-options">'+
  (filtered?'<button id="filteredExport" '+(results.length?'':'disabled')+'>Tải kết quả đã lọc ('+results.length+' bài)</button>':'')+
  '<button id="allExport" class="'+(filtered&&results.length?'soft':'')+'">Tải '+(missing.length?'danh sách hiện có':'toàn bộ')+' ('+all.length+' bài)</button></div>');
 async function download(rows,subset){
  if(busy)return;
  lock(true);
  try{
   const {saveExcel}=await import('./excel.js?v=1');
   saveExcel(rows.map(r=>({name:r.name,title:r.title,club:r.club,belt:r.belt,url:drive(r.url)})),subset,missing);
   dialog.close();
  }catch{
   $('err').textContent='Chưa tạo được tệp Excel. Vui lòng tải lại trang và thử lại.';
  }finally{lock(false);if(filtered&&!results.length)$('filteredExport').disabled=true}
 }
 $('allExport').onclick=()=>download(all,false);
 if(filtered)$('filteredExport').onclick=()=>download(results,true);
};
