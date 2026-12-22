'use strict';

(() => {
  const api=MoruWaf, stages=Object.keys(api.stages);
  const runKey=storageKey+':waf-series';
  const rows=$('waf-rows'), controls=$('phase-list'), live=$('live');
  const pageOnly=api.direct(location.hostname);
  const enabled=location.protocol==='https:' && !pageOnly;
  const buttons=new Map(), cells=new Map();
  let busy=false,phase='',saved=true,term=null;
  let series,selectedRow=null;
  try{series=sessionStorage.getItem(runKey);}catch{saved=false;}
  if(!/^[A-F0-9]{12}$/.test(series||''))series=api.shortId();
  const entries=()=>logs.filter(r=>r.kind==='waf-comparison'&&r.xc_run===series);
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
  function status(r) {
    if(!r.status)return '응답 없음';
    if(r.support)return r.status+' · ID';
    if(r.status===200&&!r.catalog)return '200 · 확인';
    return String(r.status);
  }
  function badge(r) {
    if(r.support)return 'review';
    if(r.catalog)return 'normal';
    if(r.status===404&&r.action==='XC05B')return 'missing';
    return 'review';
  }
  function details(r){
    selectedRow=r||null;
    $('receipt').hidden=!r;
    if(!r)return;
    $('event-action').value=r.observed?.action||'';
    $('event-risk').value=r.observed?.risk??'';
    $('event-ml').value=r.observed?.ml||'';
    $('annotation-state').textContent=r.observed?'수동 기록 · '+r.xc_id:'';
    $('receipt-top').textContent=[selectLabel(r.stage),r.name,r.status?'HTTP '+r.status:'응답 없음',r.ms+' ms',r.outcome].join(' · ');
    const facts=$('receipt-values');
    facts.replaceChildren();
    for(const [name,value] of [
      ['시각 (KST)',r.kst],['요청',r.method+' '+r.path],['xc_id',r.xc_id],['xc_case',r.action],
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
    const name=el('strong',c.step+'. '+c.name);
    left.append(name);
    if(c.code==='SHOP'){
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
      (phase==='R'?'원복 · 상품 검색 1건 권장':phase+'단계 · '+done+' / '+api.cases.length+'가지 전송 시도'):'정책을 선택하세요.';
    $('series-summary').textContent='비교 '+series+' · '+all.length+'건 · '+(saved?'이 탭에서 최근 100건까지 보관':'탭 저장 불가 · 이동 전에 JSON 저장');
    $('save-series').disabled=busy||!all.length;
    $('start-series').disabled=busy||!all.length;
    controls.disabled=busy||!enabled;
    $('annotate').disabled=busy;
    const customReplay=term===null&&all.some(r=>r.action==='SHOP'&&r.input==='custom');
    $('query').disabled=busy||!enabled||all.some(r=>r.action==='SHOP');
    if(customReplay){
      $('query').value='';
      $('query').placeholder='새 비교 필요';
    }
    qa('[data-col]').forEach(n=>n.classList.toggle('chosen',phase===n.dataset.col));
    for(const c of api.cases){
      const btn=buttons.get(c.code);
      btn.disabled=busy||!phase||!enabled||(customReplay&&c.code==='SHOP');
      btn.textContent=phase?selectLabel(phase)+' 전송':'보내기';
      for(const stage of stages){
        const cell=cells.get(key(c.code,stage));
        const r=all.find(x=>x.stage===stage&&x.action===c.code);
        cell.disabled=!r||busy;
        cell.className='cell'+(r?' '+badge(r):'');
        cell.replaceChildren(el('small',selectLabel(stage),'mini-label'),el('span',r?status(r):'—'));
        if(r)cell.append(el('small',r.ms+' ms'));
        if(r?.observed){
          const label=[r.observed.action,r.observed.risk===null?'':String(r.observed.risk)].filter(Boolean).join(' · ');
          cell.append(el('small',label||'메모','observed'));
        }
        cell.setAttribute('aria-label',[api.stages[stage],c.name,r?status(r)+' 상세 보기':'미실행'].join(' '));
        cell.onclick=r?()=>{details(r);$('result').scrollIntoView({block:'nearest'});}:null;
      }
    }
    updateCount();
  }
  async function submit(c) {
    if(!phase||!enabled||busy||buttons.get(c.code).disabled)return;
    const query=$('query').value.trim();
    if(c.code==='SHOP'&&!query){
      $('query').focus();live.textContent='검색어를 입력하세요.';return;
    }
    busy=true;draw();
    try{
      const prepared=api.makeRequest(root,phase,c.code,series,query);
      if(c.code==='SHOP')term=query;
      const btn=buttons.get(c.code);
      btn.textContent='전송 중…';
      live.textContent=selectLabel(phase)+' · '+c.name+' · GET '+prepared.meta.path+' 전송 중…';
      const r=await api.send(prepared);
      logs.unshift(r);logs=logs.slice(0,100);write();
      live.textContent=[selectLabel(phase),c.name,r.status?'HTTP '+r.status:'응답 없음',r.ms+' ms',r.outcome,r.support?'Support ID '+r.support:r.xc_id].join(' · ');
      details(r);
    }catch{
      live.textContent='전송 기록을 확인할 수 없습니다. 대상 주소와 입력값을 확인하세요.';
    }finally{busy=false;draw();}
  }
  controls.addEventListener('change',ev=>{
    if(!busy&&enabled&&stages.includes(ev.target.value)){
      phase=ev.target.value;draw();
      live.textContent=selectLabel(phase)+' · '+api.stages[phase]+' 선택. XC의 실제 정책을 확인한 뒤 전송하세요.';
    }
  });
  $('start-series').onclick=()=>{
    if(busy||!confirm('새 비교를 시작할까요? 이전 비교는 전체 요청 기록에 남습니다.'))return;
    series=api.shortId();phase='';term=null;
    qa('input[name="phase"]').forEach(r=>r.checked=false);
    $('query').value=api.cases[0].value;
    live.textContent='새 비교를 시작했습니다. 현재 적용한 정책을 선택하세요.';
    write();details(null);draw();
  };
  $('annotate').onclick=()=>{
    if(!selectedRow||busy||!entries().includes(selectedRow))return;
    const field=$('event-risk');
    if(!field.reportValidity())return;
    const risk=field.value===''?null:field.valueAsNumber;
    const action=$('event-action').value,ml=$('event-ml').value;
    if(action||risk!==null||ml){
      selectedRow.observed={source:'manual',action,risk,ml};
    }else delete selectedRow.observed;
    write();draw();details(selectedRow);
    $('annotation-state').textContent=(selectedRow.observed?'기록 반영 완료':'수동 기록 비움')+' · '+selectedRow.xc_id;
  };
  $('save-series').onclick=()=>{
    const list=entries().reverse();
    if(!list.length)return;
    const blob=new Blob([JSON.stringify(list,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const link=el('a');link.href=url;link.download='MORU-WAF-'+series+'.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  if(!enabled){
    $('target').textContent=pageOnly?'GitHub Pages 직접 접속':'HTTPS 필요';
    $('target').classList.add('direct');
    $('connection-note').hidden=false;
    $('connection-note').textContent='XC 부하 분산기의 HTTPS 도메인으로 /lab/waf/를 열어 주세요. 이 주소에서는 전송을 중지했습니다.';
  }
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
