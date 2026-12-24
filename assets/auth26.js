'use strict';
(()=>{
 const el=id=>document.getElementById(id),form=el('auth'),box=el('account'),msg=el('feedback');
 if(location.origin!=='https://shop.ywxc-lab.dynv6.net'||window!==window.top){
 form.hidden=true;el('status').hidden=true;msg.textContent='XC 실습 사이트에서만 로그인할 수 있습니다.';return}
 let busy=false,online=false;
 // The Worker returns a JSON failure for a locked account. XC returns a rejection page.
 async function showLimit(response,op,li){
   const body=await response.text().catch(()=>'');
   const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
   let data;
   if(mime==='application/json'){
     try{data=JSON.parse(body)}catch{/* An unreadable 429 is still a limit. */}
   }
   let label='요청 제한',detail='잠시 후 다시 시도하세요.';
   if(op==='login'&&data?.ok===false&&Object.keys(data).length===1){
     label='계정 잠금';
     detail='비밀번호를 5회 잘못 입력해 계정이 잠겼습니다. 잠금이 시작된 시각부터 5분 후 다시 로그인하세요.';
   }else if(/F5\s+site\s*:|rate_limiter_drop/i.test(body)||
       (/your support ID is/i.test(body)&&/too many requests/i.test(body))){
     label='XC 요청 제한';
     detail='짧은 시간에 요청이 많아 F5 XC가 요청을 차단했습니다. 잠시 후 다시 시도하세요.';
   }
   const retry=response.headers.get('retry-after');
   if(label!=='계정 잠금'&&retry&&/^\d{1,6}$/.test(retry)&&Number(retry)>0){
     detail=detail.replace('잠시 후',Number(retry)+'초 후');
   }
   li.textContent+=' · '+label;
   const heading=document.createElement('strong');
   heading.textContent=label+' (HTTP 429)';
   msg.replaceChildren(heading,document.createTextNode(detail));
   msg.dataset.limit='true';
 }
 async function send(op,data){
 if(busy||op==="login"&&!online)return;
 busy=true;document.querySelectorAll('button').forEach(x=>x.disabled=true);
 const id='AUTH'+crypto.randomUUID().slice(0,8),li=document.createElement('li'),method=data?'POST':'GET';
 delete msg.dataset.limit;
 li.textContent=method+' '+op+' · '+id;el('history26').prepend(li);msg.textContent='확인 중…';
 try{
 const r=await fetch('/api/auth/'+op+'?xc_id='+id,{method,credentials:'same-origin',cache:'no-store',redirect:'error',...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 li.textContent+=' · HTTP '+r.status;
 if(r.status===429){
   await showLimit(r,op,li);
   return;
 }
 const v=await r.json().catch(()=>null);
 if(!v||typeof v.ok!=='boolean'||r.status>=500||r.status===403)throw Error();online=true;
 if(r.ok&&v.ok&&v.id&&op!=='logout'){
 form.hidden=true;box.hidden=false;el('who').textContent=v.id+' 계정으로 로그인했습니다.';
 el('when').textContent='세션 만료 '+new Date(v.until_ts*1000).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST';msg.textContent=op==='login'?'로그인 성공':'세션이 유효합니다.';
 }else if(op==='logout'&&v.ok||r.status===401){
 form.hidden=false;box.hidden=true;msg.textContent=op==='login'?'아이디 또는 테스트 비밀번호를 확인하세요.':op==='logout'?'로그아웃했습니다.':'로그인된 세션이 없습니다.';
 }else msg.textContent='인증 서버 응답을 확인하세요.';
 }catch{online=false;msg.textContent='인증 서버에 연결하지 못했습니다. 세션 확인을 눌러 다시 연결하세요.'}
 finally{busy=false;document.querySelectorAll('button').forEach(x=>x.disabled=false);form.querySelector('button').disabled=!online}
 }
 form.onsubmit=e=>{e.preventDefault();const password=el('pass').value;el('pass').value='';send('login',{id:el('user').value.trim(),password})};
 el('status').onclick=()=>send('session');el('logout').onclick=()=>send('logout',{});
 window.addEventListener('pageshow',()=>send('session'));
})();
