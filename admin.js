'use strict';
const $=id=>document.getElementById(id);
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
$('run').onclick=()=>{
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
