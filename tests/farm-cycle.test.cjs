const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{FarmCycle}=require('../lab/farm-cycle.cjs'),p=require('../lab/farm-cycle-parameters.json');
test('crop does not appear without seed, natural growth, tending and harvest labour; food is delivered once after transport',()=>{
 const l=new ResourceLedger({realm:{food:10}}),f=new FarmCycle(l,'realm','farm1',1,p,15);
 f.step(0,10000);a.equal(l.stock(f.field,'food'),0);a.equal(l.stock('realm','food'),10);
 f.step(1,p.prepareWorkerSeconds/p.workFraction);a.equal(l.stock('realm','food'),8);a.equal(f.plots[0].phase,'grow');
 f.step(0,p.growSeconds);a.equal(l.stock(f.field,'food'),0);a.equal(f.plots[0].phase,'grow');
 f.step(1,p.tendWorkerSeconds/p.workFraction);a.equal(f.plots[0].phase,'harvest');
 f.step(1,p.harvestWorkerSeconds/p.workFraction);a.equal(l.stock(f.field,'food'),p.yieldFood);a.equal(l.stock('realm','food'),8);
 const n=f.step(1,10000);a.ok(n>0);a.equal(l.stock('realm','food'),10+n-f.seedUsed);a.ok(l.check());
});
test('parallel plots can grow while farmers do other work; new level adds plots without resetting existing crops',()=>{
 const l=new ResourceLedger({realm:{food:20}}),f=new FarmCycle(l,'realm','farm2',2,p,15);
 f.step(2,p.prepareWorkerSeconds/p.workFraction);a.equal(f.plots.filter(x=>x.phase==='grow').length,2);
 f.step(0,120);const age=f.plots[0].age;f.setSlots(3);a.equal(f.plots.length,3);a.equal(f.plots[0].age,age);a.equal(f.plots[2].phase,'prepare');
});
