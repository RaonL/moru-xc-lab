'use strict';
// Only M0 and M1 are requested. No administrator API or data collection endpoint.
const XCRiskPanel=(()=>{
  const rec=XCRecords,keys=['A','B','C','R'];
  const route={M0:'/moru-control.php',M1:'/server-info.php'};
  const states={A:'Blocking · AI 끔', B:'Blocking · AI High', C:'Blocking · AI High + Medium', R:'기존 정책 복구'};
  const label={allow:'허용',report:'보고',block:'차단'};
  const cacheKey='moru:xc:compare:v2:'+location.hostname;
  const msg=v=>{throw Error(v)};
  const safe=(v,regex)=>typeof v==='string'&&regex.test(v)?v:'';
  const word=v=>safe(v,/^[A-Za-z0-9_ ./-]{1,100}$/);
  const score=v=>v!=null&&/^\d{1,3}$/.test(String(v))&&Number(v)<=100?Number(v):null;
  const upperId=v=>safe(v,/^\d{6,12}$/);
  function cleanObs(v){
    if(!v||v.source!=='xc-event')return;
    const labels=Array.isArray(v.signatures)?v.signatures.slice(0,30).map(q=>({
      id:upperId(String(q?.id)),state:word(q?.state),accuracy:word(q?.accuracy)
    })):[];
    return {source:'xc-event',link:['xc_id','Support ID = req_id'].includes(v.link)?v.link:'',
      reqId:rec.rid(v.reqId),policy:word(v.policy),mode:word(v.mode).toLowerCase(),
      action:safe(v.action,/^(allow|report|block)$/),recommended:safe(v.recommended,/^(allow|report|block)$/),
      level:safe(v.level,/^(low|medium|high|critical)$/), risk:score(v.risk),
      signatures:labels,violationCodes:Array.isArray(v.violationCodes)?v.violationCodes.slice(0,30).map(v=>word(v)):['UNKNOWN'],
      mixed:v.mixed===true,at:rec.utc(v.at)};
  }
  // Original documents, request headers, cookies and bodies never enter a checkpoint.
  function packet(x){
    const src=x?.format==='moru-xc-field/1'&&x.key==='ai'?x.measurements:x;
    if(!src||src.suite!=='risk-v1'||!src.attempts?.length)msg('결과 JSON 또는 이전 MORU-RISK 파일을 선택하세요.');
    rec.riskFile(JSON.stringify(src),location.hostname);
    const pack={suite:'risk-v1',run:src.run,attempts:[]};
    for(const r of src.attempts){
      if(r.stage==='R'&&r.action!=='M0')msg('원복 단계에는 M0만 가능합니다.');
      if(r.support&&!rec.rid(r.support))msg('Support ID 형식을 확인하세요.');
      const a={suite:'risk-v1',host:location.hostname,method:'GET',stage:r.stage,action:r.action,
        xc_id:r.xc_id,xc_stage:r.stage,xc_case:r.action,xc_run:src.run,path:route[r.action],
        at:rec.utc(r.at),status:rec.status(r.status),control:r.control===true,support:rec.rid(r.support),
        ms:Number.isInteger(r.ms)&&r.ms>=0&&r.ms<3600000?r.ms:null,
        controlId:safe(r.controlId,/^M-[ABC]-[0-9A-F]{12}$/),observed:cleanObs(r.observed),
        manualStage:r.manualStage===r.stage?r.stage:'',access:rec.rid(r.access)};
      pack.attempts.push(a);
    }
    return pack;
  }
  function derive(pack){
    const rows=rec.riskFile(JSON.stringify(pack),location.hostname);
    for(const k of keys){
      const r=rows[k];if(!r)continue;
      const current=which=>pack.attempts.filter(a=>a.stage===k&&a.action===which).at(-1);
      const m=current('M0'),q=current('M1');
      r.controlId=m?.xc_id;r.controlAt=m?.at;r.controlMs=m?.ms;r.support=q?.support||'';
      r.access=q?.access||'';r.probe=!!q;r.ms=q?.ms??null;r.baseStatus=m?.status;
      if(!q&&k!=='R'&&r.baseOK)r.note='M1 대기';
      if(q&&r.note==='XC 대조 필요')r.note=r.access?'Requests만 확인':'WAF 로그 대기';
      if(r.event){
        const o=q.observed;
        r.event.score=o.risk;r.event.recommended=o.recommended;r.event.mode=o.mode;r.event.at=o.at;
        r.event.ids=o.signatures.map(g=>g.id).filter(Boolean);r.event.link=o.link;
        if(o.mixed)r.note='복합 탐지 확인';
        if(o.action==='block'&&(!r.support||r.support!==r.event.reqId||q.control))r.note='차단 근거 확인';
        if(o.action!=='block'&&r.support)r.note='응답 불일치';
        if(!o.policy||!o.mode)r.note='정책·모드 누락';
        if(k!=='A'&&r.note==='medium 미확인'&&o.level)r.note=o.level+' 관측';
      }
    }
    return rows;
  }
  function save(s,pack){
    const rows=derive(pack);
    s.dataset=pack;s.rows=rows;
    try{sessionStorage.setItem(cacheKey,JSON.stringify(pack));s.noCache=false}catch{s.noCache=true}
  }
  function load(s){
    try{
      const data=JSON.parse(sessionStorage.getItem(cacheKey));
      if(!data)return;
      save(s,packet(data));s.ix=Math.max(0,keys.findLastIndex(k=>s.rows[k]));
    }catch{}
  }
  function clear(){try{sessionStorage.removeItem(cacheKey)}catch{}}
  const result=(r,k)=>!r?'대기':!r.baseOK?'M0 확인':k==='R'?'M0 정상':
    !r.probe?'M1 대기':r.note||label[r.event?.action]||'미확인';
  function verdict(s){
    const {A,B,C,R}=s.rows,hold=(t,l='대조 중')=>[l,t,'busy'];
    if(!A&&!B&&!C&&!R)return ['미검증','A에서 M0 정상 응답을 확인한 뒤 M1을 한 번 조회하세요.',''];
    for(const k of keys.slice(0,3)){
      const r=s.rows[k];
      if(!r)return hold(k+' 단계 미실행 · XC 설정을 먼저 확인하세요.');
      if(!r.baseOK)return hold(k+'의 정상 대조가 실패했습니다. 원본 파일과 경로를 확인하세요.','확인 필요');
      if(!r.probe)return hold(k+'의 M0 정상 · M1 조회가 남았습니다.');
      if(!r.event)return hold(k+'의 '+(r.access?'요청 기록만 일치합니다.':'응답을 기록했습니다.')+' WAF 이벤트가 있어야 조치를 확인할 수 있습니다.');
      if(r.note)return hold(k+' · '+r.note+' · 비교 조건을 충족하지 않아 차이를 확정하지 않습니다.','확인 필요');
      if(A?.event&&k!=='A'&&A.event.policy!==r.event.policy)return hold(k+'의 WAF 정책명이 A와 다릅니다.','조건 불일치');
    }
    const group=[A,B,C];
    if(new Set(group.map(r=>r.event.reqId)).size!==3||group.some((r,i)=>i&&Date.parse(r.controlAt)<Date.parse(group[i-1].at)))return hold('세 단계의 순서와 고유 요청 ID를 확인하세요.','조건 불일치');
    const actions=group.map(r=>r.event.action);
    const line=actions.map((v,i)=>keys[i]+' '+label[v]).join(' · ');
    const diff=['allow','report'].includes(actions[1])&&actions[2]==='block';
    if(!diff)return hold(line+' · '+(actions[1]===actions[2]?'Medium 조치가 같습니다.':'예상한 Medium 조치 차이는 나타나지 않았습니다.'),'차이 미확인');
    if(!R?.baseOK||Date.parse(R.at)<Date.parse(C.at))return hold(line+' · 원복 및 정상 응답을 확인하세요.','차이 관측');
    if(!s.confirm.every(Boolean))return hold(line+' · 설정과 원복 기록을 확인하세요.','현장 확인 대기');
    return ['대조 완료',line+' · B와 C에서 같은 Medium 요청 유형의 조치가 달랐습니다.','ready'];
  }
  function cells(k,name,r){
    if(!r)return [name,'—','—','—'];
    if(k==='R')return [name,r.baseOK?'M0 정상':'M0 확인','—','설정 별도 확인'];
    const e=r.event;
    const m=!r.probe?'대기':r.valid?'원본':r.support?'ID 수신':'본문 확인';
    return [name,r.baseOK?'정상 / '+m:'M0 확인',e?(e.level||'미표시')+' / '+(e.action||'미표시'):'—',
      r.note||(e?.reqId?'…'+e.reqId.slice(-8):'대조 대기')];
  }
  // One button, one GET. Both cases use fixed static JSON on the selected lab origin.
  async function query(s,k,which,random){
    const pack=structuredClone(s.dataset||{suite:'risk-v1',run:random(),attempts:[]});
    const prior=s.rows[k];
    if(!keys.includes(k)||!['M0','M1'].includes(which)||which==='M1'&&(k==='R'||!prior?.baseOK))msg('M0 정상 대조부터 진행하세요.');
    const id='M-'+k+'-'+random(),url=new URL(route[which],location.origin);
    const meta={xc_case:which,xc_run:pack.run,xc_stage:k,xc_id:id};
    url.search=new URLSearchParams(meta);
    const a={...meta,method:'GET',suite:'risk-v1',stage:k,manualStage:k,action:which,host:location.hostname,
      path:url.pathname,at:new Date().toISOString(),status:null,ms:0,control:false,support:'',
      controlId:which==='M1'?prior.controlId:''};
    const start=performance.now(),ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);
    try{
      const res=await fetch(url.href,{method:'GET',mode:'same-origin',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
        signal:ctl.signal,headers:{Accept:'application/json','X-Lab-Case':which,'X-Lab-Stage':k,'X-Lab-ID':id}});
      a.status=res.status;
      const text=await res.text(),json=rec.parse(text);
      a.support=rec.support(text);
      a.control=!a.support&&res.status===200&&json?.service==='MORU'&&json?.check==='risk-v1'&&json?.case===which&&json?.ok===true;
    }catch{a.status=null}finally{clearTimeout(timer);a.ms=Math.round(performance.now()-start)}
    pack.attempts=pack.attempts.filter(x=>keys.indexOf(x.stage)<keys.indexOf(k)||(x.stage===k&&which==='M1'&&x.action==='M0'));
    pack.attempts.push(a);save(s,pack);s.confirm[1]=s.confirm[2]=false;s.shot=null;
    return a;
  }
  function attach(s,k,raw){
    const a=s.dataset?.attempts.filter(x=>x.stage===k&&x.action==='M1').at(-1);
    if(!a||!a.status)msg('해당 단계의 M1 응답이 필요합니다.');
    const rawRows=rec.decode(raw),others=Object.values(s.rows).filter(r=>r!==s.rows[k]);
    const row={id:a.xc_id,status:a.status,path:a.path,support:a.support};
    const matches=[];
    for(const item of rawRows){
      if(!item)continue;
      const type=item.sec_event_type||item.security_event_type;
      const access=!type&&!item.signatures&&!item.violations&&!item.bot_info;
      if(!access&&type!=='waf_sec_event')continue;
      if(access&&!item.waf_action&&!item.rsp_code_details)continue;
      const f=rec.match(item,row,access?'api':'bot',location.hostname);
      if(!f||(item.rsp_code!=null&&rec.status(item.rsp_code)!==a.status))continue;
      const pieces=[item.req_params,...[item.req_path,item.original_path].filter(x=>typeof x==='string'&&x.includes('?')).map(x=>x.slice(x.indexOf('?')+1))];
      const conflict=pieces.some(v=>{
        let p=typeof v==='string'&&v.startsWith('{')?rec.parse(v):v;
        if(!p)return false;
        const fields=new URLSearchParams(p);
        return ['xc_case','xc_stage','xc_run','xc_id'].some(n=>fields.getAll(n).some(b=>b!==a[n]));
      });
      if(!conflict)matches.push({item,f,access});
    }
    const picked=matches.some(v=>!v.access)?matches.filter(v=>!v.access):matches;
    if(picked.length!==1)msg(picked.length?'후보가 여러 건입니다. 해당 요청의 JSON 한 건만 넣으세요.':'일치하는 로그가 없습니다. M1의 시각, 경로, xc_id나 Support ID, GET 응답을 비교하세요.');
    const {item:e,f,access}=picked[0];
    if(others.some(r=>r.event?.reqId===f.reqId||r.access===f.reqId))msg('다른 단계에 사용한 요청 ID입니다.');
    if((a.access&&a.access!==f.reqId)||(a.observed&&a.observed.reqId!==f.reqId))msg('연결된 요청 ID와 다릅니다. 로그를 확인하세요.');
    if(access)a.access=f.reqId;
    else{
      const sig=Array.isArray(e.signatures)?e.signatures:[];
      a.observed=cleanObs({source:'xc-event',reqId:f.reqId,link:a.support?'Support ID = req_id':'xc_id',policy:f.policy,mode:f.mode,action:f.action,
        recommended:f.recommended,level:f.level,risk:e.risk_score_info?.score??e.risk_score,at:f.at,signatures:sig,
        mixed:!!e.bot_info?.name||sig.length!==1||!!e.bot_info?.classification&&/^(malicious|suspicious)$/i.test(e.bot_info.classification),
        violationCodes:Array.isArray(e.violations)?e.violations.map(v=>v?.name||'UNKNOWN'):e.violations==null?[]:['UNKNOWN']});
    }
    save(s,s.dataset);s.confirm[1]=s.confirm[2]=false;
    const r=s.rows[k];
    return access?'Requests 일치 · 경로와 응답만 확인했습니다. WAF 판정은 별도입니다.':
      k+' · '+f.link+' 일치 · '+(r.note||'WAF 이벤트 대조 완료')+' · '+(f.action||'action 없음');
  }
  function addDetails(cell,i,r,k,el){
    if(!r)return;
    if(i===1)el(cell,'small',(k==='R'||!r.probe?'M0':'M1')+' · '+(r.status?'HTTP '+r.status:'연결 확인')+(r.ms!=null&&r.probe?' · '+r.ms+' ms':''));
    if(i===2&&r.event){
      const e=r.event;
      cell.dataset.action=e.action;
      el(cell,'small','점수 '+(e.score??'—')+' · 권고 '+(e.recommended||'—'));
    }
    if(i===3&&r.event)el(cell,'small',r.event.policy+' · '+(r.event.ids.join(', ')||'ID 없음'));
  }
  function draw(env){
    const {s,t,el,btn,d,allowed,render,process,importer,random,audit,feedback}=env;
    const k=t.key,r=s.rows[k],unlock=allowed,restore=k==='R';
    const order=keys.indexOf(k);
    const subsequent=keys.slice(order+1).some(x=>s.rows[x]);
    const previous=keys[order-1],needs=order>0&&!restore&&!s.rows[previous]?.probe;
    const box=el(d,'div',null,'risk-work');
    const mark=el(box,'label',null,'risk-ack'),check=el(mark,'input');check.type='checkbox';
    check.disabled=!unlock;check.checked=!!s.ack?.[k];
    el(mark,'strong','XC에서 '+states[k]+' 확인');
    el(mark,'span',needs?previous+'의 M1을 먼저 기록하세요.':'단계 선택은 XC 설정을 바꾸지 않습니다.');
    const group=el(box,'div',null,'risk-actions');
    const action=(code,name,desc,recorded,locked)=>{
      const b=el(group,'div',null,'risk-request');
      const cap=el(b,'div');el(cap,'b',code+'  '+name);el(cap,'code','GET '+route[code]);
      const fire=()=>{if(!unlock||!s.ack?.[k]||locked)return;
        if((recorded||subsequent)&&!confirm('새 요청으로 이 단계의 관련 결과와 뒤 단계, 첨부를 교체할까요?'))return;
        process(async()=>{
          const sample=await query(s,k,code,random);
          audit({at:sample.at,id:sample.xc_id,path:sample.path,status:sample.status,ms:sample.ms,support:sample.support});
          for(const z of keys.slice(order+1))if(s.ack)delete s.ack[z];
          return !sample.status?'요청을 완료하지 못했습니다. 연결과 리디렉션을 확인하세요.':
            code==='M0'?sample.control?(restore?'정상 응답 수신 · 설정 원복도 확인하세요.':'M0 정상 · M1 비교 요청을 한 번 보내세요.'):'M0 기준 파일 불일치 · 경로와 응답을 확인하세요.':
            'M1 기록 · 아래에서 WAF 이벤트 JSON을 대조하세요.';
        })};
      const info=el(b,'div',null,'risk-send');
      const caption=recorded?code+' 다시 조회':code+' 1회 조회';
      el(info,'span',desc);const button=btn(info,caption,fire,!locked&&!recorded?'primary':'outline',!unlock||locked||!check.checked);
      if(!locked)check.addEventListener('change',()=>{button.disabled=!check.checked||!unlock});
    };
    check.addEventListener('change',()=>{s.ack??={};s.ack[k]=check.checked});
    action('M0','정상 대조',r?(r.baseOK?'정상 JSON 수신':'원본 확인 필요'):'먼저 실행',!!r,needs);
    if(!restore)action('M1','동일 조건 비교',r?.probe?(r.valid?'정상 JSON 수신':r.support?'Support ID 수신':'응답 확인 필요'):r?.baseOK?'조회 가능':'M0 정상 후 실행',r?.probe,needs||!r?.baseOK);
    if(r){
      const trace=el(box,'div',null,'risk-trace');
      const parts=[r.probe?'M1':'M0',rec.kst(r.at).slice(11)+' KST','xc_id'];
      el(trace,'span',parts.join('  ·  '));el(trace,'code',r.id,'trace');
      const copy=(val,title)=>btn(trace,title,async()=>{try{await navigator.clipboard.writeText(val);feedback(title+' 완료')}catch{feedback('값을 선택해 직접 복사하세요.',true)}},'text');
      copy(r.id,'xc_id 복사');
      if(r.support){el(trace,'span','Support ID');el(trace,'code',r.support);copy(r.support,'ID 복사')}
    }
    if(r?.probe&&r.status){
      const line=el(box,'div',null,'risk-read');
      el(line,'b','XC 로그 대조');
      el(line,'span','Security Analytics → Events → WAF → 해당 M1 → JSON');
      const bind=raw=>attach(s,k,raw);
      importer(line,'로그 파일 선택',4000000,'.json,.ndjson,application/json',bind,false);
      const edit=el(box,'details',null,'risk-input');edit.open=!r.event;
      el(edit,'summary','XC 원문 JSON 붙여넣기');
      const paste=el(edit,'div',null,'risk-paste');
      const area=el(paste,'textarea');area.setAttribute('aria-label','XC JSON');area.maxLength=4000000;area.disabled=!allowed;area.spellcheck=false;
      area.placeholder='쿠키·인증 헤더를 제거한 M1 이벤트를 넣으세요. 브라우저에서만 처리합니다.';
      btn(paste,'이 요청 대조',()=>{const raw=area.value;area.value='';process(()=>bind(raw))},'primary',!allowed);
      if(r.event){
        const e=r.event;
        el(box,'p',(e.policy||'정책명 미표시')+'  ·  '+(e.mode||'모드 미표시')+'  ·  req_id '+e.reqId+'  ·  '+e.link+' 일치','risk-proof');
      }else el(box,'p','이벤트가 없으면 Requests의 M1 JSON으로 경로와 응답을 확인하세요. 위험도와 실제 조치는 미확인으로 남습니다.','hint');
    }
    const data=el(box,'details',null,'risk-files');el(data,'summary','저장한 결과 이어서 보기 · 이전 MORU-RISK 가져오기');
    const io=el(data,'div',null,'rowtools');
    importer(io,'결과 JSON 불러오기',4000000,'.json,application/json',raw=>{
      const pack=packet(rec.parse(raw));
      if(s.dataset&&!confirm('현재 회차를 저장 파일로 교체할까요?'))return '이전 기록을 유지했습니다.';
      save(s,pack);s.ack={};s.confirm=[false,false,false];s.shot=null;
      s.ix=Math.max(0,keys.findLastIndex(key=>s.rows[key]));
      return '선별한 요청과 이벤트를 불러왔습니다. 실제 설정 확인은 다시 해 주세요.';
    },false);
    el(io,'span','같은 탭에서는 실측값을 복구합니다. 다른 탭으로 옮길 때는 결과 JSON을 저장하세요.','hint');
    if(s.noCache)el(box,'p','탭 저장소를 사용할 수 없습니다. 결과 JSON을 저장하세요.','hint');
  }
  return Object.freeze({verdict,draw,cells,addDetails,load,clear,packet,derive,attach,result});
})();
