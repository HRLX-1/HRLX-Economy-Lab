const {test}=require('node:test'),a=require('node:assert/strict'),{foodCoverage,firstCropDelivery}=require('../lab/food-coverage.cjs'),p=require('../lab/farm-cycle-parameters.json');
test('growing crop is not available now; reserve reflects actual gap until physical delivery',()=>{
 const farm={distance:15,fieldStock:0,plots:[{phase:'grow',age:200,left:30}]};
 const eta=firstCropDelivery([farm],p);a.ok(eta>=1000+p.harvestWorkerSeconds/p.workFraction);
 const out=foodCoverage({stock:30,forageRate:.4,demand:.8,untilDelivery:eta,timeStep:30});a.ok(out.risky);a.ok(out.required>400);
 a.equal(foodCoverage({stock:1000,forageRate:.4,demand:.8,untilDelivery:eta,timeStep:30}).risky,false);
});
test('harvested field still takes a real trip; only consumption gap and next tick reserve are considered',()=>{
 const eta=firstCropDelivery([{distance:15,fieldStock:336,plots:[]}],p);
 a.ok(Math.abs(eta-(2*15/p.walkSpeed+p.handlingSeconds)/p.workFraction)<1e-9);
 a.equal(foodCoverage({stock:21,forageRate:1,demand:.7,untilDelivery:eta,timeStep:30}).risky,false);
 a.equal(foodCoverage({stock:0,forageRate:0,demand:.7,untilDelivery:eta,timeStep:30}).risky,true);
});
