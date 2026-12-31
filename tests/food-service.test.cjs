const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{FoodService}=require('../lab/food-service.cjs'),rules=require('../lab/food-service-parameters.json');
test('bakery input requires actual transport and processing work; prepared food is not minted',()=>{
 const l=new ResourceLedger({realm:{food:30},homes:{gold:10}}),s=new FoodService(l,'realm','bakery:1',rules);
 a.equal(s.process(2,1000),0);a.equal(s.deliver(0,1000,15),0);
 a.equal(s.deliver(1,1,15),0);a.equal(s.deliver(1,63,15),20);
 a.equal(l.stock('realm','food'),10);a.equal(s.raw(),20);
 a.equal(s.process(0,1000),0);const n=s.process(1,1000);a.ok(n>0&&n<=20);a.ok(l.check());
 const bought=s.purchase('homes',100);a.ok(bought.consumed<=n);a.ok(bought.gold<=10);a.ok(l.check());
 a.equal(l.stock('realm','gold'),bought.gold);
});
test('staffed processing has per-site slots and work, not a kingdom resource cap; consumers cannot double-use meals',()=>{
 const l=new ResourceLedger({realm:{food:1000},homes:{gold:1000}}),s=new FoodService(l,'realm','bakery:1',rules);
 s.deliver(10,1000,5);const n=s.process(100,30);
 a.equal(n,Math.min(100,rules.staffSlots)*30*rules.foodPerWorkerSecond*rules.yield);
 const r=s.purchase('homes',10000);a.equal(r.consumed,n);a.equal(s.purchase('homes',10000).consumed,0);a.ok(l.check());
});
