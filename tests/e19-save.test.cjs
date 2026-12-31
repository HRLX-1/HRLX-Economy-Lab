const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E19 actual JSON reload resumes at an active disruption, with identical final state including ledgers and partially complete work',()=>{
 const args={mixedStart:false,policyMode:'E19'};
 const full=run(34,5,{...args,saveAt:18000});
 const part=run(34,5,{...args,saveAt:9570});
 a.ok(part.snapshot);a.equal(part.snapshot.state.time,9570);a.equal(part.snapshot.state.accessEvent,'early-river-crossing-closed');a.ok(part.snapshot.state.sites.length>0);a.ok(part.snapshot.state.cropFarms.some(([id,v])=>v.length>0));a.ok(part.snapshot.state.contracts.length>0);a.ok(part.snapshot.state.population.some(([id,v])=>v.queue.length>0));a.ok(part.snapshot.state.economy.inFlightIds.length>0);a.ok(part.snapshot.state.wages.some(([id,v])=>v.claims.length>v.head));
 const resumed=run(34,5,{...args,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(resumed.executedTicks,(18000-9570)/30);a.equal(full.snapshot.sha256,resumed.snapshot.sha256);a.deepEqual(full.checkpoints,resumed.checkpoints);
 const corrupted=JSON.parse(JSON.stringify(part.snapshot));corrupted.state.realms[0].workers++;a.throws(()=>run(34,5,{...args,resumeState:corrupted}),/integrity/);
});
test('historical E19 checkpoint is immutable across later building and maintenance work',()=>{
 const args={mixedStart:false,policyMode:'E19'};
 const short=run(34,1,args),long=run(34,5,args);
 a.deepEqual(short.checkpoints[0],long.checkpoints[0]);
});
