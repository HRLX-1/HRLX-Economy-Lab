const {test}=require('node:test'),a=require('node:assert/strict'),{foodPlan}=require('../lab/food-dispatch.cjs');
test('existing harvested food and a real crop-cycle reserve guide voluntary sowing, without destroying existing food',()=>{
 const x={stock:10000,incoming:0,fieldFood:200,demandPerSecond:2,cycleSeconds:1200,riskRequired:500,projectFood:200,fundedInnFood:100,publishedFood:0,physicalSlots:20,delivery:n=>n*.5,risky:false};
 const p=foodPlan(x);a.equal(p.newPlanting,false);a.equal(p.staff,4);a.equal(p.reserve,2700);
 const low=foodPlan({...x,stock:100,incoming:0,fieldFood:0});a.equal(low.newPlanting,true);a.ok(low.staff>4);
 const order=foodPlan({...x,stock:2800,publishedFood:1000});a.equal(order.newPlanting,true);a.ok(order.staff>4);
});
test('actual imminent shortage keeps all physical food jobs available and never forces a planting pause',()=>{
 const p=foodPlan({stock:0,incoming:0,fieldFood:100,demandPerSecond:2,cycleSeconds:1200,riskRequired:800,projectFood:0,fundedInnFood:0,publishedFood:0,physicalSlots:8,delivery:n=>n*.5,risky:true});
 a.equal(p.newPlanting,true);a.equal(p.staff,8);
});
const {run}=require('../lab/flow.cjs');
test('E38 food choice keeps fields and reserves across exact save/resume, no hidden resource limits',()=>{
 const opts={mixedStart:true,policyMode:'E38'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400}),resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);
 let pauses=0;for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms){pauses+=r.pausedPlantingSamples;a.ok(Object.values(r.workerJobs).reduce((a,b)=>a+b,0)<=r.workers);}}a.ok(pauses>0);
});
