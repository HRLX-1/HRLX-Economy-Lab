const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E05 population transfers conserve each cohort, no instant creation of workers or soldiers',()=>{
 const x=run(17,5,{mixedStart:false,policyMode:'E05'});
 a.equal(x.policyMode,'E05');
 for(const c of x.checkpoints)for(const r of c.realms){
  const d=r.demographics;
  a.ok(c.conserved);a.ok(d);
  a.equal(r.workers+r.military+r.civilians+d.trainees,d.startPopulation+d.arrivals-d.departures);
  a.equal(r.workers,5+d.completed.worker);
  a.equal(r.military,2+d.completed.military);
  a.ok(r.workerJobs.instructors>=0);
  a.ok(d.militaryWagesDue>=d.militaryWagesPaid-1e-8);
  a.ok(d.militaryRepairDue>=d.militaryRepairPaid-1e-8);
 }
});
