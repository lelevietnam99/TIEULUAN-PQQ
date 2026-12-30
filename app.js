'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').trim().replace(/\s+/g,' ');
const cmp=(a,b)=>a.localeCompare(b,'vi',{numeric:true});
let clubs=[],busy=false,limit=24,loading=false,updatedAt='',loadError=false;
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
  out.innerHTML='<div class="empty">'+book+'<h3>'+heading+'</h3><p>'+detail+'</p><button id="emptyAction">'+(filter?'Xóa bộ lọc':partial&&!wait?'Thử lại':'Quản trị')+'</button></div>';
  $('emptyAction').onclick=filter?()=>{$('query').value=$('club').value=$('belt').value='';reset()}:partial&&!wait?()=>sync():()=>location.assign('admin.html');
 }
 if(results.length){
  out.innerHTML='<table aria-label="Danh mục tiểu luận"><thead><tr><th>STT</th><th>Tên tiểu luận</th><th>Võ sinh</th><th>Võ đường</th><th>Cấp đai</th><th>Chi tiết</th></tr></thead><tbody></tbody></table>';
  const body=out.querySelector('tbody');
  results.slice(0,limit).forEach((r,i)=>{
   const row=body.insertRow();
   row.innerHTML='<td>'+String(i+1).padStart(2,'0')+'</td><td><button class="title">'+esc(r.title||'Tiểu luận của '+r.name)+'</button></td><td>'+person(r)+'</td><td>'+esc(r.club)+'</td><td><span class="badge">'+esc(r.belt||'—')+'</span></td><td><button class="soft view" aria-label="Xem bài '+esc(r.title||r.name)+'">Xem ↗</button></td>';
   row.onclick=()=>detailView(r);
  });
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
