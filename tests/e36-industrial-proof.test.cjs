const {test}=require('node:test'),a=require('node:assert/strict'),{completedServiceEvidence,industrialProvenCapacity}=require('../lab/industrial-proof.cjs');
test('real completed workshop service includes work for material prepared before project; no service no evidence',()=>{
 const bounds={wood:.6,stone:1.2,iron:1.8};
 const s={completed:true,elapsed:300,preparedFromPool:{wood:200},workshopPrepared:{stone:100}};
 const e=completedServiceEvidence(s,bounds,1,.7);a.equal(e.units,300);a.ok(e.seconds>300);a.ok(e.rate>0);a.equal(completedServiceEvidence({...s,completed:false},bounds,1,.7),null);
});
test('no compulsory ongoing raw production when proved capability and usable known supply exist; no idle-building proof',()=>{
 a.equal(industrialProvenCapacity({peak:1800,slots:2,workers:10,knownSupply:2300,workshopCapacity:2100}),1800);
 a.equal(industrialProvenCapacity({peak:1800,slots:2,workers:10,knownSupply:600,workshopCapacity:2100}),600);
 a.equal(industrialProvenCapacity({peak:0,slots:20,workers:100,knownSupply:5000,workshopCapacity:5000}),0);
 a.equal(industrialProvenCapacity({peak:1800,slots:0,workers:10,knownSupply:5000,workshopCapacity:5000}),0);
});
const {run}=require('../lab/flow.cjs');
test('proved industrial capacity persists with completed work and exact world resume',()=>{
 const opts={mixedStart:true,policyMode:'E36'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);
 let count=0;for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms){if(r.materialYard?.provenPeak){count++;a.ok(r.metrics.industrialServicePerHour<=r.materialYard.provenPeak.rate+1e-8);}else a.equal(r.metrics.industrialServicePerHour,0);}}a.ok(count>0);
});
