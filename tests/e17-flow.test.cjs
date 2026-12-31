const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E17 post-stage investments are optional, evidence-based and use the same material construction ledger',()=>{
 const x=run(17,24,{mixedStart:true,policyMode:'E17'});a.equal(x.policyMode,'E17');
 for(const c of x.checkpoints)for(const r of c.realms){a.ok(c.conserved);a.ok(r.postStageInvestments);for(const plan of r.postStageInvestments){a.ok(plan.reason);a.ok(plan.time>=r.stages.find(s=>s.stage===5).t);}a.ok(r.postStageCompleted<=r.postStageInvestments.length);}
});
