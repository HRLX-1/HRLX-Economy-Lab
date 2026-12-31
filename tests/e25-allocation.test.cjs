const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{FarmCycle}=require('../lab/farm-cycle.cjs'),p=require('../lab/farm-cycle-parameters.json'),{run}=require('../lab/flow.cjs');
test('governor can pause new planting without losing planted crop or delivered food',()=>{
 const l=new ResourceLedger({realm:{food:20}}),f=new FarmCycle(l,'realm','f1',2,p,15);
 f.step(1,p.prepareWorkerSeconds/p.workFraction);a.equal(f.planted,1);
 const before=f.seedUsed;f.step(2,10000,undefined,false);f.step(2,10000,undefined,false);f.step(2,10000,undefined,false);
 a.equal(f.planted,1);a.equal(f.seedUsed,before);a.ok(f.delivered>0);a.ok(l.check());
 f.step(2,10000);a.ok(f.planted>1);
});
test('E25 does not reserve all six workers for surplus crops while known construction wood is missing',()=>{
 const old=run(17,5,{mixedStart:true,policyMode:'E24'}),now=run(17,5,{mixedStart:true,policyMode:'E25'});
 const prev=old.checkpoints.at(-1).realms.find(r=>r.profile==='industrial'),next=now.checkpoints.at(-1).realms.find(r=>r.profile==='industrial');
 a.equal(prev.stage,1);a.ok(prev.stock.food>prev.stock.wood);
 a.ok(next.produced.wood>prev.produced.wood,JSON.stringify({old:prev.produced.wood,next:next.produced.wood}));
 a.ok(next.stage>prev.stage);a.ok(now.checkpoints.every(c=>c.conserved));
});
test('E25 preserves field and workshop work across a resume',()=>{
 const opts={mixedStart:true,policyMode:'E25'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});
 const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(full.snapshot.sha256,resumed.snapshot.sha256);
});
