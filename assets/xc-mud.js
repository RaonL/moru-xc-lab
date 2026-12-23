'use strict';
(async()=>{
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const host=location.hostname;
const digest=async v=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))));
const live=self===top&&location.protocol==='https:'&&!!window.crypto?.subtle&&await digest(location.origin)==='YZr+GZY6oar7fHcoq2Id3noZReVh355NF/MZswV0qYI=';
const storageKey='moru.mud.1', paths={signal:'/api/mud-signal.json',check:'/api/mud-check.json'};
const names={P:'변경 전',A:'연결 후',S:'거부 확인',B:'추가 신호',C:'정상 대조',R:'원복'};
const marks=['armed','deny','high','back'];
const fresh=()=>({version:1,run:Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase(),step:0,checks:{},rows:[],pick:''});
let st=fresh(),busy=false,cancelled=false,stored=true;
try{const old=JSON.parse(sessionStorage.getItem(storageKey));if(old?.version===1&&Array.isArray(old.rows)&&old.checks&&old.step>=0&&old.step<=3)st=old}catch{stored=false}
const say=(msg,bad=false)=>{$('msg').textContent=msg;$('msg').dataset.bad=bad};
const put=(id,t)=>$(id).textContent=t;
const latest=(key,kind)=>st.rows.filter(r=>r.key===key&&(!kind||kind===r.kind)).at(-1);
const count=key=>st.rows.filter(r=>r.key===key).length;
const pair=k=>['signal','check'].every(t=>latest(k,t)?.ok);
const selected=()=>st.rows.find(r=>r.key==='C'&&r.id===st.pick);
const denied=()=>{const r=latest('S');return r&&!r.ok&&(r.sid||[401,403].includes(r.code)||r.rejection)};
const confirmed=r=>r?.evidence?.action==='MUM_BLOCK_TEMPORARILY'&&r.evidence?.verified;
function saveState(){
 try{sessionStorage.setItem(storageKey,JSON.stringify(st))}catch{stored=false}
 if(!stored)say('탭 저장을 사용할 수 없습니다. 창을 닫기 전에 결과 JSON을 저장하세요.',true);
}
function update(){
 const cur=selected(), n=count('B'), win=st.rows.find(confirmed), chk=st.checks;
 const accepted=win&&chk.high&&chk.deny&&chk.armed&&pair('P')&&latest('A')?.ok&&denied();
 const done=pair('R')&&chk.back;
 st.verdict=accepted?'정상 경로 자동 일시 차단 확인':win?'차단 기록 있음 · 시험 조건 확인 필요':'자동 차단 미확인';
 st.recovery=done?'기존 설정 복원 체크 및 두 JSON 정상':'원복 확인 전';
 st.proof=accepted?win.id:'';
 put('badge',st.verdict);$('badge').className='pill '+(accepted?'good':'');
 put('sig',chk.deny?'거부 확인 · 수기':count('S')?'이벤트 대기':'미실행');
 put('mum',cur?.evidence?.action|| (cur?'로그 대기':'미실행'));
 put('res',done?'정상 응답 2건':count('R')?'응답 확인 필요':'대기');
 put('cid',cur?.id||''); put('run','시험 '+st.run);
 put('stepTitle', ['변경 전 두 파일 확인','접근 거부 신호 만들기','정상 요청의 자동 차단 확인','기존 설정 및 응답 복원'][st.step]);
 put('base',count('P')?(pair('P')?'두 파일 정상 · Requests에서 Client IP를 기록한 뒤 02로 이동하세요.':'두 파일 모두 HTTP 200과 정상 표식이 필요합니다. 경로와 기존 차단 여부를 확인하세요.'):'');
 put('signalState',n?'추가 신호 '+n+'건 전송 시도 · Malicious Users에서 새 기록을 확인하세요.':latest('S')?(denied()?'거부 의심 · 해당 Service Policy 이벤트를 확인하세요.':'거부 미확인 · 규칙, 출발지 IP, 경로를 확인하세요.'):latest('A')&&!latest('A').ok?'정상 경로도 실패했습니다. 즉시 04에서 원복하세요.':'');
 put('restored',done?'두 원본 JSON이 정상입니다. 결과를 저장하세요.':count('R')?'원복 미확인 · 정책 저장값, 임시 차단 잔여 시간과 요청 로그를 확인하세요.':'');
 put('matchState',cur?.evidence?cur.evidence.explanation+'  ·  '+cur.evidence.reqId:'');
 all('[data-panel]').forEach(p=>p.hidden=Number(p.dataset.panel)!==st.step);
 all('nav button').forEach((b,i)=>b.setAttribute('aria-current',i===st.step?'step':'false'));
 const after=chk.back||!!count('R');
 const available={
  P:!chk.armed&&!count('A')&&!after,
  A:pair('P')&&chk.armed&&!count('S')&&!after,
  S:latest('A')?.ok&&chk.armed&&!chk.deny&&!after&&count('S')<3,
  B:chk.armed&&chk.deny&&denied()&&!n&&!win&&!chk.high&&!after,
  C:chk.armed&&latest('A')?.ok&&count('S')&&!after&&count('C')<6,
  R:chk.back
 };
 all('[data-send]').forEach(b=>b.disabled=busy||!live||!available[b.dataset.send]);
 all('[data-step]').forEach(b=>b.disabled=busy);
 for(const id of marks){$(id).checked=!!chk[id];$(id).disabled=busy||!live||
   (id==='armed'&&(!pair('P')||!!count('A')||after))||(id==='deny'&&!denied())||(id==='back'&&!!count('R'))}
 $('new').disabled=busy;$('match').disabled=$('copy').disabled=busy||!cur;$('stop').hidden=!busy;
 const table=$('rows');table.replaceChildren();
 if(!st.rows.length){const cell=table.insertRow().insertCell();cell.colSpan=4;cell.textContent='기준 조회를 누르면 각 요청의 시각과 식별값이 여기에 기록됩니다.'}
 for(const r of st.rows.slice().reverse()){
   const tr=table.insertRow();if(cur===r)tr.className='active';
   const cell=(main,extra)=>{const td=tr.insertCell();td.textContent=main;if(extra){const minor=document.createElement('small');minor.textContent=extra;td.append(minor)}return td};
   cell(r.kst.slice(11),r.ms+' ms');cell(names[r.key],paths[r.kind]);
   cell((r.code||'—')+' · '+r.body,r.evidence?.action).className=r.ok?'good':'attention';
   const td=cell(''),b=document.createElement('button');b.textContent=r.id;b.className='id';b.disabled=busy;
   b.onclick=()=>{if(r.key==='C'){st.pick=r.id;step(2)}copy(r.id)};td.append(b);
   if(r.sid){const small=document.createElement('small');small.textContent='Support ID '+r.sid;td.append(small)}
 }
 saveState()
}
function step(i){st.step=i;$('raw').value='';say('');update()}
async function copy(v){try{await navigator.clipboard.writeText(v);say('복사한 xc_id  '+v)}catch{say('복사할 xc_id  '+v)}}
async function one(key,kind){
 const id='MUD-'+st.run+'-'+key+'-'+String(st.rows.length+1).padStart(2);
 const start=Date.now(),ac=new AbortController(),timer=setTimeout(()=>ac.abort(),12000);
 const row={key,kind,path:paths[kind],id,kst:new Date(start+32400000).toISOString().slice(0,19).replace('T',' '),code:null,ok:false,sid:'',body:'통신 실패'};
 try{
  const res=await fetch(paths[kind]+'?xc_id='+id,{method:'GET',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ac.signal});
  row.code=res.status;const text=(await res.text()).slice(0,65400);let obj;try{obj=JSON.parse(text)}catch{}
  row.ok=res.status===200&&obj?.service==='MORU'&&obj.marker==='MORU-MUD-'+kind.toUpperCase()+'-1';
  row.sid=text.replace(/<[^>]*>/g,' ').match(/support\s*id\s*(?:is|:|=)?\s*([a-f0-9-]{8,40})/i)?.[1]?.toLowerCase()||'';
  row.rejection=/request rejected/i.test(text);
  row.body=row.ok?'원본 JSON':row.sid||row.rejection?'거부 본문':obj?'다른 JSON':/html|<script/i.test(text)?'HTML 확인':'기타 응답';
 }catch(e){row.body=e.name==='AbortError'?'시간 초과':'통신·리디렉션 확인'}
 finally{clearTimeout(timer)}
 row.ms=Date.now()-start;st.rows.push(row);if(key==='C'){st.pick=id;$('raw').value=''}
 update();return row
}
async function send(key){
 if(!live||busy||document.querySelector('[data-send="'+key+'"]').disabled)return;
 if(key==='B'&&!confirm('고정 시험 경로에 1초 이상 간격으로 최대 5건을 보냅니다. 시험 전용 IP와 서비스 정책 거부를 확인했나요?'))return;
 busy=true;cancelled=false;update();$('stop').hidden=key!=='B';
 const jobs=key==='P'||key==='R'?['check','signal']:key==='B'?Array(5).fill('signal'):[key==='S'?'signal':'check'];
 let tried=0;
 try{for(const k of jobs){
   if(cancelled&&key==='B')break;
   say('GET '+paths[k]+'  ·  '+(++tried)+' / '+jobs.length);
   const r=await one(key,k);
   if(key==='B'&&(r.ok||!r.code||r.code===429||r.code>=500||(!r.sid&&!r.rejection&&![401,403].includes(r.code))))break;
   if(key==='B'&&tried<5&&!cancelled)await new Promise(resolve=>setTimeout(resolve,1100));
 }}finally{busy=false;update();say((cancelled||tried<jobs.length?'중지 · ':'')+tried+'건 전송 시도 · 하단에서 본문과 식별값을 확인하세요.')}
}
async function match(){
 const r=selected();if(!r)return;
 const fail=s=>{throw Error(s)};
 try{
  let e;try{e=JSON.parse($('raw').value.trim())}catch{fail('요청 로그 JSON 한 건을 입력하세요.')}
  if(Array.isArray(e)&&e.length===1)e=e[0];
  if(!e||Array.isArray(e)||e.sec_event_type||e.security_event_type||String(e.method).toUpperCase()!=='GET')fail('Requests의 GET 상세 JSON 한 건을 사용하세요.');
  const rid=String(e.req_id||'').toLowerCase();
  if(!/^[a-f0-9-]{8,48}$/.test(rid))fail('req_id가 없습니다.');
  const lb=String(e.vh_name||''),hostname=String(e.original_authority||e.authority||e.domain||e.host||'').toLowerCase().replace(/:443$/,'');
  if((hostname!==host&&(!lb||await digest(lb.replace(/^ves-io-http-loadbalancer-/,''))!=='9j9vIMH354JVpeib2rnhlAlienwe0YmuQGAibJdiO3E='))||!live)fail('대상 LB 또는 원래 호스트가 일치하지 않습니다.');
  let ids=[];const urls=[e.req_path,e.original_path].filter(v=>v&&v!=='—'&&v!=='-');
  if(!urls.length||urls.some(p=>![paths.check,'/moru-xc-lab'+paths.check].includes(String(p).split('?')[0])))fail('정상 대조 경로의 로그가 아닙니다.');
  for(let v of [e.req_params,...urls.map(p=>String(p).split('?')[1])]){
   if(!v)continue;if(typeof v==='string'&&v.trim().startsWith('{'))try{v=JSON.parse(v)}catch{}
   if(typeof v==='object'){if(v.xc_id)ids.push(String(v.xc_id))}
   else{const a=new URLSearchParams(String(v).replace(/^\?/, '')).getAll('xc_id');if(a.length>1)fail('xc_id가 중복됐습니다.');ids.push(...a)}
  }
  if(ids.some(v=>v!==r.id)||(!ids.length&&r.sid!==rid)||(r.sid&&r.sid!==rid))fail('선택한 C 요청의 xc_id 또는 Support ID가 다릅니다.');
  if(!r.code||Number(e.rsp_code)!==r.code||st.rows.some(x=>x!==r&&x.evidence?.reqId===rid))fail('응답 코드가 다르거나 다른 행에 사용한 로그입니다.');
  const hits=Array.isArray(e.policy_hits)?e.policy_hits:e.policy_hits?.policy_hits;
  const nested=Array.isArray(hits)?hits.map(x=>x?.malicious_user_mitigation_action):[];
  const action=e.malicious_user_mitigation_action;
  const kinds=['MUM_BLOCK_TEMPORARILY','MUM_NONE','MUM_JAVASCRIPT_CHALLENGE','MUM_CAPTCHA_CHALLENGE'];
  if(!kinds.includes(action))fail('최상위 malicious_user_mitigation_action 확인 필요. 정책 내부 값만으로는 확정하지 않습니다. Information → Malicious Users → action도 확인하세요.');
  const upstream=String(e.rsp_code_details||'').toLowerCase()==='via_upstream';
  const conflict=nested.some(v=>v&&v!=='MUM_NONE'&&v!==action);
  const verified=action==='MUM_BLOCK_TEMPORARILY'&&!upstream&&!r.ok&&!conflict&&!['통신·리디렉션 확인','시간 초과'].includes(r.body)&&r.code<500&&r.code!==429;
  const explanation=action==='MUM_NONE'?(upstream?'원본 서버 응답 · 사용자 완화 없음':'사용자 완화 없음'):action!=='MUM_BLOCK_TEMPORARILY'?'챌린지 기록 · 임시 차단 미확인':verified?'임시 차단 로그 일치 · 수기 확인 항목과 함께 판정':'본문 또는 로그가 충돌합니다. 차단 미확인';
  r.evidence={reqId:rid,action,upstream,verified,explanation,match:ids.length?'xc_id':'Support ID'};
  $('raw').value='';say('선택한 요청을 대조했습니다.');update();
 }catch(e){say(e.message,true)}
}
function download(){
 const blob=new Blob([JSON.stringify(st,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='MORU-MUD-'+st.run+'-'+st.rows.length+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
all('[data-step]').forEach(b=>b.onclick=()=>step(Number(b.dataset.step)));
all('[data-send]').forEach(b=>b.onclick=()=>send(b.dataset.send));
for(const id of marks)$(id).onchange=()=>{st.checks[id]=$(id).checked;update()};
$('new').onclick=()=>{if(confirm('이 탭의 시험 기록을 초기화합니다. XC 설정은 바뀌지 않습니다. 결과를 저장하고 기존 정책을 복원했나요?')){st=fresh();step(0)}};
$('stop').onclick=()=>{cancelled=true};$('copy').onclick=()=>copy(selected()?.id);$('clear').onclick=()=>{$('raw').value='';say('')};$('match').onclick=match;$('save').onclick=$('saveEnd').onclick=download;
$('preview').hidden=live;put('env',live?'XC  ·  '+host:'미리 보기');update()
})();
