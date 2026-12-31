const {test}=require('node:test'),a=require('node:assert/strict'),{observeProvision,assessProvision}=require('../lab/observed-provision.cjs');
test('actual observed food decline can outweigh a currently affordable recruit',()=>{
 const history=[];observeProvision(history,{time:0,stock:2000},1200);observeProvision(history,{time:1200,stock:500},1200);
 const q=assessProvision({history,stock:500,hireFood:60,horizon:1200,extraDemandPerSecond:.02,pendingExtraPerSecond:.02});
 a.equal(q.allowed,false);a.equal(q.netPerSecond,-1.25);a.ok(q.projectedStock<0);
});
test('funded reserves or positive delivery can support recruitment, without army cap',()=>{
 const history=[{time:0,stock:100},{time:1200,stock:200}];
 const q=assessProvision({history,stock:200,hireFood:60,horizon:1200,extraDemandPerSecond:.02,pendingExtraPerSecond:0});
 a.equal(q.allowed,true);a.equal(q.projectedStock,216);
 a.equal(assessProvision({history:[],stock:0,hireFood:60,horizon:1200,extraDemandPerSecond:.02,pendingExtraPerSecond:0}).known,false);
});
test('observations retain one actual crop cycle with a boundary sample, not infinite history',()=>{
 const h=[];for(let t=0;t<=3600;t+=60)observeProvision(h,{time:t,stock:100+t/60},1200);
 a.equal(h.length,21);a.equal(h[0].time,2400);a.equal(h.at(-1).time,3600);
});
const {run}=require('../lab/flow.cjs');
test('observed realm provisioning survives exact restore, with real discretionary decisions',()=>{
 const opts={mixedStart:true,policyMode:'E41'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400}),resume=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(JSON.stringify(full.snapshot),JSON.stringify(resume.snapshot));
 const military=full.checkpoints.at(-1).realms.find(r=>r.profile==='military');
 a.ok(military.observedProvisionSamples>0&&military.observedProvisionDeferred>0);
 a.ok(full.checkpoints.every(c=>c.conserved));
});
