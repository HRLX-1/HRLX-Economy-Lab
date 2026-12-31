const {test}=require('node:test'),a=require('node:assert/strict'),{ResearchRates}=require('../lab/research-rates.cjs');
test('neutral research leaves every base channel identical; effects are realm local and explicit',()=>{
 const A=new ResearchRates([]),B=new ResearchRates([{id:'tools',channel:'extraction.wood',factor:1.2},{id:'logistics',channel:'transport',factor:1.1},{id:'cart',channel:'transport.cart',factor:1.2}]);
 for(const c of ['construction.prepare','construction.assemble','extraction.food','extraction.wood','training.military','farm.growth','farm.yield','transport.trade','production.service'])a.equal(A.factor(c),1);
 a.equal(B.factor('extraction.wood'),1.2);a.equal(B.factor('extraction.stone'),1);a.ok(Math.abs(B.factor('transport.cart')-1.32)<1e-12);a.equal(B.factor('construction.assemble'),1);
});
test('same research cannot count twice, unknown channels and impossible factors rejected; remove effect restores base',()=>{
 const e={id:'test',channel:'training',factor:1.5};
 a.throws(()=>new ResearchRates([e,e]));a.throws(()=>new ResearchRates([{...e,channel:'magic.cash'}]));a.throws(()=>new ResearchRates([{...e,factor:0}]));
 const r=new ResearchRates([e]);a.equal(r.factor('training.worker'),1.5);r.setEffects([]);a.equal(r.factor('training.worker'),1);
});
test('farm speed improvement is not a yield multiplier unless explicitly specified',()=>{const r=new ResearchRates([{id:'f',channel:'farm',factor:1.25}]);a.equal(r.crop().growth,1.25);a.equal(r.crop().yield,1);});
test('speed improvement changes work completion, not material cost or crop yield',()=>{
 const {ResourceLedger}=require('../lab/core.cjs'),{ConstructionSite}=require('../lab/construction-site.cjs'),{FarmCycle}=require('../lab/farm-cycle.cjs'),{Population}=require('../lab/population.cjs');
 const p=require('../lab/construction-parameters.json'),cropP=require('../lab/farm-cycle-parameters.json'),popP=require('../lab/population-parameters.json'),rates=new ResearchRates([{id:'build',channel:'construction.assemble',factor:2},{id:'farm',channel:'farm.growth',factor:2},{id:'train',channel:'training.worker',factor:2}]);
 const l=new ResourceLedger({r:{wood:100,food:100}}),s=new ConstructionSite(l,'r','site',{wood:40},100,p,5);s.reserve();s.prepare(10,100);s.haul(10,100);a.equal(s.assemble(1,50*rates.factor('construction.assemble')),true);a.equal(l.out.wood,40);
 const f=new FarmCycle(l,'r','farm',1,cropP,15);f.step(1,cropP.prepareWorkerSeconds/cropP.workFraction);f.step(0,cropP.growSeconds/2,rates.crop());a.equal(f.plots[0].age,cropP.growSeconds);a.equal(f.harvested,0);f.step(1,cropP.tendWorkerSeconds/cropP.workFraction,rates.crop());f.step(1,cropP.harvestWorkerSeconds/cropP.workFraction,rates.crop());a.equal(f.harvested,cropP.yieldFood);
 const r={civilians:1,workers:0,military:0},pop=new Population(r,popP);a.ok(pop.begin('worker',1,()=>true));pop.work('worker',1,popP.training.worker.work/2*rates.factor('training.worker'));a.equal(r.workers,1);a.equal(pop.total(),1);a.ok(l.check());
});
