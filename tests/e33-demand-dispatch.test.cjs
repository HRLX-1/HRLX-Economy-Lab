const {test}=require('node:test'),a=require('node:assert/strict'),{materialPlan,fundedPublishedQuantity}=require('../lab/material-dispatch.cjs');
test('prepared construction input cannot pay civic service or maintenance, incoming material avoids duplicate assignment',()=>{
 const p=materialPlan({seat:100,intent:50,prepared:80,maintenance:10,service:20,repair:0,published:0,marketReserve:0,stock:10,pending:10,capacity:8,carry:10});
 a.equal(p.rawRequired,50);a.equal(p.gap,30);a.equal(p.workers,3);
});
test('surplus is left intact and a new lawful public order or real project changes voluntary gathering demand',()=>{
 let p={seat:100,intent:0,prepared:0,maintenance:0,service:0,repair:0,published:0,marketReserve:100,stock:1000,pending:0,capacity:10,carry:10};
 a.equal(materialPlan(p).workers,0);a.ok(materialPlan({...p,intent:2000}).workers>0);a.ok(materialPlan({...p,published:1200}).workers>0);
 a.equal(fundedPublishedQuantity([{realm:'self',amount:100,funded:100},{realm:'other',amount:200,funded:50},{realm:'third',amount:80,funded:0}],'self'),50);
});
const {run}=require('../lab/flow.cjs');
test('E33 demand dispatch preserves worker accounting and exact resume, without limiting treasury balances',()=>{
 const opts={mixedStart:false,policyMode:'E33'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});
 const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);
 let idle=0;for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms){a.ok(Object.values(r.workerJobs).reduce((n,v)=>n+v,0)<=r.workers);idle+=r.idleWorkerSeconds;}}
 a.ok(idle>0);
});
