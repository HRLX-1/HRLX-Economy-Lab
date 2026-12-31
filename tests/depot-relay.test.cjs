const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{DepotRelay,carrierPlan}=require('../lab/depot-relay.cjs'),p=require('../lab/depot-relay-parameters.json');
test('relay material is physically collected once and remains unavailable until actual cart work delivers it',()=>{
 const l=new ResourceLedger({realm:{wood:0}}),d=new DepotRelay(l,'realm','depot1',20,p);
 d.receiveGathered('wood',60);a.equal(l.stock('realm','wood'),0);a.equal(d.inventory('wood'),60);
 a.equal(d.haul(0,1000,1).wood,0);const cycle=2*20/p.cartSpeed+p.handlingSeconds;
 a.equal(d.haul(1,(cycle-1)/p.workFraction,1).wood,0);a.equal(d.haul(1,1/p.workFraction,1).wood,p.cartCarry);
 a.equal(l.stock('realm','wood'),p.cartCarry);a.ok(l.check());
 d.haul(1,1000,1);a.equal(l.stock('realm','wood'),60);a.equal(d.inventory('wood'),0);a.ok(l.check());
});
test('capacity is actual carrier positions, and policy selects relay only when real throughput exceeds direct route',()=>{
 const direct=carrierPlan({workers:5,slots:3,directRate:1,shortRate:1,cartRate:1});a.equal(direct.carriers,0);
 const relay=carrierPlan({workers:6,slots:3,directRate:.2,shortRate:.6,cartRate:1.5});a.ok(relay.carriers>0);a.ok(relay.predicted>relay.direct);
 const capped=carrierPlan({workers:6,slots:1,directRate:.2,shortRate:.6,cartRate:1.5});a.equal(capped.carriers,1);
});
