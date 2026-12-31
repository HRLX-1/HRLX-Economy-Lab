const {test}=require('node:test'),a=require('node:assert/strict'),{readiness}=require('../lab/readiness.cjs'),{run}=require('../lab/flow.cjs');
test('E22 industry qualifies by actually delivered materials, not idle depot count or forced relay',()=>{
 const p=require('../lab/readiness-parameters-e22.json');
 const m={materialDeliveredPerHour:1700,depotSlots:0,upgradedAssets:7,safeFoodMargin:1};
 a.equal(readiness(5,m,p).routes.find(z=>z.id==='industry').eligible,true);
 a.equal(readiness(5,{...m,depotSlots:100,materialDeliveredPerHour:0},p).routes.find(z=>z.id==='industry').eligible,false);
 a.equal(readiness(5,{...m,materialDeliveredPerHour:0,stockWood:1e9},p).routes.find(z=>z.id==='industry').eligible,false);
});
test('E22 retains alternative routes, actual depot transport, and population/stock conservation',()=>{
 const x=run(34,5,{mixedStart:true,policyMode:'E22'});a.equal(x.policyMode,'E22');for(const c of x.checkpoints)for(const r of c.realms){a.ok(c.conserved);a.ok(r.tradeFlow);a.ok(r.constructionFlow);}
});
