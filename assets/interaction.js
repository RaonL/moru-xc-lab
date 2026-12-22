'use strict';
const catalog=[
  {
    "id": 101,
    "name": "접이식 스탠드",
    "color": "탠저린",
    "price": 38000,
    "stock": 12
  },
  {
    "id": 102,
    "name": "무선 노트",
    "color": "코발트",
    "price": 12000,
    "stock": 30
  },
  {
    "id": 103,
    "name": "세라믹 머그",
    "color": "올리브",
    "price": 18000,
    "stock": 8
  },
  {
    "id": 104,
    "name": "녹턴 헤드폰",
    "color": "그래파이트",
    "price": 248000,
    "stock": 6
  },
  {
    "id": 105,
    "name": "숨 01",
    "color": "차콜",
    "price": 890000,
    "stock": 12
  },
  {
    "id": 106,
    "name": "숨 01",
    "color": "화이트",
    "price": 890000,
    "stock": 8
  }
];
const slots=[
  {
    "id": 1,
    "time": "14:00",
    "room": "A",
    "remaining": 12
  },
  {
    "id": 2,
    "time": "17:00",
    "room": "B",
    "remaining": 4
  },
  {
    "id": 3,
    "time": "20:00",
    "room": "C",
    "remaining": 0
  }
];
const shop=body.classList.contains('shop');
const id=body.dataset.entry;
const initialItem=new URLSearchParams(location.search).get('item');
const color=()=>document.querySelector('.visual .mini')?.classList.toggle('p-white',$('sku').value==='106');
if($('sku')){
  $('sku').value=initialItem==='106'?'106':'105';
  color();
  $('sku').onchange=()=>{color()};
}
let waiting=false,currentOutput=null;
const latency=[];
function add(log){
  logs.unshift({at:new Date().toISOString(),host:base,...log});logs=logs.slice(0,100);
  try{sessionStorage.setItem(storageKey,JSON.stringify(logs))}catch{}
  if(!shop)updateCount();
}
function show(text,data){
  if(shop){$('receipt').textContent=text;return}
  const out=$('result');
  out.querySelector('p').textContent=text;
  out.querySelector('details').hidden=data==null;
  out.querySelector('pre').textContent=data==null?'':JSON.stringify(data,null,2);
}
function sample(ms,status){
  if(latency.length===12)latency.shift();latency.push(ms);
  $('latency').textContent='최근 '+latency.length+'건 / 마지막 '+(status||'응답 없음')+' / '+ms+' ms / 평균 '+Math.round(latency.reduce((a,b)=>a+b,0)/latency.length)+' ms';
  const bars=$('samples');bars.replaceChildren();
  for(const t of latency){const i=document.createElement('i');i.style.setProperty('--level',Math.max(2,Math.round(t*64/Math.max(...latency,1)))+'px');bars.append(i)}
}


