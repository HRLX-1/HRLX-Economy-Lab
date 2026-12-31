const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E09 construction is physical work and material delivery; no resource creation, no direct timed waiting',()=>{
 const x=run(17,5,{mixedStart:false,policyMode:'E09'});
 a.equal(x.policyMode,'E09');
 for(const c of x.checkpoints)for(const r of c.realms){
  a.ok(c.conserved);a.ok(r.constructionFlow);a.ok(r.constructionFlow.completed>=1);
  a.ok(r.constructionFlow.workerSeconds.prepare>0);a.ok(r.constructionFlow.workerSeconds.haul>0);a.ok(r.constructionFlow.workerSeconds.assemble>0);
  a.ok(r.stages.find(s=>s.stage===1).t>90);
  if(r.openSite)for(const [k,n] of Object.entries(r.openSite.cost))a.ok(Math.abs(n-r.openSite.raw[k]-r.openSite.prepared[k]-r.openSite.delivered[k])<1e-6);
 }
});
