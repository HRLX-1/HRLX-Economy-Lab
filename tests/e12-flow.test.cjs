const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E12 terrain changes physical work positions, not resource stock limits or hidden ruler bonuses',()=>{
 const x=run(17,5,{mixedStart:true,policyMode:'E12'});a.equal(x.policyMode,'E12');const c=x.checkpoints.at(-1);
 a.equal(new Set(c.realms.map(r=>r.terrain)).size,5);
 for(const r of c.realms){a.ok(c.conserved);a.equal(r.naturalSlots.wood,r.resourceSites.filter(s=>s.resource==='wood').reduce((n,s)=>n+s.slots,0));a.ok(r.workerJobs.wood<=r.naturalSlots.wood);a.ok(r.workerJobs.stone<=r.naturalSlots.stone);a.equal(r.metrics.foodWorkSlots,r.naturalSlots.food+r.assets.filter(a=>a.type==='farm').reduce((n,a)=>n+[3,4,5,7,9][a.level-1],0));}
});
