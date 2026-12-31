const {test}=require('node:test'),a=require('node:assert/strict'),{Infrastructure}=require('../lab/infrastructure.cjs'),p=require('../lab/service-infrastructure-parameters.json'),{ResourceLedger}=require('../lab/core.cjs'),{FoodService}=require('../lab/food-service.cjs'),f=require('../lab/food-service-parameters.json'),{CivicCounter}=require('../lab/civic-counter.cjs'),c=require('../lab/civic-service-parameters.json');
test('an actual paid service upgrade requires construction work and increases only its physical staff positions',()=>{
 const i=new Infrastructure(p.definitions),id=i.add('shop','R0');a.equal(i.capacity(id,'R0'),2);a.equal(i.beginUpgrade(id,'R0',1,()=>true),false);let paid;
 a.equal(i.beginUpgrade(id,'R0',2,c=>{paid=c;return true}),true);a.deepEqual(paid,{wood:120,stone:40});a.equal(i.work(id,'R0',1,89),false);a.equal(i.capacity(id,'R0'),2);a.equal(i.work(id,'R0',1,1),true);a.equal(i.capacity(id,'R0'),3);
});
test('higher physical service positions never mint inputs or payment without a resident and actual service work',()=>{
 const l=new ResourceLedger({realm:{food:1000,wood:1000,gold:200},hh:{gold:100}}),b=new FoodService(l,'realm','b',f);b.deliver(3,1000,6);
 const n=b.process(3,60,3);a.ok(n>2*60*f.foodPerWorkerSecond*f.yield);a.ok(l.check());
 const s=new CivicCounter(l,'realm','s','shop',c);s.deliver(2,1000,6,30,{});const z=s.serve('hh',30,3,60,1,3);a.ok(z.visits>12);a.ok(l.check());
});
const {run}=require('../lab/flow.cjs');
test('service assets use their completed capacity and real activity, exact world snapshot on resume',()=>{
 const opts={mixedStart:true,policyMode:'E39'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400}),resume=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resume.snapshot.sha256,full.snapshot.sha256);let count=0;
 for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms){for(const v of r.civicCounters||[]){const a1=r.assets.find(a=>a.id===v.assetId);a.ok(a1);a.equal(v.level,a1.level);a.equal(v.slots,p.definitions[a1.type].capacity[a1.level-1]);count++;}for(const v of r.foodServices||[]){a.equal(v.slots,p.definitions.bakery.capacity[v.level-1]);}}}a.ok(count>0);
});
