
'use strict';
const $=id=>document.getElementById(id);
const qa=sel=>[...document.querySelectorAll(sel)];
const body=document.body,base=location.hostname;
const menu=$('drawer');
if(menu){
$('toggle').onclick=()=>{menu.showModal();$('toggle').setAttribute('aria-expanded','true');$('close').focus()};
menu.addEventListener('close',()=>{$('toggle').setAttribute('aria-expanded','false');$('toggle').focus({preventScroll:true})});
menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.close()});
}
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const io=new IntersectionObserver(items=>{for(const entry of items)if(entry.intersectionRatio>=.3){
    entry.target.classList.add('visible');io.unobserve(entry.target)
  }},{threshold:.3});
  qa('.reveal').forEach(el=>io.observe(el));
  document.documentElement.classList.add('js');
}
const storageKey='moru-static-log:'+new URL(body.dataset.root,location.href).pathname;
const root=new URL(body.dataset.root,location.href);
const pageHit={at:new Date().toISOString(),host:base,scene:'PAGE',path:location.pathname,method:'GET',kind:'navigation',status:null,ms:null};
let logs=[];
try{
  const saved=JSON.parse(sessionStorage.getItem(storageKey));
  if(Array.isArray(saved))logs=saved.filter(l=>l&&l.host===base&&typeof l.at==='string'&&Number.isFinite(Date.parse(l.at))&&typeof l.path==='string').slice(0,99);
  logs.unshift(pageHit);sessionStorage.setItem(storageKey,JSON.stringify(logs))
}catch{logs=[pageHit]}

const updateCount=()=>{ if($("total"))$("total").textContent=logs.length };
updateCount();
if($("origin"))$("origin").textContent=location.host||"로컬";
