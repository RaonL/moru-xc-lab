'use strict';

function kst(at){return new Date(new Date(at).valueOf()+32400000).toISOString().slice(11,23)}
function selected(){return logs.filter(l=>!$('filter').value||l.scene===$('filter').value)}
function render(){
  updateCount();
  const entries=selected();
  $('count').textContent=entries.length+'건 / 전체 '+logs.length+'건';
  const rows=$('rows'); rows.replaceChildren();
  for(const l of entries){
    const row=document.createElement('div');row.className='entry';
    const waf=l.kind==='waf-comparison';
    const id=[l.support?'Support '+l.support:'', l.xc_id, l.rid, l.githubId?'GitHub '+l.githubId:'', l.edge].filter(Boolean).join(' / ')||'—';
    const what=waf?[l.suite==='risk-v1'?'Medium':l.suite==='signature-v1'?'시그니처':'WAF',l.stage,l.action].join(' · '):l.scene+(l.step?' · '+l.step:'');
    const status=l.status??(l.scene==='PAGE'?'—':'오류');
    const detail=waf?(l.observed?.action||(l.support?'ID 수신':l.control?'원본 JSON':'')):'';
    const vals=[kst(l.at),what,l.method+' '+l.path,detail?status+' · '+detail:status,l.ms==null?'—':l.ms+' ms',id];
    for(const v of vals){const el=document.createElement('span');el.textContent=v;row.append(el)}
    if(l.status>=400||l.support||l.observed?.action==='block')row.children[3].className='issue';
    rows.append(row);
  }
  $('save').disabled=!entries.length; $('clear').disabled=!logs.length; if(!entries.length)rows.textContent='표시할 요청 기록이 없습니다.';
}
render();
$('filter').onchange=render;
$('clear').onclick=()=>{
  if(!confirm('현재 탭의 모든 요청 기록을 지울까요?'))return;
  logs=[];try{sessionStorage.removeItem(storageKey)}catch{}
  render();
};
$('save').onclick=()=>{
  const data=selected().map(l=>({...l,kst:kst(l.at)}));
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='MORU-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
