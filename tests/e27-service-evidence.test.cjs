const {test}=require('node:test'),a=require('node:assert/strict'),{industrialActiveRate}=require('../lab/industrial-readiness.cjs'),{run}=require('../lab/flow.cjs');
test('completed industrial throughput uses actual active prep and delivery instead of unrelated assembly or waiting',()=>{
 const yard={fulfilled:{wood:800,stone:400,iron:0},serviceProjectSeconds:7200,serviceActiveSeconds:2400};
 a.equal(industrialActiveRate(4800,yard),1800);a.equal(industrialActiveRate(500,yard),500);
 a.equal(industrialActiveRate(4800,{...yard,fulfilled:{wood:0,stone:0,iron:0}}),0);
 a.equal(industrialActiveRate(4800,{...yard,serviceActiveSeconds:0}),0);
});
test('E27 measures real material service including pre-reservation prep, and persists active time',()=>{
 const opts={mixedStart:false,policyMode:'E27'},full=run(21,5,{...opts,saveAt:18000}),part=run(21,5,{...opts,saveAt:14400});
 const resumed=run(21,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(resumed.snapshot.sha256,full.snapshot.sha256);let active=0;for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms)if(r.materialYard){a.ok(r.materialYard.serviceActiveSeconds<=c.hours*3600+1e-7);active+=r.materialYard.serviceActiveSeconds;}}
 a.ok(active>0);
});
