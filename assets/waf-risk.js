'use strict';

// The stage is an operator label. Actions and request likelihood come only
// from matched WAF events. Never infer either from an HTTP code or a score.
const WafRisk=(()=>{
  const reference='200100019';
  const label={block:'차단',allow:'허용',report:'보고'};
  function inspect(stage,rows) {
    const pick=code=>rows.find(r=>r.stage===stage&&r.action===code);
    const control=pick('M0'),candidate=pick('M1');
    const e=candidate?.observed;
    const reason=()=>{
      if(!control)return 'M0 대기';
      if(!control.control||control.observed?.action==='block')return 'M0 응답 확인';
      if(!candidate||candidate.controlId!==control.xc_id)return 'M1 대기';
      if(!e||e.source!=='xc-event')return 'XC JSON 필요';
      if(!e.action||!e.policy||!e.reqId)return '이벤트 필드 누락';
      if(e.mode!=='blocking')return 'Blocking 확인 필요';
      if(!e.signatureIds.includes(reference))return '참조 ID 불일치';
      if(e.signatureIds.length!==1||e.violationCodes.some(x=>x!=='VIOL_ATTACK_SIGNATURE'))return '복합 탐지 확인';
      if(!e.signatures.every(s=>s.state.toLowerCase()==='enabled'))return '시그니처 상태 확인';
      if(e.action==='block'?candidate.control:!candidate.control)return '응답과 조치 대조 필요';
      if(stage!=='A'&&e.level!=='medium')return e.level?'req_risk '+e.level:'req_risk 누락';
      return '';
    };
    return {stage,e,note:reason()};
  }
  function compare(rows) {
    const [a,b,c]=['A','B','C'].map(stage=>inspect(stage,rows));
    const results=[a,b,c];
    const fmt=x=>x.stage+' '+(x.note||label[x.e.action]);
    const baseline=()=>{
      if(a.note)return '일반 WAF 기준 · '+fmt(a);
      const ready=[b,c].filter(x=>!x.note&&x.e.policy===a.e.policy&&x.e.reqId!==a.e.reqId);
      return ['A '+label[a.e.action],...ready.map(x=>x.stage+'와 '+(x.e.action===a.e.action?'동일':'다름')+' ('+label[x.e.action]+')')].join(' · ');
    };
    const summary={kind:'pending',title:'비교 대기',detail:baseline(),matched:results.filter(x=>!x.note).length};
    if(!rows.length)return {...summary,title:'Medium 대조 준비',detail:'각 단계에서 M0 → M1을 한 번씩 보낸 뒤 M1 이벤트 3건을 대조합니다.'};
    if(b.note||c.note){
      summary.title=[b,c].map(fmt).join('  /  ');
      return summary;
    }
    if(b.e.policy!==c.e.policy||b.e.reqId===c.e.reqId){
      return {...summary,title:'B와 C의 정책명 또는 요청 ID 확인',kind:'review'};
    }
    const different=(b.e.action==='allow'||b.e.action==='report')&&c.e.action==='block';
    const extra=!a.note&&(a.e.policy!==b.e.policy||[b.e.reqId,c.e.reqId].includes(a.e.reqId));
    return {...summary,kind:different?'confirmed':'review',
      title:fmt(b)+' → '+fmt(c)+' · '+(different?'Medium 차등 확인':'예상 차이 미확인'),
      detail:extra?'A의 정책명 또는 요청 ID가 달라 일반 WAF 비교를 보류합니다.':baseline()};
  }
  function render(rows) {
    const result=compare(rows);
    $('risk-decision').dataset.state=result.kind;
    $('risk-headline').textContent=result.title;
    $('risk-extra').textContent=result.detail;
    $('risk-count').textContent='대조 조건 충족 '+result.matched+' / 3';
    const phase=stage=>rows.find(r=>r.stage===stage&&r.action==='M0');
    const rollback=phase('R');
    $('rollback').textContent=rollback?.control&&rollback.observed?.action!=='block'?
      'R 정상 응답 수신 · 원래 설정은 콘솔에서 확인하세요.':rollback?'R 응답 확인 필요':'R 원복 응답 대기';
  }
  return Object.freeze({compare,render});
})();
