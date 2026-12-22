'use strict';

(() => {
  const api=MoruWaf, stages=Object.keys(api.stages);
  const sig=api.signatureMode, riskMode=api.riskMode, guarded=api.guarded;
  const control=api.controlCode;
  const suite=riskMode?'risk-v1':sig?'signature-v1':undefined;
  const runKey=storageKey+(riskMode?':risk-series':sig?':signature-series':':waf-series');
  const rows=$('waf-rows'), controls=$('phase-list'), live=$('live');
  if((body.dataset.entry==='risk'&&(!riskMode||typeof WafRisk==='undefined'||!$('risk-decision')))||!$('import-events')||typeof WafEvidence==='undefined'||typeof api.checkOrigin!=='function'){
    controls.disabled=true;
    live.textContent='새 버전이 배포됐습니다. Ctrl+F5로 새로고침한 뒤 다시 열어 주세요.';
    return;
  }
  const pageOnly=api.direct(location.hostname);
  let enabled=!guarded&&location.protocol==='https:'&&!pageOnly;
  const buttons=new Map(), cells=new Map();
  let busy=false,phase='',saved=true,term=null;
  let series,selectedRow=null;
  try{series=sessionStorage.getItem(runKey);}catch{saved=false;}
  if(!/^[A-F0-9]{12}$/.test(series||''))series=api.shortId();
  const entries=()=>logs.filter(r=>r.kind==='waf-comparison'&&r.xc_run===series&&r.suite===suite);
  function write(){
    try{
      sessionStorage.setItem(storageKey, JSON.stringify(logs));
      sessionStorage.setItem(runKey,series);
      saved=true;
    }catch{saved=false;}
  }
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const selectLabel=stage=>stage==='R'?'원복':stage;
  const key=(a,b)=>a+'-'+b;
  const currentControl=()=>entries().find(r=>r.stage===phase&&r.action===control);
  const ready=()=>{
    if(!guarded)return true;
    const baseline=currentControl();
    return baseline?.control===true&&baseline.observed?.action!=='block';
  };
  function status(r) {
    const verdict={block:'차단',report:'보고',allow:'허용'}[r.observed?.action];
    if(verdict)return verdict;
    if(!r.status)return '응답 없음';
    if(r.support)return 'ID 수신';
    if(r.challenge)return '보안 확인';
    if(r.control)return '원본 JSON';
    if(r.catalog)return '상품 JSON';
    if(r.status===200&&!r.catalog)return '확인 필요';
    return 'HTTP 응답';
  }
  function badge(r) {
    if(r.observed?.action==='block')return 'blocked';
    if(r.observed?.action==='report')return 'review';
    if(r.observed?.action==='allow')return 'normal';
    if(r.support)return 'review';
    if(r.control||r.catalog)return 'normal';
    if(r.status===404&&r.action==='XC05B')return 'missing';
    return 'review';
  }
  function details(r){
    selectedRow=r||null;
    $('receipt').hidden=!r;
    if(!r)return;
    $('event-action').value=r.observed?.action||'';
    $('event-risk').value=r.observed?.risk??'';
    if(riskMode){
      $('event-level').value=r.observed?.level||'';
      $('event-level').disabled=r.observed?.source==='xc-event';
    }
    $('event-ml').value=r.observed?.ml||'';
    const imported=r.observed?.source==='xc-event';
    $('event-ids').value=r.observed?.signatureIds?.join(', ')||'';
    for(const name of ['event-action','event-risk','event-ids'])$(name).disabled=imported;
    $('annotation-state').textContent=imported?'대조한 원문 값은 고정됩니다. ML 근거는 별도로 기록하세요.':r.observed?'수동 기록 · '+r.xc_id:'';
    $('event-evidence').textContent=WafEvidence.observedText(r);
    $('receipt-top').textContent=[selectLabel(r.stage),r.name,r.status?'HTTP '+r.status:'응답 없음',r.ms+' ms',r.outcome].join(' · ');
    const facts=$('receipt-values');
    facts.replaceChildren();
    for(const [name,value] of [
      ['시각 (KST)',r.kst],['요청',r.method+' '+r.path],['xc_id',r.xc_id],['xc_case',r.action],
      ...(riskMode?[['req_risk',r.observed?.level],['action',r.observed?.action],['xc_run',r.xc_run],['WAF 정책',r.observed?.policy]]:[]),
      ...(sig?[['시험 입력',r.originalQuery]]:[]),['이벤트 req_id',r.observed?.reqId],
      ['Support ID',r.support],['XC 위치',r.edge],['x-request-id',r.rid],['GitHub 요청 ID',r.githubId]
    ]){
      const block=el('div');
      block.append(el('span',name),el('code',value||'—'));
      facts.append(block);
    }
    $('receipt-json').textContent=JSON.stringify(r,null,2);
  }
  for(const c of api.cases){
    const row=el('div',null,'line');
    const left=el('div',null,'trial');
    const name=el('strong',(guarded?c.code+'  ':c.step+'. ')+c.name);
    left.append(name);
    if(riskMode){
      left.append(el('code','GET /'+c.path),el('small',c.hint));
    }else if(sig){
      const info=el('details',null,'sample');
      const caption=c.ids.length?'참조 '+c.ids.join(' · '):c.hint;
      info.append(el('summary',caption),el('code',c.value));
      left.append(info);
    } else if(c.code==='SHOP'){
      const input=el('input');
      input.id='query';
      input.type='search';
      input.required=true;
      input.maxLength=64;
      input.autocomplete='off';
      input.value=c.value;
      input.setAttribute('aria-label','상품 검색어');
      left.append(input);
    } else {
      left.append(el('code',c.key?c.key+'='+c.value:'XC05B · /'+c.path));
    }
    row.append(left);
    for(const stage of stages){
      const pos=el('div',null,'slot');
      pos.dataset.col=stage;
      const cell=el('button',null,'cell');
      cell.type='button';
      cell.disabled=true;
      cell.append(el('small',selectLabel(stage),'mini-label'),el('span','—'));
      pos.append(cell);
      row.append(pos);
      cells.set(key(c.code,stage),cell);
    }
    const run=el('button','보내기','send');
    run.type='button';
    run.disabled=true;
    run.setAttribute('aria-label',c.name+' 보내기');
    run.addEventListener('click',()=>submit(c));
    buttons.set(c.code,run);
    row.append(run); rows.append(row);
  }
  function draw(){
    const all=entries();
    const seen=all.filter(r=>r.stage===phase);
    const done=new Set(seen.map(r=>r.action)).size;
    $('progress').textContent=!enabled?'전송 대기':phase?
      (phase==='R'?(riskMode?'원복 · M0 정상 대조 1건':sig?'원복 · S0 정상 대조 1건':'원복 · 상품 검색 1건 권장'):phase+'단계 · '+done+' / '+api.cases.length+'가지 전송 시도'):'정책을 선택하세요.';
    $('series-summary').textContent='비교 '+series+' · '+all.length+'건 · '+(saved?'이 탭에서 최근 100건까지 보관':'탭 저장 불가 · 이동 전에 JSON 저장');
    $('save-series').disabled=busy||!all.length;
    $('start-series').disabled=busy||!all.length;
    controls.disabled=busy||!enabled;
    $('annotate').disabled=busy;
    $('import-events').disabled=busy||!all.length;
    const customReplay=!guarded&&term===null&&all.some(r=>r.action==='SHOP'&&r.input==='custom');
    if(!guarded)$('query').disabled=busy||!enabled||all.some(r=>r.action==='SHOP');
    if(customReplay){
      $('query').value='';
      $('query').placeholder='새 비교 필요';
    }
    qa('[data-col]').forEach(n=>n.classList.toggle('chosen',phase===n.dataset.col));
    for(const c of api.cases){
      const btn=buttons.get(c.code);
      const gated=guarded&&c.code!==control&&(phase==='R'||!ready());
      btn.disabled=busy||!phase||!enabled||gated||(customReplay&&c.code==='SHOP');
      btn.textContent=phase&&gated?(phase==='R'?'제외':control+' 먼저'):phase?selectLabel(phase)+' 전송':'보내기';
      for(const stage of stages){
        const cell=cells.get(key(c.code,stage));
        const r=all.find(x=>x.stage===stage&&x.action===c.code);
        cell.disabled=!r||busy;
        cell.className='cell'+(r?' '+badge(r):'');
        cell.replaceChildren(el('small',selectLabel(stage),'mini-label'),el('span',r?status(r):'—'));
        if(r)cell.append(el('small',(r.status?r.status+' · ':'')+r.ms+' ms'));
        if(riskMode&&r&&c.code==='M1'&&r.controlId!==all.find(x=>x.stage===stage&&x.action===control)?.xc_id){
          cell.append(el('small','이전 M0 기준','observed'));
        }
        if(r?.observed){
          const label=[r.observed.level,r.observed.risk==null?'':String(r.observed.risk)].filter(Boolean).join(' · ');
          if(label)cell.append(el('small',label,'observed'));
          const ids=r.observed.signatureIds||[];
          if(ids.length)cell.append(el('small',ids[0]+(ids.length>1?' +'+(ids.length-1):''),'observed'));
          if(r.observed.source==='manual')cell.append(el('small','수동 기록','observed'));
        }
        cell.setAttribute('aria-label',[api.stages[stage],c.name,r?status(r)+' 상세 보기':'미실행'].join(' '));
        cell.onclick=r?()=>{details(r);$('result').scrollIntoView({block:'nearest'});}:null;
      }
    }
    if(riskMode){
      WafRisk.render(all);
      $('paste-check').disabled=busy||!all.length;
      $('event-paste').disabled=busy||!all.length;
    }
    updateCount();
  }
  async function submit(c) {
    if(!phase||!enabled||busy||buttons.get(c.code).disabled)return;
    const query=guarded?'':$('query').value.trim();
    if(c.code==='SHOP'&&!query){
      $('query').focus();live.textContent='검색어를 입력하세요.';return;
    }
    busy=true;draw();
    try{
      const prepared=api.makeRequest(root,phase,c.code,series,query);
      if(riskMode&&c.code==='M1')prepared.meta.controlId=currentControl().xc_id;
      if(c.code==='SHOP')term=query;
      const btn=buttons.get(c.code);
      btn.textContent='전송 중…';
      live.textContent=selectLabel(phase)+' · '+c.name+' · GET '+prepared.meta.path+' 전송 중…';
      const r=await api.send(prepared);
      logs.unshift(r);logs=logs.slice(0,100);write();
      live.textContent=[selectLabel(phase),c.name,r.status?'HTTP '+r.status:'응답 없음',r.ms+' ms',r.outcome,r.support?'Support ID '+r.support:r.xc_id].join(' · ');
      if(riskMode&&c.code===control)live.textContent+=r.control?
        (phase==='R'?' · 콘솔에서 원래 정책도 확인하세요.':' · M1을 한 번 보내세요.'):
        ' · M1 보류. 두 파일의 공통 확장자와 원본 경로를 먼저 확인하세요.';
      if(sig&&c.code==='S0')live.textContent+=r.control?(phase==='R'?' · 원복 정책도 콘솔에서 확인하세요.':' · S1~S4 전송 가능'):' · S0 응답을 먼저 확인하세요.';
      details(r);
    }catch{
      live.textContent='전송 기록을 확인할 수 없습니다. 대상 주소와 입력값을 확인하세요.';
    }finally{busy=false;draw();}
  }
  controls.addEventListener('change',ev=>{
    if(!busy&&enabled&&stages.includes(ev.target.value)){
      phase=ev.target.value;draw();
      live.textContent=selectLabel(phase)+' · '+api.stages[phase]+' 선택. XC의 실제 정책을 확인한 뒤 '+(guarded&&!ready()?control+'을 먼저 ':'')+'전송하세요.';
    }
  });
  $('start-series').onclick=()=>{
    if(busy||!confirm('새 비교를 시작할까요? 이전 비교는 전체 요청 기록에 남습니다.'))return;
    series=api.shortId();phase='';term=null;
    qa('input[name="phase"]').forEach(r=>r.checked=false);
    if(!guarded)$('query').value=api.cases[0].value;
    $('import-note').textContent='';
    if(riskMode)$('event-paste').value='';
    live.textContent='새 비교를 시작했습니다. 현재 적용한 정책을 선택하세요.';
    write();details(null);draw();
  };
  $('annotate').onclick=()=>{
    if(!selectedRow||busy||!entries().includes(selectedRow))return;
    const field=$('event-risk');
    if(!field.reportValidity())return;
    const risk=field.value===''?null:field.valueAsNumber;
    const level=riskMode?$('event-level').value:'';
    const action=$('event-action').value,ml=$('event-ml').value;
    const signatureIds=[...new Set($('event-ids').value.split(/[\s,]+/).filter(Boolean))];
    if(selectedRow.observed?.source==='xc-event'){
      selectedRow.observed.ml=ml;
    }else if(signatureIds.length>12||signatureIds.some(id=>!/^\d{6,12}$/.test(id))){
      $('annotation-state').textContent='이벤트에서 확인한 숫자 ID를 쉼표로 구분해 주세요.';return;
    }else if(action||level||risk!==null||ml||signatureIds.length){
      selectedRow.observed={source:'manual',action,level,risk,ml,signatureIds};
    }else delete selectedRow.observed;
    write();draw();details(selectedRow);
    $('annotation-state').textContent=(selectedRow.observed?'기록 반영 완료':'수동 기록 비움')+' · '+selectedRow.xc_id;
  };
  $('import-events').onclick=()=>{if(!busy&&entries().length)$('event-files').click();};
  $('event-files').onchange=async ev=>{
    const files=Array.from(ev.target.files||[]);
    ev.target.value='';
    await importFiles(files);
  };
  if(riskMode)$('paste-check').onclick=async()=>{
    const box=$('event-paste');
    if(!box.value.trim()||busy){$('import-note').textContent='Event Details의 JSON을 붙여 넣으세요.';return;}
    const blob=new Blob([box.value],{type:'application/json'});
    box.value='';
    await importFiles([blob]);
  };
  async function importFiles(files){
    if(busy||!files.length||!entries().length)return;
    const note=$('import-note');
    if(files.length>30||files.some(f=>f.size>2*1024*1024)||files.reduce((n,f)=>n+f.size,0)>8*1024*1024){
      note.textContent='한 번에 30개, 파일당 2 MB, 전체 8 MB까지 선택하세요.';return;
    }
    busy=true;draw();
    try{
      const attempts=entries(),matches=new Map();
      let failed=0,read=0;
      for(const file of files){
        try{
          const result=WafEvidence.importEvents(await file.text(),attempts);read+=result.read;
          for(const [row,observation] of result.pairs){
            matches.set(row,matches.has(row)?null:observation);
          }
        }catch{failed++;}
      }
      let linked=0;
      for(const [row,event] of matches){
        if(!event||row.observed?.source==='xc-event'||(!riskMode&&row.observed))continue;
        if(riskMode&&[...matches.values(),...attempts.map(x=>x.observed)].some(
          other=>other&&other!==event&&other.reqId?.toLowerCase()===event.reqId.toLowerCase()))continue;
        if(row.observed?.ml)event.ml=row.observed.ml;
        row.observed=event;linked++;selectedRow=row;
      }
      write();details(selectedRow);
      note.textContent='이벤트 '+read+'건 중 '+linked+'건 새로 대조'+(failed?' · 읽기 실패 '+failed+'개':'')+
        '. ID 불일치, 중복, 기존 대조 결과는 건너뜁니다.'+
        (riskMode&&!linked?' Support ID 또는 쿼리의 xc_id가 포함된 WAF 원문인지 확인하세요.':'');
    }finally{busy=false;draw();}
  }
  $('save-series').onclick=()=>{
    const list=entries().reverse();
    if(!list.length)return;
    const data=riskMode?{suite:'risk-v1',run:series,stageSource:'operator',
      comparison:WafRisk.compare([...list].reverse()),attempts:list}:list;
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const link=el('a');link.href=url;link.download=(riskMode?'MORU-RISK-':sig?'MORU-SIG-':'MORU-WAF-')+series+'.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  function blockedOrigin(){
    $('target').textContent=pageOnly?'GitHub Pages 직접 접속':guarded?'검증실 미리 보기':'HTTPS 필요';
    $('target').classList.add('direct');
    $('connection-note').hidden=false;
    $('connection-note').textContent=riskMode?'미리 보기입니다. XC 실습 도메인의 /lab/waf/risk/에서 전송할 수 있습니다.':sig?'XC에 연결된 실습 도메인에서 /lab/waf/signatures/를 열어 주세요. 여기서는 전송이 잠깁니다.':'XC 부하 분산기의 HTTPS 도메인으로 /lab/waf/를 열어 주세요. 이 주소에서는 전송을 중지했습니다.';
  }
  if(guarded){
    api.checkOrigin().then(ok=>{
      enabled=ok&&root.pathname==='/';
      if(!enabled)blockedOrigin();
      else $('target').textContent='XC 실습 도메인';
      draw();
    }).catch(blockedOrigin);
  }else if(!enabled)blockedOrigin();
  qa('input[name="phase"]').forEach(r=>r.checked=false);
  write();draw();details(entries()[0]);
  window.addEventListener('pageshow',ev=>{
    if(ev.persisted){
      try{
        const previous=JSON.parse(sessionStorage.getItem(storageKey));
        logs=Array.isArray(previous)?previous.filter(x=>x&&x.host===base).slice(0,100):[];
      }catch{saved=false;}
      phase='';
      qa('input[name="phase"]').forEach(r=>r.checked=false);
      draw();details(entries()[0]);
      live.textContent='XC에 적용된 단계를 다시 선택하세요.';
    }
  });
})();
