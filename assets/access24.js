'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const url=new URL(location.href), id=url.searchParams.get('xc_id')||'';
 const live=url.origin==='https://shop.ywxc-lab.dynv6.net';
 const nav=performance.getEntriesByType('navigation')[0];
 function add(k,v){
  const dt=document.createElement('dt'),dd=document.createElement('dd'),row=document.createElement('div');
  dt.textContent=k;dd.textContent=v;row.append(dt,dd);$('seen').append(row);
 }
 add('최종 경로',url.pathname);
 add('요청 식별값',/^LG[AB][0-9a-f]{12}$/.test(id)?id:'없음');
 add('문서 요청 시각',new Date(performance.timeOrigin).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',hour12:false})+' KST');
 add('최종 HTTP 상태',nav?.responseStatus||'Network에서 확인');
 if(!live){$('preview24').textContent='XC 실습 도메인에서만 비교 요청을 보낼 수 있습니다.';return}
 function links(){
  for(const [key,path,marker] of [['exact','/login','A'],['slash','/login/','B']]){
   const link=$(key);
   const token='LG'+marker+crypto.randomUUID().replaceAll('-','').slice(0,12);
   link.textContent='GET '+path+'  →';link.href=path+'?xc_id='+token;link.hidden=false;
   link.onclick=()=>{try{sessionStorage.setItem('moru:lastLoginPath',token)}catch{}};
  }
  try{const prev=sessionStorage.getItem('moru:lastLoginPath');if(/^LG[AB][0-9a-f]{12}$/.test(prev||''))$('preview24').textContent='이 탭에서 마지막으로 선택한 경로  '+(prev[2]==='A'?'/login':'/login/')+'  ·  xc_id='+prev}catch{}
 }
 links();window.addEventListener('pageshow',e=>{if(e.persisted)links()});
})();
