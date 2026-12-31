const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E16 maintenance comes from embodied construction and actual worker repair with conserved inputs',()=>{
 const x=run(17,5,{mixedStart:true,policyMode:'E16'});a.equal(x.policyMode,'E16');let work=0,stone=0;
 for(const c of x.checkpoints)for(const r of c.realms){a.ok(c.conserved);a.ok(r.buildingMaintenance);
  const m=r.buildingMaintenance;for(const k of ['wood','stone','iron']){a.ok(m.paid[k]<=m.due[k]+1e-8);a.ok(Math.abs(m.due[k]-m.paid[k]-m.outstanding[k])<1e-6);}
  work+=m.workerSeconds;stone+=m.paid.stone;
  a.ok((r.workerJobs.maintenanceWorkers||0)>=0);
 }
 a.ok(work>0&&stone>0);
});
