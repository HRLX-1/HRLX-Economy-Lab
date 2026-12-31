const {test}=require('node:test'),a=require('node:assert/strict'),{Population}=require('../lab/population.cjs'),rules=require('../lab/population-parameters.json');
test('recruitment moves an existing resident, uses actual training work, and cannot duplicate a debit',()=>{
 const r={civilians:3,workers:5,military:2},p=new Population(r,rules);let debits=0;
 a.equal(p.begin('military',0,()=>true),false);
 a.equal(p.begin('military',1,()=>{debits++;return true}),true);
 a.equal(p.total(),10);a.equal(r.civilians,2);a.equal(r.military,2);
 a.equal(p.begin('military',1,()=>{debits++;return true}),false);a.equal(debits,1);
 p.work('military',0,100000);a.equal(r.military,2);
 p.work('military',1,rules.training.military.work-1);a.equal(r.military,2);
 p.work('military',1,1);a.equal(r.military,3);a.equal(p.total(),10);
});
test('failed equipment debit leaves human and resource transaction untouched; slots scale with training facilities',()=>{
 const r={civilians:6,workers:4,military:0},p=new Population(r,rules);
 a.equal(p.begin('military',2,()=>false),false);a.equal(r.civilians,6);
 for(let i=0;i<4;i++)a.equal(p.begin('military',4,()=>true),true);
 a.equal(p.total(),10);a.equal(p.begin('military',4,()=>true),false);
 p.work('military',4,rules.training.military.work);a.equal(r.military,4);a.equal(p.total(),10);
});
test('upkeep uses actual headcount, including trainees, without artificial force limit',()=>{
 const r={civilians:2,workers:5,military:10000},p=new Population(r,rules);
 a.equal(p.begin('worker',1,()=>true),true);
 const d=p.upkeep(3600);
 a.equal(d.gold,10000*rules.militaryUpkeep.goldPerHour);
 a.equal(d.wood,10000*rules.militaryUpkeep.woodPerHour);
 a.equal(d.traineeFood,rules.traineeFoodPerSecond*3600);
});
