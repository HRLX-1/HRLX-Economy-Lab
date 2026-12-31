const {test}=require('node:test'),a=require('node:assert/strict'),{FarmCycle}=require('../lab/farm-cycle.cjs'),{ResourceLedger}=require('../lab/core.cjs'),p=require('../lab/farm-cycle-parameters.json'),{allocateCropWork}=require('../lab/crop-allocation.cjs'),{run}=require('../lab/flow.cjs');
test('a field with delivered harvest is prioritized over another field waiting on biological growth',()=>{
 const l=new ResourceLedger({realm:{food:20}}),first=new FarmCycle(l,'realm','first',3,p,15),second=new FarmCycle(l,'realm','second',3,p,15);
 first.preplantExisting();for(const q of first.plots){q.age=100;q.left=0;}l.add(second.field,'food',100,'test harvested food');
 const rates={prepare:1,tend:1,harvest:1,growth:1,yield:1,transport:1},plan=allocateCropWork([first,second],1,30,rates,false);
 a.equal(plan.get(first),0);a.equal(plan.get(second),1);
 for(let i=0;i<5;i++)for(const [f,n] of plan)f.step(n,30,rates,false);
 a.ok(second.delivered>0);a.equal(first.planted,3);a.ok(l.check());
});
test('E29 conserves real labour, crop and snapshots, with actual early food output',()=>{
 const opts={mixedStart:false,policyMode:'E29'},full=run(21,5,{...opts,saveAt:18000}),part=run(21,5,{...opts,saveAt:14400});
 const resumed=run(21,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);
 for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms)a.ok(Object.values(r.workerJobs).reduce((n,v)=>n+v,0)<=r.workers);}
});
