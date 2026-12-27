(function (root) {
  'use strict';
  const KEY = 'level29.tycoon-new-orleans.v1';
  const MAX_LEVEL = 10;
  const BUSINESSES = [
    {id:'beignet',name:'Café des Matins',type:'Beignet café',district:'Decatur Street',image:'beignet',cost:600,revenue:14,expense:3,desc:'Hot beignets, chicory coffee, and a line that starts before sunrise.'},
    {id:'poboy',name:'The Dressed Po’boy',type:'Po’boy shop',district:'Tremé',image:'poboy',cost:1100,revenue:27,expense:6,desc:'Crisp shrimp and slow-roasted beef on fresh French bread.'},
    {id:'jazz',name:'The Brass Lantern',type:'Jazz club',district:'Royal Street',image:'jazz',cost:3200,revenue:62,expense:14,desc:'A candlelit room for late sets, upright bass, and good conversation.'},
    {id:'bayou',name:'Cypress Water Tours',type:'Bayou tours',district:'Barataria',image:'bayou',cost:8500,revenue:135,expense:30,desc:'Small wooden boats through cypress shade and quiet Louisiana water.'},
    {id:'studio',name:'Studio Twenty-Nine',type:'Recording studio',district:'Central City',image:'studio',cost:22000,revenue:290,expense:65,desc:'Analog tape, a live room, and a home for the city’s next records.'},
    {id:'brass',name:'Second Line Hall',type:'Brass band venue',district:'Frenchmen Street',image:'brass',cost:55000,revenue:620,expense:135,desc:'A dance floor built for sousaphones, snare drums, and Sunday crowds.'},
    {id:'mardi',name:'Crescent Float Works',type:'Mardi Gras floats',district:'Uptown',image:'mardi',cost:135000,revenue:1350,expense:290,desc:'Hand-built parade floats, papier-mâché sculptures, and carnival contracts.'}
  ];
  const MANAGERS = [
    {id:'nia',name:'Nia Baptiste',role:'Hospitality lead',portrait:'nia',specialty:'beignet',cost:350,wage:2,boost:.40,desc:'Knows every regular by their morning order.'},
    {id:'marcus',name:'Marcus Thibodeaux',role:'Music promoter',portrait:'marcus',specialty:'jazz',cost:1200,wage:7,boost:.48,desc:'Books the players who keep Frenchmen Street awake.'},
    {id:'lucia',name:'Lucía Morales',role:'Kitchen director',portrait:'lucia',specialty:'poboy',cost:650,wage:3,boost:.43,desc:'Runs a fast kitchen and wastes next to nothing.'},
    {id:'kenji',name:'Kenji Sato',role:'Recording engineer',portrait:'kenji',specialty:'studio',cost:4500,wage:22,boost:.55,desc:'Can make a four-track demo sound like a classic.'},
    {id:'rae',name:'Rae Williams',role:'Parade producer',portrait:'rae',specialty:'mardi',cost:12000,wage:65,boost:.65,desc:'Turns sketches and scrap wood into parade legends.'},
    {id:'gus',name:'Mateo Alvarez',role:'Venue director',portrait:'gus',specialty:'brass',cost:7500,wage:38,boost:.58,desc:'Fills the hall and keeps the band on the beat.'},
    {id:'emma',name:'Emma Laurent',role:'River & bayou guide',portrait:'emma',specialty:'bayou',cost:2400,wage:12,boost:.50,desc:'Reads the tide, the weather, and the birds.'},
    {id:'elder',name:'Odette Johnson',role:'Community organizer',portrait:'elder',specialty:'all',cost:1800,wage:8,boost:.35,desc:'Cuts operating costs by 30% wherever she works.'}
  ];
  const EVENTS = [
    {id:'sun',name:'Golden hour on the Quarter',kind:'clear',desc:'Warm light brings visitors out onto the sidewalks.',mods:{all:1.10},response:'Set out sidewalk tables',cost:0},
    {id:'rain',name:'Afternoon thunderstorm',kind:'rain',desc:'Rain slows street traffic and bayou tours. Cafés and studios gain indoor customers.',mods:{all:.75,beignet:1.25,poboy:1.1,studio:1.2,bayou:.45,mardi:.65}},
    {id:'mardi',name:'Mardi Gras is rolling',kind:'festival',desc:'The whole city is celebrating. Float works and food shops see a surge.',mods:{all:1.45,mardi:2.4,poboy:1.7,beignet:1.6}},
    {id:'jazzfest',name:'Jazz & Heritage weekend',kind:'festival',desc:'Music lovers fill the clubs, halls, and recording rooms.',mods:{all:1.15,jazz:1.9,brass:1.9,studio:1.6}},
    {id:'storm',name:'Gulf storm watch',kind:'rain',desc:'Heavy rain and wind cut into outdoor business. Prepare your venues to limit losses.',mods:{all:.6,bayou:.3,mardi:.5,studio:.9,jazz:.85}},
    {id:'second',name:'Sunday second line',kind:'clear',desc:'A neighborhood parade passes your doors, bringing dancers and hungry crowds.',mods:{all:1.25,brass:1.8,poboy:1.5}},
    {id:'film',name:'New Orleans film week',kind:'clear',desc:'Film crews are booking studio time and treating their casts to local food.',mods:{all:1.1,studio:2,poboy:1.4,jazz:1.3}}
  ];
  const PRICES = {
    local:{name:'Neighborhood',revenue:.90,expense:.75,rep:2,desc:'Lower prices build extra reputation.'},
    standard:{name:'Standard',revenue:1,expense:1,rep:1,desc:'Balanced prices for everyday trade.'},
    premium:{name:'Premium',revenue:1.25,expense:1.05,rep:.5,desc:'More revenue, slower reputation growth.'}
  };
  const MILESTONES = [
    {id:'first',name:'Open for business',desc:'Acquire a second business.',reward:500,test:s=>owned(s)>=2},
    {id:'staff',name:'Good people, good business',desc:'Hire your first local manager.',reward:600,test:s=>Object.keys(s.managers).length>=1},
    {id:'upgrade',name:'Fresh paint & new fixtures',desc:'Upgrade any business to level 3.',reward:1000,test:s=>Object.values(s.properties).some(p=>p.level>=3)},
    {id:'music',name:'The sound of the city',desc:'Own a jazz club, recording studio, or brass band venue.',reward:1500,test:s=>!!(s.properties.jazz||s.properties.studio||s.properties.brass)},
    {id:'rep',name:'A neighborhood institution',desc:'Reach 100 reputation.',reward:5000,test:s=>s.rep>=100},
    {id:'five',name:'Across the Crescent City',desc:'Own five businesses.',reward:15000,test:s=>owned(s)>=5},
    {id:'all',name:'King of the Crescent City',desc:'Own all seven businesses.',reward:50000,test:s=>owned(s)===7},
    {id:'legend',name:'A New Orleans legacy',desc:'Reach $1,000,000 in lifetime revenue.',reward:100000,test:s=>s.total>=1000000}
  ];
  function owned(s){return Object.keys(s.properties).length;}
  function create(){
    return {version:1,cash:1200,total:0,time:0,rep:0,properties:{beignet:{level:1,open:true,price:'standard'}},managers:{},event:'sun',eventTime:0,eventIndex:0,prepared:false,claimed:[],promoCooldown:0,log:[{day:1,text:'You opened Café des Matins on Decatur Street with $1,200 in working capital.'}],muted:false,speed:1,savedAt:Date.now(),won:false};
  }
  const biz=id=>BUSINESSES.find(b=>b.id===id);
  const mgr=id=>MANAGERS.find(m=>m.id===id);
  const event=s=>EVENTS.find(e=>e.id===s.event)||EVENTS[0];
  function log(s,text){s.log.unshift({day:day(s),text});s.log=s.log.slice(0,40);}
  function day(s){return Math.floor(s.time/10)+1;}
  function upgradeCost(s,id){
    const b=biz(id),p=s.properties[id];
    if(!b||!p||p.level>=MAX_LEVEL)return Infinity;
    return Math.round(b.cost*.65*Math.pow(1.65,p.level-1));
  }
  function managerFor(s,id){
    const found=Object.keys(s.managers).find(m=>s.managers[m]===id);
    return found?mgr(found):null;
  }
  function finance(s,id){
    const b=biz(id),p=s.properties[id],m=managerFor(s,id);
    if(!b||!p)return {revenue:0,expense:0,net:0};
    const wage=m?m.wage:0;
    if(!p.open)return {revenue:0,expense:wage,net:-wage};
    const e=event(s),price=PRICES[p.price]||PRICES.standard;
    let mod=e.mods[id]??e.mods.all;
    if(s.prepared && mod<1)mod=1-(1-mod)*.35;
    let boost=1;
    if(m)boost+=m.boost+((m.specialty===id||m.specialty==='all')?.20:0);
    // Distinct business categories bring customers to one another.
    const synergy=1+Math.max(0,owned(s)-1)*.04;
    const revenue=b.revenue*(1+(p.level-1)*.72)*mod*boost*synergy*price.revenue;
    let expense=b.expense*(1+(p.level-1)*.55)*price.expense;
    if(m&&m.id==='elder')expense*=.7;
    expense+=wage;
    return {revenue,expense,net:revenue-expense};
  }
  function totals(s){
    return Object.keys(s.properties).reduce((a,id)=>{const f=finance(s,id);a.revenue+=f.revenue;a.expense+=f.expense;a.net+=f.net;return a;},{revenue:0,expense:0,net:0});
  }
  function fail(message){return {ok:false,message};}
  function ok(message){return {ok:true,message};}
  function buy(s,id){
    const b=biz(id);if(!b)return fail('Unknown business.');
    if(s.properties[id])return fail('You already own this business.');
    if(s.cash<b.cost)return fail('Not enough cash yet.');
    s.cash-=b.cost;s.properties[id]={level:1,open:true,price:'standard'};s.rep+=5;
    log(s,'Acquired '+b.name+' in '+b.district+'.');
    if(owned(s)===BUSINESSES.length)s.won=true;
    return ok(b.name+' is now yours.');
  }
  function upgrade(s,id){
    const c=upgradeCost(s,id);
    if(!Number.isFinite(c))return fail('This business cannot be upgraded further.');
    if(s.cash<c)return fail('Not enough cash yet.');
    s.cash-=c;s.properties[id].level++;s.rep+=2;
    log(s,biz(id).name+' upgraded to level '+s.properties[id].level+'.');
    return ok(biz(id).name+' is now level '+s.properties[id].level+'.');
  }
  function hire(s,id,target){
    const m=mgr(id);if(!m)return fail('Unknown manager.');
    if(s.managers[id]!==undefined)return fail('This manager is already on your team.');
    if(s.cash<m.cost)return fail('Not enough cash yet.');
    const open=Object.keys(s.properties);
    if(!target)target=open.find(b=>b===m.specialty&&!managerFor(s,b))||open.find(b=>!managerFor(s,b))||'';
    if(target&&!s.properties[target])return fail('Acquire that business first.');
    s.cash-=m.cost;
    if(target)assignInternal(s,id,target);else s.managers[id]='';
    log(s,'Hired '+m.name+(target?' to manage '+biz(target).name:'.'));
    return ok(m.name+' joined your team.');
  }
  function assignInternal(s,id,target){
    const previous=s.managers[id]||'';
    if(target){
      const other=Object.keys(s.managers).find(m=>m!==id&&s.managers[m]===target);
      if(other)s.managers[other]=previous;
    }
    s.managers[id]=target;
  }
  function assign(s,id,target){
    if(s.managers[id]===undefined)return fail('Hire this manager first.');
    if(target&&!s.properties[id?'':'' ]&&!s.properties[target])return fail('Acquire that business first.');
    assignInternal(s,id,target);
    return ok(mgr(id).name+(target?' assigned to '+biz(target).name+'.':' moved to reserve.'));
  }
  function dismiss(s,id){
    if(s.managers[id]===undefined)return fail('Manager is not hired.');
    delete s.managers[id];log(s,mgr(id).name+' left your team.');
    return ok(mgr(id).name+' was released.');
  }
  function toggle(s,id){
    const p=s.properties[id];if(!p)return fail('Acquire this business first.');
    p.open=!p.open;
    return ok(biz(id).name+(p.open?' reopened.':' closed temporarily.'));
  }
  function setPrice(s,id,price){
    if(!s.properties[id]||!PRICES[price])return fail('Invalid pricing option.');
    s.properties[id].price=price;return ok('Pricing updated.');
  }
  function promoCost(s){return Math.max(100,Math.round(totals(s).revenue*8));}
  function promote(s){
    if(s.promoCooldown>0)return fail('The next promotion is not ready yet.');
    const cost=promoCost(s);if(s.cash<cost)return fail('Not enough cash for a promotion.');
    const gain=Math.round(cost*1.65);
    s.cash+=gain-cost;s.total+=gain;s.rep+=8;s.promoCooldown=25;
    log(s,'Hosted a neighborhood open house: '+money(gain)+' in sales and +8 reputation.');
    return {ok:true,message:'Open house brought in '+money(gain-cost)+' profit and +8 reputation.',gain};
  }
  function prepareCost(s){return Math.max(75,Math.round(totals(s).revenue*5));}
  function prepare(s){
    if(s.prepared)return fail('Your businesses are already prepared.');
    if(event(s).kind!=='rain')return fail('Weather preparation is only needed during rain.');
    const c=prepareCost(s);if(s.cash<c)return fail('Not enough cash yet.');
    s.cash-=c;s.prepared=true;log(s,'Prepared all businesses for '+event(s).name.toLowerCase()+'.');
    return ok('Awnings out and equipment covered. Weather losses reduced.');
  }
  function claim(s,id){
    const m=MILESTONES.find(m=>m.id===id);
    if(!m||s.claimed.includes(id)||!m.test(s))return fail('Milestone reward unavailable.');
    s.claimed.push(id);s.cash+=m.reward;log(s,'Milestone: '+m.name+'. Received '+money(m.reward)+'.');
    return ok(m.name+': +'+money(m.reward)+'.');
  }
  const EVENT_LENGTH=40;
  function tick(s,dt){
    if(!Number.isFinite(dt)||dt<=0)return [];
    const changes=[];
    let left=dt;
    while(left>1e-8){
      const step=Math.min(left,EVENT_LENGTH-s.eventTime);
      const t=totals(s);
      s.cash+=t.net*step;s.total+=t.revenue*step;
      for(const p of Object.values(s.properties))if(p.open)s.rep+=step*.09*(PRICES[p.price]||PRICES.standard).rep;
      s.time+=step;s.eventTime+=step;s.promoCooldown=Math.max(0,s.promoCooldown-step);
      left-=step;
      if(s.cash<0){
        // Emergency closure prevents an unrecoverable debt spiral.
        for(const p of Object.values(s.properties))p.open=false;
        s.managers={};s.cash=0;
        s.properties[Object.keys(s.properties)[0]].open=true;
        log(s,'Cash ran out. Your team was released and one business remains open to rebuild.');
        changes.push('bankrupt');
      }
      if(s.eventTime>=EVENT_LENGTH-1e-8){
        s.eventTime=0;s.eventIndex=(s.eventIndex+1)%EVENTS.length;
        s.event=EVENTS[s.eventIndex].id;s.prepared=false;
        log(s,event(s).name+'.');changes.push(s.event);
      }
    }
    return changes;
  }
  function save(storage,s){
    try{s.savedAt=Date.now();storage.setItem(KEY,JSON.stringify(s));return true;}catch(e){return false;}
  }
  function load(storage){
    try{
      const raw=storage.getItem(KEY);if(!raw)return null;
      const s=JSON.parse(raw);
      if(!s||s.version!==1||!Number.isFinite(s.cash)||s.cash<0||!s.properties||typeof s.properties!=='object'||!s.managers||typeof s.managers!=='object')return null;
      const base=create();
      const out=Object.assign(base,s);
      out.properties={};out.managers={};
      for(const b of BUSINESSES){
        const p=s.properties[b.id];
        if(p&&Number.isInteger(p.level)&&p.level>=1&&p.level<=MAX_LEVEL)out.properties[b.id]={level:p.level,open:p.open!==false,price:PRICES[p.price]?p.price:'standard'};
      }
      if(!Object.keys(out.properties).length)return null;
      const used=new Set();
      for(const m of MANAGERS){
        const t=s.managers[m.id];
        if(typeof t==='string'){out.managers[m.id]=out.properties[t]&&!used.has(t)?t:'';if(out.managers[m.id])used.add(t);}
      }
      for(const k of ['total','time','rep','eventTime','promoCooldown'])if(!Number.isFinite(out[k])||out[k]<0)out[k]=0;
      if(out.eventTime>=EVENT_LENGTH)out.eventTime=0;
      if(!EVENTS.some(e=>e.id===out.event))out.event='sun';
      out.eventIndex=EVENTS.findIndex(e=>e.id===out.event);
      out.claimed=Array.isArray(out.claimed)?out.claimed.filter(id=>MILESTONES.some(m=>m.id===id)):[];
      out.log=Array.isArray(out.log)?out.log.filter(x=>x&&typeof x.text==='string').slice(0,40):[];
      out.speed=[1,2,3].includes(out.speed)?out.speed:1;
      return out;
    }catch(e){return null;}
  }
  function offline(s,now=Date.now()){
    const seconds=Math.min(7200,Math.max(0,(now-(s.savedAt||now))/1000));
    if(seconds<60)return 0;
    const gain=Math.max(0,totals(s).net*seconds*.5);
    s.cash+=gain;s.total+=gain;
    if(gain>0)log(s,'While you were away, your businesses earned '+money(gain)+'.');
    return gain;
  }
  function money(n){
    const sign=n<0?'-':'';n=Math.abs(n||0);
    if(n>=1e9)return sign+'$'+(n/1e9).toFixed(2)+'B';
    if(n>=1e6)return sign+'$'+(n/1e6).toFixed(2)+'M';
    if(n>=100000)return sign+'$'+(n/1000).toFixed(1)+'K';
    return sign+'$'+Math.floor(n).toLocaleString('en-US');
  }
  const api={KEY,MAX_LEVEL,BUSINESSES,MANAGERS,EVENTS,PRICES,MILESTONES,EVENT_LENGTH,create,biz,mgr,event,day,owned,upgradeCost,managerFor,finance,totals,buy,upgrade,hire,assign,dismiss,toggle,setPrice,promoCost,promote,prepareCost,prepare,claim,tick,save,load,offline,money};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Tycoon=api;
})(typeof window!=='undefined'?window:globalThis);
