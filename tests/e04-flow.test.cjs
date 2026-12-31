const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E04 uses actual separately upgraded assets, with owned capacity and conserved flows',()=>{
 const out=run(17,5,{mixedStart:false,policyMode:'E04'});
 a.equal(out.policyMode,'E04');
 for(const c of out.checkpoints){
   a.ok(c.conserved);
   for(const r of c.realms){
    a.ok(Array.isArray(r.assets));a.ok(r.metrics);a.ok(r.stage<=5);
    for(const [type,n] of Object.entries(r.buildings))if(['farm','house','market','depot'].includes(type))a.equal(r.assets.filter(x=>x.type===type).length,n);
    a.equal(r.metrics.upgradedAssets,r.assets.filter(x=>x.level>1).length);
    a.ok(r.workerJobs.construction+Object.entries(r.workerJobs).filter(([k])=>k!=='construction').reduce((x,[,n])=>x+n,0)<=r.workers);
   }
 }
});
test('E04 progress requires measured capability, not historical treasury or elapsed time',()=>{
 const out=run(21,5,{mixedStart:false,policyMode:'E04'});
 for(const r of out.checkpoints.at(-1).realms){
  a.ok(r.stages.length>1);
  a.ok(r.stages.every(x=>x.stage===0||x.qualification?.eligible));
  a.ok(r.stages.every(x=>x.stage===0||x.qualification.routes.some(z=>z.eligible)));
 }
});
