(function(){
'use strict';
const E=window.Tycoon,$=id=>document.getElementById(id);
const embedded=window.self!==window.top;
let storage;
try{storage=window.localStorage;}catch(e){storage={getItem(){return null},setItem(){throw new Error('Storage unavailable')}};}
const loaded=embedded?null:E.load(storage);
let s=loaded||E.create();
let started=false,paused=false,tab='properties',filter='all',last=performance.now(),saveClock=0,uiClock=0,signature='',toastTimer;
let audio=null,noise=null,rainGain=null;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rate=n=>(n<0?'−':'+')+'$'+Math.abs(n).toFixed(n!==0&&Math.abs(n)<100?1:0).replace(/\B(?=(\d{3})+(?!\d))/g,m=>m);
function fmtRate(n){const a=Math.abs(n);const v=a>=1000000?(a/1000000).toFixed(1)+'M':a>=1000?(a/1000).toFixed(1)+'K':a.toFixed(a<100?1:0);return (n<0?'−':'+')+'$'+v+'/s';}
function money(n){return E.money(n);}

function initAudio(){
 if(!audio){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  try{audio=new AC();}catch(e){return;}
  const len=audio.sampleRate*2,buf=audio.createBuffer(1,len,audio.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  noise=audio.createBufferSource();noise.buffer=buf;noise.loop=true;
  const f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=1100;
  rainGain=audio.createGain();rainGain.gain.value=0;
  noise.connect(f);f.connect(rainGain);rainGain.connect(audio.destination);noise.start();
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{});
}
function tone(freq,delay=0,duration=.18,type='sine',vol=.055){
 if(!audio||s.muted)return;
 const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
 o.type=type;o.frequency.setValueAtTime(freq,t);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+duration+.03);
}
function sfx(kind){
 if(s.muted)return;initAudio();
 if(kind==='cash'){[1046,1318,1568].forEach((f,i)=>tone(f,i*.065,.35,'triangle',.045));tone(2093,.2,.5,'sine',.025);}
 else if(kind==='upgrade'){[262,330,392,523].forEach((f,i)=>tone(f,i*.07,.3,'triangle',.05));}
 else if(kind==='hire'){[392,494,587].forEach((f,i)=>tone(f,i*.09,.4,'sine',.06));}
 else if(kind==='error'){tone(150,0,.16,'triangle',.04);}
 else if(kind==='event'){[294,370,440,523].forEach((f,i)=>tone(f,i*.13,.65,'sine',.035));}
 else tone(520,0,.07,'triangle',.025);
}
function persist(){
 if(embedded||!started)return;
 const saved=E.save(storage,s);
 $('saved').textContent=saved?'Saved on this device':'Saving unavailable in this browser';
}
function toast(message){
 $('toast').textContent=message;$('toast').classList.add('show');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800);
}
function act(result,sound='click'){
 if(!result.ok){sfx('error');toast(result.message);return;}
 sfx(sound);toast(result.message);persist();render(true);
 if(result.ok&&s.won&&!s.celebrated){
  s.celebrated=true;persist();
  showDialog('<div class="dialog-inner"><div class="eyebrow dark">THE CRESCENT CITY IS YOURS</div><h2>You built a New Orleans legacy.</h2><p>All seven businesses are now part of your empire. Collect your milestone rewards and keep improving your venues to level 10.</p><div class="dialog-actions"><button class="primarybtn" data-action="close">Keep playing</button></div></div>');
 }
}
function showDialog(html){
 $('dialogBody').innerHTML=html;
 if(!$('dialog').open)$('dialog').showModal();
}
function closeDialog(){if($('dialog').open)$('dialog').close();}
function help(){
 showDialog('<div class="dialog-inner"><div class="eyebrow dark">THE OWNER’S HANDBOOK</div><h2>Make yourself at home.</h2><ol><li><b>Grow your portfolio.</b> Your beignet café earns money automatically. Buy businesses and upgrade each one up to level 10.</li><li><b>Hire local talent.</b> Managers raise revenue and charge wages. Give them a business matching their specialty for an extra bonus.</li><li><b>Watch the weather.</b> Rain hurts outdoor trade. Pay to prepare your venues, or adjust pricing in each business’s Manage menu.</li><li><b>Build your reputation.</b> Host open houses and claim milestone rewards. Each additional business gives your whole portfolio a 4% customer bonus.</li></ol><p>Your game saves automatically. While away, you earn half your normal profit for up to two hours.</p><div class="dialog-actions"><button class="primarybtn" data-action="close">Back to the city</button></div></div>');
}
function manage(id){
 const b=E.biz(id),p=s.properties[id];if(!p)return;
 const m=E.managerFor(s,id);
 const hired=E.MANAGERS.filter(x=>s.managers[x.id]!==undefined);
 showDialog('<img class="dialog-photo" src="assets/'+b.image+'.webp" alt=""><div class="dialog-inner"><div class="eyebrow dark">'+esc(b.district)+' · LEVEL '+p.level+'</div><h2>'+esc(b.name)+'</h2><p>'+esc(b.desc)+'</p>'+
 '<label class="field">Manager<select id="manageManager"><option value="">No manager</option>'+hired.map(x=>'<option value="'+x.id+'" '+(m&&m.id===x.id?'selected':'')+'>'+esc(x.name)+(x.specialty===id||x.specialty==='all'?' — specialty match':'')+(s.managers[x.id]&&s.managers[x.id]!==id?' — currently at '+esc(E.biz(s.managers[x.id]).name):'')+'</option>').join('')+'</select></label>'+
 '<div class="eyebrow dark">PRICING</div><div class="price-options">'+Object.entries(E.PRICES).map(([k,v])=>'<button class="price-option '+(p.price===k?'active':'')+'" data-action="price" data-id="'+id+'" data-price="'+k+'"><b>'+v.name+' · '+Math.round(v.revenue*100)+'% revenue</b><span>'+v.desc+'</span></button>').join('')+'</div>'+
 '<div class="dialog-actions"><button class="secondary" data-action="toggle" data-id="'+id+'">'+(p.open?'Close temporarily':'Reopen business')+'</button><button class="primarybtn" data-action="close">Done</button></div></div></div>');
 $('manageManager').addEventListener('change',ev=>{
   const v=ev.target.value;
   if(v)act(E.assign(s,v,id),'hire');
   else if(m)act(E.assign(s,m.id,''),'click');
   manage(id);
 });
}
function propertyCard(b){
 const p=s.properties[b.id],f=E.finance(s,b.id),m=E.managerFor(s,b.id);
 let body;
 if(p){
  const c=E.upgradeCost(s,b.id);
  body='<div class="levels"><b>LEVEL '+p.level+'</b>'+Array.from({length:10},(_,i)=>'<span class="'+(i<p.level?'on':'')+'"></span>').join('')+'</div>'+
  '<div class="finrow"><div>Revenue<strong data-live="'+b.id+'-revenue">'+fmtRate(f.revenue)+'</strong></div><div>Expenses<strong data-live="'+b.id+'-expense">'+moneyRate(f.expense)+'</strong></div><div class="profit">Net profit<strong data-live="'+b.id+'-net">'+fmtRate(f.net)+'</strong></div></div>'+
  '<div class="manager-line">'+(m?'<img src="assets/'+m.portrait+'.webp" alt=""><span>'+esc(m.name)+'</span>':'<span>Owner-operated · no manager</span>')+'<button class="textbtn" data-action="manage" data-id="'+b.id+'">Manage</button></div>'+
  '<div class="actions"><button class="primarybtn" data-action="upgrade" data-id="'+b.id+'" '+(s.cash<c?'disabled':'')+'>'+(p.level>=E.MAX_LEVEL?'Fully upgraded':'Upgrade · '+money(c))+'</button></div>';
 }else{
  body='<div class="finrow" style="margin-top:auto"><div>Starting revenue<strong>'+fmtRate(b.revenue)+'</strong></div><div>Operating costs<strong>'+moneyRate(b.expense)+'</strong></div><div>Asking price<strong>'+money(b.cost)+'</strong></div></div><div class="manager-line"><span>'+ (s.cash>=b.cost?'Available for immediate purchase':'Save '+money(Math.ceil(b.cost-s.cash))+' more') +'</span></div><div class="actions"><button class="primarybtn" data-action="buy" data-id="'+b.id+'" '+(s.cash<b.cost?'disabled':'')+'>Acquire business · '+money(b.cost)+'</button></div>';
 }
 return '<article class="card" data-business="'+b.id+'"><div class="card-photo"><img src="assets/'+b.image+'.webp" alt="'+esc(b.type)+'"><span class="photo-tag">'+esc(b.type)+' · '+esc(b.district)+'</span><span class="status '+(p?(p.open?'':'closed'):'sale')+'">'+(p?(p.open?'Open':'Closed'):'For sale')+'</span></div><div class="card-body"><h3>'+esc(b.name)+'</h3><p class="card-desc">'+esc(b.desc)+'</p>'+body+'</div></article>';
}
function moneyRate(n){return (n>=10000?E.money(n):'$'+n.toFixed(n<100?1:0))+'/s';}
function contentHTML(){
 if(tab==='properties'){
  const list=E.BUSINESSES.filter(b=>filter==='all'||(filter==='owned'?!!s.properties[b.id]:!s.properties[b.id]));
  return list.length?'<div class="cards">'+list.map(propertyCard).join('')+'</div>':'<p class="note">You own every business in the city.</p>';
 }
 if(tab==='managers'){
  return '<p class="note">Every manager boosts revenue. Match a manager to their specialty for an additional 20% revenue bonus. Assigning two managers to the same business swaps their positions.</p><div class="manager-grid">'+E.MANAGERS.map(m=>{
   const hired=s.managers[m.id]!==undefined;
   return '<article class="manager"><img src="assets/'+m.portrait+'.webp" alt="Portrait of '+esc(m.name)+'"><div class="manager-info"><h3>'+esc(m.name)+'</h3><div class="role">'+esc(m.role)+'</div><p>'+esc(m.desc)+'</p><p class="perk">+'+Math.round(m.boost*100)+'% revenue · '+esc(m.specialty==='all'?'Any business':E.biz(m.specialty).type)+'<br>Wage: '+moneyRate(m.wage)+'</p>'+
   (hired?'<select aria-label="Assign '+esc(m.name)+'" data-assign="'+m.id+'"><option value="">Reserve — no assignment</option>'+E.BUSINESSES.filter(b=>s.properties[b.id]).map(b=>'<option value="'+b.id+'" '+(s.managers[m.id]===b.id?'selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select><button class="textbtn dismiss" data-action="dismiss" data-id="'+m.id+'">Release manager</button>':'<button class="primarybtn" data-action="hire" data-id="'+m.id+'" '+(s.cash<m.cost?'disabled':'')+'>Hire · '+money(m.cost)+'</button>')+'</div></article>';
  }).join('')+'</div>';
 }
 if(tab==='ledger'){
  const t=E.totals(s);
  return '<p class="note">Lifetime revenue: <b>'+money(s.total)+'</b>. Closing a business stops its revenue and operating costs; assigned managers still receive their wages.</p><div class="tablewrap"><table><thead><tr><th>Business</th><th>Revenue</th><th>Expenses</th><th>Net</th></tr></thead><tbody>'+
  E.BUSINESSES.filter(b=>s.properties[b.id]).map(b=>{const f=E.finance(s,b.id);return '<tr><td>'+esc(b.name)+'</td><td>'+fmtRate(f.revenue)+'</td><td>'+moneyRate(f.expense)+'</td><td>'+fmtRate(f.net)+'</td></tr>';}).join('')+
  '</tbody><tfoot><tr><td>Total</td><td>'+fmtRate(t.revenue)+'</td><td>'+moneyRate(t.expense)+'</td><td>'+fmtRate(t.net)+'</td></tr></tfoot></table></div><h3 class="subhead">From the owner’s journal</h3><ul class="journal">'+s.log.map(l=>'<li><time>DAY '+esc(l.day)+'</time><span>'+esc(l.text)+'</span></li>').join('')+'</ul>';
 }
 return '<p class="note">Build your name in New Orleans. Each completed milestone pays a one-time reward.</p>'+E.MILESTONES.map((m,i)=>{
  const claimed=s.claimed.includes(m.id),ready=m.test(s);
  return '<div class="milestone '+(ready?'done':'')+'"><span class="seal">'+(claimed?'✓':i+1)+'</span><div><h3>'+esc(m.name)+'</h3><p>'+esc(m.desc)+'</p></div><button class="'+(ready&&!claimed?'primarybtn':'secondary')+'" data-action="claim" data-id="'+m.id+'" '+(!ready||claimed?'disabled':'')+'>'+(claimed?'Collected':money(m.reward))+'</button></div>';
 }).join('');
}
function render(force=false){
 const t=E.totals(s),e=E.event(s);
 $('cash').textContent=money(s.cash);
 $('net').textContent=fmtRate(t.net);$('net').classList.toggle('negative',t.net<0);
 $('breakdown').textContent=moneyRate(t.revenue)+' revenue · '+moneyRate(t.expense)+' expenses';
 $('owned').innerHTML=E.owned(s)+' <i>/ 7</i>';
 $('staffcount').textContent=Object.keys(s.managers).length+' managers hired';
 $('rep').textContent=Math.floor(s.rep).toLocaleString('en-US');
 $('day').textContent='DAY '+E.day(s);
 $('speed').textContent=s.speed+'× speed';
 $('eventName').textContent=e.name;$('eventDesc').textContent=e.desc;
 $('eventLabel').textContent=e.kind==='rain'?'WEATHER ALERT':e.kind==='festival'?'FESTIVAL SEASON':'AROUND THE CITY';
 $('eventDay').textContent='DAY '+E.day(s);
 $('eventProgress').style.width=(100*s.eventTime/E.EVENT_LENGTH)+'%';
 $('eventRemaining').textContent=Math.ceil(E.EVENT_LENGTH-s.eventTime)+'s remaining'+(s.prepared?' · Prepared':'');
 $('forecast').textContent='Next: '+E.EVENTS[(s.eventIndex+1)%E.EVENTS.length].name;
 $('prepare').hidden=e.kind!=='rain';
 $('prepare').disabled=s.prepared||s.cash<E.prepareCost(s);
 $('prepare').textContent=s.prepared?'Venues prepared for rain':'Protect venues · '+money(E.prepareCost(s));
 const pc=E.promoCost(s);
 $('promote').disabled=s.promoCooldown>0||s.cash<pc;
 $('promote').textContent=s.promoCooldown>0?'Next open house in '+Math.ceil(s.promoCooldown)+'s':'Host open house · '+money(pc);
 $('promoDetail').textContent='Expected profit '+money(Math.round(pc*1.65)-pc)+' · +8 reputation';
 const available=E.MILESTONES.filter(m=>!s.claimed.includes(m.id)&&m.test(s));
 $('badge').hidden=!available.length;$('badge').textContent=available.length;
 const goal=available[0]||E.MILESTONES.find(m=>!s.claimed.includes(m.id));
 $('goalName').textContent=goal?goal.name:'The whole city knows your name';
 $('goalDesc').textContent=goal?goal.desc+' Reward: '+money(goal.reward)+'.':'Every milestone has been collected.';
 $('goalButton').textContent=available.length?'Collect reward →':'View milestones →';
 $('sound').textContent=s.muted?'Sound off':'Sound on';
 $('sound').setAttribute('aria-label',s.muted?'Unmute sound':'Mute sound');
 $('pause').textContent=paused?'Resume':'Pause';
 $('pause').setAttribute('aria-label',paused?'Resume game':'Pause game');
 document.body.classList.toggle('paused',paused);
 const titles={properties:['YOUR PORTFOLIO','The city is your business'],managers:['THE PEOPLE BEHIND THE COUNTER','Meet your local team'],ledger:['THE BOOKS','Every dollar, accounted for'],milestones:['A LASTING REPUTATION','Milestones along the way']};
 $('sectionKicker').textContent=titles[tab][0];$('sectionTitle').textContent=titles[tab][1];
 $('filter').hidden=tab!=='properties';
 document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab));});
 document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b.dataset.filter===filter));
 const afford=E.BUSINESSES.map(b=>s.cash>=(s.properties[b.id]?E.upgradeCost(s,b.id):b.cost)?1:0).join('')+E.MANAGERS.map(m=>s.cash>=m.cost?1:0).join('');
 const sig=JSON.stringify([tab,filter,s.properties,s.managers,s.event,s.prepared,s.claimed,afford,E.MILESTONES.map(m=>m.test(s)),tab==='ledger'?s.log.length+':'+Math.floor(s.time/2):0]);
 if(force||sig!==signature){
  const active=document.activeElement;
  // Avoid replacing a select while the user is interacting with it.
  if(!force&&active&&active.matches('select'))return;
  let focusKey=null;
  if(active&&$('content').contains(active)){
   if(active.dataset.action)focusKey='[data-action="'+active.dataset.action+'"][data-id="'+active.dataset.id+'"]';
   else if(active.dataset.assign)focusKey='[data-assign="'+active.dataset.assign+'"]';
  }
  $('content').innerHTML=contentHTML();signature=sig;
  if(focusKey){const el=$('content').querySelector(focusKey);if(el&&!el.disabled)el.focus({preventScroll:true});}
 }else{
  for(const id of Object.keys(s.properties)){
   const f=E.finance(s,id);
   for(const k of ['revenue','expense','net']){
    const el=$('content').querySelector('[data-live="'+id+'-'+k+'"]');
    if(el)el.textContent=k==='expense'?moneyRate(f[k]):fmtRate(f[k]);
   }
  }
 }
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.tab){tab=b.dataset.tab;sfx('click');render(true);return;}
 if(b.dataset.filter){filter=b.dataset.filter;sfx('click');render(true);return;}
 const id=b.dataset.id;
 switch(b.dataset.action){
  case 'buy':act(E.buy(s,id),'cash');break;
  case 'upgrade':act(E.upgrade(s,id),'upgrade');break;
  case 'hire':act(E.hire(s,id),'hire');break;
  case 'dismiss':act(E.dismiss(s,id));break;
  case 'claim':act(E.claim(s,id),'cash');break;
  case 'manage':sfx('click');manage(id);break;
  case 'close':closeDialog();break;
  case 'price':act(E.setPrice(s,id,b.dataset.price));manage(id);break;
  case 'toggle':act(E.toggle(s,id));manage(id);break;
  case 'confirmReset':
   s=E.create();paused=false;tab='properties';filter='all';closeDialog();persist();render(true);toast('A fresh start on Decatur Street.');break;
 }
});
document.addEventListener('change',ev=>{
 if(ev.target.dataset.assign)act(E.assign(s,ev.target.dataset.assign,ev.target.value),'hire');
});
$('start').addEventListener('click',()=>{
 if(embedded)return;
 started=true;$('intro').hidden=true;initAudio();sfx('upgrade');
 if(loaded){const gain=E.offline(s);if(gain>0)toast('Welcome back. Your businesses earned '+money(gain)+' while you were away.');}
 last=performance.now();persist();render(true);
});
$('sound').onclick=()=>{s.muted=!s.muted;initAudio();sfx('click');persist();render();};
$('pause').onclick=()=>{paused=!paused;last=performance.now();persist();render();};
$('speed').onclick=()=>{s.speed=s.speed%3+1;sfx('click');persist();render();};
$('help').onclick=help;
$('promote').onclick=()=>act(E.promote(s),'cash');
$('prepare').onclick=()=>act(E.prepare(s),'upgrade');
$('goalButton').onclick=()=>{tab='milestones';render(true);$('content').scrollIntoView({behavior:'smooth',block:'start'});};
$('reset').onclick=()=>showDialog('<div class="dialog-inner"><div class="eyebrow dark">START AGAIN</div><h2>Begin a new game?</h2><p>This replaces your current saved empire with a new game starting at Café des Matins.</p><div class="dialog-actions"><button class="secondary" data-action="close">Cancel</button><button class="primarybtn" data-action="confirmReset">Start new game</button></div></div>');
$('dialog').addEventListener('click',ev=>{if(ev.target===$('dialog')){const r=$('dialog').getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closeDialog();}});

