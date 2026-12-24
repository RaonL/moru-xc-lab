'use strict';
(()=>{
 const el=id=>document.getElementById(id),form=el('auth'),box=el('account'),msg=el('feedback');
 if(location.origin!=='https://shop.ywxc-lab.dynv6.net'||window!==window.top){
 form.hidden=true;el('status').hidden=true;msg.textContent='XC 실습 사이트에서만 로그인할 수 있습니다.';return}
 let busy=false,online=false;
 async function send(op,data){
 if(busy||op==="login"&&!online)return;
 busy=true;document.querySelectorAll('button').forEach(x=>x.disabled=true);
 const id='AUTH'+crypto.randomUUID().slice(0,8),li=document.createElement('li'),method=data?'POST':'GET';
 li.textContent=method+' '+op+' · '+id;el('history26').prepend(li);msg.textContent='확인 중…';
 try{
 const r=await fetch('/api/auth/'+op+'?xc_id='+id,{method,credentials:'same-origin',cache:'no-store',redirect:'error',...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 li.textContent+=' · HTTP '+r.status;
 const v=await r.json().catch(()=>null);
 if(!v||typeof v.ok!=='boolean'||r.status>=500||r.status===403)throw Error();online=true;
 if(r.ok&&v.ok&&v.id&&op!=='logout'){
 form.hidden=true;box.hidden=false;el('who').textContent=v.id+' 계정으로 로그인했습니다.';
 el('when').textContent='세션 만료 '+new Date(v.until_ts*1000).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST';msg.textContent=op==='login'?'로그인 성공':'세션이 유효합니다.';
 }else if(op==='logout'&&v.ok||r.status===401){
 form.hidden=false;box.hidden=true;msg.textContent=op==='login'?'아이디 또는 테스트 비밀번호를 확인하세요.':op==='logout'?'로그아웃했습니다.':'로그인된 세션이 없습니다.';
 }else msg.textContent=r.status===429?'계정이 잠겼습니다. 5분 뒤 다시 시도하세요.':'인증 서버 응답을 확인하세요.';
 }catch{online=false;msg.textContent='인증 서버에 연결하지 못했습니다. 세션 확인을 눌러 다시 연결하세요.'}
 finally{busy=false;document.querySelectorAll('button').forEach(x=>x.disabled=false);form.querySelector('button').disabled=!online}
 }
 form.onsubmit=e=>{e.preventDefault();const password=el('pass').value;el('pass').value='';send('login',{id:el('user').value.trim(),password})};
 el('status').onclick=()=>send('session');el('logout').onclick=()=>send('logout',{});
 window.addEventListener('pageshow',()=>send('session'));
})();
