'use strict';

// All requests use the site's own base path. No proxy, user-defined target or automatic run.
const MoruWaf = (() => {
  const stages = Object.freeze({A:'일반 WAF', B:'AI · High', C:'AI · High + Medium', R:'원복 확인'});
  const catalog = 'api/catalog.json';
  const cases = [
    {code:'SHOP', name:'상품 검색', path:catalog, key:'q', value:'숨 01'},
    {code:'TEXT', name:'특수문자 검색', path:catalog, key:'q', value:"O'Reilly & SQL 입문"},
    {code:'INT', name:'정수 입력', path:catalog, key:'data', value:'{"sample":1}'},
    {code:'STR', name:'문자열 입력', path:catalog, key:'data', value:'{"sample":"1"}'},
    {code:'FORMAT', name:'구문 오류', path:catalog, key:'data', value:'{"sample":'},
    {code:'XC05B', name:'파일 확장자 대조', path:'xc-waf-demo/sample-5.exe'}
  ].map((c,i)=>Object.freeze({...c,step:i+1}));
  Object.freeze(cases);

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
      input:code==='SHOP'?(params.get('q')===c.value?'default':'custom'):code
    };
    return {url,request,meta};
  }

  function classify(info,raw,query) {
    const plain=raw.slice(0,32768).replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ');
    info.support=plain.match(/support\s*id\s*(?:is|:)?\s*([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}|\d{6,28})\b/i)?.[1]||null;
    if(info.support) return 'Support ID 확인 · XC 이벤트 대조 필요';
    if(info.status===404 && info.action==='XC05B') return '파일 없음 · 원본 응답 여부 확인';
    if(info.status<200 || info.status>=300) return 'HTTP 오류 · XC 로그 확인';
    if(info.action==='XC05B') return '응답 수신 · XC 로그 확인';
    let data;
    try { data=JSON.parse(raw); } catch { return 'JSON 이외의 응답 · 로그 확인'; }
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
  return Object.freeze({stages,cases,shortId,direct,makeRequest,send});
})();
