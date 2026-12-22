/* MORU • route-injected browser indicator. Use as a classic same-origin script.
 * The origin check limits the demo's display. It is not a security attestation.
 * No network calls, identifiers for visitors, cookies or persistent storage.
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

  function mount() {
    if (!document.body || document.getElementById(bannerId)) return;
    const host = document.createElement('div');
    host.id = bannerId;
    host.lang = 'ko';
    const root = host.attachShadow({mode:'open'});
    const css = `
      :host {
        all: initial; position: fixed; z-index: 10001;
        right: max(16px, env(safe-area-inset-right));
        bottom: max(16px, env(safe-area-inset-bottom));
        width: min(354px, calc(100vw - 32px)); direction: ltr;
        font: 14px/1.45 system-ui, "Malgun Gothic", "Noto Sans CJK KR", sans-serif;
        color: #152642; color-scheme: light; text-align: left;
        letter-spacing: -.015em; font-variant-numeric: tabular-nums;
      }
      * { box-sizing: border-box }
      [hidden] { display: none !important }
      section {
        background: white; border-radius: 16px; overflow: auto;
        max-height: 85vh; max-height: 85dvh;
        box-shadow: 0 12px 40px #07193430, 0 2px 6px #07193415, 0 0 0 1px #0b244214;
      }
      .bar {
        display: flex; align-items: center; gap: 10px; padding: 14px 12px 14px 16px;
        background: #102643; color: white;
      }
      .shield {
        display: grid; place-items: center; color: #71f3cf;
        width: 37px; height: 40px; flex: none;
      }
      .title { flex: 1; min-width: 0; overflow-wrap: anywhere }
      .title span { display: block; color: #8aefd7; font-size: 12px; font-weight: 650; letter-spacing: .02em }
      strong { display: block; font-size: 16px; line-height: 1.4; margin-top: 2px }
      .tools { display: flex; gap: 2px; flex: none }
      button {
        cursor: pointer; width: 32px; height: 34px; padding: 0; display: grid;
        place-items: center; background: transparent; border: none; color: #d6e6fb; border-radius: 8px;
      }
      button:hover, button:focus-visible { background: #ffffff24; color: white }
      button:focus-visible { outline: 2px solid #8aefd7; outline-offset: -2px }
      button[aria-expanded="false"] svg { transform: rotate(180deg) }
      dl { margin: 0; padding: 14px 19px; display: grid; grid-template-columns: auto minmax(0,1fr); gap: 8px 12px }
      dt { color: #536681; font-size: 13px; align-self: center }
      dd { text-align: right; margin: 0; overflow-wrap: anywhere; font-weight: 600 }
      dd:first-of-type { color: #1653af; font-size: 13px }
      footer {
        display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px 8px;
        padding: 10px 19px; background: #f4f7fc; border-top: 1px solid #e5ebf3;
        font-size: 12px; color: #415a7a; font-weight: 550;
      }
      @media (max-width: 440px) {
        :host { width: calc(100vw - 20px); right: 10px; bottom: max(10px, env(safe-area-inset-bottom)) }
        .bar { padding: 10px; gap: 7px } .shield { width: 30px } strong { font-size: 15px }
        dl { padding: 12px 15px; gap: 6px 10px } footer { padding-inline: 15px }
      }
      @media print { :host { display: none } }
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
      if (cls) node.className = cls;
      if (text) node.textContent = text;
      parent.append(node);
      return node;
    }
    function icon(parent, d, size) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      const path = document.createElementNS(ns, 'path');
      const attrs = {viewBox:'0 0 24 24', width:size, height:size, fill:'none',
        stroke:'currentColor','stroke-width':1.75,'stroke-linecap':'round',
        'stroke-linejoin':'round','aria-hidden':'true'};
      for (const [name,value] of Object.entries(attrs)) svg.setAttribute(name, String(value));
      path.setAttribute('d',d);
      svg.append(path);
      parent.append(svg);
    }
    const panel = add(root,'section');
    panel.setAttribute('aria-label','F5 XC 보안 배너');
    const bar = add(panel,'div',null,'bar');
    icon(add(bar,'div',null,'shield'),'M12 2 3.8 5v6c0 5 3.3 9 8.2 11 4.9-2 8.2-6 8.2-11V5L12 2Z M8.5 11.8l2.4 2.5 4.7-5',30);
    const title = add(bar,'div',null,'title');
    add(title,'span','F5 XC 보안 배너');
    add(title,'strong','JavaScript 실행 확인');
    const tools = add(bar,'div',null,'tools');
    const toggle = add(tools,'button');
    const close = add(tools,'button');
    toggle.type = close.type = 'button';
    icon(toggle,'m6 9 6 6 6-6',18);
    icon(close,'M6 6l12 12M6 18 18 6',18);
    const info = add(panel,'div');
    info.id = 'browser-info';
    const rows = add(info,'dl');
    const ua = navigator.userAgent || '';
    for (const [key,value] of [
      ['호스트',location.hostname], ['브라우저',browserName(ua)],
      ['운영체제',platform(ua)], ['언어',navigator.language || '확인 불가']
    ]) {
      add(rows,'dt',key);
      add(rows,'dd',value);
    }
    const footer = add(info,'footer');
    const time = new Date(Date.now()+9*3600000).toISOString().slice(11,19);
    add(footer,'span','태그 ID '+script.id);
    add(footer,'span','실행 '+time+' KST');
    function label(button,text) {
      button.title = text;
      button.setAttribute('aria-label',text);
    }
    function expand(show) {
      info.hidden = !show;
      toggle.setAttribute('aria-expanded',String(show));
      label(toggle,show?'브라우저 정보 접기':'브라우저 정보 펼치기');
    }
    toggle.setAttribute('aria-controls',info.id);
    expand(true);
    toggle.addEventListener('click',()=>expand(info.hidden));
    label(close,'보안 배너 닫기');
    close.addEventListener('click',()=>host.remove());
    document.body.append(host);
  }

  start().catch(()=>console.warn('MORU 보안 배너를 표시할 수 없습니다.'));
})();
