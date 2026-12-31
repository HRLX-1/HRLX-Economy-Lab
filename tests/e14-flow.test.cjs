const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E14 tests the witnessed early shortage rather than relying on average food output',()=>{
 const late=run(21,5,{mixedStart:true,policyMode:'E13',traceFood:true}),early=run(21,5,{mixedStart:true,policyMode:'E14',traceFood:true});
 a.ok(late.foodEvents.some(x=>x.profile==='agricultural'&&x.foodForecast.margin>0));a.equal(early.policyMode,'E14');
 const deficiency=x=>x.checkpoints.at(-1).realms.reduce((n,r)=>n+r.unmet.food,0);
 a.ok(deficiency(early)<deficiency(late));
});
