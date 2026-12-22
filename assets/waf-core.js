'use strict';

// All requests use the site's own base path. No proxy, user-defined target or automatic run.
const MoruWaf = (() => {
  const stages = Object.freeze({A:'일반 WAF', B:'AI · High', C:'AI · High + Medium', R:'원복 확인'});
  const signatureMode=document.body.dataset.entry==='signature';
  const riskMode=document.body.dataset.entry==='risk';
  const guarded=signatureMode||riskMode;
  const controlCode=riskMode?'M0':'S0';
  const catalog = 'api/catalog.json';
  const basicCases = [
    {code:'SHOP', name:'상품 검색', path:catalog, key:'q', value:'숨 01'},
    {code:'TEXT', name:'특수문자 검색', path:catalog, key:'q', value:"O'Reilly & SQL 입문"},
    {code:'INT', name:'정수 입력', path:catalog, key:'data', value:'{"sample":1}'},
    {code:'STR', name:'문자열 입력', path:catalog, key:'data', value:'{"sample":"1"}'},
    {code:'FORMAT', name:'구문 오류', path:catalog, key:'data', value:'{"sample":'},
    {code:'XC05B', name:'파일 확장자 대조', path:'xc-waf-demo/sample-5.exe'}
  ];
  // Non-executing HTML and plain textbook examples. The response is a fixed
  // JSON document. There is no rendering, reflection, query engine or user input.
  // IDs are candidates from the F5 catalog, not observed matches.
  const samples = [
    {code:'S0',name:'정상 대조',value:'MORU product 105',hint:'전용 JSON 응답 확인',ids:[]},
    {code:'S1',name:'XSS · JSON 데이터 태그',value:'<script type="application/json">{"sku":105}</script>',hint:'실행 코드 없는 데이터 블록',ids:['200000098','200001475']},
    {code:'S2',name:'XSS · 빈 프레임',value:'<iframe title="MORU"></iframe>',hint:'주소가 없는 HTML 요소',ids:['200000125']},
    {code:'S3',name:'SQL · 상품 조회 예문',value:'SELECT name FROM demo_catalog WHERE item_id = 105',hint:'가상 상품을 찾는 교재 문장',ids:['200002997']},
    {code:'S4',name:'SQL · 상수 조회 예문',value:'SELECT 1 FROM DUAL',hint:'숫자 1을 조회하는 교재 문장',ids:['200002620']}
  ].map(c=>({...c,ids:Object.freeze(c.ids),path:'api/waf-check.json',key:'sample'}));
  // Both files are inert JSON fixtures shipped in this repository. No server
  // diagnostics, URL input, imported request body or external destination.
  const pair=[
    {code:'M0',name:'정상 대조',path:'moru-control.php',hint:'같은 확장자 · 기준 응답',ids:Object.freeze([])},
    {code:'M1',name:'Medium 후보',path:'server-info.php',hint:'참조 200100019',ids:Object.freeze(['200100019'])}
  ];
  const cases=(riskMode?pair:signatureMode?samples:basicCases).map((c,i)=>Object.freeze({...c,step:i+1}));
  Object.freeze(cases);

  // Keep the private lab name out of the public demo. A client-side origin
  // guard prevents accidental sends on other deployments, not access control.
  let verifiedOrigin='';
  async function checkOrigin() {
    if(location.protocol!=='https:'||direct(location.hostname))return false;
    if(!guarded)return true;
    if(!crypto.subtle||window.top!==window.self)return false;
    const bytes=new TextEncoder().encode(location.origin);
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    const ok=btoa(String.fromCharCode(...hash))==='YZr+GZY6oar7fHcoq2Id3noZReVh355NF/MZswV0qYI=';
    if(ok)verifiedOrigin=location.origin;
    return ok;
  }

  function shortId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(6)),
      n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function kst(date) {
    return new Date(date.getTime()+9*3600000).toISOString().slice(0,23).replace('T',' ');
  }
  function direct(host) {
    return /(^|\.)github\.io\.?$/i.test(host);
  }
  function makeRequest(siteRoot,stage,code,run,term) {
    const c=cases.find(item=>item.code===code);
    if(!c || !Object.hasOwn(stages,stage) || !/^[A-F0-9]{12}$/.test(run)) throw Error('Invalid selection');
    if(siteRoot.origin!==location.origin || siteRoot.protocol!=='https:' || direct(siteRoot.hostname)) {
      throw Error('Open the lab on your HTTPS load balancer');
    }
    if(guarded && (siteRoot.origin!==verifiedOrigin || siteRoot.pathname!=='/' || (stage==='R'&&code!==controlCode))){
      throw Error('This control belongs to the lab origin');
    }
    const url=new URL(c.path,siteRoot);
    const trace='M-'+stage+'-'+shortId();
    const params=url.searchParams;
    params.set('xc_case',code);
    params.set('xc_stage',stage);
    params.set('xc_run',run);
    params.set('xc_id',trace);
    if(c.key) {
      const value=code==='SHOP'?String(term??'').trim():c.value;
      if(!value || value.length>64) throw Error('Invalid search term');
      params.set(c.key,value);
    }
    const request={
      method:'GET', mode:'same-origin', credentials:'same-origin',
      cache:'no-store', redirect:'error', referrerPolicy:'no-referrer',
      headers:{'Accept':'application/json','X-Lab-Case':code,'X-Lab-Stage':stage,'X-Lab-ID':trace}
    };
    // The search term, response body and cookies are never written to lab history.
    const meta={
      host:url.host, scene:'WAF', kind:'waf-comparison', stage, stageLabel:stages[stage],
      action:code, name:c.name, step:c.step, method:'GET', path:url.pathname,
      xc_id:trace, xc_run:run, xc_case:code, xc_stage:stage,
      input:code==='SHOP'?(params.get('q')===c.value?'default':'custom'):code,
      ...(signatureMode?{suite:'signature-v1',referenceIds:c.ids,originalQuery:c.value}:{}),
      ...(riskMode?{suite:'risk-v1',referenceIds:c.ids,policySelection:'operator'}:{})
    };
    return {url,request,meta};
  }

  function classify(info,raw,query) {
    const plain=raw.slice(0,32768).replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ');
    info.support=plain.match(/support\s*id\s*(?:is|:)?\s*([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}|\d{6,28})\b/i)?.[1]||null;
    if(info.support) return 'Support ID 확인 · XC 이벤트 대조 필요';
    if(/One More Step|complete the security check|please complete the captcha/i.test(plain)){
      info.challenge=true;
      return '보안 확인 화면 수신 · 브라우저에서 인증 상태를 확인하세요.';
    }
    if(info.status===404 && info.action==='XC05B') return '파일 없음 · 원본 응답 여부 확인';
    if(info.status<200 || info.status>=300) return 'HTTP 오류 · XC 로그 확인';
    if(info.action==='XC05B') return '응답 수신 · XC 로그 확인';
    let data;
    try { data=JSON.parse(raw); } catch { return 'JSON 이외의 응답 · 로그 확인'; }
    if(info.suite==='risk-v1'){
      info.control=info.status===200 && data?.service==='MORU' && data.ok===true &&
        data.check==='risk-v1' && data.case===info.action;
      return info.control?'검증 파일 수신 · XC의 action과 req_risk를 대조하세요.':'검증 파일이 다릅니다. 원본 경로와 배포 상태를 확인하세요.';
    }
    if(info.suite==='signature-v1'){
      info.control=info.status===200 && data?.check==='signature-control-v1' && data.service==='MORU' && data.ok===true;
      return info.control?'전용 JSON 수신 · 탐지 및 허용 여부는 XC에서 확인':'예상한 검증용 JSON과 다름';
    }
    if(!Array.isArray(data?.products)) return '예상한 상품 목록 없음';
    info.catalog=true;
    if(info.action==='SHOP'||info.action==='TEXT') {
      const q=query.toLowerCase();
      info.matches=data.products.filter(p=>(p.name+' '+p.color+' '+p.id).toLowerCase().includes(q)).length;
      return '상품 목록 수신 · 검색 결과 '+info.matches+'개';
    }
    return '상품 목록 수신 · 쿼리 전송 완료';
  }

  async function send(prepared) {
    const {url,request,meta}=prepared;
    const now=new Date(), begin=performance.now();
    const info={...meta,at:now.toISOString(),kst:kst(now),status:null,ms:null,support:null,
      edge:null,rid:null,githubId:null,contentType:null,catalog:false};
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),12000);
    try {
      const response=await fetch(url,{...request,signal:ctrl.signal});
      info.status=response.status;
      info.edge=response.headers.get('x-volterra-location');
      info.rid=response.headers.get('x-request-id');
      info.githubId=response.headers.get('x-github-request-id');
      info.contentType=response.headers.get('content-type');
      // Never open or execute content returned from the file-extension check.
      const isBinary=meta.action==='XC05B' && !/^(text\/|application\/(json|problem\+json))/i.test(info.contentType||'');
      if(isBinary) {
        if(response.body) await response.body.cancel();
        info.outcome='본문 열지 않음 · XC 로그 확인';
      } else {
        info.outcome=classify(info,await response.text(),url.searchParams.get('q'));
      }
    } catch (err) {
      info.outcome=err.name==='AbortError'?'12초 시간 초과':'응답 확인 불가 · 연결 및 리디렉션 확인';
    } finally {
      clearTimeout(timer);
      info.ms=Math.round(performance.now()-begin);
    }
    return info;
  }
  return Object.freeze({stages,cases,shortId,direct,makeRequest,send,checkOrigin,signatureMode,riskMode,guarded,controlCode});
})();
