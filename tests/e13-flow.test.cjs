const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E13 growth, seed and crop harvest/delivery are distinct; conservation holds with actual farm activity',()=>{
 const x=run(17,5,{mixedStart:true,policyMode:'E13'});a.equal(x.policyMode,'E13');let harvested=0,delivered=0;
 for(const c of x.checkpoints)for(const r of c.realms){a.ok(c.conserved);a.ok(r.farmCycles);for(const f of r.farmCycles){a.ok(Math.abs(f.harvested-f.delivered-f.fieldStock)<1e-6);a.equal(f.seedUsed,2*f.planted);harvested+=f.harvested;delivered+=f.delivered;}}
 a.ok(harvested>0&&delivered>0);
});
