const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{FarmCycle}=require('../lab/farm-cycle.cjs'),p=require('../lab/farm-cycle-parameters.json'),{run}=require('../lab/flow.cjs');
test('existing crop prehistory has staggered planted plots but real seed debit and no free harvested food',()=>{
 const l=new ResourceLedger({r:{food:20}}),f=new FarmCycle(l,'r','existing',3,p,15);a.equal(f.preplantExisting(),3);a.equal(l.stock('r','food'),14);a.equal(l.stock(f.field,'food'),0);a.equal(f.seedUsed,6);a.equal(f.planted,3);a.equal(f.harvested,0);
 a.ok(f.plots[0].age<f.plots[1].age&&f.plots[1].age<f.plots[2].age);a.equal(f.preplantExisting(),0);a.ok(l.check());
});
test('E15 only changes established initial farms, not a new caravan or any resource grant',()=>{
 const e=run(21,5,{mixedStart:true,policyMode:'E14'}),f=run(21,5,{mixedStart:true,policyMode:'E15'});a.equal(f.policyMode,'E15');
 const deficit=x=>x.checkpoints.at(-1).realms.reduce((n,r)=>n+r.unmet.food,0);
 a.ok(deficit(f)<deficit(e));
 const c=run(21,5,{mixedStart:false,policyMode:'E14'}),d=run(21,5,{mixedStart:false,policyMode:'E15'});for(let i=0;i<c.checkpoints.length;i++){const x=c.checkpoints[i],y=d.checkpoints[i];a.deepEqual(x.world,y.world);a.deepEqual(x.realms.map(r=>[r.stage,r.stock,r.tradeFlow,r.unmet]),y.realms.map(r=>[r.stage,r.stock,r.tradeFlow,r.unmet]));}
});
