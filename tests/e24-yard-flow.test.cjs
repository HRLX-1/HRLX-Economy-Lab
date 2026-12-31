const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E24 workshop output is an actual construction service with real use, material ledger and worker allocation',()=>{
 const r=run(17,5,{mixedStart:true,policyMode:'E24'});a.equal(r.policyMode,'E24');let used=0,work=0;
 for(const c of r.checkpoints)for(const x of c.realms){a.ok(c.conserved);if(x.materialYard){used+=Object.values(x.materialYard.fulfilled).reduce((n,q)=>n+q,0);work+=x.materialYard.workerSeconds;for(const k of ['wood','stone','iron'])a.ok(x.materialYard.fulfilled[k]<=x.materialYard.prepared[k]+x.materialYard.directPrepared[k]+1e-6);}}
 a.ok(used>0);a.ok(work>0);
});
test('E24 preserves prepared inventory and allocated work through state save and resume',()=>{
 const opts={mixedStart:true,policyMode:'E24'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});
 a.ok(part.snapshot.state.yards.some(([id,y])=>y.workerSeconds>0));const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(full.snapshot.sha256,resumed.snapshot.sha256);
});
