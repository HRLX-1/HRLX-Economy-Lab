const {test}=require('node:test'),a=require('node:assert/strict'),{materialPlan,marketMaterialTarget}=require('../lab/material-dispatch.cjs');
test('market reserve protects actual local raw need but does not turn published export bids into local demand',()=>{
 const x=materialPlan({seat:500,intent:0,prepared:450,maintenance:20,service:40,repair:0,marketReserve:100,published:1000,stock:500,pending:0,capacity:3,carry:10});
 a.equal(x.rawRequired,1110);a.equal(marketMaterialTarget(x,100),110);
});
test('ready construction inputs and incoming deliveries are not duplicate raw purchase needs',()=>{
 const x=materialPlan({seat:500,prepared:500,maintenance:5,service:10,marketReserve:100,published:0,stock:90,pending:20,capacity:3,carry:10});
 a.equal(marketMaterialTarget(x,100),100);a.equal(x.gap,0);
});
const {run}=require('../lab/flow.cjs');
test('aligned reserve E35 keeps actual trade settlement and save/resume conserved',()=>{
 const opts={mixedStart:true,policyMode:'E35'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});
 const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);a.ok(full.checkpoints.every(c=>c.conserved));
});
