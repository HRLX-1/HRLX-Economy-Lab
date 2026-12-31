const {test}=require('node:test'),a=require('node:assert/strict'),{Population}=require('../lab/population.cjs'),rules=require('../lab/population-parameters.json'),u=require('../lab/unit-profession-parameters.json'),{chooseMilitaryVariant}=require('../lab/profession-policy.cjs');
const p={...rules,training:{...rules.training,trader:u.trainingVariants.trader},trainingVariants:u.trainingVariants};
test('typed recruits use exact material baskets and real work, no population duplication',()=>{
 const r={workers:5,military:2,civilians:5,traders:0,militaryTypes:{swordsman:2,archer:0,guard:0}},a1=new Population(r,p);let paid;
 a.equal(a1.begin('military',2,c=>{paid=c;return true;},'archer'),true);a.deepEqual(paid,{wood:35,gold:30});a.equal(a1.begin('trader',1,c=>{paid=c;return true;},'trader'),true);a.deepEqual(paid,{food:50,wood:30});
 a.equal(a1.total(),12);a.equal(a1.work('military',1,360),0);a.equal(a1.work('military',1,24),1);a.equal(r.militaryTypes.archer,1);a.equal(a1.work('trader',1,384),1);a.equal(r.traders,1);a.equal(a1.total(),12);
});
test('military variants require a functioning training site and the actual cost, no forced type',()=>{
 const input={variants:u.trainingVariants,slots:{guardhouse:1,barracks:2},queue:[],counts:{guard:0,swordsman:2,archer:0},afford:c=>!!c.wood};
 a.equal(chooseMilitaryVariant(input),'archer');a.equal(chooseMilitaryVariant({...input,slots:{guardhouse:1,barracks:0}}),null);
 a.throws(()=>new Population({workers:0,civilians:1,military:0},p).begin('worker',1,()=>true,'archer'));
});
const {run}=require('../lab/flow.cjs');
test('actual professional recruitment and cargo physical delivery survive exact world restore',()=>{
 const opts={mixedStart:true,policyMode:'E40'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400}),resume=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(JSON.stringify(full.snapshot),JSON.stringify(resume.snapshot));
 const rs=full.checkpoints.at(-1).realms;
 a.ok(rs.some(r=>r.traders>0&&r.traderDelivered>0));
 a.ok(rs.every(r=>Object.values(r.militaryTypes).reduce((n,v)=>n+v,0)===r.military));
 a.ok(full.checkpoints.every(c=>c.conserved));
});
