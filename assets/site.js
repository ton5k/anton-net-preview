/* anton.net preview: persistent player, client-side navigation, favourites, finder, catalogue facets. No tracking, no cookies. */
(()=>{
'use strict';
const TX={en:{play:'Play',pause:'Pause',next:'Next track',prev:'Previous track',queue:'Queue',shuffle:'Shuffle',radio:'Radio',copy:'Copy link at this moment',copied:'Link copied',
  fav:'Add to favourites',faved:'In favourites',empty:'Your playlist is empty. Tap the heart on any song to add it.',share:'Copy share link',shared:'Share link copied',save:'Save to my favourites',saved:'Saved',
  sharedlist:'A shared playlist. Save it to keep it in this browser.',clear:'Clear queue',from:'Play from',seek:'Seek',player:'Player',close:'Close',remove:'Remove',unreleased:'Unreleased',nothing:'Nothing matches. Try fewer choices.'},
 ru:{play:'Слушать',pause:'Пауза',next:'Следующий трек',prev:'Предыдущий трек',queue:'Очередь',shuffle:'Перемешать',radio:'Радио',copy:'Ссылка на этот момент',copied:'Ссылка скопирована',
  fav:'В избранное',faved:'В избранном',empty:'Плейлист пуст. Нажмите на сердечко у любой песни.',share:'Скопировать ссылку',shared:'Ссылка скопирована',save:'Сохранить в избранное',saved:'Сохранено',
  sharedlist:'Плейлист по ссылке. Сохраните его, чтобы он остался в этом браузере.',clear:'Очистить очередь',from:'Слушать с',seek:'Перемотка',player:'Плеер',close:'Закрыть',remove:'Убрать',unreleased:'Не издано',nothing:'Ничего не нашлось. Уберите часть условий.'}};
const BASE='/anton-net-preview';
const lg=()=>document.documentElement.lang==='ru'?'ru':'en', tx=k=>TX[lg()][k], pre=()=>lg()==='ru'?BASE+'/ru':BASE;
const fmt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ITEMS=null,MAP=new Map(),DP=null;
const data=()=>DP||(DP=fetch(BASE+'/data/items.json').then(r=>r.json()).then(j=>{ITEMS=j;j.forEach(x=>MAP.set(x.id,x));return j;}));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(_){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
const cover=(it,w=640)=>it&&it.c?`${BASE}/assets/covers/${it.c}-${w}.webp`:BASE+'/assets/og/'+(it?it.id:'')+'.jpg';
/* ---------- player ---------- */
const au=new Audio(); au.preload='metadata';
const S=Object.assign({q:[],i:-1,radio:false,shuffle:false,t:0},(()=>{try{return JSON.parse(sessionStorage.getItem('pl'))||{}}catch(_){return{}}})());
const save=()=>{try{sessionStorage.setItem('pl',JSON.stringify({q:S.q,i:S.i,radio:S.radio,shuffle:S.shuffle,t:(au.src&&au.currentTime)||S.t||0}))}catch(_){}};
addEventListener('pagehide',()=>save());
const bar=document.createElement('div'); bar.id='pbar'; bar.className='pbar'; bar.hidden=true; bar.setAttribute('role','region');
bar.innerHTML=`<div class="pb-in"><a class="pb-art" href="/anton-net-preview/"><img alt="" width="56" height="56"></a><div class="pb-meta"><a class="pb-t" href="/anton-net-preview/"></a><span class="pb-s"></span></div>
<div class="pb-ctl"><button type="button" class="pb-b" data-a="prev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h2v12H6zM9.5 12 18 6v12z" fill="currentColor"/></svg></button><button type="button" class="pb-b pb-pp" data-a="toggle"><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg></button><button type="button" class="pb-b" data-a="next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z" fill="currentColor"/></svg></button></div>
<div class="pb-seek"><span class="pb-cur">0:00</span><input type="range" min="0" max="1000" value="0" step="1"><span class="pb-dur">0:00</span></div>
<div class="pb-x"><button type="button" class="pb-b pb-tg" data-a="shuffle" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3.5l9 10H20M4 17h3.5l2.6-2.9M13.9 9.9 16.5 7H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button><button type="button" class="pb-b pb-tg" data-a="radio" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button><button type="button" class="pb-b" data-a="queue" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h10M17 14v6l4-3z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button><button type="button" class="pb-b" data-a="link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button></div></div>
<div class="pb-q" hidden><div class="pb-qh"><strong class="pb-ql"></strong><button type="button" class="pb-clear" data-a="clear"></button></div><ol></ol></div><p class="vh" aria-live="polite" id="pb-live"></p>`;
document.body.appendChild(bar);
const $=s=>bar.querySelector(s), rng=$('input[type=range]');
function labels(){bar.setAttribute('aria-label',tx('player'));$('[data-a=prev]').setAttribute('aria-label',tx('prev'));$('[data-a=next]').setAttribute('aria-label',tx('next'));
 $('[data-a=toggle]').setAttribute('aria-label',au.paused?tx('play'):tx('pause'));$('[data-a=shuffle]').setAttribute('aria-label',tx('shuffle'));$('[data-a=radio]').setAttribute('aria-label',tx('radio'));
 $('[data-a=queue]').setAttribute('aria-label',tx('queue'));$('[data-a=link]').setAttribute('aria-label',tx('copy'));rng.setAttribute('aria-label',tx('seek'));$('.pb-ql').textContent=tx('queue');$('.pb-clear').textContent=tx('clear');}
const cur=()=>MAP.get(S.q[S.i]);
function show(){bar.hidden=!cur();document.documentElement.classList.toggle('has-bar',!bar.hidden);}
function paint(){const it=cur();show();labels();if(!it)return;const u=pre()+it.u;
 $('.pb-art').href=u;$('.pb-art img').src=it.c?cover(it,320):BASE+'/assets/og/'+it.id+'.jpg';$('.pb-t').href=u;$('.pb-t').textContent=it.t;$('.pb-s').textContent=it.cl||tx('unreleased');
 bar.classList.toggle('playing',!au.paused);$('[data-a=shuffle]').setAttribute('aria-pressed',S.shuffle);$('[data-a=radio]').setAttribute('aria-pressed',S.radio);
 document.querySelectorAll('[data-play]').forEach(b=>{const on=b.dataset.play===it.id&&!au.paused;b.classList.toggle('on',on);});
 document.querySelectorAll('[data-moment]').forEach(b=>{b.hidden=!(document.querySelector('[data-item]')?.dataset.item===it.id)});
 paintQ();meta(it);}
function paintQ(){const ol=$('.pb-q ol');ol.innerHTML=S.q.map((id,k)=>{const x=MAP.get(id);if(!x)return'';return `<li${k===S.i?' aria-current="true"':''}><button type="button" class="pb-qi" data-k="${k}">${esc(x.t)}<small>${esc(x.cl||tx('unreleased'))}</small></button><button type="button" class="pb-qx" data-x="${k}" aria-label="${tx('remove')}: ${esc(x.t)}">×</button></li>`}).join('');}
function meta(it){if(!('mediaSession' in navigator))return;try{navigator.mediaSession.metadata=new MediaMetadata({title:it.t,artist:'Anton Konikoff',album:it.cl||'',artwork:it.c?[{src:cover(it,320),sizes:'320x320',type:'image/webp'},{src:cover(it,640),sizes:'640x640',type:'image/webp'}]:[{src:BASE+'/assets/og/'+it.id+'.jpg',sizes:'1200x630',type:'image/jpeg'}]});}catch(_){}}
if('mediaSession' in navigator){const ms=navigator.mediaSession;const h=(a,f)=>{try{ms.setActionHandler(a,f)}catch(_){}};
 h('play',()=>au.play());h('pause',()=>au.pause());h('previoustrack',prev);h('nexttrack',next);h('seekto',d=>{au.currentTime=d.seekTime});h('seekbackward',d=>{au.currentTime=Math.max(0,au.currentTime-(d.seekOffset||10))});h('seekforward',d=>{au.currentTime=Math.min(au.duration||0,au.currentTime+(d.seekOffset||10))});}
function load(i,play=true,t0=0){S.i=i;S.t=t0||0;const it=cur();if(!it||!it.a)return;if(!au.src.endsWith(it.a))au.src=BASE+it.a;
 const go=()=>{if(t0)au.currentTime=t0;if(play)au.play().catch(()=>{});};if(au.readyState>=1)go();else au.addEventListener('loadedmetadata',go,{once:true});
 recent.push(it.id);if(recent.length>30)recent.shift();paint();save();document.getElementById('pb-live').textContent=it.t;}
const recent=[];
function setQueue(ids,start,t0){data().then(()=>{S.q=ids.filter(id=>MAP.get(id)?.a);if(!S.q.length)return;let i=Math.max(0,S.q.indexOf(start));
 if(S.shuffle){const head=S.q.splice(i,1);shuffle(S.q);S.q.unshift(...head);i=0;}load(i,true,t0);});}
function shuffle(a){for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a;}
function radioPick(){const it=cur();const pool=ITEMS.filter(x=>x.a&&!recent.includes(x.id));const rec=(it?.r||[]).map(id=>MAP.get(id)).filter(x=>x&&x.a&&!recent.includes(x.id));
 const src=rec.length&&Math.random()<.7?rec:pool.length?pool:ITEMS.filter(x=>x.a);return src[Math.floor(Math.random()*src.length)].id;}
function next(){if(S.i+1<S.q.length)return load(S.i+1);if(S.radio){S.q.push(radioPick());return load(S.q.length-1);}au.pause();au.currentTime=0;paint();}
function prev(){if(au.currentTime>3){au.currentTime=0;return;}if(S.i>0)load(S.i-1);}
au.addEventListener('ended',next);['play','pause'].forEach(ev=>au.addEventListener(ev,paint));
let lastSave=0;au.addEventListener('timeupdate',()=>{const d=au.duration||0;$('.pb-cur').textContent=fmt(au.currentTime);$('.pb-dur').textContent=fmt(d);if(!rng.matches(':active'))rng.value=d?Math.round(au.currentTime/d*1000):0;
 if(Date.now()-lastSave>4000){lastSave=Date.now();save();if('mediaSession' in navigator&&d&&navigator.mediaSession.setPositionState){try{navigator.mediaSession.setPositionState({duration:d,position:Math.min(au.currentTime,d),playbackRate:au.playbackRate})}catch(_){}}}});
rng.addEventListener('input',()=>{if(au.duration)au.currentTime=rng.value/1000*au.duration;});
bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(a==='toggle')au.paused?au.play().catch(()=>{}):au.pause();else if(a==='next')next();else if(a==='prev')prev();
 else if(a==='shuffle'){S.shuffle=!S.shuffle;if(S.shuffle){const rest=S.q.splice(S.i+1);S.q.push(...shuffle(rest));}paint();save();}
 else if(a==='radio'){S.radio=!S.radio;paint();save();}
 else if(a==='queue'){const q=$('.pb-q');q.hidden=!q.hidden;b.setAttribute('aria-expanded',!q.hidden);}
 else if(a==='link')copyMoment(b);else if(a==='clear'){const keep=S.q[S.i];S.q=keep?[keep]:[];S.i=0;paint();save();}
 else if(b.dataset.k)load(+b.dataset.k);else if(b.dataset.x){const k=+b.dataset.x;if(k===S.i)return;S.q.splice(k,1);if(k<S.i)S.i--;paintQ();save();}});
function copyMoment(b){const it=cur();if(!it)return;const u=location.origin+pre()+it.u+'?t='+Math.floor(au.currentTime);
 (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>flash(b,tx('copied')),()=>prompt(tx('copy'),u));}
function flash(b,msg){document.getElementById('pb-live').textContent=msg;const o=b.dataset.o||b.textContent;b.dataset.o=o;if(b.closest('.pbar'))return;b.textContent=msg;setTimeout(()=>{b.textContent=b.dataset.o},1600);}
/* ---------- favourites ---------- */
const favs=()=>store.get('fav',[]);
function paintFav(){const f=favs();document.querySelectorAll('[data-fav]').forEach(b=>{const on=f.includes(b.dataset.fav);b.setAttribute('aria-pressed',on);b.classList.toggle('on',on);const s=b.querySelector('span');if(s)s.textContent=on?tx('faved'):tx('fav');});}
/* ---------- router: swap header/main/footer so the player keeps playing ---------- */
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 const sp=e.target.closest('[data-surprise]');if(sp){e.preventDefault();return surprise();}
 const a=e.target.closest('a[href]');if(!a||a.target||a.hasAttribute('download')||a.closest('.pbar .pb-q'))return;
 const u=new URL(a.href,location.href);if(u.origin!==location.origin||/\.[a-z0-9]{2,5}$/i.test(u.pathname))return;
 if(u.pathname===location.pathname&&u.search===location.search&&u.hash)return;e.preventDefault();go(u.href,true);});
