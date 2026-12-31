const {test}=require('node:test'),a=require('node:assert/strict'),{prepare,run}=require('../lab/resource-stress.cjs');
function simple(){const n=32;return {n,water:new Uint8Array(n*n),starts:[{x:4,z:4},{x:28,z:28},{x:4,z:28},{x:28,z:4}],nodes:[{x:5,z:4,type:'tree',amount:90},{x:6,z:4,type:'stone',amount:280},{x:4,z:5,type:'berry',amount:150},{x:27,z:27,type:'tree',amount:90}]};}
test('many workers still share real finite work positions and physical stock, renewal is not extra free credit',()=>{
 const p=prepare(simple(),4),x=run(p,{workers:1000,hours:1}),v=x.snapshots.at(-1);a.ok(v.conserved);a.equal(v.delivered.stone,280);a.equal(v.remaining.stone,0);a.ok(v.regrowths.wood>0);a.ok(v.realms.every(r=>r.workerUtilization<.05));a.equal(v.delivered.wood+v.remaining.wood,x.initial.wood+v.regrown.wood);
});
test('construction permanently blocks regrowth of depleted resource footprint; stone renewal is a separate hypothesis',()=>{
 const p=prepare(simple(),4),a1=run(p,{workers:2000,hours:24,construction:true,stoneRegen:3600}),v=a1.snapshots.at(-1);a.ok(v.blocked.wood>0);a.ok(v.delivered.stone>280);a.ok(v.conserved);
});
test('only locally observed resources can be targeted; physical survey expands access',()=>{
 const n=64,m={n,water:new Uint8Array(n*n),starts:[{x:4,z:4}],nodes:[{x:55,z:55,type:'stone',amount:280}]},p=prepare(m,1);
 const a1=run(p,{workers:1000,hours:1,search:'local32'}),b=run(p,{workers:1000,hours:1,search:'expand'});a.equal(a1.snapshots.at(-1).delivered.stone,0);a.equal(b.snapshots.at(-1).delivered.stone,280);a.ok(b.snapshots.at(-1).realms[0].scoutTrips>0);a.deepEqual(b,run(p,{workers:1000,hours:1,search:'expand'}));
});