const canvas=$('weather'),ctx=canvas.getContext('2d');
const drops=Array.from({length:110},()=>({x:Math.random(),y:Math.random(),v:.5+Math.random()*.8,c:Math.random()}));
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function drawWeather(dt){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
 const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.clearRect(0,0,w,h);
 const kind=E.event(s).kind;
 if(reduced)return;
 for(const p of drops){
  p.y+=dt*p.v*(kind==='rain'?1:.12);
  if(p.y>1){p.y=0;p.x=Math.random();}
  if(kind==='rain'){
   ctx.strokeStyle='rgba(220,230,225,.38)';ctx.lineWidth=dpr;ctx.beginPath();ctx.moveTo(p.x*w,p.y*h);ctx.lineTo(p.x*w-3*dpr,p.y*h+13*dpr);ctx.stroke();
  }else if(kind==='festival'&&p.c>.45){
   ctx.fillStyle=['#d9b45e','#8d3e55','#e5dcc0','#527c59'][Math.floor(p.c*20)%4];
   ctx.save();ctx.translate((p.x+Math.sin(p.y*9+p.c*20)*.015)*w,p.y*h);ctx.rotate(p.y*12+p.c*8);ctx.fillRect(0,0,4*dpr,7*dpr);ctx.restore();
  }
 }
}
function frame(now){
 const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
 if(started&&!paused&&!$('dialog').open&&!document.hidden){
  const changes=E.tick(s,dt*s.speed);
  if(changes.length){sfx('event');toast(E.event(s).name);persist();}
  saveClock+=dt;
  if(saveClock>3){saveClock=0;persist();}
 }
 uiClock+=dt;
 if(uiClock>.2){uiClock=0;render();}
 if(rainGain&&audio)rainGain.gain.setTargetAtTime(started&&!paused&&!s.muted&&E.event(s).kind==='rain'?.018:0,audio.currentTime,.3);
 if(started)drawWeather(dt);
 requestAnimationFrame(frame);
}
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();last=performance.now();});
if(loaded){$('start').innerHTML='Continue your empire <span>→</span>';$('introNote').textContent='Saved game found · Day '+E.day(s)+' · '+money(s.cash);}
if(embedded){$('start').innerHTML='Build your Crescent City empire <span>→</span>';}
render(true);requestAnimationFrame(frame);
if('serviceWorker' in navigator&&!embedded)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
window.TycoonDebug={get state(){return s;},get started(){return started;},get audioState(){return audio?audio.state:'none';}};
})();