async function go(href,push){try{const r=await fetch(href);const h=await r.text();const d=new DOMParser().parseFromString(h,'text/html');if(!d.querySelector('main'))throw 0;
 ['header.masthead','main','footer.foot'].forEach(sel=>{const o=document.querySelector(sel),n=d.querySelector(sel);if(o&&n)o.replaceWith(document.importNode(n,true));});
 document.title=d.title;document.documentElement.lang=d.documentElement.lang;document.body.className=d.body.className;
 if(push)history.pushState({},'',href);const u=new URL(href);const t=u.hash&&document.getElementById(decodeURIComponent(u.hash.slice(1)));
 if(t)t.scrollIntoView();else scrollTo(0,0);document.getElementById('main')?.focus({preventScroll:true});init();}catch(_){location.href=href;}}
addEventListener('popstate',()=>go(location.href,false));
function surprise(){data().then(j=>{const pool=j.filter(x=>x.a);const it=pool[Math.floor(Math.random()*pool.length)];S.radio=false;setQueue([it.id,...shuffle(pool.filter(x=>x.id!==it.id).map(x=>x.id)).slice(0,20)],it.id);go(location.origin+pre()+it.u,true);});}
/* ---------- page features ---------- */
function tile(it){const u=pre()+it.u;const art=it.c?`<img class="rc-cover" src="${cover(it,320)}" alt="" width="320" height="320" loading="lazy">`:`<span class="rc-mono" aria-hidden="true">${esc(String(it.n).split('-').pop().replace(/^0+/,''))}</span>`;
 return `<li class="rc"><a href="${u}">${art}<span class="rc-t">${esc(it.t)}</span><span class="rc-s">${esc(it.cl||tx('unreleased'))}</span></a>${it.a?`<button type="button" class="pl pl-s" data-play="${it.id}" data-q="${it.id}" aria-label="${tx('play')}: ${esc(it.t)}"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button>`:''}</li>`;}
