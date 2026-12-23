'use strict';
// Browser-only parsers. Pick known fields and never persist source documents.
const XCRecords=(()=>{
  const stop=message=>{throw new Error(message)};
  const safe=(v,re)=>typeof v==='string' && re.test(v)?v:'';
  const rid=v=>safe(v,/^(?:[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}|[\da-f]{32}|\d{6,28})$/i).toLowerCase();
  const token=v=>safe(v,/^[A-Za-z0-9][A-Za-z0-9_.\/ -]{0,74}$/);
  const act=v=>safe(v,/^(?:report|allow|block|ignore|monitor|pass)$/i).toLowerCase();
  const risk=v=>safe(v,/^(?:low|medium|high|critical)$/i).toLowerCase();
  const utc=v=>typeof v==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) &&
    Number.isFinite(Date.parse(v))?new Date(v).toISOString():'';
  const kst=v=>utc(v)?new Date(Date.parse(v)+32400000).toISOString().slice(0,19).replace('T',' '):'';
  const status=n=>/^[1-5]\d\d$/.test(String(n))?Number(n):null;
  const parse=text=>{try{return JSON.parse(text)}catch{return null}};
  const support=raw=>{
    const text=raw.slice(0,65536).replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ');
    return rid(text.match(/\bsupport\s*id\s*(?:is|:|=)?\s*([a-f0-9-]{6,40})\b/i)?.[1]);
  };
  const paths=p=>[p,'/moru-xc-lab'+p];
  function bootHost(value){
    if(!value||typeof value!=='string')return '';
    return value.trim().toLowerCase().replace(/:443$/,'');
  }
  function decode(raw) {
    if(typeof raw!=='string'||raw.length>4000000)stop('4 MB 이하의 JSON을 선택하세요.');
    const t=raw.replace(/^\uFEFF/,'').trim();
    let input=parse(t);
    if(!input) {
      const lines=t.split(/\r?\n/).filter(x=>x.trim());
      if(lines.length<2||lines.length>1000)stop('단일 JSON 또는 JSON 배열을 선택하세요.');
      input=lines.map(parse);
      if(input.some(x=>!x))stop('JSON 형식을 확인하세요.');
    }
    if(!Array.isArray(input) && !input?.req_id) {
      for(const k of ['events','items','logs','results','result','data','requests']){
        if(Array.isArray(input?.[k])||input?.[k]?.req_id){input=input[k];break}
      }
    }
    const all=Array.isArray(input)?input:[input];
    if(!all.length||all.length>1000)stop('한 번에 1~1,000건의 기록을 사용할 수 있습니다.');
    return all;
  }
  function curlCommand(id) {
    if(!/^XC1-[AB]-[A-F0-9]{12}$/.test(id))stop('단계를 다시 선택하세요.');
    return 'curl.exe -q --silent --show-error --max-time 15 -w "\\nMORU-XC|'+id+
      '|%{http_code}|%{time_total}|$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())" \''+
      location.origin+'/api/xc-bot.json?xc_id='+id+'\'';
  }
  function terminal(raw,id) {
    if(!raw || raw.length>150000)stop('이 명령의 응답 본문과 MORU-XC 줄까지만 붙여 넣으세요.');
    const m=raw.trim().match(/^([\s\S]*?)\r?\nMORU-XC\|(XC1-[AB]-[A-F0-9]{12})\|(\d{3})\|(\d{1,4}(?:\.\d+)?)\|(\d{10})$/);
    if(!m||m[2]!==id||raw.split('MORU-XC|').length!==2)stop('이번 단계의 응답 본문과 마지막 MORU-XC 줄을 함께 복사하세요. 명령과 프롬프트는 제외합니다.');
    const code=status(m[3]);
    if(!code)stop('HTTP 응답이 없습니다. 먼저 연결 상태를 확인하세요.');
    const data=parse(m[1].trim()),sid=support(m[1]);
    const valid=code===200&&data?.service==='MORU'&&data?.marker==='MORU-BOT-CONTROL-1';
    if(!m[1].trim()&&!sid && code===200)stop('응답 본문이 없습니다. 터미널 출력을 다시 확인하세요.');
    return {id,at:new Date(+m[5]*1000).toISOString(),ms:Math.round(+m[4]*1000),status:code,
      path:'/api/xc-bot.json',valid,support:sid,body:valid?'기준 JSON':sid?'Support ID':'본문 확인',via:'curl.exe'};
  }
  // A single unambiguous match is required. Browser code, path or timing alone is insufficient.
  function match(e,row,kind,host) {
    if(!e||!rid(e.req_id)||!row?.id)return null;
    const name=bootHost(e.original_authority||e.authority||e.domain);
    if(name!==host||String(e.method).toUpperCase()!=='GET')return null;
    const type=e.sec_event_type||e.security_event_type;
    if(kind==='bot'?type!=='waf_sec_event':(!!type||!!e.bot_info||!!e.violations||!!e.signatures))return null;
    const expected=paths(row.path);
    if(kind==='route'&&row.path==='/xc-check/route.json')expected.push(...paths('/api/xc-route.json'));
    const urls=[e.original_path,e.req_path].filter(x=>typeof x==='string'&&x);
    if(!urls.length||urls.some(x=>!expected.includes(x.split('?')[0])))return null;
    const ids=[];
    for(const v of [e.req_params,...urls.map(p=>p.includes('?')?p.slice(p.indexOf('?')+1):null)]) {
      if(typeof v==='object'&&v?.xc_id!=null)ids.push(v.xc_id);
      if(typeof v!=='string'||!v)continue;
      const obj=v.trim()[0]==='{'?parse(v):null;
      if(obj?.xc_id!=null)ids.push(obj.xc_id);
      const pairs=new URLSearchParams(v.replace(/^\?/,'')).getAll('xc_id');
      if(pairs.length>1)return null;
      ids.push(...pairs);
    }
    if(ids.some(x=>x!==row.id))return null;
    if(row.support?rid(e.req_id)!==row.support:!ids.includes(row.id))return null;
    const code=status(e.rsp_code);
    const facts={reqId:rid(e.req_id),at:utc(e['@timestamp']||e.timestamp||e.time),
      link:row.support?'Support ID':'xc_id',status:code,path:String(e.req_path||e.original_path).split('?')[0]};
    if(kind!=='bot'){
      if(!code || code!==row.status)return null;
      return facts;
    }
    const sig=e.risk_score_info?.source??e['risk_score_info.source'];
    return {...facts,bot:token(e.bot_info?.name??e['bot_info.name']),type:token(e.bot_info?.type??e['bot_info.type']),
      category:safe(e.bot_info?.classification??e['bot_info.classification'],/^(suspicious|malicious|benign|good)$/i).toLowerCase(),
      policy:token(e.app_firewall_name),mode:token(e.enforcement_mode).toLowerCase(),action:act(e.action),recommended:act(e.calculated_action),level:risk(e.req_risk),
      botBasis:typeof sig==='string' && /^bot signature(?:\s*:|$)/i.test(sig),
      mixed:(e.signatures!=null&&(!Array.isArray(e.signatures)||e.signatures.length>0))||
        (e.violations!=null&&!Array.isArray(e.violations))||
        (Array.isArray(e.violations)&&e.violations.some(v=>!/^VIOL_(?:BOT|MALICIOUS_BOT|SUSPICIOUS_BOT)/.test(v?.name||'')))};
  }
  function correlate(raw,row,kind,records,host){
    const found=decode(raw).map(e=>match(e,row,kind,host)).filter(Boolean);
    if(!found.length)stop('일치하는 로그가 없습니다. 로그 종류, 호스트, GET 경로와 xc_id를 확인하세요. Support ID가 있으면 전체 req_id도 같아야 합니다.');
    if(found.length!==1)stop('같은 요청이 여러 건입니다. 원문 한 건만 다시 선택하세요.');
    if(records.some(r=>r!==row&&r?.event?.reqId===found[0].reqId))stop('다른 단계에 이미 사용한 요청 ID입니다.');
    return found[0];
  }
  function inspectBot(r,key){
    if(!r?.status)return '응답 대기';
    const e=r.event;
    if(!e)return 'WAF 로그 대기';
    if(e.bot.toLowerCase()!=='curl'||e.category!=='suspicious')return 'curl · suspicious 미확인';
    if(e.mode&&e.mode!=='blocking')return 'Blocking 모드 불일치';
    if(e.mixed)return '다른 탐지 혼재';
    if(key==='A'){
      if(e.action!=='report')return 'action=report 미확인';
      if(e.status&&e.status!==r.status)return '응답 코드 불일치';
      if(!r.valid||r.support)return '기준 JSON 미확인';
    }else{
      if(e.action!=='block')return 'action=block 미확인';
      if(r.valid)return '차단과 본문 불일치';
      if(!r.support)return 'Support ID 미확인';
    }
    return '';
  }
  // Inspect a text copy only. Do not create an active document from a fetched HTML file.
  function scriptProof(text,source) {
    if(typeof text!=='string'||text.length>500000||!text.includes('<meta name="moru-xc-version" content="field-1">'))
      stop('검증실 HTML의 버전을 확인하지 못했습니다. 배포와 캐시 상태를 확인하세요.');
    const tags=Array.from(text.replace(/<!--[\s\S]*?-->/g,'').matchAll(/<script\b([^>]*)>/ig),m=>{
      const attr=k=>m[1].match(new RegExp('(?:^|\\s)'+k+'\\s*=\\s*["\']([^"\']+)["\']','i'))?.[1]||'';
      let url;
      try {if(attr('src'))url=new URL(attr('src'),source)}catch{}
      return {id:attr('id'),p:url?.pathname?.replace(/^\/moru-xc-lab\//,'/'),same:url?.origin===new URL(source).origin};
    });
    const marked=tags.filter(t=>t.id==='88888'||t.p==='/assets/xc-injection-test.js');
    const i=tags.indexOf(marked[0]),anchor=tags.findIndex(t=>t.p==='/assets/site.js'&&t.same);
    if(anchor<0)stop('모루 기준 스크립트가 없습니다. 원본 페이지를 확인하세요.');
    return {tagCount:marked.length,tagOK:marked.length===1&&marked[0].id==='88888'&&
      marked[0].same&&marked[0].p==='/assets/xc-injection-test.js',before:i>=0&&i<anchor};
  }
  // Rebuild observations from the existing risk-v1 measurements, ignoring its saved verdict and notes.
  function riskFile(raw,host) {
    const file=parse(raw.trim());
    if(file?.suite!=='risk-v1'||!Array.isArray(file.attempts)||!safe(file.run,/^[A-F\d]{12}$/)||file.attempts.length>400)
      stop('기존 Medium 비교 화면에서 저장한 MORU-RISK JSON을 선택하세요.');
    const seen=new Set(),eventIds=new Set(),rows={};
    for(const r of file.attempts){
      if(r?.suite!=='risk-v1'||r.xc_run!==file.run||!['A','B','C','R'].includes(r.stage)||r.host!==host||r.method!=='GET'||
        !['M0','M1'].includes(r.action)||r.xc_case!==r.action||r.xc_stage!==r.stage||
        r.path!==(r.action==='M0'?'/moru-control.php':'/server-info.php')||!utc(r.at)||
        !safe(r.xc_id,new RegExp('^M-'+r.stage+'-[A-F0-9]{12}$'))||seen.has(r.xc_id))
        stop('다른 회차, 호스트, 경로 또는 중복 요청이 섞인 기록입니다.');
      seen.add(r.xc_id);
    }
    for(const stage of ['A','B','C','R']) {
      const pick=code=>file.attempts.filter(r=>r.stage===stage&&r.action===code).at(-1);
      const control=pick('M0'),test=stage==='R'?control:pick('M1');
      if(!test&&!control)continue;
      const baseOK=!!(control?.control===true&&control.status===200&&!control.support&&control.observed?.action!=='block');
      const m=test||control;
      const result=rows[stage]={id:m.xc_id,at:utc(m.at),status:status(m.status),baseOK,
        valid:m.control===true&&m.status===200&&!m.support,run:file.run,note:'',path:m.path};
      if(!baseOK){result.note='정상 대조 실패';continue}
      if(stage==='R')continue;
      if(!test||test.controlId!==control.xc_id||Date.parse(test.at)<Date.parse(control.at)){
        result.note='대조 요청 불일치';continue;
      }
      const e=test.observed;
      if(e?.source!=='xc-event'||!rid(e.reqId)||eventIds.has(rid(e.reqId))||
        (test.support?(!rid(test.support)||rid(test.support)!==rid(e.reqId)||e.link!=='Support ID = req_id'):e.link!=='xc_id')){
        result.note='XC 대조 필요';continue;
      }
      eventIds.add(rid(e.reqId));
      const sig=e.signatures;
      result.event={reqId:rid(e.reqId),action:act(e.action),level:risk(e.level),policy:token(e.policy),
        signature:Array.isArray(sig)&&sig.length===1&&sig[0]?.id==='200100019'&&String(sig[0]?.state).toLowerCase()==='enabled'};
      if(!result.event.policy||e.mode!=='blocking'||!result.event.signature||
        !Array.isArray(e.violationCodes)||e.violationCodes.some(v=>v!=='VIOL_ATTACK_SIGNATURE'))
        result.note='정책·탐지 확인';
      else if(stage!=='A'&&risk(e.level)!=='medium')result.note='medium 미확인';
      else if(!['allow','report','block'].includes(result.event.action)||
        (result.event.action==='block'?(!rid(test.support)||result.valid):!result.valid))
        result.note='조치·응답 확인';
    }
    if(!Object.keys(rows).length)stop('기록된 단계가 없습니다.');
    return rows;
  }
  return Object.freeze({rid,status,stop,utc,kst,parse,support,match,decode,curlCommand,terminal,correlate,inspectBot,scriptProof,riskFile});
})();