// Static resources are requested on demand. Browser examples never report HTTP results.
const demoKey = 'moru-demo:'+root.pathname;
let memory = {};
function readDemo(){
  try { return JSON.parse(sessionStorage.getItem(demoKey)) || memory; } catch { return memory; }
}
function saveDemo(v){
  memory=v;
  try { sessionStorage.setItem(demoKey,JSON.stringify(v)); } catch {}
}
function localResult(message,details){
  if(currentOutput){
    currentOutput.textContent=message;
    currentOutput.classList.remove('issue');
  }
  show('브라우저 데모 · '+message,details);
}
function simulate(action,n,sku){
  const d=readDemo();
  const product=catalog.find(p=>p.id===sku);
  if(action==='login'){
    saveDemo({...d,signedIn:true});
    return localResult('모의 로그인 완료',{user:'demo'});
  }
  if(action==='logout'){
    saveDemo({});
    return localResult('로그인 상태와 모의 주문을 지웠습니다.');
  }
  if(action==='profile')return localResult(d.signedIn?'데모 사용자로 로그인한 상태입니다.':'로그아웃한 상태입니다.',{signedIn:!!d.signedIn});
  if(action==='reserve'){
    const slot=slots.find(s=>s.id===Number(n));
    if(!slot?.remaining)return localResult('해당 회차는 마감됐습니다.');
    saveDemo({...d,reservation:{id:slot.id,sku}});
    return localResult(slot.time+' '+slot.room+'관 · '+product.color+' 모의 예약 완료');
  }
  if(action==='integer'||action==='string'||action==='invalid'){
    const value=action==='integer'?'{"sample":1}':action==='string'?'{"sample":"1"}':'{';
    try {
      const input=JSON.parse(value),ok=Number.isInteger(input.sample);
      return localResult(ok?'정수 조건 일치':'문자열이라 정수 조건 불일치',{input,type:typeof input.sample,integer:ok});
    } catch { return localResult('닫는 괄호가 없어 JSON을 읽을 수 없습니다.',{input:value}); }
  }
  if(action==='order'||action==='flow'){
    if(!d.signedIn&&action==='order')return localResult('먼저 모의 로그인을 진행하세요.');
    const order={id:'DEMO-'+Date.now().toString(36).toUpperCase(),product:sku,amount:product.price,paid:action==='flow'};
    saveDemo({...d,signedIn:true,order});
    return localResult([order.paid?'모의 구매 완료':'모의 주문 생성',product.color,order.amount.toLocaleString('ko-KR')+'원',order.id].join(' · '),order);
  }
  if(action==='orders'){
    if(!d.order)return localResult('이 탭에 모의 주문이 없습니다.');
    return localResult(d.order.id+' · '+d.order.amount.toLocaleString('ko-KR')+'원 · '+(d.order.paid?'모의 결제 완료':'결제 대기'),d.order);
  }
  if(action==='pay'){
    if(!d.order)return localResult('먼저 모의 주문을 생성하세요.');
    if(d.order.product!==sku)return localResult('선택한 상품과 주문이 다릅니다. 주문을 다시 생성하세요.');
    if(d.order.paid)return localResult('이미 모의 결제를 마친 주문입니다.',d.order);
    d.order.paid=true;saveDemo(d);return localResult('모의 결제 완료',d.order);
  }
  throw Error('알 수 없는 동작');
}
function fileFor(action,n,sku){
  const paths={health:'health.json',desk:'api/products.json',products:'api/catalog.json',search:'api/catalog.json',
    single:'api/products/'+n+'.json',detail:'api/products/'+sku+'.json',stock:'api/stock/'+sku+'.json',
    shows:'api/screenings.json',slot:'api/screenings/'+n+'.json',control:'api/products/105.json',shadow:'api/preview/editions/105.json'};
  return paths[action];
}
function describe(data){
  if(data.products)return '상품 '+data.products.length+'개';
  if(data.stock!=null)return data.name+' · '+data.color+' · ID '+data.id;
  if(data.quantity!=null)return '재고 '+data.quantity+'개';
  if(data.screenings)return '쇼룸 '+data.screenings.length+'회';
  if(data.time)return data.time+' · 잔여 '+data.remaining+'석';
  if(data.preview)return '상품 '+data.edition_id+' · 미리보기';
  if(data.status)return data.status;
  return 'JSON 확인';
}
async function readFile(file,action,step){
  const address=new URL(file,root);
  const scene=id.toUpperCase();
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  const start=performance.now();
  let status=null,support=null,rid=null,edge=null,data=null,message='',valid=false,view=null;
  try{
    const r=await fetch(address,{method:'GET',mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json','X-Lab-Case':scene},signal:controller.signal});
    status=r.status;
    edge=r.headers.get('x-volterra-location');
    rid=r.headers.get('x-github-request-id')||r.headers.get('x-request-id');
    const raw=await r.text();
    try { data=JSON.parse(raw); } catch {}
    if(!r.ok||!data||typeof data!=='object'){
      support=raw.slice(0,32768).replace(/<[^>]*>/g,' ').match(/support\s*id\s*(?:is|:)?\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{6,28})\b/i)?.[1]||null;
      message=support?'Support ID '+support:'조회용 JSON 파일을 확인하지 못했습니다.';
    }else{
      view=data;
      if(action==='search'){
        const q=$('query').value.trim().toLowerCase();
        const matches=data.products.filter(p=>(p.name+' '+p.color+' '+p.id).toLowerCase().includes(q));
        view={matches,sourceCount:data.products.length};
        message='목록 '+data.products.length+'개 중 '+matches.length+'개 일치';
      }else message=describe(data);
      valid=true;
    }
  }catch(e){message=e.name==='AbortError'?'12초 시간 초과':'연결 상태와 파일 경로를 확인하세요.'}
  finally{clearTimeout(timer)}
  const ms=Math.round(performance.now()-start);
  add({scene,method:'GET',path:address.pathname,kind:'static-file',status,ms,rid,support,edge,action,step});
  if(currentOutput){
    currentOutput.textContent=[status?'HTTP '+status:'응답 없음',ms+' ms',message].join(' · ');
    currentOutput.classList.toggle('issue',!valid);
  }
  if(id==='l7'&&status)sample(ms,status);
  show(['GET '+address.pathname,status?'HTTP '+status:'응답 없음',ms+' ms',message,rid?'요청 ID '+rid:'',edge?'XC 위치 '+edge:''].filter(Boolean).join(' · '),view);
}
async function launch(el,action){
  if(waiting)return;
  const sku=Number($('sku')?.value||105),n=el.dataset.id,step=el.closest('li');
  currentOutput=step?.querySelector('output');
  const keys=qa('[data-act]:not(:disabled),#search button,#sku,#query');
  waiting=true;keys.forEach(b=>b.disabled=true);
  try {
    const file=fileFor(action,n,sku);
    if(file){
      if(currentOutput)currentOutput.textContent='조회 중…';
      show('파일을 조회하고 있습니다.');
      await readFile(file,action,step?Number(step.querySelector('.seq').textContent):null);
    }else simulate(action,n,sku);
  }catch{show('처리 도중 문제가 발생했습니다. 화면을 새로고침하세요.')}
  finally{waiting=false;keys.forEach(b=>b.disabled=false)}
}
if($('search'))$('search').onsubmit=e=>{e.preventDefault();launch(e.currentTarget,'search')};
qa('[data-act]').forEach(b=>b.onclick=()=>launch(b,b.dataset.act));
