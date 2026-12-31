const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E07 produces and consumes prepared food from staffed premises, with both populations and the material ledger conserved',()=>{
 const x=run(17,5,{mixedStart:true,policyMode:'E07'});
 a.equal(x.policyMode,'E07');let total=0;
 for(const c of x.checkpoints)for(const r of c.realms){
  a.ok(c.conserved);a.ok(r.foodServices);a.ok(r.demographics);
  a.equal(r.workers+r.military+r.civilians+r.demographics.trainees,r.demographics.startPopulation+r.demographics.arrivals-r.demographics.departures);
  for(const s of r.foodServices){a.ok(Math.abs(s.delivered-s.raw-s.prepared-s.scrap)<1e-5);a.ok(Math.abs(s.prepared-s.served-s.inventory)<1e-5);total+=s.served;}
  a.ok(Math.abs(r.civilFoodDemand-r.preparedCivilFood-r.rawCivilFood-r.unmetCivilFood)<1e-5);
 }
 a.ok(total>0);
});
