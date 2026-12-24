'use strict';
(() => {
  const rec=XCRecords;
  const BOT='/api/xc-bot.json',DIRECT='/xc-check/route.json',DEST='/api/xc-route.json';
  const PAGES='https://raonl.github.io/moru-xc-lab/lab/';
  const docs='https://docs.f5.com/distributed-cloud/';
  const wafDoc=docs+'how-to/app-security/web-app-firewall/';
  const routeDoc=docs+'how-to/app-networking/http-load-balancer/';
  const form='Manage → Load Balancers → HTTP Load Balancers → 대상 LB → Manage Configuration → Edit Configuration → Routes';
  const eventPath='Security Monitoring → Security Analytics → Events → WAF → Event Details → JSON';
  const requestPath='Security Monitoring → Requests → 해당 요청 상세 → JSON';
  const step=(key,label,title,body,path='',kind='get')=>({key,label,title,body,path,kind});
  const cases=[
    {
      key:'bot',nav:'WAF Bot Signature',sub:'Report와 Block',name:'WAF 봇 시그니처',title:'의심 봇 정책에 따른 curl 요청 처리 결과',
      goal:'같은 curl 요청에 대한 조치를 비교하고, 차단 중에도 일반 브라우저가 정상 응답을 받는지 확인합니다.',
      docs:wafDoc,location:eventPath,
      rule:'A는 curl · suspicious · report와 기준 JSON, B는 같은 분류의 block과 Support ID 일치가 필요합니다. P·C·R은 모두 정상이어야 합니다.',
      proof:'두 이벤트의 분류와 action, 임시 라우트 제거 화면을 보관하세요. 별도 Bot Defense 서비스의 성능은 판정하지 않습니다.',
      checks:['LB와 WAF 설정 백업','A·B에서 Suspicious Bot만 변경','원래 라우트와 WAF 연결 확인'],
      plan:[
        '실습 LB의 라우트 순서, 연결 WAF와 유효 설정을 먼저 저장합니다. 공유 정책은 직접 편집하지 않습니다. P에서 정상 응답을 확인합니다.',
        'Manage → App Firewall에서 기존 설정을 기준으로 시험 전용 정책을 준비합니다. Enforcement Mode는 Blocking으로 고정합니다. Signature-Based Bot Protection → Custom에서 기존 유효값을 유지하고 Suspicious Bot만 Report로 둡니다. Save and Exit 후 다시 확인합니다.',
        form+'에서 기존 전달 규칙을 참고하여 GET /api/xc-bot.json 전용 Simple Route를 추가합니다. 정확한 경로 일치를 사용합니다. 기존 풀과 Host 처리, 나머지 보안 설정을 유지합니다. GitHub Pages 프로젝트로 전달할 최종 경로는 /moru-xc-lab/api/xc-bot.json입니다.',
        'Advanced Options → Security → Web Application Firewall → App Firewall에서 시험 전용 정책을 연결합니다. 포괄 규칙보다 먼저 매칭되도록 두고 Apply → Save and Exit. 브라우저로 기준 JSON을 다시 확인합니다.',
        'A에서 명령 1회 실행 후 터미널 결과와 단일 WAF 이벤트를 넣습니다. curl · suspicious · report가 맞을 때만 같은 임시 정책의 Suspicious Bot을 Block으로 변경하고 저장합니다. B 명령을 1회 실행하고 로그를 대조합니다.',
        'C에서 일반 브라우저의 정상 응답을 확인합니다. 실패해도 즉시 R로 이동합니다. 추가한 정확 경로 규칙만 제거하고 기존 순서·연결을 복구합니다. 적용 후 참조가 사라진 임시 정책만 정리하고 R을 확인합니다.'
      ],
      cols:['단계','클라이언트','XC 관측','대조 근거'],
      steps:[
        step('P','변경 전','원래 경로에서 기준 파일 확인','설정 변경 전 한 번 조회하세요. HTTP 200과 MORU 식별값이 모두 맞아야 합니다. 위 설정 순서를 펼쳐 백업하고 시험 경로를 준비하세요.',BOT),
        step('A','Report','의심 봇을 보고하도록 설정','시험 정책의 Suspicious Bot을 Report로 저장하세요. 명령을 Windows PowerShell에서 한 번 실행하고 응답과 마지막 MORU-XC 줄을 함께 붙여 넣으세요.',BOT,'cli'),
        step('B','Block','같은 봇 분류의 차단 확인','A의 분류와 실제 조치를 확인한 뒤 시험 정책의 Suspicious Bot만 Block으로 바꾸세요. 새 명령의 결과를 기록하고 같은 요청의 WAF 이벤트를 대조하세요.',BOT,'cli'),
        step('C','정상 대조','Block 상태에서 일반 브라우저 확인','임시 정책을 유지한 채 브라우저에서 같은 기준 파일을 조회합니다. curl만 차단됐는지 확인한 뒤 바로 원복하세요.',BOT),
        step('R','원복','임시 규칙을 제거하고 원래 연결 확인','추가한 전용 라우트를 제거합니다. 기존 순서, WAF와 풀 연결을 백업과 대조하고 저장한 뒤 한 번 조회하세요. 이 버튼은 XC 설정을 복구하지 않습니다.',BOT)
      ]
    },
    {
      key:'tag',nav:'JavaScript 삽입',sub:'원본과 XC 응답',name:'JavaScript 삽입',title:'원본 HTML과 XC 경유 응답의 삽입 태그 대조',
      goal:'같은 버전의 검증실 HTML을 비교해 삽입 위치와 브라우저 실행 여부를 따로 확인합니다.',
      docs:routeDoc,location:requestPath,
      rule:'원본 0개, XC 응답 1개, ID 88888과 지정 경로, 기존 스크립트 앞 위치, 현재 탭의 실행 흔적 및 요청 로그를 대조합니다.',
      proof:'두 문서의 Network → Response와 삽입 설정을 보관합니다. 사용자 정의 JS 실행만 확인합니다.',
      checks:['동일 배포 버전 확인','XC의 삽입 설정과 태그 값 대조','설정 변경 없음 확인'],
      plan:[
        '대상 LB의 기존 라우트에서 Bot Defense & Risk Management Javascript Injection의 URL, ID와 Before <script> tag를 읽기만 합니다.',
        'A는 공개 GitHub Pages의 /moru-xc-lab/lab/ HTML을 직접 한 번 가져옵니다. 로그인 정보와 리퍼러는 보내지 않습니다. 직접 조회가 제한되면 해당 주소의 원본 HTML 파일을 선택하세요.',
        'B는 현재 XC 주소의 /lab/ 원문을 새로 받습니다. 요청별 xc_id를 사용해 Requests 로그와 연결합니다. C는 현재 문서에서 태그와 보안 배너의 실행 상태를 확인합니다.',
        '정상 원본과 XC 문서의 버전이 다르면 결과를 저장하고 캐시를 확인합니다. 이 항목에서는 설정을 변경하지 않습니다.'
      ],
      cols:['단계','관측값','태그 확인','대조 근거'],
      steps:[
        step('A','원본','GitHub Pages 원문 읽기','직접 주소의 HTML을 문자열로 비교합니다. 응답 내용은 실행하거나 외부에 저장하지 않습니다.',PAGES,'origin'),
        step('B','XC 응답','XC를 거친 HTML과 요청 로그 확인','같은 문서를 현재 실습 주소에서 조회하고 XC Requests의 해당 GET 로그를 불러오세요. 버전과 삽입 위치를 확인합니다.','/lab/','tag'),
        step('C','실행 확인','현재 문서에서 배너 실행 확인','현재 탭의 script ID, src와 모루 배너의 Shadow DOM을 검사합니다. 배너를 닫았다면 다른 결과를 저장한 후 새로고침이 필요합니다.','','dom')
      ]
    },
    {
      key:'api',nav:'API 요청 추적',sub:'클라이언트와 Requests',name:'API 요청 추적',title:'세 API 요청과 XC 액세스 로그의 일치 여부',
      goal:'상품 두 건과 재고 한 건을 따로 조회하고, 브라우저에서 보낸 요청이 XC 로그에 어떻게 기록되는지 확인합니다.',
      docs:docs+'reference/access-logs-ref/',location:requestPath,
      rule:'세 요청의 xc_id, 호스트, GET 경로, 응답 코드와 JSON 식별값을 확인합니다. 요청마다 서로 다른 req_id가 필요합니다.',
      proof:'Requests에 표시된 행은 샘플일 수 있습니다. 로그가 없으면 미확인으로 남기고 API Discovery 학습 여부는 API Endpoints에서 따로 확인하세요.',
      checks:['동일 LB와 조회 시간 확인','3개 요청의 원문 대조','설정 변경 없음 확인'],
      plan:[
        '설정 변경 없이 DevTools → Network를 열고 각 상품 및 재고 버튼을 한 번씩 누릅니다. 실제 요청은 누른 항목 한 건씩만 보냅니다.',
        'Requests의 조회 시간을 KST 기준으로 맞춥니다. req_path에서 /api/ 또는 경로 변환 후의 /moru-xc-lab/api/를 확인합니다. 각 행에 단일 요청 JSON 또는 동일한 묶음 JSON을 선택합니다.',
        '원문에 req_params의 xc_id가 없거나 샘플링으로 기록이 없으면 연결하지 않습니다. HTTP 200이어도 상품 번호 또는 재고 구조가 다르면 확인이 필요합니다.',
        '관측 결과를 저장합니다. 요청을 보낸 사실과 API Endpoints에 신규 경로가 학습된 사실은 별개입니다.'
      ],
      cols:['검증 대상','응답 · 소요 시간','XC 응답','요청 ID 끝자리'],
      steps:[
        step('A','상품 101','상품 101 조회','원본 상품 식별값 101을 확인하고 아래에서 같은 xc_id의 Requests 로그를 연결하세요.','/api/products/101.json'),
        step('B','상품 105','같은 유형의 다른 상품 조회','상품 105를 한 번 조회합니다. 직전 상품의 요청 ID를 재사용할 수 없습니다.','/api/products/105.json'),
        step('C','재고 105','재고 데이터의 별도 경로 확인','재고 응답의 product_id가 105이고 available 필드가 참 또는 거짓인지 확인합니다.','/api/stock/105.json')
      ]
    },
    {
      key:'route',nav:'URL Rewrite',sub:'경로 전환과 복구',name:'URL Rewrite',title:'같은 요청 경로에서 원본 파일이 바뀌고 복구되는지 확인',
      goal:'주소는 고정하고 XC에서 전달 경로만 바꿉니다. 응답의 파일 식별값으로 변환과 복구를 구분합니다.',
      docs:routeDoc,location:requestPath,
      rule:'A와 R은 BASE, B와 직접 조회한 C는 TARGET이어야 합니다. 리디렉션을 따르지 않으며 B의 Requests 로그와 설정을 함께 확인합니다.',
      proof:'임시 라우트의 Path Match와 Prefix Rewrite, 응답의 marker를 캡처합니다. 원본 서버 로그가 없으면 내부 경로의 직접 관측으로 해석하지 않습니다.',
      checks:['전환 전 라우트 백업','정확 경로와 변환값 확인','임시 규칙 제거와 기존 순서 확인'],
      plan:[
        '라우트 JSON, 순서, 풀, Host Rewrite와 기존 보안 정책을 백업합니다. A에서 /xc-check/route.json의 BASE를 확인합니다.',
        form+'에서 임시 Simple Route를 만듭니다. HTTP Method GET, Path Match는 Path 또는 Exact, 경로는 /xc-check/route.json입니다. 포괄 규칙보다 먼저 평가되도록 두세요.',
        '대상 풀과 Host Rewrite Method, 보안 설정은 기존 GitHub Pages 경로와 일치시킵니다. Advanced Options → Request/Response Manipulation → Enable Prefix Rewrite에 /moru-xc-lab/api/xc-route.json을 지정하고 Apply → Save and Exit를 누릅니다.',
        'B는 기존 주소에서 TARGET을 확인하고 Requests 로그를 연결합니다. C는 대상 파일을 직접 읽어 대조합니다. 리디렉션은 성공으로 인정하지 않습니다.',
        '추가했던 정확 경로 규칙만 제거하고 기존 순서와 설정을 검토한 뒤 저장합니다. R에서 같은 주소가 BASE로 돌아왔는지 확인합니다.'
      ],
      cols:['단계','브라우저 경로','응답 식별값','대조 근거'],
      steps:[
        step('A','변경 전','기존 주소의 BASE 확인','기존 라우트를 백업하고 변경 전에 먼저 조회합니다. BASE가 보이지 않으면 경로 설정을 바꾸지 마세요.',DIRECT),
        step('B','전환','같은 주소에서 TARGET 확인','전용 라우트의 경로 변환을 적용한 다음 한 번 조회하세요. 아래에서 XC Requests 원문을 연결합니다.',DIRECT),
        step('C','직접 대조','대상 파일 직접 조회','별도 대상 경로를 조회해 B와 동일한 식별값이 표시되는지 확인합니다.',DEST),
        step('R','원복','원래 BASE 응답 복귀','임시 규칙을 제거하고 기존 순서를 확인한 뒤 저장합니다. 처음과 같은 주소로 다시 조회합니다.',DIRECT)
      ]
    },
    {
      key:'ai',nav:'AI WAF 비교',sub:'일반 · High · High + Medium',name:'일반 WAF와 AI WAF 비교',title:'위험도 정책에 따른 WAF 조치 비교',
      goal:'같은 두 파일을 단계마다 한 번씩 조회하고, XC가 기록한 요청 위험도와 실제 조치를 비교합니다.',
      docs:wafDoc,location:eventPath,
      rule:'B와 C 모두 같은 활성 시그니처 200100019와 req_risk=medium이 필요합니다. B의 보고·허용과 C의 차단을 대조합니다.',
      proof:'위험도는 req_risk, 실제 조치는 action입니다. HTTP 200이나 점수만으로 차단 여부를 판정하지 않습니다.',
      checks:['변경 전 설정 백업','단계별 정책 화면 확인','기존 AI 설정 복구 확인'],
      plan:[
        '적용 범위부터 확인하세요. 기본 WAF를 상속하는 모든 경로에 변경이 반영됩니다. 시험 중 다른 사용자의 영향을 확인하고 기존 설정을 보관하세요.',
        'Web App & API Protection → Manage → App Firewall에서 두 경로가 쓰는 WAF를 선택합니다. Blocking과 시그니처, 예외는 유지합니다.',
        'A는 Enhance with AI 끔, B는 켬과 High, C는 켬과 High + Medium입니다. XC에서 해당 단계만 저장하고 적용된 것을 확인하세요. 검증실에서는 설정을 저장할 수 없습니다.',
        '단계마다 M0 정상 응답 확인 → M1 조회 → Security Analytics의 WAF 이벤트 JSON 대조 → 결과 JSON 저장 순서로 진행하세요.',
        'R은 백업한 AI 옵션과 위험도 기준을 모두 복구한 뒤 M0을 한 번 조회합니다. 응답만으로 정책 복구 여부를 단정할 수 없습니다.'
      ],
      cols:['시험 단계','M0 정상 / M1 응답','요청 위험도 / 실제 조치','로그 대조 근거'],
      steps:[
        ['A','일반 WAF','TEST A   일반 WAF 기준 측정','Enhance with AI를 끈 뒤 시그니처의 실제 조치를 기록합니다. A의 위험도가 비어 있어도 원문을 그대로 남깁니다.'],
        ['B','AI High','TEST B   High만 완화','Enhance with AI를 켜고 High를 선택합니다. Medium의 실제 조치와 응답을 A와 비교합니다.'],
        ['C','AI High + Medium','TEST C   High와 Medium 완화','High + Medium으로 변경합니다. B와 같은 위험도인지 먼저 확인한 뒤 조치가 바뀌었는지 봅니다.'],
        ['R','원복','원래 정책으로 복구','XC에서 기존 AI 옵션과 위험도 기준을 복구하고 설정 화면과 정상 JSON을 모두 확인합니다.']
      ].map(([k,l,title,text])=>step(k,l,title,text,'','risk'))
    }
  ];

  const el=(n,tag,text,cl)=>{
    const a=document.createElement(tag);
    if(text!=null)a.textContent=text;
    if(cl)a.className=cl;
    n.append(a);return a;
  };
  const btn=(n,text,fn,cl='outline',disable=false)=>{
    const b=el(n,'button',text,cl);
    b.type='button';b.disabled=disable;
    b.addEventListener('click',fn);return b;
  };
  const pad=n=>String(n+1).padStart(2,'0');
  const tail=id=>id?'…'+id.slice(-Math.min(6,Math.floor(id.length/2))):'—';
  const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
  const fresh=()=>({ix:0,rows:{},confirm:[false,false,false],shot:null,codes:{},plan:false});
  const sessions=cases.map(fresh);
  let active=0,allowed=false,working=false,toastTimer,dirty=false;
  const current=()=>sessions[active];
  const spec=()=>cases[active];
  const sel=()=>spec().steps[current().ix];
  const now=()=>new Date().toISOString();
  function feedback(message,bad=false) {
    $('flash').textContent=message;
    $('flash').className=bad?'warn':'';
    $('flash').hidden=!message;
  }
  function toast(msg) {
    clearTimeout(toastTimer);
    $('toast').hidden=false;$('toast').textContent=msg;
    toastTimer=setTimeout(()=>$('toast').hidden=true,4800);
  }
  function requireTrace(c,t) {
    return c.key==='api'||(c.key==='tag'||c.key==='route')&&t.key==='B'||t.kind==='cli';
  }
  function verdict(c,s) {
    if(c.key==='ai')return XCRiskPanel.verdict(s);
    const {P,A,B,C,R}=s.rows;
    const entries=Object.values(s.rows);
    if(!entries.length)return ['미검증','아직 기록이 없습니다. 첫 단계부터 진행하세요.',''];
    const pending=m=>['대조 중',m,'busy'];
    const alert=m=>['확인 필요',m,'busy'];
    let message;
    if(c.key==='bot'){
      if(P&&!P.valid)return alert('기준 응답이 다릅니다. 설정을 바꾸기 전에 경로와 원본을 확인하세요.');
      if(!P)return pending('P의 기준 응답이 없습니다.');
      for(const k of ['A','B']) {
        const row=s.rows[k],issue=rec.inspectBot(row,k);
        if(issue)return (row?.event?alert:pending)(k+' · '+issue+(row?.event?'입니다. 단일 봇 정책의 효과로 확정하지 않습니다.':'입니다. 응답과 해당 WAF 이벤트를 연결하세요.'));
      }
      if(A.event.policy&&B.event.policy&&A.event.policy!==B.event.policy)return alert('A와 B의 WAF 이름이 다릅니다. 동일 정책에서 비교하세요.');
      if(!C||!R)return pending('curl의 report → block을 관측했습니다. 정상 브라우저 대조와 원복 확인이 남았습니다.');
      if(!C.valid||!R.valid)return alert('정상 대조 또는 원복 응답이 다릅니다. 원래 정책과 경로를 확인하세요.');
      message='curl은 보고에서 차단으로 바뀌었고, 일반 브라우저와 원복 후 응답은 정상이었습니다.';
    } else if(c.key==='tag'){
      if(A&&(A.tagCount!==0||!A.valid))return alert('기준 문서에 이미 태그가 있거나 버전이 다릅니다.');
      if(B&&!B.valid)return alert('XC 응답의 ID, 스크립트 주소 또는 삽입 순서를 다시 확인하세요.');
      if(C&&!C.valid)return alert('현재 탭에서 모루 진단 스크립트의 실행을 확인하지 못했습니다.');
      if(!A||!B?.event||!C)return pending('원본과 XC의 문서, Requests 기록, 현재 탭의 실행 확인이 필요합니다.');
      message='원본에 없던 태그가 XC 응답에서 기존 스크립트 앞에 추가됐고 배너가 실행됐습니다.';
    } else if(c.key==='api'){
      if(entries.some(r=>!r.valid))return alert('상품 또는 재고 응답의 코드·형식·식별값이 다릅니다.');
      const n=entries.filter(r=>r.event).length;
      if(n<3)return pending('Requests 대조 '+n+' / 3건입니다. 조회만 한 항목은 로그와 연결해 주세요.');
      message='상품 2건과 재고 1건 모두 요청 식별값과 XC 로그의 경로·응답 코드가 일치했습니다.';
    } else if(c.key==='route'){
      if(entries.some(r=>!r.valid))return alert('예상한 파일의 식별값이 다릅니다. 규칙 순서와 최종 전달 경로를 확인하세요.');
      if(!A||!B?.event||!C||!R)return pending('BASE → TARGET → BASE 복귀, 직접 대조 및 전환 요청 로그가 필요합니다.');
      message='같은 주소에서 대상 파일이 바뀌었고 임시 규칙 제거 후 최초 응답으로 복귀했습니다.';
    }
    if(['bot','route'].includes(c.key)){
      const times=c.steps.map(t=>Date.parse(s.rows[t.key]?.at));
      if(times.some((n,i)=>!Number.isFinite(n)||(i&&n<times[i-1]-1500)))return alert('단계별 시각의 순서가 다릅니다. 한 회차의 실행 순서를 확인하세요.');
    }
    if(!s.confirm.every(Boolean))return ['현장 확인 대기','관측값을 대조했습니다. 작업자의 설정 확인이 남았습니다.','busy'];
    return ['대조 완료',message,'ready'];
  }
  function cells(c,t,r) {
    const stage=t.key+'  '+t.label;
    if(!r)return [stage,'—','—','—'];
    const e=r.event;
    const http=r.status?'HTTP '+r.status:'응답 오류';
    if(c.key==='bot')return [stage,http+' · '+r.body,
      t.kind==='cli'?(e?[e.bot||'이름 없음',e.category||'분류 없음',e.action||'조치 없음'].join(' / '):'WAF 로그 대기'):r.valid?'정상 대조':'응답 확인',
      t.kind==='cli'?e?e.link+' '+tail(e.reqId):'미연결':'브라우저'];
    if(c.key==='tag')return [stage,t.kind==='dom'?(r.mounted?'배너 실행':'미확인'):r.local?'로컬 원문':http,
      r.tagCount==null?'확인 불가':r.tagCount+'개'+(r.tagOK?' · 88888':''),
      t.key==='B'?(e?tail(e.reqId):'로그 대기'):t.key==='C'?(r.valid?'실행 확인':'확인 필요'):r.valid?'기준 확보':'원본 확인'];
    if(c.key==='api')return [stage,http+' · '+(r.valid?r.ms+' ms':'본문 확인'),e?'HTTP '+e.status:'로그 대기',tail(e?.reqId)];
    if(c.key==='route')return [stage,t.path,http+' · '+(r.marker||'기타'),t.key==='B'?e?tail(e.reqId):'로그 대기':r.valid?'식별값 일치':'불일치'];
    return XCRiskPanel.cells(t.key,stage,r);
  }
  function describe(i) {
    const s=sessions[i],c=cases[i],v=verdict(c,s);
    const stamp=Object.values(s.rows).map(r=>rec.kst(r.at)).filter(Boolean).sort();
    const matrix=c.steps.map(t=>cells(c,t,s.rows[t.key]));
    return {n:pad(i),key:c.key,title:c.title,name:c.name,goal:c.goal,rule:c.rule,proof:c.proof,
      status:v[0],message:v[1],tone:v[2],cols:c.cols,matrix,shot:s.shot,
      first:stamp[0],last:stamp.at(-1),checks:c.checks.map((text,j)=>({text,confirmed:s.confirm[j]})),
      traces:c.steps.map(t=>({stage:t.key,...s.rows[t.key]})),created:now()};
  }
  function updateReport(){
    const c=spec(),s=current();
    const [status,message,tone]=verdict(c,s);
    $('badge').className=tone;$('badge').textContent=status;
    $('verdict').textContent=message;$('criteria').textContent=c.rule;
    $('thead').replaceChildren();$('tbody').replaceChildren();
    const tr=el($('thead'),'tr');
    c.cols.forEach(x=>el(tr,'th',x).scope='col');
    c.steps.forEach((t,j)=>{
      const r=s.rows[t.key],line=el($('tbody'),'tr',null,s.ix===j?'current':'');
      cells(c,t,r).forEach((v,k)=>{
        const cell=el(line,'td',v,v==='—'?'empty':'');
        if(!k&&r?.at)el(cell,'small',rec.kst(r.at).slice(11)+' KST');
        if(k===2&&r?.event&&t.kind==='cli')el(cell,'small','권고 '+(r.event.recommended||'미제공')+(r.event.mixed?' · 복합 탐지':''));
        if(k===2&&r?.tagOK&&t.key==='B')el(cell,'small',r.before?'기존 JS 앞':'순서 확인');
        if(c.key==='ai')XCRiskPanel.addDetails(cell,k,r,t.key,el);
        if(k===3&&r?.event?.reqId)cell.title=r.event.reqId;
      });
    });
    const icons=[...$('menu').querySelectorAll('i')];
    let completed=0;
    icons.forEach((icon,i)=>{
      const [status,,color]=verdict(cases[i],sessions[i]);
      icon.className=color;icon.title=status;
      if(color==='ready')completed++;
    });
    $('summary').textContent=completed+' / 5';$('progress').style.width=completed*20+'%';
    $('shot').hidden=!s.shot;
    if(s.shot)$('shot').querySelector('img').src=s.shot.src;
    else $('shot').querySelector('img').removeAttribute('src');
    $('imagePick').textContent=s.shot?'캡처 교체':'+ 장표에 캡처 첨부';
  }
  function render(){
    const c=spec(),s=current(),t=sel();
    $('menu').replaceChildren();$('stages').replaceChildren();$('desk').replaceChildren();$('detail').replaceChildren();
    $('plan').replaceChildren();$('review').replaceChildren();feedback('');
    cases.forEach((item,i)=>{
      const b=btn($('menu'),null,()=>choose(i),'',working);
      b.setAttribute('aria-current',String(i===active));
      el(b,'small',pad(i));const text=el(b,'div');el(text,'b',item.nav);el(text,'span',item.sub);
      el(b,'i');
    });
    $('workspace').classList.toggle('ai-panel',c.key==='ai');
    $('kicker').textContent='F5 XC     /     '+pad(active)+' OF 05';
    $('topic').textContent=c.name;$('goal').textContent=c.goal;
    const info=$('guideBrief'),[kind,name,task,expect]=guides[c.key];info.replaceChildren();
    for(const [h,v] of [[kind==='easy'?'설정 변경 없음':'변경 전 백업',task],['확인할 결과',expect],['XC 로그 위치',c.location]]){const block=el(info,'div');el(block,'b',h);el(block,'p',v)}
    $('stepNo').textContent=(s.ix+1)+' / '+c.steps.length;
    const steps=el($('plan'),'ol');
    c.plan.forEach(line=>el(steps,'li',line));
    const a=el($('plan'),'a','F5 공식 문서 ↗');a.href=c.docs;a.target='_blank';a.rel='noopener noreferrer';
    showPlan();
    $('stages').style.setProperty('--n',c.steps.length);
    c.steps.forEach((it,i)=>{
      const r=s.rows[it.key];
      const complete=r&&(!requireTrace(c,it)||r.event)&&!r.note&&(it.kind==='cli'?!rec.inspectBot(r,it.key):it.kind==='risk'?r.baseOK:r.valid);
      const b=btn($('stages'),null,()=>go(i),complete?'recorded':'',working);
      b.setAttribute('aria-current',i===s.ix?'step':'false');
      el(b,'small',it.key);el(b,'span',it.label);
      if(c.key==='ai')el(b,'em',XCRiskPanel.result(r,it.key));
    });
    el($('detail'),'h3',t.title);el($('detail'),'p',t.body);
    $('riskDelta').hidden=c.key!=='ai';
    if(c.key==='ai'){
      const node=$('riskDelta');node.replaceChildren();
      for(const [left,right] of [['A','B'],['B','C']]){
        const a=s.rows[left],z=s.rows[right],out=el(node,'div');
        el(out,'strong',left+' → '+right);
        const ok=a?.event&&z?.event&&!a.note&&!z.note&&a.event.policy===z.event.policy&&a.event.reqId!==z.event.reqId&&Date.parse(a.at)<=Date.parse(z.controlAt);
        el(out,'span',ok?a.event.action+' → '+z.event.action+(a.event.action===z.event.action?' · 동일':' · 변경'):
          a?.event&&z?.event?'비교 조건 확인':left==='A'?'일반과 High의 조치 비교':'같은 Medium에서 차단 여부 비교');
        if(ok)out.dataset.changed=String(a.event.action!==z.event.action);
      }
    }
    c.checks.forEach((item,i)=>{
      const label=el($('review'),'label');
      const ch=el(label,'input');ch.type='checkbox';ch.checked=s.confirm[i];ch.disabled=working||!allowed;
      ch.onchange=()=>{s.confirm[i]=ch.checked;dirty=true;updateReport()};
      el(label,'span',item);
    });
    $('next').textContent=active===4?'첫 항목으로 ↑':'다음 항목 →';
    ['reset','evidence','all','single','imagePick','next','detach'].forEach(k=>$(k).disabled=working);
    if(working)el($('desk'),'span','기록을 확인하고 있습니다…');
    else controls(c,s,t);
    updateReport();
  }
  function go(i){
    if(working)return;
    current().ix=i;render();
    $('stages').querySelector('[aria-current=step]')?.scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  function showPlan(){
    const open=current().plan;
    $('expand').textContent=open?'설정·원복 순서 닫기':'설정·원복 순서 보기';
    $('expand').setAttribute('aria-expanded',String(open));$('plan').hidden=!open;
  }
  const guides={
    api:['easy','API 요청 추적','상품 101을 한 번 조회합니다.','HTTP 200과 상품 번호 101을 확인한 뒤 상품 105와 재고 105를 비교합니다.'],
    tag:['easy','JavaScript 삽입 확인','원본과 XC 경유 페이지를 차례로 엽니다.','두 HTML에서 삽입 태그와 브라우저 실행 여부를 구분해 기록합니다.'],
    route:['policy','URL Rewrite','기준 파일을 확인한 뒤 시험 경로에만 Rewrite를 적용합니다.','BASE → TARGET → BASE 순서로 응답이 바뀌는지 확인합니다.'],
    bot:['policy','WAF 봇 시그니처','전용 WAF에서 Suspicious Bot의 조치만 변경합니다.','Report와 Block 이벤트를 대조하고 일반 브라우저가 정상인지 확인합니다.'],
    ai:['policy','AI WAF 비교','일반 WAF, High, High + Medium 순으로 같은 조건을 비교합니다.','정책별 위험도와 실제 조치를 대조합니다. 결과가 같으면 그대로 기록합니다.']
  };
  const overview=$('guide'),layout=document.querySelector('.layout');
  function overviewMode(on){
    overview.hidden=!on;layout.hidden=on;$('jump24').href=on?'#guide':'#workspace';
    if(on)window.scrollTo(0,0);
  }
  for(const [key,[type,label,task,expect]] of Object.entries(guides)){
    const row=el($('topics'),'a');row.href='#'+key;row.dataset.type=type;
    el(row,'b',label);el(row,'span',task);el(row,'small',type==='easy'?'설정 변경 없음':'정책 변경 필요');el(row,'strong','시작 →');
  }
  document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    for(const x of $('topics').children)x.hidden=b.dataset.filter!=='all'&&b.dataset.filter!==x.dataset.type;
  });
  function choose(i,position=true){
    if(working)return;
    active=i;overviewMode(false);render();
    if(position){history.replaceState(null,'','#'+spec().key);window.scrollTo(0,0)}
    const menu=$('menu'),b=menu.children[i];
    if(b&&menu.scrollWidth>menu.clientWidth)menu.scrollLeft=Math.max(0,b.offsetLeft-menu.offsetLeft-12);
  }
  function download(blob,name) {
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function auditHistory(c,t,r) {
    if(!r.status||r.local||!r.path?.startsWith('/')||!r.id)return;
    logs.unshift({at:r.at,host:location.host,path:r.path,method:'GET',scene:'XC',kind:'field',
      step:pad(active)+' '+t.key,status:r.status,ms:r.ms,xc_id:r.id,support:r.support||null});
    logs=logs.slice(0,100);
    try{sessionStorage.setItem(storageKey,JSON.stringify(logs))}catch{}
    updateCount();
  }
  async function process(job) {
    if(working)return;
    working=true;render();
    let result,fail=false;
    try{result=await job();dirty=true}
    catch(error){fail=true;result=error?.name==='AbortError'?'시간이 초과됐습니다.':error instanceof TypeError?'연결 실패 또는 형식 오류입니다. Network의 응답과 파일 형식을 확인하세요.':error.message||'입력을 확인하세요.'}
    finally{working=false;render();feedback(result,fail)}
  }
  function replace(s,t,r) {
    const prev=s.rows[t.key];
    if(prev&&['bot','route'].includes(spec().key)&&spec().steps.slice(s.ix+1).some(it=>s.rows[it.key])){
      for(const k of spec().steps.slice(s.ix+1)){
        delete s.codes[k.key];delete s.rows[k.key];
      }
      s.shot=null;
    }
    s.rows[t.key]=r;
    if(prev || t.key!=='R')s.confirm[2]=false;
    if(prev)s.confirm[1]=false;
    auditHistory(spec(),t,r);
  }
  function overwrite(s,t) {
    if(!s.rows[t.key])return true;
    const affected=['bot','route'].includes(spec().key)&&spec().steps.slice(s.ix+1).some(it=>s.rows[it.key]);
    return confirm(affected?'이 단계부터 이후 결과와 첨부를 지우고 다시 측정할까요? 기존 결과는 먼저 저장하세요.':'이 단계의 기존 결과와 로그 연결을 새 측정으로 교체할까요?');
  }
  function idOf(t){return 'XC'+(active+1)+'-'+t.key+'-'+random()}
  function nextBtn(group,s,t) {
    if(s.ix<spec().steps.length-1)btn(group,'다음 단계 →',()=>go(s.ix+1),'text');
  }

  function tagData(text,origin,which){
    const fields=rec.scriptProof(text,origin);
    return {...fields,valid:which==='A'?fields.tagCount===0:fields.tagOK&&fields.before};
  }
  async function sample(c,s,t) {
    if(!allowed||!overwrite(s,t))return;
    await process(async()=>{
      if(t.kind==='dom'){
        const scripts=Array.from(document.scripts).filter(e=>e.id==='88888');
        const src=scripts[0]?.src?new URL(scripts[0].src):null;
        const ok=scripts.length===1&&src?.origin===location.origin&&/^\/(?:moru-xc-lab\/)?assets\/xc-injection-test\.js$/.test(src?.pathname||'');
        const mounted=!!document.getElementById('moru-xc-banner')?.shadowRoot?.querySelector('section');
        replace(s,t,{tagCount:scripts.length,tagOK:!!ok,mounted,valid:!!ok&&mounted,at:now()});
        return mounted&&ok?'현재 문서에서 ID와 진단 배너를 확인했습니다.':'실행 태그와 배너를 모두 확인할 수 없습니다. 닫기 여부를 확인하세요.';
      }
      const direct=t.kind==='origin';
      const url=new URL(t.path,location.origin);
      if(direct?url.href!==PAGES:(url.origin!==location.origin||!t.path.startsWith('/')))rec.stop('등록된 주소만 조회합니다.');
      const id=direct?'':idOf(t);
      if(id)url.searchParams.set('xc_id',id);
      const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
      let response,text;
      const start=performance.now(),at=now();
      try {
        response=await fetch(url.href,{method:'GET',cache:'no-store',credentials:'omit',
          mode:direct?'cors':'same-origin',referrerPolicy:'no-referrer',redirect:'error',signal:ctrl.signal});
        const length=Number(response.headers.get('content-length'));
        if(length>500000)rec.stop('응답 크기가 예상과 다릅니다.');
        text=await response.text();
      } catch(err) {
        if(err.name==='AbortError')throw err;
        rec.stop(direct?'직접 읽기가 제한됐습니다. GitHub Pages의 원본 HTML 파일을 선택할 수 있습니다.':'요청을 확인하지 못했습니다. Network에서 연결 상태와 리디렉션을 확인하세요.');
      } finally {clearTimeout(timer)}
      if(text.length>500000)rec.stop('응답 크기가 예상과 다릅니다.');
      const obj={at,ms:Math.round(performance.now()-start),status:response.status,id,path:t.path,
        support:rec.support(text),valid:false,body:'본문 확인'};
      const mime=response.headers.get('content-type')||'';
      if(c.key==='tag'){
        if(response.status!==200||!/^text\/html\b/i.test(mime))rec.stop('검증실 HTML을 받지 못했습니다. HTTP '+response.status);
        Object.assign(obj,tagData(text,url,t.key));
      }else{
        const data=response.status===200&&/^application\/json\b/i.test(mime)&&!obj.support?rec.parse(text):null;
        if(c.key==='bot')obj.valid=data?.service==='MORU'&&data.marker==='MORU-BOT-CONTROL-1';
        if(c.key==='route'){
          obj.marker=data?.service==='MORU'?(data.marker==='MORU-ROUTE-BASE-1'?'BASE':data.marker==='MORU-ROUTE-TARGET-1'?'TARGET':''):'';
          obj.valid=obj.marker===(['B','C'].includes(t.key)?'TARGET':'BASE');
        }
        if(c.key==='api')obj.valid=t.key==='C'?data?.product_id===105&&typeof data.available==='boolean':data?.id===(t.key==='A'?101:105);
        obj.body=obj.valid?'기준 JSON':obj.support?'Support ID':'본문 확인';
      }
      replace(s,t,obj);
      return 'HTTP '+obj.status+' · '+obj.ms+' ms · '+(obj.valid?'기준값 일치':'응답 확인 필요')+(requireTrace(c,t)?' · XC 요청 원문을 대조하세요.':'');
    });
  }
  function importer(parent,name,max,accept,handler,paste=true){
    const upload=el(parent,'input');upload.type='file';upload.accept=accept;upload.hidden=true;
    btn(parent,name,()=>upload.click(),'outline',!allowed);
    upload.onchange=()=>{
      const f=upload.files?.[0];upload.value='';
      if(!allowed||!f)return;
      if(f.size>max)return feedback('파일이 너무 큽니다. 선택한 행의 원문만 저장하세요.',true);
      process(async()=>handler((await f.text()).replace(/^\uFEFF/,'')));
    };
    if(!paste)return;
    const more=el($('desk'),'details');
    el(more,'summary','XC 원문 JSON 붙여넣기');
    const area=el(more,'textarea');area.maxLength=max;area.spellcheck=false;
    area.placeholder='필요한 필드만 남긴 해당 요청의 XC JSON을 붙여 넣으세요.';area.setAttribute('aria-label','XC JSON');
    area.disabled=!allowed;
    btn(el(more,'div',null,'rowtools'),'이 요청 대조',()=>{
      if(!allowed)return;
      const raw=area.value;area.value='';process(()=>handler(raw));
    },'outline',!allowed);
  }
  function controls(c,s,t) {
    const d=$('desk'),r=s.rows[t.key],actions=el(d,'div',null,'control');
    const hint=(text)=>el(d,'p',text,'hint');
    if(t.kind==='risk') {
      actions.remove();
      XCRiskPanel.draw({s,t,el,btn,d,allowed,render,process,importer,random,feedback,audit:r=>auditHistory(c,t,r)});
      return;
    }
    if(t.kind==='cli'){
      const id=s.codes[t.key] ||= idOf(t);
      const gate=t.key==='A'?s.rows.P?.valid:!!s.rows.P?.valid&&!rec.inspectBot(s.rows.A,'A');
      if(!gate) {
        el(actions,'span',t.key==='A'?'P에서 기준 JSON을 먼저 확인하세요.':'A의 curl · suspicious · report와 기준 JSON이 확인되지 않았습니다. Block 전환을 보류하세요.');
        btn(actions,t.key==='A'?'P 단계로':'A 단계로',()=>go(t.key==='A'?0:1),'text');
        btn(actions,'원복 순서 확인',()=>go(4),'text');return;
      }
      if(allowed) {
        const cmd=rec.curlCommand(id);
        btn(actions,'PowerShell 명령 복사',async()=>{
          try{await navigator.clipboard.writeText(cmd);toast('요청 한 건의 명령을 복사했습니다. Windows PowerShell에서 실행하세요.')}
          catch{feedback('아래 명령문을 직접 선택해 복사하세요.',true)}
        },'primary');
        el(actions,'code',id,'trace');
        const pre=el(d,'pre',cmd);
        pre.setAttribute('aria-label','PowerShell 명령 한 건');
        const editor=el(d,'details');editor.open=!r;
        el(editor,'summary','PowerShell 결과 입력');
        const response=el(editor,'textarea');response.maxLength=150000;response.spellcheck=false;
        response.placeholder='응답 본문부터 마지막 MORU-XC 줄까지 복사하세요. PS 프롬프트는 제외합니다.';
        response.setAttribute('aria-label','현재 단계의 터미널 응답');
        const tools=el(editor,'div',null,'rowtools');
        btn(tools,'응답 기록',()=>{
          if(!overwrite(s,t))return;
          try{
            const item=rec.terminal(response.value,id);
            response.value='';replace(s,t,item);dirty=true;render();
            feedback('응답을 기록했습니다. 아래에서 같은 요청의 WAF 이벤트를 연결하세요.');
          }catch(err){feedback(err.message,true)}
        },'outline');
        btn(tools,'새 요청 ID',()=>{
          if(!confirm('기존 단계의 기록과 연결을 지우고 새 명령을 만들까요? 이후 단계도 다시 확인해야 합니다.'))return;
          for(const k of c.steps.slice(s.ix)){delete s.codes[k.key];delete s.rows[k.key]}
          s.confirm[1]=s.confirm[2]=false;s.shot=null;render();
        },'text');
      }
    }else{
      if(t.path){
        const path=el(actions,'div',null,'path');el(path,'b','GET');el(path,'code',t.path);
      }
      const name=t.kind==='dom'?'실행 확인':t.kind==='origin'?'원본 읽기':t.kind==='tag'?'XC 원문 조회':'1회 조회';
      const block=c.key==='route'&&t.key==='B'&&!s.rows.A?.valid;
      btn(actions,name,()=>sample(c,s,t),'primary',!allowed||block);
      if(block)hint('변경 전 BASE를 먼저 확인하세요. 이미 변경했다면 R에서 원복하세요.');
      if(t.kind==='origin')importer(actions,'원본 HTML 파일',500000,'.html,.htm,text/html',raw=>{
        if(!overwrite(s,t))return '기존 원본을 유지합니다.';
        const data=tagData(raw,PAGES,'A');
        replace(s,t,{...data,at:now(),local:true});return '로컬 기준 원문으로 기록했습니다. 파일의 출처는 직접 확인하세요.';
      },false);
      if(!requireTrace(c,t)&&r)nextBtn(actions,s,t);
    }
    if(!r)return;
    if(r.id||r.support){
      const p=el(d,'p',null,'hint');
      el(p,'span','요청 시각 '+rec.kst(r.at)+' KST · ');
      el(p,'code',r.id,'trace');
      if(r.support)el(p,'code','  Support ID '+r.support);
    }
    if(requireTrace(c,t)) {
      hint(c.location+' · 원문은 이 탭에서만 처리합니다. 쿠키와 헤더를 먼저 제거하세요.');
      const tools=el(d,'div',null,'rowtools');
      importer(tools,c.key==='bot'?'WAF JSON 대조':'Requests JSON 대조',4000000,'.json,.ndjson,application/json',raw=>{
        const evidence=rec.correlate(raw,r,c.key,Object.values(s.rows),location.hostname);
        r.event=evidence;
        s.confirm[1]=false;
        const reason=c.key==='bot'?rec.inspectBot(r,t.key):'';
        return evidence.link+' 일치 · '+(reason||'같은 요청의 XC 원문을 연결했습니다.');
      });
      if(r.event){
        btn(tools,'연결 해제',()=>{delete r.event;s.confirm[1]=false;render()},'text');
        nextBtn(tools,s,t);
        const e=r.event;
        hint('req_id '+e.reqId+(e.at?' · '+rec.kst(e.at)+' KST':'')+(c.key==='bot'?' · '+(e.policy||'정책명 미제공')+' · '+(e.mode||'모드 별도 확인')+' · '+(e.botBasis?'Bot Signature 근거 있음':'점수 근거 별도 확인'):' · '+e.path));
      }
    }
  }

  $('journal').onclick=()=>{
    const box=$('loglines');box.replaceChildren();
    for(const entry of logs){
      const row=el(box,'tr');
      const tm=el(row,'td',rec.kst(entry.at).slice(11));
      el(tm,'small',[entry.scene,entry.step].filter(Boolean).join(' · '));
      el(row,'td',(entry.method||'GET')+' '+entry.path.split('?')[0]);
      el(row,'td',[entry.status,entry.ms!=null?entry.ms+' ms':''].filter(Boolean).join(' · ')||'—');
      el(row,'td',entry.xc_id||entry.rid||'—');
    }
    $('logbook').showModal();
  };
  $('dismiss').onclick=()=>$('logbook').close();
  $('expand').onclick=()=>{current().plan=!current().plan;showPlan()};
  $('next').onclick=()=>choose((active+1)%cases.length);
  $('reset').onclick=()=>{
    if(!confirm('이 항목의 결과·첨부만 지웁니다. XC 원복은 직접 해야 합니다. 계속할까요?'))return;
    if(spec().key==='ai')XCRiskPanel.clear();
    sessions[active]=fresh();render();
  };
  $('detach').onclick=()=>{current().shot=null;updateReport()};
  $('imagePick').onclick=()=>$('screenshot').click();
  $('screenshot').onchange=()=>{
    const file=$('screenshot').files?.[0];$('screenshot').value='';
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760){
      toast('10 MB 이하의 PNG, JPEG 또는 WebP 캡처를 선택하세요.');return;
    }
    process(async()=>{
      const src=URL.createObjectURL(file);
      try{
        const img=new Image();
        img.src=src;await img.decode();
        if(img.naturalWidth*img.naturalHeight>36000000)rec.stop('캡처를 필요한 범위로 잘라 주세요.');
        const scale=Math.min(1,1800/Math.max(img.naturalWidth,img.naturalHeight));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        current().shot={src:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height};
        toast('캡처 1장을 첨부했습니다. 민감한 정보가 없는지 확인하세요.');
        return '캡처는 이 항목의 PPTX에만 삽입합니다. 판정에는 사용하지 않습니다.';
      } finally {URL.revokeObjectURL(src)}
    });
  };
  function present(all){
    try{
      const items=all?cases.map((_,i)=>describe(i)):[describe(active)];
      const file=XCSlides.build(items);
      download(file,'MORU-XC-'+(all?'05-all':pad(active)+'-'+spec().key)+'-'+Date.now()+'.pptx');
      toast('장표 '+items.length+'장을 만들었습니다. 대조하지 않은 결과에는 상태가 표시됩니다.');
    } catch(err){toast('PPTX를 만들지 못했습니다. 결과 JSON을 저장한 뒤 첨부 크기를 확인하세요.')}
  }
  $('single').onclick=()=>present(false);
  $('all').onclick=()=>present(true);
  $('evidence').onclick=()=>{
    const {shot,...report}=describe(active);
    const data={format:'moru-xc-field/1',...report,hasImage:!!shot};
    if(report.key==='ai')data.measurements=current().dataset;
    download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'MORU-XC-'+report.n+'-'+report.key+'-'+Date.now()+'.json');
    toast('선택한 항목의 관측값과 대조 필드를 저장합니다. 원문과 첨부는 포함하지 않습니다.');
  };
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
  window.addEventListener('hashchange',()=>{
    const i=cases.findIndex(c=>c.key===location.hash.slice(1));
    if(working){history.replaceState(null,'','#'+spec().key);return}if(i>=0)choose(i);else overviewMode(true);
  });
  async function init(){
    try{
      if(window.top===window.self&&location.protocol==='https:'&&root.origin===location.origin&&root.pathname==='/'&&
        /^\/lab\/(?:index\.html)?$/.test(location.pathname)&&crypto.subtle){
        const check=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(location.origin));
        allowed=btoa(String.fromCharCode(...new Uint8Array(check)))==='YZr+GZY6oar7fHcoq2Id3noZReVh355NF/MZswV0qYI=';
      }
    }catch{allowed=false}
    $('mode').textContent=allowed?'XC 실습 주소':'미리 보기';
    $('mode').parentElement.classList.toggle('live',allowed);
    $('hostname').textContent=location.hostname;
    $('preview').hidden=allowed;
    if(allowed)XCRiskPanel.load(sessions[4]);
    const idx=cases.findIndex(c=>c.key===location.hash.slice(1));choose(idx<0?2:idx,false);if(idx<0)overviewMode(true);
  }
  init();
})();
