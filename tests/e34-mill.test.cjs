const {test}=require('node:test'),a=require('node:assert/strict'),{millNear,millRates,chooseMillSite,farmPosition}=require('../lab/mill-service.cjs');
const p={radius:7,size:2,farmSize:3,multiplier:1.2};
test('a completed mill serves farms in physical proximity only, multiple mills never stack',()=>{
 const f={x:0,z:0},rates={prepare:1,tend:1,harvest:1,growth:1,yield:1.1,transport:1};
 const mills=[{x:3,z:0},{x:0,z:3}];a.ok(millNear(f,mills,p));a.equal(millNear({x:20,z:20},mills,p),false);
 a.ok(Math.abs(millRates(rates,f,mills,p,'yield').yield-1.32)<1e-9);a.equal(millRates(rates,f,mills,p,'harvest').harvest,1.2);a.equal(millRates(rates,f,mills,p,'harvest').growth,1);a.equal(millRates(rates,{x:30,z:30},mills,p,'yield').yield,1.1);
});
test('a mill site cannot overlap a farm or existing mill, selects useful uncovered plots',()=>{
 const farms=[{...farmPosition(0),weight:3},{...farmPosition(1),weight:4},{...farmPosition(2),weight:5}];
 const m=chooseMillSite(farms,[],p);a.ok(m&&m.coveredWeight>=7);const next=chooseMillSite(farms,[m],p);a.ok(next===null||next.coveredWeight<m.coveredWeight);
});
const {run}=require('../lab/flow.cjs');
test('E34 mills are real completed construction, improve only nearby harvests and persist configuration',()=>{
 const opts={mixedStart:true,policyMode:'E34'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);
 let mills=0,extra=0;for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms){a.equal(r.buildings.mill,r.millSites.length);mills+=r.buildings.mill;extra+=r.millExtraHarvest;}}
 a.ok(mills>0);a.ok(extra>0);
 const a1=run(17,5,{mixedStart:true,policyMode:'E34a'});a.ok(a1.checkpoints.every(c=>c.realms.every(r=>r.millExtraHarvest===0)));
});
