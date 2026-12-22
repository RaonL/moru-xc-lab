'use strict';

// Parse a local export without uploading it, retaining only selected fields.
// An HTTP status or a candidate reference must never count as a WAF decision.
const WafEvidence=(()=>{
  const idPattern=/^\d{6,12}$/;
  const validReqId=id=>typeof id==='string' && /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{6,28})$/i.test(id);
  const normalize=v=>String(v??'').toLowerCase();
  const enumValue=(v,re)=>typeof v==='string' && re.test(v)?v:'';
  const list=v=>Array.isArray(v)?v:[];
  const policyName=v=>enumValue(v,/^[a-z0-9][a-z0-9._/-]{0,127}$/i);
  function records(input) {
    let value;
    try{value=JSON.parse(input.trim());}
    catch(error){
      const lines=input.trim().split(/\r?\n/).filter(s=>s.trim());
      if(lines.length<2||lines.length>1000)throw error;
      value=lines.map(line=>JSON.parse(line));
    }
    if(Array.isArray(value))return value;
    if(value && typeof value==='object'){
      if(value.req_id)return [value];
      for(const key of ['events','logs','items','data','results','result']){
        if(Array.isArray(value[key]))return value[key];
        if(value[key]?.req_id)return [value[key]];
      }
    }
    return [];
  }
  function match(event,row){
    if(!event || !validReqId(event.req_id))return '';
    const type=event.sec_event_type||event.security_event_type;
    if(type&&normalize(type)!=='waf_sec_event')return '';
    if(!type&&!event.app_firewall_name&&!Array.isArray(event.signatures)&&!Array.isArray(event.violations))return '';
    const authority=event.original_authority || event.authority;
    if(authority && normalize(authority).replace(/:443$/,'')!==normalize(row.host))return '';
    if(event.method && normalize(event.method)!=='get')return '';
    if(row.suite==='risk-v1'){
      const path=event.original_path||event.req_path;
      if(path && (typeof path!=='string'||![row.path,'/moru-xc-lab'+row.path].includes(path.split('?')[0])))return '';
      if(!Array.isArray(event.signatures)&&!event.app_firewall_name&&normalize(type)!=='waf_sec_event')return '';
    }
    const bySupport=row.support && normalize(row.support)===normalize(event.req_id);
    if(row.support && !bySupport)return '';
    let matched=false;
    for(const query of [event.req_params,...[event.original_path,event.req_path].map(v=>typeof v==='string'&&v.includes('?')?v.slice(v.indexOf('?')+1):null)]){
      if(typeof query!=='string')continue;
      const params=new URLSearchParams(query);
      for(const name of ['xc_id','xc_stage','xc_run','xc_case']){
        const fields=params.getAll(name);
        if(fields.length && (fields.length!==1||fields[0]!==row[name]))return '';
      }
      if(params.get('xc_id')===row.xc_id)matched=true;
    }
    return bySupport?'Support ID = req_id':matched?'xc_id':'';
  }
  function observations(event,link){
    const score=event.risk_score_info?.score??event.risk_score;
    const source=event.risk_score_info?.source;
    const sigs=list(event.signatures).filter(s=>s&&idPattern.test(String(s.id))).slice(0,30).map(s=>({
      id:String(s.id),
      state:enumValue(s.state,/^[A-Za-z_\- ]{1,36}$/),
      severity:normalize(enumValue(s.risk,/^(?:low|medium|high|critical)$/i)),
      accuracy:enumValue(s.accuracy,/^(?:low|medium|high)(?:_accuracy)?$/i),
      type:enumValue(s.attack_type,/^[A-Za-z_\- ()]{1,80}$/)
    }));
    const signatureIds=[...new Set(sigs.map(s=>s.id))];
    const violationCodes=list(event.violations).map(v=>v?.name).filter(v=>typeof v==='string'&&/^VIOL_[A-Z0-9_]{1,76}$/.test(v)).slice(0,24);
    const level=enumValue(event.req_risk,/^(?:low|medium|high|critical)$/i);
    const riskBasis=typeof source!=='string'?'':/^Violation:\s*VIOL_[A-Z_0-9]+$/i.test(source)?source:
      /^Bot signature/i.test(source)?'Bot Signature':/^(?:Attack )?Signature/i.test(source)?'Signature':'';
    return {source:'xc-event',link,reqId:event.req_id,policy:policyName(event.app_firewall_name),
      action:enumValue(normalize(event.action),/^(block|report|allow)$/),
      mode:enumValue(normalize(event.enforcement_mode),/^(blocking|monitoring|monitor|transparent)$/),
      recommended:enumValue(normalize(event.calculated_action),/^(block|report|allow)$/),
      risk:/^\d{1,3}$/.test(String(score))&&Number(score)<=100?Number(score):null,
      level:normalize(level),riskBasis,signatureIds,signatures:sigs,violationCodes,ml:''};
  }
  function importEvents(input,attempts){
    const events=records(input);
    if(events.length>1000)throw Error('too many events');
    const bindings=new Map();
    for(const event of events){
      const rows=attempts.map(row=>[row,match(event,row)]).filter(([,link])=>link);
      if(rows.length!==1)continue;
      const [row,link]=rows[0];
      if(!bindings.has(row))bindings.set(row,observations(event,link));
      else bindings.set(row,null); // Ambiguous exports are never silently resolved.
    }
    return {read:events.length,pairs:[...bindings].filter(([,e])=>e)};
  }
  function observedText(row){
    const e=row.observed;
    if(!e)return 'XC 이벤트 미대조';
    const fields=[e.source==='xc-event'?'XC 로그 대조 · '+e.link:'수동 기록',e.action?'action '+e.action:'',
      e.level?'req_risk '+e.level:'',e.risk!=null?'점수 '+e.risk:'',e.mode,e.recommended?'권고 '+e.recommended:''];
    if(e.policy)fields.push(e.policy);
    if(e.riskBasis)fields.push(e.riskBasis);
    if(e.violationCodes?.length)fields.push(e.violationCodes.join(', '));
    if(e.signatures?.length){
      fields.push('탐지 ID '+e.signatures.map(s=>[s.id,s.type,s.state,s.accuracy].filter(Boolean).join(' ')).join(', '));
    }else if(e.signatureIds?.length)fields.push('기록 ID '+e.signatureIds.join(', '));
    else fields.push('시그니처 ID 미확인');
    if(e.ml)fields.push(e.ml);
    return fields.filter(Boolean).join(' · ');
  }
  return Object.freeze({importEvents,observedText});
})();
