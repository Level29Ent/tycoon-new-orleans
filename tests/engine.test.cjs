const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../public/engine.js');
test('new game starts with a profitable beignet café',()=>{
 const s=E.create();assert.equal(s.cash,1200);assert.equal(E.owned(s),1);
 E.tick(s,10);assert.ok(s.cash>1200);assert.equal(E.day(s),2);
});
test('purchases, upgrades, managers and pricing affect cash flow',()=>{
 const s=E.create();assert.equal(E.buy(s,'mardi').ok,false);
 assert.ok(E.buy(s,'poboy').ok);assert.equal(E.buy(s,'poboy').ok,false);
 s.cash=2000;
 const before=E.totals(s).revenue;
 assert.ok(E.upgrade(s,'beignet').ok);assert.ok(E.totals(s).revenue>before);
 assert.ok(E.hire(s,'nia').ok);assert.equal(E.managerFor(s,'beignet').id,'nia');
 assert.ok(E.assign(s,'nia','poboy').ok);assert.equal(E.managerFor(s,'poboy').id,'nia');
 assert.ok(E.setPrice(s,'poboy','premium').ok);
 E.toggle(s,'poboy');assert.equal(E.finance(s,'poboy').revenue,0);
 E.dismiss(s,'nia');assert.equal(E.managerFor(s,'poboy'),null);
});
test('weather, preparation, promotions and milestones',()=>{
 const s=E.create();s.cash=10000;E.buy(s,'bayou');E.tick(s,40);assert.equal(s.event,'rain');
 const before=E.totals(s).revenue;assert.ok(E.prepare(s).ok);
 assert.ok(E.totals(s).revenue>before);
 assert.ok(E.promote(s).ok);assert.equal(E.promote(s).ok,false);
 E.buy(s,'poboy');assert.ok(E.claim(s,'first').ok);assert.equal(E.claim(s,'first').ok,false);
});
test('save, restore, offline earnings and corrupt saves',()=>{
 const m=new Map(),st={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};
 const s=E.create();E.buy(s,'poboy');assert.ok(E.save(st,s));
 const l=E.load(st);assert.equal(E.owned(l),2);
 assert.ok(E.offline(l,l.savedAt+120000)>0);
 m.set(E.KEY,'broken');assert.equal(E.load(st),null);
});
test('a new player can progress to owning all seven businesses',()=>{
 const s=E.create();let elapsed=0;
 while(E.owned(s)<7&&elapsed<3600){
  E.tick(s,5);elapsed+=5;
  for(const m of E.MILESTONES)if(m.test(s)&&!s.claimed.includes(m.id))E.claim(s,m.id);
  const next=E.BUSINESSES.find(b=>!s.properties[b.id]);
  if(next&&s.cash>=next.cost){E.buy(s,next.id);continue;}
  const manager=E.MANAGERS.find(m=>s.managers[m.id]===undefined&&s.properties[m.specialty]&&s.cash>=m.cost+ (next?next.cost*.25:0));
  if(manager){E.hire(s,manager.id);continue;}
  // Save for the next acquisition, upgrading only when the purchase is distant.
  const cheapest=Object.keys(s.properties).sort((a,b)=>E.upgradeCost(s,a)-E.upgradeCost(s,b))[0];
  if(next&&E.upgradeCost(s,cheapest)<next.cost*.3&&s.cash>E.upgradeCost(s,cheapest)*2)E.upgrade(s,cheapest);
 }
 assert.equal(E.owned(s),7);assert.ok(s.won);
 console.log('Campaign completed in simulated seconds:',elapsed);
});
