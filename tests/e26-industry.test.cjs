const {test}=require('node:test'),a=require('node:assert/strict'),{industrialServiceRate}=require('../lab/industrial-readiness.cjs');
test('industrial capacity requires actual completed prepared service; raw extraction alone cannot qualify',()=>{
 a.equal(industrialServiceRate(3000,null),0);
 a.equal(industrialServiceRate(3000,{fulfilled:{wood:0,stone:0,iron:0},serviceProjectSeconds:100}),0);
 a.equal(industrialServiceRate(3000,{fulfilled:{wood:100,stone:100,iron:0},serviceProjectSeconds:720}),1000);
 a.equal(industrialServiceRate(500,{fulfilled:{wood:100,stone:100,iron:0},serviceProjectSeconds:720}),500);
});
const {run}=require('../lab/flow.cjs');
test('E26 qualified industry routes prove service and use no raw-only criterion',()=>{
 const full=run(17,5,{mixedStart:true,policyMode:'E26',saveAt:18000}),part=run(17,5,{mixedStart:true,policyMode:'E26',saveAt:14400});
 const resumed=run(17,5,{mixedStart:true,policyMode:'E26',resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(resumed.snapshot.sha256,full.snapshot.sha256);let count=0;
 for(const c of full.checkpoints)for(const r of c.realms){a.ok(c.conserved);
  if(r.materialYard?.serviceProjectSeconds>0)count++;
  for(const s of r.stages)for(const q of s.qualification?.routes||[])if(q.id==='industry'&&q.eligible){a.ok(q.checks.some(k=>k.metric==='industrialServicePerHour'&&k.ok));a.ok(!q.checks.some(k=>k.metric==='materialDeliveredPerHour'));}
 }
 a.ok(count>0);
});
