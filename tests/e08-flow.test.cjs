const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E08 responds to the exact cashless idle-bakery case rather than building hundreds of idle facilities',()=>{
 const old=run(34,24,{mixedStart:true,policyMode:'E07'}).checkpoints.at(-1).realms.find(r=>r.profile==='balanced');
 const next=run(34,24,{mixedStart:true,policyMode:'E08'}).checkpoints.at(-1).realms.find(r=>r.profile==='balanced');
 a.ok(next.buildings.bakery<old.buildings.bakery);
 a.ok(next.stage>old.stage);
});
