const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{CivicCounter,accrueDemand}=require('../lab/civic-counter.cjs'),p=require('../lab/civic-service-parameters.json');
test('shop and inn require real ingredients, transport, work and household payment; no duplicated material or gold',()=>{
 const l=new ResourceLedger({realm:{food:100,wood:100,gold:20},hh:{gold:10}}),s=new CivicCounter(l,'realm','shop1','shop',p);
 a.equal(s.serve('hh',3,2,60).visits,0);
 s.deliver(1,120,5,3,{wood:0,food:0});a.ok(s.inventory().wood>=6);
 const before=l.stock('realm','gold')+l.stock('hh','gold');
 a.equal(s.serve('hh',3,0,60).visits,0);
 const z=s.serve('hh',3,1,60);a.equal(z.visits,3);a.equal(z.consumed.wood,6);a.ok(z.wages>0);a.equal(l.stock('realm','gold')+l.stock('hh','gold'),before);a.ok(l.check());
 const inn=new CivicCounter(l,'realm','inn1','inn',p);inn.deliver(1,240,5,2,{wood:0,food:0});const meal=inn.serve('hh',2,1,60);a.equal(meal.visits,2);a.equal(meal.consumed.food,6);a.equal(meal.consumed.wood,2);a.ok(l.check());
});
test('bounded outstanding personal requests are not a stock cap; new demand requires residents',()=>{
 a.equal(accrueDemand(0,0,100,p.types.shop),0);a.ok(accrueDemand(0,10,10,p.types.shop)>0);a.equal(accrueDemand(0,10,1e6,p.types.shop),10);
});
const {run}=require('../lab/flow.cjs');
test('E30 pays shop and inn from household balances, preserves real inventory and all work on resume',()=>{
 const opts={mixedStart:false,policyMode:'E30'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);let shop=0,inn=0;
 for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms){for(const v of r.civicCounters||[]){if(v.type==='shop')shop+=v.visits;else inn+=v.visits;for(const [k,n] of Object.entries(v.consumed))a.ok(Math.abs((v.delivered[k]||0)-n-(v.inventory[k]||0))<1e-6);a.ok(v.wages<=v.serviceWorkerSeconds*p.wageGoldPerWorkerSecond+1e-7);}}}
 a.ok(shop>0);a.ok(inn>0);
});
