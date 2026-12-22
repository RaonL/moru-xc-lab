/* MORU • XC browser diagnostics v2
 * Selective display for this demo only. The tag is not proof of WAF enforcement.
 * Measurements stay in this document. Only the product probe initiates a GET,
 * and only in response to a user action. Do not intercept request/response data.
 */
(() => {
  'use strict';
  const script = document.currentScript;
  const bannerId = 'moru-xc-banner';
  if (!script || script.id !== '88888' || !script.src || window.top !== window.self ||
      location.protocol !== 'https:' || !window.crypto?.subtle) return;
  const source = new URL(script.src);
  if (source.origin !== location.origin ||
      !/^\/(?:moru-xc-lab\/)?assets\/xc-injection-test\.js$/.test(source.pathname)) return;

  // Same lab origin as the MORU verification room. Keep the lab hostname
  // out of the public site. Direct GitHub Pages visits do not qualify.
  const labHash = 'YZr+GZY6oar7fHcoq2Id3noZReVh355NF/MZswV0qYI=';
  async function start() {
    const bytes = new TextEncoder().encode(location.origin);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    if (btoa(String.fromCharCode(...new Uint8Array(digest))) !== labHash) return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount, {once:true});
    } else {
      mount();
    }
  }

  function browserName(ua) {
    // Only show a family and major version. Never request high-entropy values.
    const brands = navigator.userAgentData?.brands || [];
    const known = ['Microsoft Edge','Opera','Google Chrome','Samsung Internet'];
    for (const name of known) {
      const brand = brands.find(item => item.brand === name);
      if (brand) return name.replace('Google ', '') + ' ' + brand.version.split('.')[0];
    }
    for (const [pattern, name] of [
      [/\b(?:Edg|EdgA|EdgiOS|Edge)\/(\d+)/, 'Microsoft Edge'],
      [/\bWhale\/(\d+)/, 'Whale'],
      [/\bSamsungBrowser\/(\d+)/, 'Samsung Internet'],
      [/\b(?:OPR|OPiOS)\/(\d+)/, 'Opera'],
      [/\b(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'],
      [/\b(?:Chrome|CriOS)\/(\d+)/, 'Chrome'],
      [/\bVersion\/(\d+).*Safari\//, 'Safari']
    ]) {
      const match = ua.match(pattern);
      if (match) return name + ' ' + match[1];
    }
    return '확인 불가';
  }

  function platform(ua) {
    if (/iPad/.test(ua)) return 'iPadOS';
    if (/iPhone|iPod/.test(ua)) return 'iOS';
    if (/Android/.test(ua)) return 'Android';
    if (/CrOS/.test(ua)) return 'ChromeOS';
    if (/Windows/.test(ua)) return 'Windows';
    if (/Macintosh|Mac OS X/.test(ua)) return 'macOS';
    if (/Linux/.test(ua)) return 'Linux';
    return '확인 불가';
  }

  const version = '2.0';
  const limit = 30;
  const clock = (t=Date.now()) => new Date(t + 32400000).toISOString().slice(11,19);
  const ms = n => Number.isFinite(n) ? (n > 0 && n < 1 ? '<1' : Math.round(n)) + ' ms' : '—';
  const flag = v => typeof v === 'boolean' ? (v ? '켜짐' : '꺼짐') : '미제공';
  const prefix = location.pathname.startsWith('/moru-xc-lab/') ? '/moru-xc-lab' : '';
  const local = path => new URL(prefix + path, location.origin).href;

  // Never store query strings, URL fragments, account identifiers or arbitrary filenames.
  function resourcePath(entry) {
    if (!['fetch','xmlhttprequest'].includes(entry.initiatorType)) return;
    let url;
    try { url = new URL(entry.name); } catch { return; }
    if (url.origin !== location.origin) return;
    const path = url.pathname.replace(/^\/moru-xc-lab\//, '/');
    if (/^\/(?:health(?:\.json)?|openapi\.json|moru-control\.php|server-info\.php|api\/(?:catalog|products|screenings|waf-check|products\/10[1-6]|stock\/10[1-6]|screenings\/[123]|preview\/editions\/105)\.json)$/.test(path)) return url.pathname;
    if (path.startsWith('/api/')) return '/api/…';
  }

  function navigation() {
    const entries = type => performance.getEntriesByType?.(type) || [];
    const n = entries('navigation')[0];
    const paint = entries('paint').find(e => e.name === 'first-contentful-paint');
    const span = (a,b) => Number.isFinite(a) && Number.isFinite(b) && b >= a ? b - a : null;
    const elapsed = t => t > 0 ? span(n.startTime,t) : null;
    if (!n) return null;
    const tls = n.secureConnectionStart;
    return {
      dns: span(n.domainLookupStart,n.domainLookupEnd),
      tcp: span(n.connectStart,tls > 0 ? tls : n.connectEnd),
      tls: tls > 0 ? span(tls,n.connectEnd) : null,
      ttfb: elapsed(n.responseStart),
      html: n.responseStart > 0 ? span(n.responseStart,n.responseEnd) : null,
      fcp: paint?.startTime ?? null,
      dom: elapsed(n.domContentLoadedEventEnd),
      load: elapsed(n.loadEventEnd)
    };
  }

  function mount() {
    if (!document.body || document.getElementById(bannerId)) return;
    const host = document.createElement('div');
    host.id = bannerId;
    host.lang = 'ko';
    const root = host.attachShadow({mode:'open'});
    const css = `
      :host {
        all:initial; position:fixed; right:max(16px,env(safe-area-inset-right));
        bottom:max(16px,env(safe-area-inset-bottom)); z-index:10001;
        --ink:#122a46; --sub:#52657b; --line:#dce5ef; --blue:#1557b1; --tint:#f3f7fc;
        font:13px/1.5 system-ui,"Malgun Gothic","Noto Sans KR",sans-serif;
        color:var(--ink); color-scheme:light; text-align:left;
        word-break:keep-all; overflow-wrap:anywhere; letter-spacing:-.15px;
        font-variant-numeric:tabular-nums;
      }
      :host(.left){left:max(16px,env(safe-area-inset-left));right:auto}
      *,*::before,*::after{box-sizing:border-box}
      [hidden]{display:none!important}
      section{display:flex;flex-direction:column;width:min(394px,calc(100vw - 32px));
        max-height:calc(100vh - 36px);max-height:min(640px,calc(100dvh - 36px));
        border-radius:17px;background:white;overflow:hidden;
        box-shadow:0 12px 43px #051a3d30,0 2px 6px #06193617,0 0 0 1px #10264318}
      section.small{width:min(243px,calc(100vw - 32px));border-radius:24px}
      button,a{font:inherit;cursor:pointer;font-weight:650;color:var(--blue);touch-action:manipulation}
      button{border:0;background:transparent;border-radius:8px;padding:0;line-height:1.35}
      button:disabled{cursor:default;color:#73849a;background:#eef2f6}
      :focus-visible{outline:3px solid #4697f2;outline-offset:-2px}
      button:active:not(:disabled){transform:translateY(1px)}
      .bar,.start,.row,.group,.stats,footer,.tabs,.title,.sample,.item,.notice,.icons{display:flex;align-items:center;gap:8px}
      .bar{padding:9px 10px 9px 13px;background:#102844;color:#fff;flex:none;gap:3px}
      .bar button{color:#fff;min-height:36px}
      .start{text-align:left;flex:1;gap:10px;min-width:0}
      .start b{font-size:15px;display:block;font-weight:700;white-space:nowrap}
      .start span{color:#99ebdb;font-size:11px;display:block;letter-spacing:.4px}
      .start svg{color:#75ebcf;flex:none}
      .start>svg:last-child{margin-left:auto;color:#c5d9eb}
      .icons{gap:2px}
      .icons button{display:grid;place-items:center;width:32px;color:#d5e3f5}
      .bar button:hover{background:#ffffff18}
      .small .bar{padding:5px 12px}
      .small .start b{font-size:13px}
      .small .icons,.small .start span{display:none}
      .tabs{flex:none;border-bottom:1px solid var(--line);padding:0 10px;gap:0}
      .tabs button{position:relative;flex:1;min-height:42px;border-radius:0;color:var(--sub);font-size:13px}
      .tabs button:nth-child(2){flex:1.55}
      .tabs button[aria-pressed=true]{box-shadow:inset 0 -3px var(--blue);color:var(--blue)}
      .tabs button:hover{background:var(--tint)}
      .content{overflow:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin}
      article{padding:15px 16px}
      .row,.title,.sample,.item,footer{justify-content:space-between}
      .title{font-size:14px;font-weight:750;margin:0 0 8px}
      .pill{border-radius:5px;padding:3px 7px;background:#e8f1ff;color:#21539d;font-size:11.5px;font-weight:700}
      .good{color:#006856;background:#def7ef}
      .warn{color:#984411;background:#fff0df}
      .note{font-size:12px;color:var(--sub);line-height:1.6;margin:7px 0 0}
      .rule{border:0;border-top:1px solid var(--line);margin:14px 0}
      .row{margin:4px 0;align-items:baseline}
      .row>span{color:var(--sub);flex:none}
      .row>b{text-align:right;font-weight:600}
      .group{flex-wrap:wrap;gap:7px;margin-top:9px}
      .action,.primary{padding:8px 12px;min-height:35px;background:#e9f1fc;color:#174d97}
      .action:hover{background:#d6e6fb}
      .primary{background:#1558ba;color:#fff}
      .primary:hover:not(:disabled){background:#0d4596}
      .stats{gap:1px;border:1px solid var(--line);border-radius:11px;background:var(--line);overflow:hidden}
      .stats>div{background:var(--tint);padding:10px 4px;flex:1;text-align:center;align-self:stretch}
      .stats span,.mini{display:block;color:var(--sub);font-size:11.5px}
      .stats b{font-size:16px;display:block;margin-top:2px}
      .sample{padding:11px 12px;border-radius:10px;background:var(--tint);margin:8px 0 0}
      .sample .note{margin:0}
      .item{padding:8px 0;border-top:1px solid #e6ecf3;align-items:flex-start}
      .item:first-child{border-top:0}
      .item>div:first-child{min-width:0}
      .item>div:last-child{text-align:right;flex:none}
      .item code{font:12px/1.45 ui-monospace,Consolas,monospace;overflow-wrap:anywhere}
      .list{margin-top:8px;overflow:auto;max-height:195px;scrollbar-width:thin}
      .meter{height:5px;background:#eaf0f6;flex:1;border-radius:3px;overflow:hidden}
      .meter i{display:block;height:100%;background:#5d8fd8;border-radius:3px}
      .timing{margin:11px 0;align-items:center}
      .timing>span{width:94px}
      .timing>b{min-width:64px;font-size:12px}
      .notice{justify-content:space-between;background:#fff1d9;color:#754010;flex:none;font-size:12px;padding:8px 13px}
      .notice button{flex:none;color:#754010}
      .notice strong{display:block}
      .small:has(.notice:not([hidden])){border-radius:15px}
      footer{flex:none;padding:9px 13px;background:var(--tint);border-top:1px solid var(--line);font-size:11.5px;color:var(--sub);gap:3px}
      footer button{font-size:12px;padding:6px}
      footer button:hover{text-decoration:underline}
      footer span{margin-right:auto}
      @media(max-width:440px){
        :host{right:10px;bottom:max(10px,env(safe-area-inset-bottom))}
        :host(.left){left:10px}
        section{width:calc(100vw - 20px);max-height:calc(100dvh - 24px)}
        article{padding:12px}
        .stats b{font-size:14px}
        .tabs button{font-size:12px}
        .bar{padding:7px 8px 7px 11px}
        .start{gap:6px}
        .start b{font-size:14px}
        footer{padding:6px 8px}
      }
      @media(max-height:380px){.tabs button{min-height:33px}.bar{padding-block:4px}footer{padding-block:2px}}
      @media print{:host{display:none}}
    `;
    if ('adoptedStyleSheets' in root && typeof CSSStyleSheet.prototype.replaceSync === 'function') {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [sheet];
    } else {
      const style = document.createElement('style');
      style.textContent = css;
      root.append(style);
    }

    function add(parent, tag, text, cls) {
      const node = document.createElement(tag);
      if (text != null) node.textContent = text;
      if (cls) node.className = cls;
      parent.append(node);
      return node;
    }
    function button(parent, text, handler, cls='action') {
      const b = add(parent, 'button', text, cls);
      b.type = 'button';
      b.addEventListener('click', handler);
      return b;
    }
    function label(b, name) {
      b.title = name;
      b.setAttribute('aria-label', name);
    }
    function icon(parent, d, size=18) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns,'svg');
      for (const [k,v] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,fill:'none',stroke:'currentColor',
        'stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
      const path = document.createElementNS(ns,'path');
      path.setAttribute('d',d);
      svg.append(path);
      parent.append(svg);
      return path;
    }
    function line(p, name, val) {
      const r = add(p, 'div', null, 'row');
      add(r,'span',name);
      return add(r,'b',val);
    }
    function heading(p, name) {
      const h = add(p,'h3',null,'title');
      add(h,'span',name);
      return add(h,'span',null,'pill');
    }
    function badge(el,text,kind='') {
      el.className = ('pill ' + kind).trim();
      el.textContent = text;
    }
    const note = (p,text) => add(p,'p',text,'note');
    const rule = p => add(p,'hr',null,'rule');
    const group = p => add(p,'div',null,'group');
    function stats(p, labels) {
      const wrap = add(p,'div',null,'stats');
      return labels.map(name => {
        const d = add(wrap,'div');
        add(d,'span',name);
        return add(d,'b','—');
      });
    }
    const now = clock();
    const panel = add(root,'section');
    panel.setAttribute('aria-label','F5 XC 보안 배너');
    const bar = add(panel,'div',null,'bar');
    const toggle = button(bar,null,() => expand(nav.hidden),'start');
    icon(toggle,'M12 2 3.8 5v6c0 5 3.3 9 8.2 11 4.9-2 8.2-6 8.2-11V5L12 2Z M8 11.5l2.6 2.6 5.4-5.5',26);
    const name = add(toggle,'div');
    add(name,'span','F5 XC   /   MORU   ·   v'+version);
    const nameText = add(name,'b','브라우저 진단');
    const arrow = icon(toggle,'M6 9l6 6 6-6');
    const icons = add(bar,'div',null,'icons');
    const move = button(icons,null,() => {
      const left = host.classList.toggle('left');
      label(move,left?'오른쪽으로 이동':'왼쪽으로 이동');
    },'');
    icon(move,'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4');
    label(move,'왼쪽으로 이동');
    const close = button(icons,null,()=>dispose(),'');
    icon(close,'M6 6l12 12M6 18 18 6');
    label(close,'진단 종료 및 임시 변경 복구');
    const notice = add(panel,'div',null,'notice');
    notice.setAttribute('role','status');
    notice.hidden = true;
    const text = add(notice,'div');
    add(text,'strong','[모의 공지] MORU 정기 점검');
    add(text,'span','실습 화면입니다. 실제 서비스 영향은 없습니다.');
    button(notice,'닫기',()=>showNotice(false),'');
    const nav = add(panel,'nav',null,'tabs');
    nav.setAttribute('aria-label','진단 항목');
    const content = add(panel,'div',null,'content');
    const tabs = [], pages = [];
    for (const title of ['요약','변경 감지','API','성능','실습','WAF']) {
      const i = tabs.length;
      const page = add(content,'article');
      page.id = 'xc-page-' + i;
      page.setAttribute('aria-label',title);
      const tab = button(nav,title,()=>select(i),'');
      tab.setAttribute('aria-controls',page.id);
      tabs.push(tab);
      pages.push(page);
    }
    const [info, changes, api, timing, lab, waf] = pages;
    const footer = add(panel,'footer');
    add(footer,'span','ID '+script.id+' · '+now+' KST');
    button(footer,'초기화',()=>reset(),'');
    const save = button(footer,'JSON 저장',()=>saveReport(),'');
    function select(index) {
      tabs.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(i===index));
        pages[i].hidden = i!==index;
      });
      content.scrollTop = 0;
      if (index===0) updateEnvironment();
      if (index===2 && !resourceObserver) readExisting();
      if (index===3) renderTiming();
      if (index===4) updateClicks();
    }
    function expand(isOpen) {
      panel.classList.toggle('small',!isOpen);
      nav.hidden = content.hidden = footer.hidden = !isOpen;
      nameText.textContent = isOpen ? '모루 보안 진단' : 'XC 보안 진단 · v'+version;
      toggle.setAttribute('aria-expanded',String(isOpen));
      label(toggle,isOpen?'진단 접기':'XC 보안 진단 펼치기');
      arrow.setAttribute('d',isOpen?'M6 9l6 6 6-6':'M6 15l6-6 6 6');
    }

    // Read low-entropy capabilities locally. Do not create a persistent device identifier.
    const envBadge = heading(info,'브라우저 환경');
    badge(envBadge,'JS 실행 확인','good');
    const device = {
      browser:browserName(navigator.userAgent||''),os:platform(navigator.userAgent||''),
      language:navigator.language || '미제공'
    };
    line(info,'호스트',location.hostname);
    line(info,'브라우저',device.browser+' · '+device.os);
    const display = line(info,'화면 / 창','');
    line(info,'언어',device.language);
    const secure = line(info,'보안 연결 / 쿠키','');
    const automation = line(info,'WebDriver','');
    automation.className = 'pill';
    const [loadValue, apiTotal, changeTotal] = stats(info,['페이지 로드','API 관측','화면 변경']);
    rule(info);
    const support = heading(info,'기능 호환성');
    const compat = note(info,'');
    note(info,'WebDriver는 자동화 신호 한 가지입니다. 사람·봇 판정과 WAF 조치는 XC 로그에서 확인하세요.');
    function environment() {
      return {...device, screen:screen.width+'×'+screen.height, viewport:innerWidth+'×'+innerHeight,
        secure:window.isSecureContext ?? null, cookies:navigator.cookieEnabled ?? null,
        webdriver:navigator.webdriver ?? null};
    }
    function capabilities() {
      return {
        '상품 조회':!!(window.fetch && window.AbortController),
        '화면 변경 감지':!!window.MutationObserver,
        'API 실시간 관측':!!resourceObserver,
        'HTTP 상태 표시':!!window.PerformanceResourceTiming && 'responseStatus' in PerformanceResourceTiming.prototype,
        '페이지 시간':!!navigation()
      };
    }
    function updateEnvironment() {
      const e = environment();
      display.textContent = e.screen+' / '+e.viewport;
      secure.textContent = (e.secure?'HTTPS':'확인 필요')+' / '+flag(e.cookies);
      badge(automation, e.webdriver===true ? '자동화 신호 있음' : e.webdriver===false ? '신호 없음' : '미제공', e.webdriver?'warn':'');
      const caps = capabilities();
      const missing = Object.keys(caps).filter(k => !caps[k]);
      badge(support,(Object.keys(caps).length-missing.length)+' / '+Object.keys(caps).length+' 지원',missing.length?'warn':'good');
      compat.textContent = missing.length ? '미지원 또는 미제공 · '+missing.join(', ') :
        '상품 조회, 화면 변경 감지, API 관측, HTTP 상태, 페이지 시간';
    }

    // Durations are measured on this client, never ascribed to an edge or origin.
    const timingBadge = heading(timing,'페이지 성능');
    const [firstByte, dom, loaded] = stats(timing,['첫 바이트','DOM 준비','로드 완료']);
    const bars = {};
    const timingNames = {dns:'DNS 조회',tcp:'TCP 연결¹',tls:'TLS 협상',html:'HTML 수신',fcp:'첫 콘텐츠 표시'};
    for (const [key,title] of Object.entries(timingNames)) {
      const row = add(timing,'div',null,'row timing');
      add(row,'span',title);
      const fill = add(add(row,'div',null,'meter'),'i');
      bars[key] = [fill,add(row,'b','—')];
    }
    note(timing,'첫 바이트(TTFB)와 첫 콘텐츠 표시(FCP)는 탐색 시작 기준입니다. 막대는 가장 긴 표시값을 기준으로 비교합니다.');
    note(timing,'¹ 연결에서 TLS 구간을 뺀 값입니다. 캐시·연결 재사용·HTTP/3에 따라 0 또는 — 가 표시될 수 있습니다.');
    const timingGroup = group(timing);
    button(timingGroup,'측정값 갱신',()=>renderTiming());
    note(timing,'새 측정은 페이지를 새로고침하세요. 갱신 버튼은 현재 문서의 측정값만 읽습니다.');
    function renderTiming() {
      const t = navigation() || {};
      firstByte.textContent = ms(t.ttfb);
      dom.textContent = ms(t.dom);
      loaded.textContent = loadValue.textContent = ms(t.load);
      badge(timingBadge,Number.isFinite(t.load)?'측정 완료':t.ttfb!=null?'로드 중':'미제공');
      const max = Math.max(1,...Object.keys(bars).map(k=>t[k]||0));
      for (const [key,[fill,value]] of Object.entries(bars)) {
        value.textContent = ms(t[key]);
        fill.style.width = (t[key]||0)/max*100+'%';
      }
    }
    let loadTimer;
    const afterLoad = () => { loadTimer = setTimeout(renderTiming,0); };
    window.addEventListener('load',afterLoad,{once:true});
    window.addEventListener('resize',updateEnvironment);

    // Resource Timing is passive. No patching of fetch/XHR or inspection of API bodies.
    const apiBadge = heading(api,'실시간 API');
    const [apiCount,apiMean,apiPeak] = stats(api,['누적 관측','평균','최장']);
    const controls = group(api);
    const probeButton = button(controls,'상품 1회 조회',requestProduct,'primary');
    const scan = button(controls,'기록 갱신',readExisting);
    const feedback = note(api,'직접 누르면 이 사이트의 상품 105 JSON을 한 번 조회합니다.');
    feedback.setAttribute('role','status');
    const apiList = add(api,'div',null,'list');
    note(api,'현재 문서의 같은 출처 API·상태 파일 요청 중 최근 30건을 표시합니다. 쿼리와 본문은 기록하지 않습니다.');
    note(api,'HTTP 200도 차단 페이지일 수 있습니다. 실제 조치는 XC 보안 이벤트에서 대조하세요.');
    let resourceObserver, pending, disposed = false;
    let total = 0, measured = 0, sum = 0, peak = 0, cutoff = -1, lastProbe = null;
    const resources = [];
    const seen = new Set();
    function recordResources(entries) {
      if (disposed) return;
      let changed = false;
      for (const e of entries) {
        const path = resourcePath(e);
        if (!path || e.startTime < cutoff) continue;
        const key = [path,e.startTime,e.responseEnd,e.initiatorType,e.duration].join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        if (seen.size>600) seen.delete(seen.values().next().value);
        const status = e.responseStatus > 0 ? e.responseStatus : null;
        const duration = Number.isFinite(e.duration) && e.duration>=0 ? e.duration : null;
        resources.unshift({timeKST:clock((performance.timeOrigin||Date.now()-performance.now())+e.startTime),
          path,via:e.initiatorType==='fetch'?'Fetch':'XHR',status,ms:duration});
        if (resources.length>limit) resources.pop();
        total++;
        if (duration!=null) { measured++; sum+=duration; peak=Math.max(peak,duration); }
        changed = true;
      }
      if (changed) renderAPI();
    }
    function readExisting() {
      recordResources(performance.getEntriesByType?.('resource') || []);
    }
    function renderAPI() {
      apiTotal.textContent = apiCount.textContent = total+'건';
      apiMean.textContent = measured?ms(sum/measured):'—';
      apiPeak.textContent = measured?ms(peak):'—';
      apiList.replaceChildren();
      if (!resources.length) note(apiList,'아직 관측된 요청이 없습니다.');
      for (const r of resources) {
        const item = add(apiList,'div',null,'item');
        const desc = add(item,'div');
        add(desc,'code',r.path);
        add(desc,'span',r.timeKST+' KST · '+r.via,'mini');
        const value = add(item,'div');
        badge(add(value,'span'),r.status?'HTTP '+r.status:'상태 미제공',r.status>=400?'warn':'');
        add(value,'span',ms(r.ms),'mini');
      }
    }
    if (window.PerformanceObserver) {
      try {
        const observer = new PerformanceObserver(list => recordResources(list.getEntries()));
        observer.observe({type:'resource',buffered:true});
        resourceObserver = observer;
      } catch {}
    }
    badge(apiBadge,resourceObserver?'실시간':'수동 갱신',resourceObserver?'good':'warn');
    scan.hidden = !!resourceObserver;
    probeButton.disabled = !(window.fetch && window.AbortController);
    if (probeButton.disabled) feedback.textContent = '이 환경에서는 상품 조회를 지원하지 않습니다.';
    async function requestProduct() {
      if (pending || disposed || probeButton.disabled) return;
      const ctrl = pending = new AbortController();
      const timer = setTimeout(()=>ctrl.abort(),12000);
      probeButton.disabled = true;
      feedback.textContent = 'GET · 상품 105 조회 중…';
      const start = performance.now();
      try {
        const res = await fetch(local('/api/products/105.json'), {
          method:'GET',mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error',
          referrerPolicy:'no-referrer',signal:ctrl.signal,headers:{Accept:'application/json'}
        });
        if (pending!==ctrl) return;
        const type = /^application\/json\b/i.test(res.headers.get('content-type')||'') ? 'JSON' : '기타 형식';
        lastProbe = {timeKST:clock(),status:res.status,contentType:type,headersMs:performance.now()-start};
        feedback.textContent = 'GET · HTTP '+res.status+' · '+type+' · 헤더 수신 '+ms(lastProbe.headersMs);
      } catch (err) {
        if (pending!==ctrl) return;
        const error = err.name==='AbortError'?'12초 시간 초과':'요청 실패';
        lastProbe = {timeKST:clock(),status:null,error};
        feedback.textContent = 'GET · '+error+' · Network에서 응답을 확인하세요.';
      } finally {
        clearTimeout(timer);
        if (pending===ctrl) {
          pending = null;
          probeButton.disabled = false;
          if (!resourceObserver) readExisting();
        }
      }
    }

    // Observe changes after mounting. The training target is isolated in the shadow tree.
    const changeBadge = heading(changes,'웹 변경 감지');
    const [priceHits,scriptHits,demoHits] = stats(changes,['가격 변경','스크립트 변경','실습 감지']);
    const monitorText = note(changes,'');
    const sample = add(changes,'div',null,'sample');
    add(sample,'span','연습용 표시 가격');
    const demoPrice = add(sample,'b','890,000원');
    const changeActions = group(changes);
    const priceBtn = button(changeActions,'가격 변경 실습',()=>{
      const restore = demoPrice.textContent==='1원';
      demoPrice.textContent = restore?'890,000원':'1원';
      priceBtn.textContent = restore?'가격 변경 실습':'연습 가격 복구';
    },'primary');
    const tagBtn = button(changeActions,'태그 추가 실습',()=>{
      // Non-executable, empty JSON data block. No URL and no request.
      const tag = document.createElement('script');
      tag.type = 'application/json';
      tag.textContent = '{}';
      sample.append(tag);
      tag.remove();
    });
    const changeList = add(changes,'div',null,'list');
    changeList.setAttribute('aria-live','polite');
    note(changes,'실습은 배너 안에서만 작동합니다. 실제 변화도 정당한 갱신일 수 있으며, 서버 파일의 무결성을 보증하지 않습니다.');
    let priceCount = 0, scriptCount = 0, practiceCount = 0;
    let observer, practiceObserver, previousPrice = demoPrice.textContent;
    const events = [];
    const prices = () => Array.from(document.querySelectorAll('#buy .value, .price strong'));
    // Compare in memory only. Do not include page contents in the log or export.
    function priceValues() { return prices().map(el=>el.textContent.trim()); }
    let baseline = priceValues();
    function event(kind,reason) {
      if (kind==='실습') practiceCount++;
      if (kind==='가격') priceCount++;
      if (kind==='Script') scriptCount++;
      events.unshift({timeKST:clock(),kind,reason});
      if (events.length>limit) events.pop();
    }
    function renderChanges() {
      priceHits.textContent = priceCount+'건';
      scriptHits.textContent = scriptCount+'건';
      demoHits.textContent = practiceCount+'건';
      changeTotal.textContent = (priceCount+scriptCount)+'건';
      badge(changeBadge,observer?'관찰 중':'미지원',observer?'good':'warn');
      monitorText.textContent = observer ?
        '가격 '+baseline.length+'곳 · 스크립트 추가·삭제와 src 변경을 관찰합니다.' : '이 브라우저는 DOM 관찰을 지원하지 않습니다.';
      changeList.replaceChildren();
      if (!events.length) note(changeList,'관찰을 시작한 뒤 감지한 변경이 없습니다.');
      for (const row of events) {
        const item = add(changeList,'div',null,'item');
        const left = add(item,'div');
        badge(add(left,'span'),row.kind,row.kind==='실습'?'':'warn');
        add(left,'span',' '+row.reason);
        add(item,'div',row.timeKST,'mini');
      }
    }
    function scriptNodes(node) {
      if (node.nodeType!==1) return [];
      return node.localName==='script'?[node]:node.querySelectorAll('script');
    }
    function scriptType(node) {
      const src = node.getAttribute('src');
      if (!src) return '인라인';
      try { return new URL(src,document.baseURI).origin===location.origin?'같은 출처':'다른 출처'; }
      catch { return '출처 미확인'; }
    }
    function onMutation(records) {
      if (disposed) return;
      let changed = false;
      const current = priceValues();
      if (current.length!==baseline.length || current.some((v,i)=>v!==baseline[i])) {
        event('가격',current.length===baseline.length?'표시 금액 변경':'표시 영역 수 변경');
        baseline = current;
        changed = true;
      }
      for (const r of records) {
        if (r.type==='attributes' && r.target.localName==='script') {
          event('Script',scriptType(r.target)+' · src 변경');
          changed = true;
        }
        if (r.type!=='childList') continue;
        for (const [nodes,action] of [[r.addedNodes,'추가'],[r.removedNodes,'삭제']]) {
          for (const node of nodes) for (const tag of scriptNodes(node)) {
            event('Script',scriptType(tag)+' · '+action);
            changed = true;
          }
        }
      }
      if (changed) renderChanges();
    }
    if (window.MutationObserver) {
      observer = new MutationObserver(onMutation);
      observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['src']});
      practiceObserver = new MutationObserver(records => {
        if (disposed) return;
        if (previousPrice!==demoPrice.textContent) {
          previousPrice = demoPrice.textContent;
          event('실습',demoPrice.textContent==='1원'?'가격 변경':'가격 복구');
        }
        for (const r of records) for (const node of r.addedNodes) {
          if (node.localName==='script') event('실습','비실행 JSON 태그 추가');
        }
        renderChanges();
      });
      practiceObserver.observe(sample,{childList:true,subtree:true,characterData:true});
    } else { priceBtn.disabled = tagBtn.disabled = true; }

    // Only count deliberate actions on the existing MORU mock buttons or local counter.
    const clickBadge = heading(lab,'ATO · 모의 로그인');
    const activity = line(lab,'최근 30초 / 누적','');
    const clickSource = line(lab,'마지막 동작','없음');
    const clickControls = group(lab);
    button(clickControls,'모의 로그인 +1',()=>countLogin('배너 실습'),'primary');
    button(clickControls,'횟수 지우기',clearClicks);
    note(lab,'30초 내 3회면 반복 표시가 뜹니다. 모루의 모의 로그인 버튼도 집계하며, 인증이나 차단은 수행하지 않습니다.');
    let clicks = [], clickTotal = 0, clickTimer, repeats = 0;
    function updateClicks() {
      clearTimeout(clickTimer);
      const current = performance.now();
      clicks = clicks.filter(t=>current-t<30000);
      const repeat = clicks.length>=3;
      badge(clickBadge,repeat?'반복 관측':'실습 기준',repeat?'warn':'');
      activity.textContent = clicks.length+'회 / '+clickTotal+'회';
      if (clicks.length) clickTimer = setTimeout(updateClicks,Math.max(1,Math.ceil(30000-current+clicks[0])));
    }
    function countLogin(where) {
      updateClicks();
      clicks.push(performance.now());
      clickTotal++;
      if (clicks.length===3) repeats++;
      clickSource.textContent = where+' · '+clock()+' KST';
      updateClicks();
    }
    function clearClicks() {
      clicks = [];
      repeats = clickTotal = 0;
      clickSource.textContent = '없음';
      updateClicks();
    }
    function siteLogin(e) {
      if (e.isTrusted && e.target?.closest?.('button[data-act="login"]:not(:disabled)')) countLogin('모루 모의 로그인');
    }
    if (['login','ato'].includes(document.body.dataset.entry)) {
      document.addEventListener('click',siteLogin,true);
    }

    rule(lab);
    const noticeBadge = heading(lab,'보안 공지');
    const noticeBtn = button(lab,'공지 표시',()=>showNotice(notice.hidden));
    function showNotice(value) {
      notice.hidden = !value;
      noticeBtn.textContent = value?'공지 숨기기':'공지 표시';
      badge(noticeBadge,value?'이 문서에 표시':'숨김',value?'good':'');
    }
    rule(lab);
    const rewriteBadge = heading(lab,'링크 변경');
    const headerLink = document.querySelector('header a.lab-link');
    function pointsToLab(a) {
      try { return !!a && new URL(a.getAttribute('href'),location.href).href === normal; }
      catch { return false; }
    }
    const normal = local('/lab/'), alternate = local('/discovery/');
    const homeLink = pointsToLab(headerLink) ? headerLink : null;
    const preview = add(lab,'div',null,'sample');
    const previewText = add(preview,'span','기본 링크');
    const previewLink = add(preview,'a','XC 검증실 ↗');
    previewLink.href = normal;
    previewLink.target = '_blank';
    previewLink.rel = 'noopener noreferrer';
    const linkBtn = button(group(lab),'링크 전환',()=>setLink(!rewritten));
    const scope = note(lab,homeLink?'상단 XC 검증실 링크와 위 예시만 바뀝니다.':'위 예시 링크만 변경됩니다.');
    note(lab,'이 문서에만 적용됩니다. 초기화하거나 종료하면 복구합니다.');
    let rewritten = false, backup = null;
    function setLink(enable) {
      if (enable && !rewritten && homeLink?.isConnected) {
        const href = homeLink.getAttribute('href');
        if (href && pointsToLab(homeLink)) {
          backup = {href};
          homeLink.setAttribute('href',alternate);
        }
      }
      if (!enable && backup) {
        // Do not override a subsequent independent change.
        if (homeLink.getAttribute('href')===alternate) homeLink.setAttribute('href',backup.href);
        backup = null;
      }
      rewritten = enable;
      previewLink.href = enable?alternate:normal;
      previewLink.textContent = enable?'API Discovery ↗':'XC 검증실 ↗';
      previewText.textContent = enable?'변경 후':'기본 링크';
      linkBtn.textContent = enable?'링크 원복':'링크 전환';
      badge(rewriteBadge,enable?'전환 중':'기본',enable?'warn':'');
      scope.textContent = enable
        ? (backup?'상단 XC 검증실과 예시 링크':'예시 링크')+' → /discovery/'
        : homeLink?'상단 XC 검증실 링크와 위 예시만 바뀝니다.':'위 예시 링크만 변경됩니다.';
    }
    // Optional offline viewer. Form data, original logs and XC identifiers never enter the report.
    const fileBadge = heading(waf,'WAF 봇 이벤트');
    const wafNote = note(waf,'XC의 Security Analytics → Events에서 민감한 항목을 제거한 단일 WAF 이벤트 JSON을 선택하세요.');
    const file = add(waf,'input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.hidden = true;
    const fileActions = group(waf);
    button(fileActions,'이벤트 JSON 열기',()=>file.click(),'primary');
    button(fileActions,'비우기',()=>clearEvent());
    const fields = add(waf,'div');
    fields.setAttribute('aria-live','polite');
    rule(waf);
    note(waf,'action은 실제 조치, calculated_action은 권고입니다. 봇 정보만으로 어떤 규칙이 차단을 결정했는지 확정할 수 없습니다.');
    note(waf,'2 MB 이하 · 현재 화면에서만 읽으며 업로드하거나 진단 JSON에 넣지 않습니다. Bot Defense 대시보드와 연동하지 않습니다.');
    let fileGeneration = 0;
    function clearEvent() {
      fileGeneration++;
      file.value = '';
      fields.replaceChildren();
      badge(fileBadge,'로컬 확인');
      wafNote.hidden = false;
    }
    function showWafEvent(input) {
      let rows = input;
      if (!Array.isArray(input) && input && !input.sec_event_type && !input.security_event_type) {
        rows = input.events ?? input.logs ?? input.items ?? input.data ?? input.result ?? input.results ?? input;
      }
      if (Array.isArray(rows) && rows.length!==1) throw Error();
      const e = Array.isArray(rows)?rows[0]:rows;
      if (!e || (e.sec_event_type||e.security_event_type)!=='waf_sec_event') throw Error();
      const authority = e.original_authority || e.authority;
      if (authority && (typeof authority!=='string' || authority.toLowerCase().replace(/:443$/,'')!==location.hostname)) {
        badge(fileBadge,'다른 호스트','warn');
        note(fields,'현재 페이지와 이벤트의 호스트가 달라 표시하지 않습니다.');
        return;
      }
      const safe = (s,rx)=>typeof s==='string' && rx.test(s) ? s : '미확인';
      const decision = s=>safe(s,/^(?:report|block|allow|monitor|ignore|pass)$/i);
      const labelPattern = /^[a-z0-9][a-z0-9 _()./+:-]{0,62}$/i;
      const src = e.risk_score_info?.source;
      const signature = typeof src==='string' && /^bot signature(?:\s*:|$)/i.test(src);
      const code = safe(e.req_id,/^(?:[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}|\d{6,28})$/i);
      wafNote.hidden = true;
      badge(fileBadge,authority?'호스트 일치':'호스트 미제공',authority?'good':'warn');
      line(fields,'이벤트','waf_sec_event');
      line(fields,'봇 이름',safe(e.bot_info?.name ?? e['bot_info.name'],labelPattern));
      line(fields,'유형',safe(e.bot_info?.type ?? e['bot_info.type'],labelPattern));
      line(fields,'분류',safe(e.bot_info?.classification ?? e['bot_info.classification'],labelPattern));
      line(fields,'실제 조치',decision(e.action));
      line(fields,'권고 조치',decision(e.calculated_action));
      line(fields,'점수 근거',signature?'Bot Signature 명시':'봇 시그니처 미확인');
      line(fields,'요청 ID 끝자리',code==='미확인'?code:'…'+code.slice(-6));
    }
    file.addEventListener('change',async()=>{
      const selected = file.files?.[0];
      if (!selected) return;
      clearEvent();
      const generation = fileGeneration;
      try {
        if (selected.size>2000000) throw Error();
        const raw = await selected.text();
        if (!disposed && generation===fileGeneration) showWafEvent(JSON.parse(raw.replace(/^\uFEFF/,'')));
      } catch {
        if (!disposed && generation===fileGeneration) {
          fields.replaceChildren();
          badge(fileBadge,'형식 확인','warn');
          note(fields,'2 MB 이하의 waf_sec_event JSON 한 건을 선택하세요.');
        }
      }
    });
    clearEvent();


    function restorePage() {
      clearEvent();
      setLink(false);
      showNotice(false);
    }
    window.addEventListener('pagehide',restorePage);
    function endProbe() {
      if (!pending) return;
      pending.abort();
      pending = null;
      probeButton.disabled = false;
    }
    function reset() {
      endProbe();
      restorePage();
      clearClicks();
      cutoff = performance.now();
      resources.length = events.length = 0;
      seen.clear();
      total = measured = sum = peak = 0;
      lastProbe = null;
      priceCount = scriptCount = practiceCount = 0;
      baseline = priceValues();
      demoPrice.textContent = previousPrice = '890,000원';
      priceBtn.textContent = '가격 변경 실습';
      practiceObserver?.takeRecords();
      observer?.takeRecords();
      resourceObserver?.takeRecords();
      feedback.textContent = '기록을 지웠습니다. 새 요청부터 표시합니다.';
      renderChanges();
      renderAPI();
      renderTiming();
      updateEnvironment();
    }
    function saveReport() {
      if (!resourceObserver) readExisting();
      updateClicks();
      const snapshot = {
        version,tagId:script.id,savedUTC:new Date().toISOString(),
        scope:'MORU · 이 문서의 브라우저 관측과 실습만 포함. XC 이벤트 및 정책 판정 미포함.',
        browser:environment(),capabilities:capabilities(),navigationMs:navigation(),
        api:{total,averageMs:measured?sum/measured:null,maxMs:measured?peak:null,probe:lastProbe,recent:resources},
        dom:{observedPrices:baseline.length,priceChanges:priceCount,scriptChanges:scriptCount,
          practiceChanges:practiceCount,recent:events},
        practice:{mockClicks30s:clicks.length,mockClicksTotal:clickTotal,repeatEpisodes:repeats,
          notice:!notice.hidden,linkPreview:rewritten,headerLink:!!backup}
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'moru-browser-'+Date.now()+'.json';
      a.click();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
    }
    function dispose() {
      disposed = true;
      restorePage();
      endProbe();
      clearTimeout(clickTimer);
      clearTimeout(loadTimer);
      observer?.disconnect();
      practiceObserver?.disconnect();
      resourceObserver?.disconnect();
      document.removeEventListener('click',siteLogin,true);
      window.removeEventListener('load',afterLoad);
      window.removeEventListener('resize',updateEnvironment);
      window.removeEventListener('pagehide',restorePage);
      host.remove();
    }

    label(save,'현재 문서의 진단 내역을 JSON으로 저장');
    restorePage();
    clearClicks();
    readExisting();
    renderAPI();
    renderChanges();
    renderTiming();
    select(0);
    expand(innerWidth>580 && document.body.classList.contains('home'));
    document.body.append(host);
  }

  start().catch(()=>console.warn('MORU 보안 배너를 표시할 수 없습니다.'));
})();

