/* MORU • XC browser diagnostics v3
 * Selective display for this demo only. The tag is not proof of WAF enforcement.
 * Measurements stay in this document. Only a manual product check initiates a GET,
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

  const version = '3.0';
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
      .fieldlink,.open-tests{flex:none;margin:10px 12px 0;background:#1656b2;color:white;padding:10px 15px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-radius:8px;text-decoration:none}
      .fieldlink:hover{background:#10458e}
      .fieldlink span,.open-tests span{font-weight:500;font-size:12px}
      .open-tests{margin-top:6px;background:#eff5ff;color:#174686}
      .open-tests:hover{background:#dfeaff}
      .suite{color:var(--ink);font:14px/1.54 system-ui,"Malgun Gothic","Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere;text-align:left;
        border:0;padding:0;position:fixed;inset:0;margin:auto;background:#fff;width:min(1130px,96vw);max-width:none;
        height:min(825px,94vh);height:min(825px,94dvh);max-height:none;overflow:hidden;border-radius:16px;
        box-shadow:0 18px 96px #051f4580;letter-spacing:-.2px;font-variant-numeric:tabular-nums}
      .suite:not([open]){display:none}
      .suite[open]{display:flex;flex-direction:column}
      .suite::backdrop{background:rgba(8,22,44,.54)}
      .suite p,.suite h2,.suite h3{margin:0}
      .suite .strip,.suite .tools,.suite .between,.suite .operate,.suite .trail,.suite .track,.suite .trace{display:flex;align-items:center;gap:10px}
      .suite .strip,.suite .between{justify-content:space-between}
      .strip{background:#102844;color:white;padding:13px 22px;flex:none}
      .strip b{font-size:16px;letter-spacing:-.3px}
      .strip .mark{color:#85eed6;font-weight:750;font-size:12px;letter-spacing:1px}
      .strip button{color:#ecf3ff;border:1px solid #547291;padding:7px 12px;font-size:13px}
      .strip button:hover{background:#183b63}
      .strip small{color:#c9dbf0}
      .grid{display:grid;grid-template-columns:205px minmax(0,1fr);flex:1;min-height:0}
      .chapters{background:#f3f6fa;border-right:1px solid var(--line);padding:18px 12px;overflow:auto;overscroll-behavior:contain}
      .chapters button{display:flex;width:100%;gap:9px;align-items:center;color:#314960;text-align:left;padding:14px 9px;margin:2px 0;font-size:13px;font-weight:600}
      .chapters button:hover{background:#e9f0fc}
      .chapters button[aria-current=step]{color:#134eaa;background:#e0ebff;box-shadow:inset 3px 0 #155ac0}
      .chapters button b{font-size:11px;opacity:.8}
      .chapters button i{font-style:normal;margin-left:auto;font-size:12px}
      .chapters button i.ok{color:#007658}
      .chapters button i.check{color:#ab4e04}
      .chapters .key{color:var(--sub);font-size:12px;padding:16px 9px 0;border-top:1px solid var(--line);margin-top:15px}
      .desk{display:flex;flex-direction:column;min-width:0;min-height:0}
      .paper{padding:22px 27px;flex:1;overflow:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin}
      .suite .kicker{font-size:12px;font-weight:700;color:#1c60ae;letter-spacing:.4px}
      .suite h2{font-size:clamp(20px,2.2vw,26px);line-height:1.32;letter-spacing:-.6px;margin:5px 0 8px}
      .suite h3{font-size:15px}
      .lead{color:#3e546c;font-size:14px}
      .guide{display:grid;grid-template-columns:1.18fr 1fr;gap:16px;margin:18px 0}
      .guide>div{padding-left:13px;border-left:3px solid #9ab8e6}
      .guide>div+div{border-color:#67b5aa}
      .guide p{color:#405773;font-size:13px;margin-top:5px}
      .stepbox{padding:14px 16px;background:#f2f6fd;border:1px solid #dce7f8;border-radius:10px}
      .suite .operate{margin-top:10px;flex-wrap:wrap;gap:7px}
      .suite .steptext{font-size:14px;font-weight:650;line-height:1.5}
      .suite .tip{color:var(--sub);font-size:12.5px;margin-top:6px}
      .suite .operate:empty{display:none}
      .suite .operate b{color:#1557b1}
      .suite .action,.suite .primary{padding:10px 14px;font-size:13px}
      .suite .action{border:1px solid #bed1eb;background:white}
      .suite .action:hover{background:#e3eeff}
      .suite .primary:disabled{background:#dce2ef;color:#516176}
      .suite .snapshot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:10px;padding:10px 11px;background:white;border-radius:8px;border:1px solid #d0ddef;font-size:13px}
      .suite .snapshot:empty{display:none}
      .suite .snapshot strong{color:#174e93}
      .suite .snapshot.alert{background:#fff6e7;border-color:#f3d39c;color:#793e00}
      .snapshot .action{margin-left:auto;padding:6px 10px}
      .suite .track{justify-content:space-between;margin:20px 0 9px}
      .suite .stamp{font-size:12px;color:#586b83}
      .suite .status{padding:5px 11px;border-radius:6px;background:#deeafb;color:#1b4f96;font-weight:700;white-space:nowrap;font-size:12px}
      .suite .status.ok{background:#dcf6ed;color:#036248}
      .suite .status.check{background:#fff0d8;color:#964214}
      .suite .tablewrap{overflow-x:auto}
      .suite table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:13px;min-width:515px}
      .suite th,.suite td{padding:8px 10px;text-align:left;border-bottom:1px solid #e1e8f0;vertical-align:middle;overflow-wrap:anywhere}
      .suite th{background:#edf2f8;color:#3c516b;font-size:12px}
      .suite th:first-child{width:21%}
      .suite th:last-child{width:27%}
      .suite td:first-child{font-weight:650}
      .suite td[colspan]{text-align:center;padding:17px 10px;color:var(--sub);font-weight:400}
      .suite .result{padding:11px 0;color:#15529a;font-weight:650;font-size:14px}
      .suite .result.ok{color:#006855}
      .suite .result.check{color:#994200}
      .suite .hints{border-top:1px solid var(--line);padding-top:8px}
      .suite .hints p{font-size:12.5px;margin:4px 0;color:#4c6077}
      .suite .hints b{display:inline-block;min-width:70px;color:#1b3e63}
      .suite .tools{justify-content:space-between;padding:12px 24px;border-top:1px solid #dbe4f1;flex:none;background:white;gap:6px;flex-wrap:wrap}
      .suite .tools .trail{gap:6px;flex-wrap:wrap}
      .suite .tools button{font-size:12.5px;padding:10px 12px}
      .suite .tools .clear{color:#52657b;padding-left:0}
      .suite .error{color:#8e3616;font-size:13px;font-weight:550}
      .suite .trace{justify-content:space-between;width:100%}
      .suite .spark{display:inline-block;height:7px;flex:1;border-radius:8px;background:#e0ecfa;overflow:hidden}
      .suite .spark span{height:100%;display:block;background:#3371c2;border-radius:8px}
      @media(max-width:795px){
        .suite{width:100vw;height:100dvh;border-radius:0}
        .grid{display:flex;flex-direction:column}
        .chapters{display:flex;flex:none;gap:5px;padding:6px 10px;border:0;border-bottom:1px solid var(--line)}
        .chapters button{width:auto;white-space:nowrap;padding:10px;flex:none;gap:5px}
        .chapters .key,.strip small{display:none}
        .desk{flex:1}
        .paper{padding:17px}
        .strip{padding:10px 14px}
        .suite .tools{padding:8px 12px max(8px,env(safe-area-inset-bottom))}
        .suite .tools button{font-size:12px;padding:9px}
      }
      @media(max-width:575px){
        .guide{grid-template-columns:1fr;gap:10px;margin:15px 0}
        .guide p{margin-top:2px}
        .suite .tools .clear{padding:6px}
        .suite .tools .trail{gap:4px}
        .suite .tools{gap:3px}
        .suite .tools button{font-size:11.5px;padding:8px 7px}
        .strip b{font-size:14px}
        .strip .mark{font-size:11px}
        .suite .stamp{font-size:11px}
        .stepbox{padding:12px}
      }
      @media print{.suite,.open-tests,.fieldlink{display:none}}

      .suite .modes{display:flex;margin:12px 0;gap:4px;padding:3px;border-radius:9px;background:#ebf1f8;width:fit-content}
      .suite .modes button{color:#425975;font-size:13px;padding:8px 12px}
      .suite .modes button[aria-pressed=true]{color:#144fa6;background:white;box-shadow:0 1px 4px #18335520}
      .suite .operate select{font:inherit;padding:7px 9px;border:1px solid #acc3de;border-radius:8px;background:white;color:#173a60}
      .suite .operate select:focus-visible{outline:3px solid #4697f2}
      .suite .snapshot a{color:#14509b;text-decoration:underline}
      .suite .status.compared{color:#124f91;background:#e1edfc}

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
    let suite;
    const fieldLink = add(panel,'a','XC 검증실','fieldlink');
    fieldLink.href=new URL('/lab/#bot',location.origin).href;
    fieldLink.target='_blank';
    fieldLink.rel='noopener noreferrer';
    add(fieldLink,'span','정책과 로그 대조 5개  →');
    const launch = button(panel,'항목별 비교 시험',()=>{
      if(!suite)suite=createSuite();
      suite.open();
    },'open-tests');
    add(launch,'span','브라우저 실습 8개  →');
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
      nav.hidden = launch.hidden = content.hidden = footer.hidden = !isOpen;
      fieldLink.hidden = !isOpen || /^\/lab\/(?:index\.html)?$/.test(location.pathname);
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
    function resourceStatus(entry) {
      return entry.status?'HTTP '+entry.status:'상태 미제공';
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
        badge(add(value,'span'),resourceStatus(r),r.status>=400?'warn':'');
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
    function getProduct(signal) {
      return fetch(local('/api/products/105.json'), {
        method:'GET',mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error',
        referrerPolicy:'no-referrer',signal,headers:{Accept:'application/json'}
      });
    }
    async function requestProduct() {
      if (pending || disposed || probeButton.disabled) return;
      const ctrl = pending = new AbortController();
      const timer = setTimeout(()=>ctrl.abort(),12000);
      probeButton.disabled = true;
      feedback.textContent = 'GET · 상품 105 조회 중…';
      const start = performance.now();
      try {
        const res = await getProduct(ctrl.signal);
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
    let wafSummary=null;
    const wafSave=button(fileActions,'봇 이벤트 PNG 저장',async()=>{
      if(!wafSummary)return;
      if(!suite)suite=createSuite();
      const created=new Date().toISOString();
      const generation=fileGeneration;
      wafSave.disabled=true;
      try {
        const png=await suite.wafImage({...wafSummary,created});
        if(generation===fileGeneration && !disposed && !png)note(fields,'PNG 변환이 제한되어 SVG로 저장했습니다.');
      } finally {wafSave.disabled=false;}
    });
    const fields = add(waf,'div');
    fields.setAttribute('aria-live','polite');
    rule(waf);
    note(waf,'action은 실제 조치, calculated_action은 권고입니다. 봇 정보만으로 어떤 규칙이 차단을 결정했는지 확정할 수 없습니다.');
    note(waf,'2 MB 이하 · 현재 화면에서만 읽으며 업로드하거나 진단 JSON에 넣지 않습니다. Bot Defense 대시보드와 연동하지 않습니다.');
    let fileGeneration = 0;
    function clearEvent() {
      fileGeneration++;
      wafSave.hidden=true;
      wafSummary=null;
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
      const src = e.risk_score_info?.source ?? e['risk_score_info.source'];
      const signature = typeof src==='string' && /^bot signature(?:\s*:|$)/i.test(src);
      const code = safe(e.req_id,/^(?:[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}|\d{6,28})$/i);
      wafNote.hidden = true;
      badge(fileBadge,authority?'호스트 일치':'호스트 미제공',authority?'good':'warn');
      line(fields,'이벤트','waf_sec_event');
      const name=safe(e.bot_info?.name ?? e['bot_info.name'],labelPattern);
      const kind=safe(e.bot_info?.type ?? e['bot_info.type'],labelPattern);
      const category=safe(e.bot_info?.classification ?? e['bot_info.classification'],labelPattern);
      const action=decision(e.action),recommended=decision(e.calculated_action);
      const tail=code==='미확인'?code:'…'+code.slice(-Math.min(6,Math.floor(code.length/2)));
      const reason=signature?'Bot Signature 명시':'봇 시그니처 미확인';
      const values=[
        ['봇 이름','bot_info.name',name,'탐지된 이름'],
        ['유형','bot_info.type',kind,'봇의 용도'],
        ['분류','bot_info.classification',category,'WAF가 기록한 분류'],
        ['실제 조치','action',action,'실제 처리 결과'],
        ['권고 조치','calculated_action',recommended,'WAF의 권고']
      ];
      for(const [label,,value] of values)line(fields,label,value);
      line(fields,'점수 근거',reason);
      line(fields,'요청 ID 끝자리',tail);
      const eligible=authority && code!=='미확인' && action!=='미확인' &&
        [name,kind,category].some(v=>v!=='미확인' && !/^unknown$/i.test(v));
      if(!eligible) {
        note(fields,'이미지 저장에는 같은 호스트와 요청 ID, 실제 조치, 봇 정보가 있는 WAF 이벤트가 필요합니다.');
        return;
      }
      const eventTime=e['@timestamp']??e.timestamp??e.time;
      const eventMs=typeof eventTime==='string' &&
        /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/.test(eventTime)?Date.parse(eventTime):NaN;
      const logged=Number.isFinite(eventMs)?
        new Date(eventMs+32400000).toISOString().slice(0,19).replace('T',' ')+' KST':'원본에서 확인';
      // Only these displayed fields can enter the optional image. No raw object or URL.
      const short=x=>x.length>25?x.slice(0,24)+'…':x;
      wafSummary={
        number:'01',id:'waf',subject:'WAF 봇 이벤트',title:'WAF는 이 요청을 어떻게 분류하고 처리했나?',
        tone:'compared',status:'이벤트 1건',result:'봇 분류 '+short(category)+'   ·   실제 조치 '+action+'   ·   권고 조치 '+recommended,
        condition:'waf_sec_event  ·  현재 호스트 일치  ·  요청 ID '+tail+'  ·  이벤트 시각 '+logged,
        cols:['확인 항목','이벤트 필드','관측값','읽는 방법'],rows:values.map(row=>row.map(short)),
        criterion:'처리 결과는 action으로 확인합니다. 권고와 실제 조치가 달라도 원문 그대로 기록합니다.',
        context:'위험 점수 근거  ·  '+reason+'   /   전체 요청 ID와 적용 정책은 XC 원문에서 대조하세요.',
        boundary:'가져온 WAF 이벤트 한 건입니다. 별도 Bot Defense 서비스의 작동이나 단독 차단 원인은 판정하지 않습니다.'
      };
      wafSave.hidden=false;
      note(fields,'그림에는 표에 나온 봇 속성, 조치, 이벤트 시각과 ID 끝자리만 사용합니다. 저장 전 값을 확인하세요.');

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
      suite?.dispose();
      suite=null;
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
      suite?.dispose();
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

    // One experiment at a time. No ambient collection, no session identifiers.
    // All user-facing evidence is created from measured values in this document.
    function createSuite() {
      const cases = [
        {
          id:'bot', label:'봇 신호', title:'직접 클릭과 코드 클릭은 어떻게 구분될까?',
          goal:'WebDriver는 브라우저 제어 상태를, isTrusted는 개별 이벤트가 생성된 방식을 보여 줍니다. 두 값이 함께 바뀌는지 확인합니다.',
          how:'A에서 실제 버튼을 누릅니다. B는 같은 문서의 임시 버튼에 click()을 한 번 호출합니다. 두 동작 모두 요청을 보내지 않습니다.',
          check:'직접 누른 A가 true, 코드로 생성한 B가 false인지 비교합니다. WebDriver 값도 함께 남깁니다.',
          proof:'A·B의 isTrusted와 WebDriver를 캡처합니다. 실제 WAF 봇 분류는 배너의 WAF 탭에서 기존 이벤트와 대조하세요.',
          undo:'현재 기록 지우기로 이벤트 표본을 제거합니다.',
          limit:'이벤트 생성 방식만 관찰합니다. 사람·악성 봇 판정이나 Bot Defense 검증은 별도입니다.',
          cols:['클릭 출처','isTrusted','WebDriver','관측 시각 (KST)']},
        {
          id:'ato', label:'ATO 반복 관찰', title:'세 번째 동작에서만 경고가 시작될까?',
          goal:'반복 동작을 관찰할 때 경고가 너무 일찍 뜨거나 오래 남는지 확인합니다. 인증 정보 없이 브라우저 메모리에서만 집계합니다.',
          how:'30초 안에 모의 시도 버튼을 직접 3회 누릅니다. 마지막 시도 뒤 30초가 지나면 창에 남은 횟수를 다시 계산합니다.',
          check:'1·2회는 경고 없음, 3회는 반복 경고, 마지막 클릭 30초 뒤에는 0회와 경고 해제를 확인합니다.',
          proof:'1·2·3회 및 해제 행의 경과 시간과 횟수, 경고 상태를 한 화면에 보관합니다.',
          undo:'세 번째 클릭 후 탭을 열어 두세요. 다시 실행하려면 현재 기록을 지웁니다.',
          limit:'30초 3회는 모루 실습 기준입니다. 서버 로그인, CAPTCHA, 계정 탈취 차단은 시험하지 않습니다.',
          cols:['단계','첫 클릭 후','최근 30초','경고 상태']},
        {
          id:'env', label:'브라우저 특성', title:'환경이 바뀌면 어떤 특성이 달라질까?',
          goal:'창 크기처럼 바뀌기 쉬운 값과 브라우저·운영체제처럼 상대적으로 안정적인 값을 분리합니다.',
          how:'A를 기록하고 창 너비를 100px 이상 바꿔 B를 기록합니다. 다른 브라우저에서 저장한 03번 JSON도 B로 비교할 수 있습니다.',
          check:'같은 탭에서는 창 크기만 달라지는지 확인합니다. B 파일을 읽으면 항목별 차이만 기록합니다.',
          proof:'브라우저·OS·언어·전체 화면·창 크기의 A와 B, 수집 방법을 캡처합니다.',
          undo:'창 크기를 원래대로 되돌립니다. 원본 브라우저 설정은 변경하지 않습니다.',
          limit:'환경 정보만으로 동일 사용자나 다른 기기라고 단정할 수 없습니다. 영구 식별자는 생성하지 않습니다.',
          cols:['환경 특성','기준 A','비교 B','항목별 차이']},
        {
          id:'dom', label:'웹 변경 감지', title:'가격 변경과 스크립트 추가가 따로 기록될까?',
          goal:'홈의 첫 번째 상품 표시 가격과 스크립트 목록을 관찰합니다. 원본 파일이나 주문 데이터에는 손대지 않습니다.',
          how:'원래 가격을 기록하고 표시 가격을 1원으로 바꿉니다. 비실행 JSON 태그 1개를 추가한 뒤 두 변경을 복구합니다.',
          check:'가격과 태그의 관찰 횟수가 각각 증가하고 원래 가격, 태그 제거, 무관한 두 번째 가격 유지가 확인돼야 합니다.',
          proof:'단계별 실제 금액과 관찰 횟수를 비교합니다. 필요하면 배너의 변경 감지 탭에서 타임라인도 확인하세요.',
          undo:'직접 원복을 누릅니다. 다른 항목으로 이동하거나 시험실을 닫아도 이 실습이 바꾼 값만 복구합니다.',
          limit:'페이지 로드 이후의 DOM 변화입니다. 서버 파일 위변조나 변경 주체를 판정하지 않습니다.',
          cols:['단계','첫 상품 표시가','가격 감지 누적','태그 감지 누적']},
        {
          id:'notice', label:'보안 공지', title:'공지 확인 후 같은 안내가 다시 뜰까?',
          goal:'한 문서 안에서 최초 노출, 사용자 확인, 중복 노출 억제가 순서대로 동작하는지 확인합니다.',
          how:'공지 전 상태를 기록하고 모의 공지를 표시합니다. 공지 안에서 확인한 뒤 동일 공지를 다시 표시해 봅니다.',
          check:'처음에는 숨김, 표시 후 1회 노출, 확인 후 숨김, 같은 공지를 다시 요청해도 누적 노출은 1회여야 합니다.',
          proof:'표시 횟수와 확인까지 걸린 시간, 다시 표시한 결과를 함께 남깁니다.',
          undo:'기록을 지우면 공지 확인 정보도 지워집니다. 다른 사용자나 탭에는 영향이 없습니다.',
          limit:'로컬 공지 상태만 확인합니다. 전체 사용자에게 공지를 발송하거나 수신을 보장하지 않습니다.',
          cols:['동작','공지 영역','누적 노출','확인 소요']},
        {
          id:'perf', label:'페이지·API 성능', title:'네트워크 조건에 따라 상품 조회 시간은 얼마나 달라질까?',
          goal:'현재 문서의 로딩 시간과 단일 상품 GET의 완료 시간을 분리합니다. 같은 JSON을 A·B 각 3회, 원복 후 1회 수동으로 조회합니다.',
          how:'Network에서 원래 설정을 기록합니다. A는 No throttling, B는 Fast 4G 등 제한 조건을 선택합니다. 각 버튼은 GET 한 건만 보냅니다.',
          check:'HTTP 200, JSON 형식, 상품 105가 확인된 표본만 중앙값에 반영합니다. B−A 차이와 복귀 후 응답을 기록합니다.',
          proof:'Network의 프로필과 105.json 요청을 캡처하세요. XC Requests에서 시각·경로·응답 코드를 대조합니다.',
          undo:'B가 끝나면 Network를 A와 같은 조건으로 돌리고 R을 한 번 누릅니다. 마지막에 처음 사용하던 설정으로 복구합니다.',
          limit:'프로필은 사용자가 조절합니다. 브라우저에서 잰 3회 표본으로 WAF 처리 시간이나 SLA를 판정할 수 없습니다.',
          cols:['단계','관측치 (ms)','중앙값','유효 / 시도']},
        {
          id:'link', label:'URL 변경', title:'상단 링크만 바꾸고 하단 링크는 유지할 수 있을까?',
          goal:'같은 목적지를 가진 두 링크에서 상단 한 곳만 전환합니다. 변경하지 않은 하단 링크를 비교 대상으로 사용합니다.',
          how:'홈에서 A를 기록하고 상단의 XC 검증실 링크만 API Discovery로 전환합니다. 두 경로를 비교하고 원복합니다.',
          check:'상단 /lab/ → /discovery/ → /lab/ 순서와 하단 /lab/ 유지가 모두 확인돼야 합니다.',
          proof:'저장된 href 경로를 비교합니다. 이동을 직접 확인하려면 전환 후 대상 열기로 새 탭을 사용하세요.',
          undo:'링크 원복을 누릅니다. 시험 종료 시 원래 href 값을 복구합니다.',
          limit:'브라우저에서 링크 대상을 바꿉니다. 서버 라우팅, HTTP 301·302, XC 정책은 변경하지 않습니다.',
          cols:['단계','상단 링크','하단 대조군','범위 확인']},
        {
          id:'compat', label:'브라우저 호환성', title:'일부 기능이 없어도 나머지 지표를 읽을 수 있을까?',
          goal:'사용 가능한 기능을 개별 검사합니다. HTTP 상태를 제공하지 않는 경우의 표시를 확인하거나 실제 다른 브라우저 기록과 비교합니다.',
          how:'A에서 기능을 확인합니다. B에서 상태 필드가 없는 샘플을 시험하거나, 다른 브라우저의 08번 A 기록 JSON을 가져옵니다.',
          check:'제한 실습에서 상태만 미제공으로 바뀌고 나머지 항목은 유지돼야 합니다. 파일 비교 시 차이만 기록합니다.',
          proof:'비교 방식, 브라우저 이름과 지원·미지원 항목을 함께 캡처합니다. 실제 브라우저 비교에는 각각의 A 기록을 씁니다.',
          undo:'제한 실습은 별도 샘플로 끝납니다. 현재 기록 지우기로 표본을 삭제합니다.',
          limit:'제한 실습은 호환성 대체 표시를 검증합니다. 구형 브라우저에서 직접 실행한 결과와 구분하세요.',
          cols:['지원 항목','기준 A','비교 B','변화']}
      ];
      const num = i=>String(i+1).padStart(2,'0');
      const fresh = ()=>({rows:[],history:[],step:0,status:'미실행',tone:'',message:'순서대로 실행하면 실측값이 여기에 기록됩니다.',finish:false});
      const state = cases.map(fresh);
      const pageCase={
        id:'page', label:'페이지 로드', title:'홈을 두 번 불러왔을 때 어느 시점부터 차이가 날까?',
        goal:'홈을 여는 두 조건에서 첫 바이트, HTML 수신, 첫 콘텐츠 표시와 문서 준비 시간을 비교합니다. 시간은 브라우저가 보고한 값을 사용합니다.',
        how:'홈 A를 기록하고 새 탭에서 같은 홈을 다른 조건으로 다시 로드합니다. 새 탭의 06 페이지 로드 기록을 JSON으로 저장해 A에서 불러옵니다.',
        check:'같은 홈의 다른 탐색 기록 두 개를 대조합니다. B−A가 양수면 B가 더 오래 걸렸습니다. 미제공 지표는 제외합니다.',
        proof:'각 탭에서 Network의 문서 요청과 속도 조건을 캡처하세요. 프로필 이름은 사용자가 기록한 값입니다.',
        undo:'두 탭의 Network 설정을 원래대로 돌린 뒤 비교 기록을 저장하고 두 번째 탭을 닫습니다.',
        limit:'HTML 수신은 구간 시간입니다. 나머지는 탐색 시작 기준이며 합산하지 않습니다. 두 표본으로 원인을 단정할 수 없습니다.',
        cols:['문서 지표','기준 A','비교 B','B−A']
      };
      let pageState=fresh(), pageMode=false;
      const inPage=()=>index===5 && pageMode;
      const current=()=>inPage()?pageState:state[index];
      const chapter=()=>inPage()?pageCase:cases[index];
      const metrics=[['ttfb','첫 바이트'],['html','HTML 수신'],['fcp','첫 콘텐츠 표시'],['dom','DOM 준비'],['load','로드 완료']];
      const profiles=['조건 미기록','No throttling','Fast 4G','Slow 4G','3G','기타 제한'];
      function profilePicker(s,isPage) {
        const selector=add(operate,'select');
        label(selector,'Network에 직접 적용한 조건을 기록하세요');
        for(const name of profiles) {
          if(!isPage && name==='No throttling')continue;
          const option=add(selector,'option',name);
          option.value=name;
          if(s.profile===name)option.selected=true;
        }
        selector.addEventListener('change',()=>{s.profile=selector.value;});
      }
      function pageControls(s) {
        const home=location.pathname===prefix+'/' && !location.search;
        if(!home){prompt.textContent='주소에 검색 조건이 없는 모루 홈에서 시작하세요.';return;}
        if(!s.a) {
          prompt.textContent='이 홈을 읽을 때 Network에서 적용했던 조건을 기록하세요. 목록 선택으로 속도가 바뀌지는 않습니다.';
          profilePicker(s,true);
          act('이 문서 기록',()=>{
            const nav=navigation();
            if(!nav || !Number.isFinite(nav.load) || !Number.isFinite(nav.ttfb) || !Number.isFinite(performance.timeOrigin)){
              error.textContent='로드가 끝난 뒤 다시 시도하세요. 문서 탐색 시간이 필요합니다.';return;
            }
            s.a={home:prefix+'/',navigationStart:performance.timeOrigin,profile:s.profile||profiles[0],
              browser:device.browser,values:metrics.map(([key])=>nav[key]??null)};
            s.context='A · '+device.browser+'  /  '+s.a.profile+'  ·  수동 기록';
            mark(s,'A',s.a);
            s.rows=metrics.map(([,name],i)=>[name,ms(s.a.values[i]),'—','—']);
            s.message='새 탭에서 기록했다면 아래 항목 JSON을 저장한 뒤 원래 탭에서 불러오세요.';
            render();
          });
          return;
        }
        prompt.textContent='원래 탭에서는 다른 탭의 06 페이지 로드 JSON을 선택합니다. 새 탭에서는 항목 JSON을 저장하세요.';
        chooseFile('B  다른 문서 JSON',s,report=>{
          const b=report.baseline;
          if(report.id!=='page'||!b || b.home!==s.a.home || !Number.isFinite(b.navigationStart) ||
            b.navigationStart<=0 || !validClient('env',b.browser,0) || !profiles.includes(b.profile) ||
            !Array.isArray(b.values)||b.values.length!==metrics.length ||
            !b.values.every(v=>v===null || (Number.isFinite(v)&&v>=0&&v<=86400000)) ||
            !Number.isFinite(b.values[0])||!(b.values[4]>0))throw Error();
          if(b.navigationStart===s.a.navigationStart){
            error.textContent='같은 탐색 기록입니다. 다른 탭에서 홈을 다시 로드한 뒤 그 탭의 항목 JSON을 선택하세요.';return;
          }
          const a=s.a;
          const delta=(x,y)=>!Number.isFinite(x)||!Number.isFinite(y)?'—':(y>x?'+':y<x?'−':'')+ms(Math.abs(y-x));
          // Explicitly select the allowed fields. Never echo unknown file content.
          mark(s,'파일 B',{profile:b.profile,browser:b.browser,navigationStart:b.navigationStart,values:b.values});
          s.rows=metrics.map(([,name],i)=>[name,ms(a.values[i]),ms(b.values[i]),delta(a.values[i],b.values[i])]);
          s.context='A · '+a.browser+' / '+a.profile+'    B · '+b.browser+' / '+b.profile+'    (수동 기록)';
          done(s,true,'첫 바이트 차이 '+s.rows[0][3]+'  ·  첫 콘텐츠 차이 '+s.rows[2][3]+'  ·  로드 완료 차이 '+s.rows[4][3]+'입니다.','비교 기록');
          render();
        });
      }
      function chooseFile(name,s,accept) {
        const upload=add(operate,'input');
        upload.type='file';upload.accept='.json,application/json';upload.hidden=true;
        act(name,()=>upload.click(),true);
        upload.addEventListener('change',async()=>{
          const f=upload.files?.[0];upload.value='';
          if(!f)return;
          const token=++generation;
          try {
            if(f.size>64000)throw Error();
            const report=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
            if(token!==generation || s.finish)return;
            if(report?.format!=='moru-comparison/1')throw Error();
            accept(report);
          } catch {
            if(token===generation)error.textContent='같은 항목에서 저장한 기준 A가 있는 모루 항목 JSON을 선택하세요.';
          }
        });
      }


      const modal = add(root,'dialog',null,'suite');
      modal.setAttribute('aria-label','MORU 항목별 비교 시험');
      const topBar = add(modal,'div',null,'strip');
      const brand = add(topBar,'div',null,'trail');
      add(brand,'span','MORU  /  XC','mark');
      add(brand,'b','항목별 비교 시험');
      const topTools = add(topBar,'div',null,'trail');
      add(topTools,'small','현재 문서에만 보관 · 이동 전 저장');
      button(topTools,'배너로 돌아가기',()=>hide(),'');
      const grid = add(modal,'div',null,'grid');
      const chapters = add(grid,'div',null,'chapters');
      const desk = add(grid,'div',null,'desk');
      const paper = add(desk,'div',null,'paper');
      const line1 = add(paper,'div',null,'between');
      const kicker = add(line1,'div',null,'kicker');
      const verdict = add(line1,'span',null,'status');
      const modes=add(paper,'div',null,'modes');
      function chooseMode(value) {
        if(value===pageMode || !leave())return;
        pageMode=value;
        render(true);
      }
      const apiMode=button(modes,'상품 API  ·  3 + 3 + 1',()=>chooseMode(false),'');
      const loadMode=button(modes,'페이지 로드  ·  탭 2개',()=>chooseMode(true),'');
      const title = add(paper,'h2');
      const goal = add(paper,'p',null,'lead');
      const guide = add(paper,'div',null,'guide');
      function explain(t) {
        const v = add(guide,'div');
        add(v,'h3',t);
        return add(v,'p');
      }
      const how = explain('시험 조건');
      const criterion = explain('판정 기준');
      const box = add(paper,'div',null,'stepbox');
      const prompt = add(box,'p',null,'steptext');
      const operate = add(box,'div',null,'operate');
      const preview = add(box,'div',null,'snapshot');
      const error = add(box,'p',null,'error');
      error.setAttribute('role','status');
      const track = add(paper,'div',null,'track');
      add(track,'h3','관측 기록');
      const updated = add(track,'span',null,'stamp');
      const table = add(add(paper,'div',null,'tablewrap'),'table');
      const headRow = add(add(table,'thead'),'tr');
      const rows = add(table,'tbody');
      const outcome = add(paper,'div',null,'result');
      outcome.setAttribute('role','status');
      const hints = add(paper,'div',null,'hints');
      const tools = add(desk,'div',null,'tools');
      const clear = button(tools,'현재 기록 지우기',()=>restart(),'clear');
      const out = add(tools,'div',null,'trail');
      const json = button(out,'항목 JSON',()=>exportJSON());
      const picture = button(out,'16:9 PNG 저장',()=>exportImage(),'primary');
      const next = button(out,'다음 →',()=>switchCase((index+1)%cases.length),'action');
      let index=0, active=false, task=null, tick, generation=0;
      const buttons = cases.map((c,i)=>{
        const b=button(chapters,null,()=>switchCase(i),'');
        add(b,'b',num(i));
        add(b,'span',c.label);
        add(b,'i','');
        return b;
      });
      add(chapters,'p','✓  기준 확인     !  확인 필요\n●  관찰 중     ↔  비교 기록\n\n이 시험실은 XC 설정을 변경하지 않습니다.','key').style.whiteSpace='pre-line';
      function render(top=false) {
        const c=chapter(),s=current();
        if(top) paper.scrollTop=0;
        buttons.forEach((b,i)=>{
          const icon=b.querySelector('i'), item=i===5&&pageMode?pageState:state[i];
          b.setAttribute('aria-current',i===index?'step':'false');
          icon.className=item.tone;
          icon.textContent=item.tone==='ok'?'✓':item.tone==='check'?'!':item.tone==='compared'?'↔':item.history.length?'●':'';
        });
        modes.hidden=index!==5;
        apiMode.setAttribute('aria-pressed',String(!pageMode));
        loadMode.setAttribute('aria-pressed',String(pageMode));
        kicker.textContent=num(index)+'  /  08     '+c.label;
        title.textContent=c.title;
        goal.textContent=c.goal;
        how.textContent=c.how;
        criterion.textContent=c.check;
        verdict.className='status '+s.tone;
        verdict.textContent=s.status;
        updated.textContent=s.history.length?'마지막 기록 '+s.history.at(-1).kst+' KST':'실행 전';
        outcome.className='result '+s.tone;
        outcome.textContent=s.message;
        headRow.replaceChildren();
        c.cols.forEach(n=>add(headRow,'th',n).scope='col');
        rows.replaceChildren();
        if(!s.rows.length) add(add(rows,'tr'),'td','아직 기록된 값이 없습니다.').setAttribute('colspan','4');
        for(const data of s.rows) {
          const tr=add(rows,'tr');
          data.forEach(value=>add(tr,'td',value));
        }
        hints.replaceChildren();
        for(const [label,text] of [['증적',c.proof],['원복',c.undo],['해석 범위',c.limit]]) {
          const r=add(hints,'p');add(r,'b',label);add(r,'span',text);
        }
        json.disabled=picture.disabled=!s.history.length || !!task;
        next.textContent=index===7?'처음으로':'다음 →';
        operate.replaceChildren();
        preview.replaceChildren();preview.className='snapshot';
        error.textContent='';
        prompt.textContent=s.finish?'기록을 저장하거나 새 시험을 시작하세요.':'';
        if (task) prompt.textContent='표본 한 건을 확인하고 있습니다…';
        else if (!s.finish) controlsFor(s,c.id);
        showPreview(s,c.id);
      }
      const act=(name,fn,secondary=false)=>button(operate,name,fn,secondary?'action':'primary');
      function mark(s,step,data={}) {
        const at=Date.now();
        s.history.push({step,utc:new Date(at).toISOString(),kst:clock(at),...data});
        if(s.history.length>40)s.history.shift();
        s.step++;
        s.status='관찰 중';
        s.tone='';
        s.message='아직 시험이 끝나지 않았습니다.';
      }
      function done(s,ok,message,success='기준 일치',fail='확인 필요') {
        s.finish=true;
        s.status=ok?success:fail;
        s.message=message;
        s.tone=ok?(success==='비교 기록'?'compared':'ok'):'check';
      }
      function switchCase(i) {
        if(i===index)return;
        if(!leave())return;
        index=i;
        render(true);
      }
      function leave() {
        generation++;
        if(task) {
          task.abort();task=null;
          const running=state[index];
          running.message='항목 이동으로 진행 중인 요청을 중단했습니다. 표본은 추가되지 않았습니다.';
        }
        const s=current();
        if(s.restore && !s.restore(true)) {
          render();
          error.textContent='기존 값과 달라 자동 복구하지 않았습니다. 직접 확인 후 필요하면 페이지를 새로고침하세요.';
          return false;
        }
        return true;
      }
      function restart() {
        if(!leave())return;
        if(index===1)clearTimeout(tick);
        if(inPage())pageState=fresh();else state[index]=fresh();
        render(true);
      }
      function hide() {
        if(!active)return;
        if(!leave())return;
        active=false;
        if(modal.close && modal.open)modal.close();
        else modal.removeAttribute('open');
        panel.hidden=false;
        launch.focus();
      }
      function open() {
        if(active)return;
        active=true; panel.hidden=true;
        render(true);
        if(modal.showModal)modal.showModal();
        else modal.setAttribute('open','');
      }
      modal.addEventListener('cancel',e=>{e.preventDefault();hide();});
      function cleanup() {
        const s=current();
        if(s.restore)s.restore(true);
        if(task)task.abort();
        task=null;generation++;
      }
      function disposeSuite() {
        cleanup();
        clearTimeout(tick);
        window.removeEventListener('pagehide',cleanup);
        modal.remove();
        active=false;
      }
      window.addEventListener('pagehide',cleanup);


      function controlsFor(s,id) {
        if(id==='bot') {
          prompt.textContent=s.step?'B · 버튼이 내부에서 생성한 클릭 한 건을 관찰합니다.':'A · 아래 버튼을 마우스 또는 키보드로 직접 누르세요.';
          if(!s.step) act('A  직접 클릭 기록',e=>captureClick(s,e,false));
          else act('B  코드 클릭 비교',()=>{
            const probe=document.createElement('button');
            probe.type='button';
            probe.addEventListener('click',e=>captureClick(s,e,true),{once:true});
            probe.click();
          });
        } else if(id==='ato') {
          prompt.textContent=s.until?'마지막 입력부터 30초 뒤에 자동으로 한 번 더 확인합니다.':'30초 안에 3회 누르세요. 네트워크 요청은 발생하지 않습니다.';
          if(!s.until)act('모의 시도 1회',()=>attempt(s));
          else act('남은 시간 확인',()=>checkExpiry(s));
        } else if(id==='env'||id==='compat') {
          if(!s.a) {
            prompt.textContent='A · 이 브라우저의 현재 값을 기록하세요.';
            act('A  기준 기록',()=>sampleClient(s,id,'A'));
          } else {
            prompt.textContent=id==='env'?'B · 창 크기를 바꿨으면 다시 기록하세요.':'B · 상태 필드를 뺀 표본으로 표시를 확인하거나 실제 다른 브라우저 파일을 선택하세요.';
            act(id==='env'?'B  지금 값 비교':'B  미제공 실습',()=>sampleClient(s,id,'B'));
            chooseFile('B  다른 환경 JSON',s,report=>{
              const fields=report.baseline,other=report.browser;
              if(report.id!==id || !Array.isArray(fields) || fields.length!==5 ||
                !fields.every((v,i)=>validClient(id,v,i)) || !validClient('env',other,0) ||
                (id==='env'&&fields[0]!==other))throw Error();
              sampleClient(s,id,'파일 B',fields,other);
            });
          }
        } else if(id==='page') {
          pageControls(s);
        } else if(id==='dom') {
          const first=document.querySelector('#buy .value');
          if(!observer||!first || document.querySelectorAll('#buy .value').length<2) {
            prompt.textContent='홈에서 가격 2곳과 MutationObserver를 사용할 수 있어야 합니다. 홈에서 시험실을 열어 주세요.';
          } else {
            prompt.textContent=['A · 홈에 표시된 두 가격을 그대로 기록합니다.','B · 첫 상품의 이 탭 표시 가격만 잠시 1원으로 바꿉니다.',
              'C · 주소가 없고 실행되지 않는 JSON 데이터 태그를 한 개 추가합니다.','R · 원래 가격을 복구하고 연습 태그를 제거합니다.'][s.step];
            act(['A  원래 가격 기록','B  첫 표시가 1원','C  JSON 태그 추가','R  가격·태그 원복'][s.step],()=>domStep(s));
          }
        } else if(id==='notice') {
          prompt.textContent=['A · 공지가 없는 상태를 기록합니다.','B · 이 시험실에만 공지를 표시합니다.',
            '공지 내용을 읽고 공지 안에서 확인을 눌러 주세요.','C · 같은 공지를 다시 요청해 노출 횟수를 확인합니다.'][s.step];
          if(s.step!==2)act(['A  표시 전 기록','B  모의 공지 표시','','C  재표시 요청'][s.step],()=>noticeStep(s));
        } else if(id==='perf') {
          const phase=s.phase||'A',n=s.runs?.[phase].length||0;
          prompt.textContent=phase==='A'?'A · Network를 No throttling으로 설정한 뒤 한 건씩 조회하세요.':
            phase==='B'?'B · Network에서 설정한 값을 아래에도 기록하세요. 이 선택은 속도를 바꾸지 않습니다.':
            'R · Network를 No throttling으로 복구한 뒤 마지막 1건을 확인하세요.';
          if(phase==='B' && n===0)profilePicker(s,false);
          act(phase+'  상품 조회  '+(n+1)+' / '+(phase==='R'?1:3),()=>measure(s,phase));
          add(operate,'span','GET '+prefix+'/api/products/105.json','mini');
        } else if(id==='link') {
          if(!homeLink || !document.querySelector('footer .lab-link')) {
            prompt.textContent='상단과 하단에 XC 검증실 링크가 있는 모루 홈에서 시작하세요.';
            return;
          }
          prompt.textContent=['A · 두 링크가 /lab/을 가리키는지 확인합니다.','B · 상단만 /discovery/로 변경합니다.',
            'R · 두 경로를 비교하고 상단 링크를 원래대로 되돌리세요.'][s.step];
          act(['A  두 링크 기록','B  상단만 전환','R  링크 원복'][s.step],()=>linkStep(s));
        }
      }
      function showPreview(s,id) {
        if(id==='ato'&&s.times?.length) {
          add(preview,'strong',s.finish?'관찰 종료':s.until?'반복 경고':'시도 '+s.times.length+' / 3');
          if(s.until && !s.finish) add(preview,'span','해제 확인까지 약 '+Math.max(0,Math.ceil((s.until-performance.now())/1000))+'초');
        }
        if(id==='dom'&&s.rows.length) {
          add(preview,'strong','홈 · 첫 상품 '+s.rows.at(-1)[1]);
          add(preview,'span','두 번째 상품 '+priceValues()[1]?.slice(0,14));
          if(!s.finish && s.step>1)preview.classList.add('alert');
        }
        if(id==='notice'&&s.visible) {
          preview.classList.add('alert');
          preview.setAttribute('role','status');
          add(preview,'strong','[실습] MORU 점검 안내');
          add(preview,'span','데모 화면입니다. 실제 서비스 중단은 없습니다.');
          button(preview,'공지 확인',()=>noticeStep(s));
        } else { preview.removeAttribute('role'); }
        if(id==='link' && s.step===2 && !s.finish && homeLink?.getAttribute('href')===alternate) {
          add(preview,'strong','상단 링크 대상');
          const a=add(preview,'a','API Discovery 열기 ↗');
          a.target='_blank';a.href=alternate;a.rel='noopener noreferrer';
        }
        if(id==='page' && s.context)add(preview,'span',s.context);
        if(id==='perf') {
          const t=s.navigation || navigation() || {};
          add(preview,'span','문서 첫 바이트 '+ms(t.ttfb)+'  ·  DOM '+ms(t.dom)+'  ·  로드 '+ms(t.load));
          if(s.profile)add(preview,'span','B 수동 기록 · '+s.profile);
          if(s.runs) {
            const med=['A','B','R'].map(k=>median(s.runs[k]));
            const max=Math.max(1,...med.filter(Number.isFinite));
            med.forEach((m,i)=>{
              if(m==null)return;
              const row=add(preview,'div',null,'trace');
              add(row,'b',['A','B','R'][i]);
              const bar=add(add(row,'span',null,'spark'),'span');
              bar.style.width=(100*m/max)+'%';
              add(row,'span',ms(m));
            });
          }
        }
        if((id==='env'||id==='compat')&&s.a) {
          add(preview,'span',s.context || '기준 A만 다른 창으로 옮기려면 항목 JSON을 저장하세요.');
        }
      }
      function captureClick(s,e,generated) {
        const trust=typeof e.isTrusted==='boolean'?e.isTrusted:null;
        const driver=navigator.webdriver ?? null;
        mark(s,generated?'B':'A',{eventTrusted:trust,webdriver:driver});
        s.rows.push([generated?'B  코드':'A  직접',String(trust??'미제공'),String(driver??'미제공'),clock()]);
        if(generated) {
          const different=s.history[0].eventTrusted===true && trust===false;
          const same=s.history[0].webdriver===driver && driver!=null;
          done(s,different,different?'직접 클릭은 true, 코드 클릭은 false로 기록됐습니다.'+(same?' WebDriver 값은 같았습니다.':''):
            '예상한 true와 false 조합이 확인되지 않았습니다. 이벤트 출처를 다시 확인하세요.');
        }
        render();
      }
      function attempt(s) {
        const t=performance.now();
        s.times=(s.times||[]).filter(v=>t-v<30000);
        if(s.times.length!==s.rows.length) {
          s.rows=s.times.map((v,i)=>[(i+1)+'회',ms(v-s.times[0]),(i+1)+'회','경고 없음']);
        }
        s.times.push(t);
        const n=s.times.length;
        mark(s,'모의 클릭',{count:n,elapsedMs:t-s.times[0],warning:n>=3});
        s.rows.push([n+'회',ms(t-s.times[0]),n+'회',n>=3?'반복 경고':'경고 없음']);
        if(n===3) {
          s.until=t+30000;
          tick=setTimeout(()=>checkExpiry(s),30005);
        }
        render();
      }
      function checkExpiry(s) {
        if(state[1]!==s||s.finish||!s.until)return;
        const nowMs=performance.now();
        const count=s.times.filter(v=>nowMs-v<30000).length;
        if(nowMs>=s.until) {
          clearTimeout(tick);
          mark(s,'해제 확인',{count,sinceLastMs:nowMs-s.times.at(-1)});
          s.rows.push(['경과 확인',ms(nowMs-s.times[0]),count+'회',count===0?'해제':'확인 필요']);
          done(s,count===0,count===0?'3회째에 경고가 시작됐고 마지막 입력 30초 이후 집계가 0회로 돌아왔습니다.':'현재 창에 남은 횟수를 확인하세요.');
        } else {
          clearTimeout(tick);
          tick=setTimeout(()=>checkExpiry(s),s.until-nowMs+5);
        }
        if(index===1&&active)render();
      }

      const clientLabels=['브라우저','운영체제','언어','화면 (px)','창 (px)'];
      function validClient(id,v,i) {
        if(id==='compat')return typeof v==='boolean';
        return typeof v==='string' && v.length<=30 &&
          [/^[a-zA-Z가-힣0-9 ._-]+$/, /^[a-zA-Z가-힣0-9 ._-]+$/, /^[A-Za-z0-9가-힣-]+$/, /^\d{1,6}×\d{1,6}$/, /^\d{1,6}×\d{1,6}$/][i].test(v);
      }
      function sampleClient(s,id,phase,imported,other) {
        const browser=environment();
        const keys=id==='env'?clientLabels:Object.keys(capabilities());
        const sample=id==='env'?[browser.browser,browser.os,browser.language,browser.screen,browser.viewport]:Object.values(capabilities());
        const simulated=id==='compat' && phase==='B' && !imported;
        const value=imported || sample.slice();
        const pretty=v=>typeof v==='boolean'?(v?'지원':'미제공'):v;
        if(simulated)value[3]=false;
        if(phase==='A')s.a=value;
        const count=value.reduce((n,v,i)=>n+(s.a[i]!==v?1:0),0);
        mark(s,phase,{values:value,browser:other||device.browser,source:simulated?'미제공 실습':imported?'사용자 선택 JSON':'현재 문서'});
        s.rows=keys.map((label,i)=>[label,pretty(s.a[i]),phase==='A'?'—':pretty(value[i]),
          phase==='A'?'대기':s.a[i]===value[i]?'동일':'변경']);
        if(phase!=='A') {
          s.context=imported?'A · '+device.browser+'    /    B · '+other+'에서 저장한 같은 항목의 기준 A':simulated?'B · HTTP 상태 누락 실습':'B · 같은 문서에서 다시 측정했습니다.';
          if(imported)done(s,true,'선택한 JSON의 기준 A와 이 문서를 대조했습니다. 5개 중 '+count+'개 항목이 다릅니다.','비교 기록');
          else if(simulated) {
            const statusText=resourceStatus({});
            s.context+=' · 실제 대체 문구 “'+statusText+'”';
            const ok=s.a[3]&&count===1&&statusText==='상태 미제공';
            done(s,ok,ok?'상태 필드를 뺀 샘플은 “상태 미제공”으로 표시됐고 다른 4개 지원 값은 유지됐습니다.':
              '상태 필드 지원 여부의 차이가 확인되지 않았습니다. 다른 브라우저의 JSON과 비교하세요.');
          } else {
            const changed=Math.abs(parseInt(s.a[4],10)-parseInt(value[4],10))>=100,stable=s.a.slice(0,4).every((v,i)=>v===value[i]);
            done(s,changed&&stable,changed&&stable?'창 크기만 바뀌었습니다. 브라우저·운영체제·언어·화면 크기는 유지됐습니다.':
              '변경 항목은 '+count+'개입니다. 창 너비를 100px 이상 바꿔 기준부터 다시 비교하세요.');
          }
        }
        render();
      }


      function domStep(s) {
        if(!s.step) {
          const [first,other]=document.querySelectorAll('#buy .value');
          if(!first||!other || ![first,other].every(p=>p.children.length===0 && /^[\d,]{1,12}원$/.test(p.textContent.trim())) || first.textContent.trim()==='1원') {
            error.textContent='표시 가격이 예상한 구조와 다릅니다. 변경 없이 중단했습니다.';return;
          }
          const orig=first.textContent,control=other.textContent;
          const pc=priceCount,sc=scriptCount;
          let tag;
          const within=()=>first.isConnected && other.isConnected && other.textContent===control;
          const capture=label=>{
            const value=first.textContent===orig?orig.trim():first.textContent==='1원'?'1원':'변경됨';
            mark(s,label,{price:value,controlPrice:within()?control.trim():'변경됨',priceSignals:priceCount-pc,scriptSignals:scriptCount-sc,controlUnchanged:within()});
            s.rows.push([label,value,(priceCount-pc)+'건',(scriptCount-sc)+'건']);
          };
          const flush=()=>{
            const records=observer.takeRecords();
            if(records.length)onMutation(records);
          };
          s.restore=automatic=>{
            if(automatic && !s.priceChanged) return true;
            if(tag)tag.remove();
            if(!first.children.length && first.textContent==='1원' && s.priceChanged)first.textContent=orig;
            flush();
            const restored=first.isConnected && !first.children.length && first.textContent===orig && !tag?.isConnected;
            const pass=restored && within() && s.priceSeen && s.tagSeen && !automatic && s.history.every(h=>h.controlUnchanged);
            capture(automatic?'자동 복구':'R  복구');
            done(s,!!pass,pass?'가격과 태그를 각각 감지했습니다. 두 번째 상품은 그대로이고 첫 상품 가격과 태그도 복구됐습니다.':
              restored?'표시 가격과 태그는 복구했습니다. 관찰 단계를 끝까지 실행해 증적을 확인하세요.':'별도 변경이 감지돼 덮어쓰지 않았습니다. 새로고침으로 원래 화면을 확인하세요.');
            delete s.restore;delete s.advance;
            return restored;
          };
          s.advance=()=>{
            if(s.step===1) {
              if(!within()||first.children.length||first.textContent!==orig){error.textContent='기준 기록 후 상품이 바뀌었습니다. 원래 페이지를 다시 확인하세요.';return;}
              const before=priceCount;
              first.textContent='1원';s.priceChanged=true;flush();
              s.priceSeen=priceCount>before && first.textContent==='1원';
              capture('B  가격 변경');
            } else if(s.step===2) {
              const before=scriptCount;
              tag=document.createElement('script');
              tag.type='application/json';tag.textContent='{}';
              document.body.append(tag);flush();
              s.tagSeen=scriptCount>before && tag.isConnected;
              capture('C  태그 추가');
            } else s.restore(false);
            render();
          };
          s.context='대조군 · 두 번째 상품의 기준 가격 '+control.trim()+'  /  단계별 유지 여부는 항목 JSON에 기록합니다.';
          capture('A  원본');render();
        } else s.advance();
      }
      function noticeStep(s) {
        const i=s.step;
        if(i===0) { s.views=0; s.ack=false; }
        if(i===1||i===3) {
          s.visible=!s.ack;
          if(s.visible)s.start=performance.now();
        } else if(i===2) {
          s.elapsed=performance.now()-s.start;
          s.ack=true;s.visible=false;
        } else s.visible=false;
        const label=['A  표시 전','B  표시 요청','확인 클릭','C  재요청'][i];
        // Count the actual mounted notice, not just an attempted display.
        preview.replaceChildren();
        showPreview(s,'notice');
        const noticeButton=preview.querySelector('button');
        const shown=!!(noticeButton?.isConnected && modal.hasAttribute('open') &&
          !preview.hidden && !noticeButton.hidden && (noticeButton.checkVisibility?.() ?? true));
        if(shown)s.views++;
        mark(s,label,{visible:shown,views:s.views,ackMs:s.elapsed??null});
        s.rows.push([label,shown?'표시':'숨김',s.views+'회',ms(s.elapsed)]);
        if(i===3) {
          const ok=s.history.map(h=>Number(h.visible)).join('')==='0100'&&s.views===1;
          done(s,ok,ok?'사용자가 '+ms(s.elapsed)+' 뒤 확인했습니다. 재요청 후에도 누적 노출은 1회입니다.':'공지 상태 또는 표시 횟수를 확인하세요.');
        }
        render();
      }
      const median=list=>{
        const values=list.filter(o=>o.valid).map(o=>o.duration).sort((a,b)=>a-b);
        const n=values.length;
        return n?(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2:null;
      };
      async function measure(s,phase) {
        if(task||disposed||s.finish)return;
        if(!window.fetch||!window.AbortController){error.textContent='이 브라우저에서는 측정을 지원하지 않습니다.';return;}
        if(!s.runs){s.runs={A:[],B:[],R:[]};s.navigation=navigation();}
        const controller=task=new AbortController();
        const watchdog=setTimeout(()=>controller.abort(),12000);
        const token=++generation;
        render();
        let status=null,valid=false,problem='',headersMs=null;
        const begin=performance.now();
        try {
          const response=await getProduct(controller.signal);
          headersMs=performance.now()-begin;
          status=response.status;
          if(status!==200)problem='HTTP '+status;
          else if(!/^application\/json\b/i.test(response.headers.get('content-type')||''))problem='형식 불일치';
          else {
            // Check only the public fixture ID. No body is retained.
            try { valid=(await response.json())?.id===105; } catch {}
            if(!valid)problem='상품 미확인';
          }
        } catch(e) { problem=e.name==='AbortError'?'시간 초과':'연결 오류'; }
        finally {clearTimeout(watchdog);}
        if(token!==generation||task!==controller||disposed)return;
        task=null;
        const observed={duration:performance.now()-begin,status,headersMs,valid,problem,
          requestedProfile:phase==='B'?(s.profile||'조건 미기록'):'No throttling'};
        const list=s.runs[phase];
        list.push(observed);
        mark(s,phase+list.length,observed);
        s.rows=Object.entries(s.runs).filter(([,arr])=>arr.length).map(([k,arr])=>[
          k==='A'?'A  기준':k==='B'?'B  '+(s.profile||'조건 미기록'):'R  복귀',
          arr.map(r=>r.valid?Math.round(r.duration):'제외').join(' / '),ms(median(arr)),arr.filter(r=>r.valid).length+' / '+arr.length
        ]);
        s.message=valid?'상품 105 확인 · HTTP 200 · 헤더 '+ms(headersMs)+' · JSON 확인까지 '+ms(observed.duration):
          '표본 제외 · '+problem+' · Network에서 확인하세요.';
        if(phase!=='R' && list.length===3)s.phase=phase==='A'?'B':'R';
        if(phase==='R') {
          const delta=median(s.runs.B)-median(s.runs.A);
          const ok=s.history.length===7 && s.history.every(h=>h.valid);
          done(s,ok,ok?'유효 표본 7건 · 중앙값 B−A '+(delta>=0?'+':'−')+ms(Math.abs(delta))+' · 복귀 후 '+ms(observed.duration)+'입니다.':
            '제외된 표본이 있어 차이를 판정하지 않았습니다. Network를 원복하고 제외 사유를 확인하세요.','측정 완료','표본 부족');
        }
        render();
      }
      function linkStep(s) {
        const footerLink=document.querySelector('footer .lab-link');
        const label=a=>pointsToLab(a)?prefix+'/lab/':a?.getAttribute('href')===alternate?prefix+'/discovery/':'다른 대상';
        const capture=(name,want)=>{
          const scope=!!(homeLink?.isConnected && footerLink?.isConnected && pointsToLab(footerLink) &&
            (want?homeLink.getAttribute('href')===alternate:pointsToLab(homeLink)));
          mark(s,name,{header:label(homeLink),footer:label(footerLink),scope});
          s.rows.push([name,label(homeLink),label(footerLink),scope?'일치':'재확인']);
        };
        if(!s.step) {
          if(rewritten || !pointsToLab(homeLink) || !pointsToLab(footerLink)){
            error.textContent='두 링크가 /lab/이어야 합니다. 배너 실습에서 링크를 먼저 원복하세요.';return;
          }
          capture('A  기준',false);
        } else if(s.step===1) {
          if(!pointsToLab(homeLink)||!pointsToLab(footerLink)){error.textContent='기준이 바뀌었습니다. 변경하지 않았습니다.';return;}
          const old=homeLink.getAttribute('href');
          setLink(true);
          capture('B  전환',true);
          s.restore=automatic=>{
            setLink(false);
            capture(automatic?'자동 복구':'R  복구',false);
            const restored=homeLink.getAttribute('href')===old;
            const ok=restored&&s.history.every(e=>e.scope);
            done(s,ok,ok?'상단 링크만 API Discovery로 바뀌었고, 하단 링크를 유지한 채 원래 경로로 복귀했습니다.':'대조군 또는 원래 링크가 달라 복구 상태를 확인해야 합니다.');
            delete s.restore;
            return restored;
          };
        } else s.restore(false);
        render();
      }


      function report() {
        const c=chapter(),s=current();
        return {
          format:'moru-comparison/1', id:c.id, number:num(index),subject:c.label,title:c.title,
          created:new Date().toISOString(),browser:device.browser,source:'MORU browser · '+device.browser,
          boundary:c.limit,condition:c.id==='perf'?
            'GET '+prefix+'/api/products/105.json  ·  A / R 무제한, B '+(s.profile||'조건 미기록')+'  ·  수동 설정, 자동 확인 불가':c.how,criterion:c.check,restore:c.undo,
          status:s.finish?s.status:'중간 기록',tone:s.tone,
          result:s.message,context:s.context||'',cols:c.cols,rows:s.rows,history:s.history,
          baseline:s.a, navigationMs:s.navigation
        };
      }
      function download(blob,r,extension) {
        const url=URL.createObjectURL(blob);
        const a=document.createElement('a');
        a.href=url;
        a.download='MORU-'+r.number+'-'+r.id+'-'+r.created.replace(/\D/g,'').slice(0,14)+'.'+extension;
        a.click();
        setTimeout(()=>URL.revokeObjectURL(url),15000);
      }
      function exportJSON() {
        const r=report();
        if(!r.history.length)return;
        download(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}),r,'json');
      }
      function renderEvidence(r) {
        // Draw a flat evidence table from this run. SVG is also the offline fallback.
        const xml=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
        const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1600 900">'];
        const ink='#102e53',blue='#155c9e',gray='#455f78';
        const accent=r.tone==='ok'?'#006b60':r.tone==='check'?'#994211':blue;
        const rect=(x,y,w,h,color)=>svg.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>');
        const text=(x,y,value,size=24,fill=ink,bold=false,max=1450)=>{
          const units=Array.from(String(value)).reduce((n,ch)=>n+(/[^\x00-\x7f]/.test(ch)?1.03:/[ilI .,:]/.test(ch) ? .34 : .68),0);
          const font=Math.min(size,Math.floor(max/Math.max(units,1)));
          svg.push('<text x="'+x+'" y="'+y+'" font-family="Malgun Gothic, Noto Sans CJK KR, Apple SD Gothic Neo, sans-serif" font-size="'+font+'" font-weight="'+(bold?700:400)+'" fill="'+fill+'">'+xml(value)+'</text>');
        };
        const wafImage=r.id==='waf';
        const stamp=new Date(Date.parse(wafImage?r.created:r.history[0].utc)+32400000).toISOString().slice(0,19).replace('T',' ');
        rect(0,0,1600,900,'#ffffff');
        rect(0,0,1600,9,blue);
        text(60,57,'MORU    /    F5 XC     ·     검증 기록     /     '+r.number+'    '+r.subject,22,blue,true,1000);
        text(1180,57,(wafImage?'작성  ':'')+stamp+' KST',20,gray,false,360);
        text(60,125,r.title,44,ink,true,1470);
        rect(60,151,1480,2,'#c8d9e9');
        text(60,197,r.status,25,accent,true,170);
        text(253,197,r.result,26,accent,true,1282);
        text(60,249,'시험 조건',21,gray,true);
        text(218,249,r.condition,22,ink,false,1312);
        const rowH=r.rows.length>4?56:62;
        const col=[60,365,770,1170,1540];
        const y=283;
        rect(60,y,1480,53,'#195481');
        r.cols.forEach((x,i)=>text(col[i]+20,y+35,x,22,'#ffffff',true,col[i+1]-col[i]-40));
        for (let i=0;i<r.rows.length;i++) {
          const by=y+53+i*rowH;
          rect(60,by,1480,rowH,i%2===0?'#f0f5fa':'#ffffff');
          const row=r.rows[i];
          row.forEach((value,j)=>text(col[j]+20,by+Math.floor(rowH*.64),value,24,j===0?blue:ink,j===0,col[j+1]-col[j]-40));
          rect(60,by+rowH-1,1480,1,'#d6e1ed');
        }
        const context=r.navigationMs?
          '문서 첫 바이트 '+ms(r.navigationMs.ttfb)+'    /    DOM 준비 '+ms(r.navigationMs.dom)+'    /    로드 '+ms(r.navigationMs.load):
          r.context||r.restore;
        const captions=[['판정 기준',r.criterion],[wafImage?'근거 확인':r.navigationMs?'문서 측정':r.context?'비교 방법':'원복',context],['해석 범위',r.boundary]];
        captions.forEach(([k,v],i)=>{
          text(60,679+i*51,k,22,blue,true,148);
          text(218,679+i*51,v,22,ink,false,1312);
        });
        rect(60,827,1480,2,'#cedce8');
        text(60,866,wafImage?'MORU   /   가져온 WAF 이벤트   ·   원문 별도 보관':'MORU   /   JS '+version+'   ·   태그 '+script.id+'   ·   '+device.browser+'   ·   기록 '+r.history.length+'단계',19,gray,false,930);
        text(1070,866,wafImage?'조회 자료   /   요청 ID 일부만 표시':'브라우저 관측값   /   XC 이벤트는 별도 대조',19,gray,false,470);
        svg.push('</svg>');
        return svg.join('');
      }
      async function exportImage() {
        const r=report(), sourceState=current();
        if(!r.history.length)return;
        picture.disabled=true;
        try {
          const png=await saveImage(r);
          if(!png && current()===sourceState)error.textContent='PNG 변환을 지원하지 않아 같은 내용을 SVG로 저장했습니다.';
        } finally {
          picture.disabled=!current().history.length||!!task;
        }
      }
      async function saveImage(r) {
        const blob=new Blob([renderEvidence(r)],{type:'image/svg+xml;charset=utf-8'});
        const address=URL.createObjectURL(blob);
        try {
          const img=new Image();
          img.src=address;
          await img.decode();
          const canvas=document.createElement('canvas');
          canvas.width=1920;canvas.height=1080;
          canvas.getContext('2d').drawImage(img,0,0,1920,1080);
          const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
          if(!png)throw Error();
          download(png,r,'png');
          return true;
        } catch {
          download(blob,r,'svg');
          return false;
        } finally {
          URL.revokeObjectURL(address);
        }
      }
      return {open,dispose:disposeSuite,wafImage:saveImage};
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

