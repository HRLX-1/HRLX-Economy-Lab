const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E23 neutral research is identical to E22 economic simulation (no center or automatic buffs)',()=>{
 const opts={mixedStart:true},before=run(17,5,{...opts,policyMode:'E22'}),after=run(17,5,{...opts,policyMode:'E23'});
 a.equal(after.policyMode,'E23');
 const view=x=>x.checkpoints.map(c=>({hours:c.hours,world:c.world,contracts:c.tradeContracts,realms:c.realms.map(r=>({stage:r.stage,stock:r.stock,produced:r.produced,unmet:r.unmet,construction:r.constructionFlow,trade:r.tradeFlow,maintenance:r.buildingMaintenance,farms:r.farmCycles}))}));
 a.deepEqual(view(before),view(after));
});
test('explicit research multiplier applies only to chosen realm, and boosted simulation still conserves materials',()=>{
 const boosted=run(17,5,{mixedStart:true,policyMode:'E23',researchEffects:{R0:[{id:'test-build',channel:'construction',factor:1.25},{id:'test-wood',channel:'extraction.wood',factor:1.2},{id:'test-training',channel:'training.worker',factor:1.25}]}});
 for(const c of boosted.checkpoints){a.ok(c.conserved);a.equal(c.realms[0].researchEffects.length,3);a.ok(c.realms.slice(1).every(r=>r.researchEffects.length===0));}
 a.throws(()=>run(17,1,{policyMode:'E22',researchEffects:{R0:[{id:'x',channel:'construction',factor:2}]}}));
});
test('applied future research effects persist in save data; restore needs no external effect list',()=>{
 const opts={mixedStart:true,policyMode:'E23',researchEffects:{R0:[{id:'a',channel:'construction',factor:1.2},{id:'b',channel:'transport.cart',factor:1.3}]}};
 const full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:9000});
 const resumed=run(17,5,{mixedStart:true,policyMode:'E23',resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(full.snapshot.sha256,resumed.snapshot.sha256);a.deepEqual(full.checkpoints,resumed.checkpoints);a.equal(resumed.snapshot.state.researchEffects.R0.length,2);
});
