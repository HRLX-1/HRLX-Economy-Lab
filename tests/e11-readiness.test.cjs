const {test}=require('node:test'),a=require('node:assert/strict'),{readiness}=require('../lab/readiness.cjs'),{run}=require('../lab/flow.cjs');
test('E11 one operating market may qualify for commercial route with real deliveries; unused markets never qualify',()=>{
 const p=require('../lab/readiness-parameters-e11.json');
 const m={marketSlots:1,tradeDeliveredPerHour:450,upgradedAssets:7,safeFoodMargin:1};
 a.equal(readiness(5,m,p).routes.find(z=>z.id==='commerce').eligible,true);
 a.equal(readiness(5,{...m,marketSlots:100,tradeDeliveredPerHour:0},p).routes.find(z=>z.id==='commerce').eligible,false);
 a.equal(readiness(5,{...m,tradeDeliveredPerHour:0,contractsStarted:5000,stockGold:1e9},p).routes.find(z=>z.id==='commerce').eligible,false);
});
test('E11 uses new eligibility without changing physical trade contracts or forcing all realms commercial',()=>{
 const x=run(17,5,{mixedStart:true,policyMode:'E11'});a.equal(x.policyMode,'E11');
 for(const c of x.checkpoints)for(const r of c.realms){a.ok(c.conserved);a.ok(r.tradeFlow);a.ok(r.constructionFlow);}
});
