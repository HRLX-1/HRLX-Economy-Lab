const {test}=require('node:test'),a=require('node:assert/strict'),{pierSlots,scenarioShore,selectPier}=require('../lab/fishing-pier.cjs'),{ResourceSites}=require('../lab/resource-sites.cjs');
test('dock needs a dry coastal footprint; each distinct adjacent dry tile is one workplace',()=>{
 const water=new Set(['2,0','3,0','4,1']);const at=(x,z)=>water.has(x+','+z);
 a.equal(pierSlots(2,1,2,at),2);a.equal(pierSlots(0,2,2,at),0);a.equal(pierSlots(2,0,2,at),0);
});
test('survey varies geographically, cannot reserve an occupied site, and fishing requires worker transport',()=>{
 const coast=[{id:'shore:0',slots:2,distance:10},{id:'shore:1',slots:3,distance:100}],q={carry:10,rate:.4,speed:1.5,workFraction:.7,distanceFactor:1};
 a.equal(selectPier(coast,[],q).id,'shore:0');a.equal(selectPier(coast,['shore:0'],q).id,'shore:1');a.equal(selectPier(coast,['shore:0','shore:1'],q),null);
 const s=new ResourceSites([{...coast[0],resource:'fish'}]);a.equal(s.gather('fish',0,3600,q).delivered,0);const n=s.gather('fish',2,3600,q);a.ok(n.delivered>0);a.equal(n.assigned,2);
 a.ok(new Set(Array.from({length:20},(_,i)=>scenarioShore(17,i,12).length)).size>1);
});
const {run}=require('../lab/flow.cjs'),{ResearchRates}=require('../lab/research-rates.cjs');
test('E28 coastal piers are built and staffed independently, no coast means no output, all food is conserved',()=>{
 const opts={mixedStart:true,policyMode:'E28'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400});
 const resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);let sum=0;
 for(const c of full.checkpoints){a.ok(c.conserved);for(const r of c.realms){
  a.ok(r.buildings.fish<=r.fishSites.length);a.equal(r.builtFishSites.length,r.buildings.fish);a.ok(r.fishingWorkers<=r.fishWorkSlots);a.ok(r.fishingProduced<=r.produced.food+1e-8);if(!r.fishSites.length){a.equal(r.fishingProduced,0);a.equal(r.buildings.fish,0);}sum+=r.fishingProduced;
 }}a.ok(sum>0);
});
test('future research fishing rate has distinct leaf and neutral default without applying to crop yield',()=>{
 const b=new ResearchRates([{id:'g',channel:'extraction',factor:1.1},{id:'f',channel:'extraction.fishing',factor:1.2}]);a.ok(Math.abs(b.factor('extraction.fishing')-1.32)<1e-10);a.equal(b.factor('extraction.food'),1.1);a.equal(b.crop().yield,1);
});