function init(){
 document.querySelectorAll('.player').forEach(p=>{const b=p.querySelector('.btn-play');if(!b||p.dataset.b)return;p.dataset.b=1;b.addEventListener('click',()=>{const f=document.createElement('iframe');f.src=p.dataset.src;f.height=p.dataset.h;f.loading='lazy';f.title=p.dataset.title;f.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';p.replaceChildren(f);},{once:true});});
 const main=document.getElementById('main');
 main.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>{const it=cur();if(it&&it.id===b.dataset.play&&!au.paused){au.pause();return;}if(it&&it.id===b.dataset.play&&au.src){au.play();return;}setQueue(b.dataset.q.split(' '),b.dataset.play);}));
 main.querySelectorAll('[data-fav]').forEach(b=>b.addEventListener('click',()=>{let f=favs();const id=b.dataset.fav;f=f.includes(id)?f.filter(x=>x!==id):[...f,id];store.set('fav',f);paintFav();}));
 main.querySelectorAll('[data-radio]').forEach(b=>b.addEventListener('click',()=>data().then(()=>{S.radio=true;const id=radioPick();setQueue([id],id);})));
 main.querySelectorAll('[data-lr]').forEach(b=>b.addEventListener('click',()=>{document.body.classList.add('reading');const it=cur();if(!(it&&it.id===b.dataset.lr))setQueue(b.dataset.q.split(' '),b.dataset.lr);else au.play();document.getElementById('ly')?.scrollIntoView({behavior:'smooth'});}));
 main.querySelectorAll('[data-moment]').forEach(b=>b.addEventListener('click',()=>copyMoment(b)));
 // timestamp deep links: ?t=90, ?t=1:30, #t=90
 const host=main.querySelector('[data-item]');if(host){const sp=new URLSearchParams(location.search).get('t')||(location.hash.match(/t=([\d:]+)/)||[])[1];
  if(sp){const t=sp.includes(':')?sp.split(':').reduce((a,b)=>a*60+(+b),0):+sp;const cue=host.querySelector('.t-cue');const pb=host.querySelector('[data-play]');
   if(cue&&pb&&t>0){cue.innerHTML=`<button type="button" class="mo on">${tx('from')} ${fmt(t)}</button>`;cue.firstChild.addEventListener('click',()=>{const it=cur();if(it&&it.id===host.dataset.item){au.currentTime=t;au.play();}else data().then(()=>setQueue(pb.dataset.q.split(' '),pb.dataset.play,t));});}}}
 catalogue();finder();playlist();featured();paintFav();paint();
 if(main.querySelector('[data-surprise-page]'))surprise();}
function featured(){const f=document.querySelector('[data-featured]');if(!f)return;const idle=window.requestIdleCallback||(c=>setTimeout(c,1200));idle(()=>data().then(j=>{const pool=j.filter(x=>x.a);const day=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
 const md=new Date().toISOString().slice(5,10);const otd=j.filter(x=>x.d&&x.d.slice(5)===md&&x.a);const it=otd.length?otd[day%otd.length]:pool[day%pool.length];
 if(otd.length)f.querySelector('.label').textContent=lg()==='ru'?'В этот день':'On this day';f.querySelector('.feat-slot').innerHTML=tile(it);init2(f);}));}
function init2(root){root.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>setQueue(b.dataset.q.split(' '),b.dataset.play)));paint();}
function catalogue(){const cat=document.querySelector('.catalogue');if(!cat)return;const q=document.getElementById('q'),rows=[...document.querySelectorAll('#rows .row')],cnt=document.getElementById('cnt');let idx=null,f='all';
 const norm=s=>s.toLowerCase().replace(/ё/g,'е');const v=id=>document.getElementById(id);
 async function load(){if(idx)return idx;const r=await fetch(cat.dataset.index);const j=await r.json();idx=new Map();j.forEach(x=>{if(lg()!=='ru'||x.u.startsWith('/ru/'))if(!idx.has(x.u))idx.set(x.u,x.s)});return idx;}
 async function run(){const s=norm(q.value.trim());if(s)await load();const c=v('fc').value,l=v('fl').value,fo=v('ff').value,y=v('fy').value,a=v('fa').checked,ly=v('fly').checked;let n=0;
  rows.forEach(r=>{const d=r.dataset;const ok=(f==='all'||d.k===f||d.l===f)&&(!c||d.c.split(' ').includes(c))&&(!l||d.len===l)&&(!fo||d.form===fo)&&(!y||d.y===y)&&(!a||d.au==='1')&&(!ly||d.ly==='1')&&(!s||(idx.get(d.u)||r.textContent.toLowerCase()).includes(s));r.hidden=!ok;if(ok)n++;});cnt.textContent=n;}
 q.addEventListener('input',run);['fc','fl','ff','fy','fa','fly'].forEach(id=>v(id).addEventListener('change',run));
 cat.querySelectorAll('.f').forEach(b=>b.addEventListener('click',()=>{cat.querySelectorAll('.f').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});f=b.dataset.f;run();}));
 const p=new URLSearchParams(location.search);if(p.get('q'))q.value=p.get('q');if(p.get('cycle'))v('fc').value=p.get('cycle');run();}
