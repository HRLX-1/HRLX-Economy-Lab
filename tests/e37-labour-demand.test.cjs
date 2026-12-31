const {test}=require('node:test'),a=require('node:assert/strict'),{foodStaffNeeded,jobPlan,provisionRecruitment}=require('../lab/labour-demand.cjs');
test('planned food workers reflect actual delivery and needs, not idle land slots',()=>{
 const x=foodStaffNeeded({slots:12,needPerSecond:3,delivery:n=>n*.7});a.equal(x,5);
 a.equal(foodStaffNeeded({slots:12,needPerSecond:0,delivery:n=>n*.7}),0);
});
test('planned hire uses funded raw work and active other work, not the unoccupied physical capacity',()=>{
 const j=jobPlan({food:5,raw:{wood:2,stone:0},previous:{food:5,wood:9,stone:8,merchants:4,maintenanceWorkers:1},merchantNeed:1,projectWorkers:2,traineeWorkers:1});a.equal(j.total,12);
});
test('army training can deliberately use a funded reserve without a fixed army cap; no credit for hidden future food',()=>{
 const x={stock:200,hireFood:60,delivered:2,demand:3,extraDemand:.045,horizon:1200};a.equal(provisionRecruitment(x).allowed,false);
 a.equal(provisionRecruitment({...x,stock:2000}).allowed,true);a.equal(provisionRecruitment({...x,delivered:4}).allowed,true);
});
const {run}=require('../lab/flow.cjs');
test('E37 reconciles optional hiring and provisioning decisions on exact world resume',()=>{
 const opts={mixedStart:false,policyMode:'E37'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);
 let decisions=0;for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms){a.ok(r.deferredHireSamples<=r.hiringDecisionSamples);a.ok(r.deferredRecruitSamples<=r.provisionDecisionSamples);decisions+=r.hiringDecisionSamples;}}a.ok(decisions>0);
});
