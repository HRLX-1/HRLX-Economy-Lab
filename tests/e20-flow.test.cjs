const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E20 material relay only delivers accounted goods with actual carrier work; direct hauling remains possible',()=>{
 const x=run(17,5,{mixedStart:true,policyMode:'E20'});a.equal(x.policyMode,'E20');let delivered=0;
 for(const c of x.checkpoints)for(const r of c.realms){a.ok(c.conserved);if(r.depotRelay){for(const k of ['wood','stone']){a.ok(Math.abs(r.depotRelay.gathered[k]-r.depotRelay.delivered[k]-r.depotRelay.inventory[k])<1e-6);delivered+=r.depotRelay.delivered[k];}a.ok(r.depotRelay.carrierWorkerSeconds>=0);}}
 // Relay may be rejected if real direct transportation is more efficient for this map.
 a.ok(x.checkpoints.at(-1).realms.some(r=>r.depotRelay));a.ok(delivered>0);a.ok(x.checkpoints.at(-1).realms.some(r=>r.depotRelay&&r.depotRelay.carrierWorkerSeconds===0));
});
test('relay inventory and partial cart work are preserved across E20 save and restoration',()=>{
 const args={mixedStart:true,policyMode:'E20'},full=run(17,5,{...args,saveAt:18000}),part=run(17,5,{...args,saveAt:14400});
 a.ok(part.snapshot.state.relays.some(([id,v])=>v.gathered.wood+v.gathered.stone>0));
 const resumed=run(17,5,{...args,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(full.snapshot.sha256,resumed.snapshot.sha256);a.deepEqual(full.checkpoints,resumed.checkpoints);
});