function finder(){const fm=document.querySelector('[data-finder]');if(!fm)return;const out=document.querySelector('[data-fres]'),cnt=document.querySelector('[data-fcount]'),pb=document.querySelector('[data-fplay]');let list=[];
 const run=()=>data().then(j=>{const v=Object.fromEntries(new FormData(fm));const has=(x,f,k)=>!k||x.g.includes(f+':'+k);
  list=j.filter(x=>(!v.lang||x.l===v.lang)&&has(x,'length',v.length)&&has(x,'cycle',v.cycle)&&has(x,'mood',v.mood)&&has(x,'theme',v.theme)&&(!v.audio||x.a)&&(!v.lyrics||x.y));
  cnt.textContent=list.length;out.innerHTML=list.length?list.slice(0,60).map(tile).join(''):`<li class="small">${tx('nothing')}</li>`;pb.disabled=!list.some(x=>x.a);init2(out);});
 fm.addEventListener('change',run);pb.addEventListener('click',()=>{const ids=list.filter(x=>x.a).map(x=>x.id);setQueue(ids,ids[0]);});run();}
function playlist(){const root=document.querySelector('[data-playlist]');if(!root)return;const m=location.hash.match(/ids=([^&]+)/);const shared=m?decodeURIComponent(m[1]).split(',').filter(Boolean):null;
 const res=root.querySelector('[data-pres]'),msg=root.querySelector('[data-pmsg]'),sh=root.querySelector('[data-pshare]'),sv=root.querySelector('[data-psave]'),pp=root.querySelector('[data-pplay]');
 data().then(()=>{const ids=(shared||favs()).filter(id=>MAP.has(id));msg.textContent=shared?tx('sharedlist'):(ids.length?'':tx('empty'));res.innerHTML=ids.map(id=>tile(MAP.get(id))).join('');init2(res);
  sh.textContent=tx('share');sh.hidden=!ids.length;sv.textContent=tx('save');sv.hidden=!shared;pp.disabled=!ids.some(id=>MAP.get(id).a);
  pp.onclick=()=>setQueue(ids,ids.find(id=>MAP.get(id).a));
  sh.onclick=()=>{const u=location.origin+pre()+'/playlist/#ids='+ids.join(',');(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>flash(sh,tx('shared')),()=>prompt(tx('share'),u));};
  sv.onclick=()=>{store.set('fav',[...new Set([...favs(),...ids])]);flash(sv,tx('saved'));};});}
/* restore after a hard reload (paused) */
if(S.q.length)data().then(()=>{if(cur()){load(S.i,false,S.t||0);}paint();});
init();
})();
