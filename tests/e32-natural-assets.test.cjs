const {test}=require('node:test'),a=require('node:assert/strict'),{FiniteResourceSites,allocateCounts}=require('../lab/finite-resource-sites.cjs');
const q={rate:1,carry:10,speed:1.5,workFraction:1,distanceFactor:1};
test('finite site depletes exactly and berry/tree only regrow after actual exhaustion delay; stone does not',()=>{
 const n=new FiniteResourceSites([{id:'wood:0',resource:'wood',slots:1,distance:0,nodeCount:1,nodeYield:90,regenDelay:900,known:true},{id:'stone:0',resource:'stone',slots:1,distance:0,nodeCount:1,nodeYield:280,regenDelay:0,known:true}]);
 n.advance(100);a.equal(n.gather('wood',1,100,q).delivered,90);a.equal(n.gather('wood',1,100,q).delivered,0);
 a.equal(n.gather('stone',1,1000,q).delivered,280);n.advance(999);a.equal(n.capacity('wood'),0);n.advance(1000);a.equal(n.capacity('wood'),1);a.equal(n.capacity('stone'),0);a.equal(n.gather('wood',1,100,q).delivered,90);a.ok(n.check());
});
test('known work cannot reveal unvisited geological inventory; travel needed for survey',()=>{
 const n=new FiniteResourceSites([{id:'stone:s0',resource:'stone',slots:2,distance:30,nodeCount:2,nodeYield:280,regenDelay:0,known:false}]);
 a.equal(n.capacity('stone'),0);a.equal(n.gather('stone',2,1000,q).delivered,0);a.equal(n.survey('stone',1,10,1),null);
 a.equal(n.survey('stone',1,60,1).id,'stone:s0');a.equal(n.capacity('stone'),2);a.ok(n.check());
});
test('world partition preserves all physical node counts, not a global resource cap',()=>{const z=allocateCounts(104,[2,8,2,4,6]);a.equal(z.reduce((a,b)=>a+b,0),104);a.ok(z[1]>z[0]);});
test('building only blocks a cleared natural site; permanent footprint does not mint regrowth',()=>{
 const n=new FiniteResourceSites([{id:'wood:0',resource:'wood',slots:1,distance:0,nodeCount:1,nodeYield:90,regenDelay:900,known:true}]);
 a.equal(n.blockCleared('wood:0'),false);n.advance(100);a.equal(n.gather('wood',1,100,q).delivered,90);a.equal(n.blockCleared('wood:0'),true);n.advance(2000);a.equal(n.capacity('wood'),0);a.equal(n.summary().wood.regrown,0);a.ok(n.check());
});
const {run}=require('../lab/flow.cjs'),params=require('../lab/finite-resource-parameters.json');
test('E32 worlds partition actual aggregate node counts and preserve survey/depletion/regrowth on resume',()=>{
 const opts={mixedStart:false,policyMode:'E32'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400}),resumed=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});a.equal(resumed.snapshot.sha256,full.snapshot.sha256);
 for(const c of full.checkpoints){
  a.ok(c.conserved);for(const k of ['wood','food','stone']){const expected=(k==='wood'?params.treeCountBySeed[17]:k==='food'?params.berryCount:params.stoneCount)*params.resources[k].nodeYield;
   a.equal(c.realms.reduce((n,r)=>n+r.naturalStocks[k].initial,0),expected);
   for(const r of c.realms){const q=r.naturalStocks[k];a.ok(Math.abs(q.initial+q.regrown-q.remaining-q.extracted)<1e-6);a.ok(Object.values(r.workerJobs).reduce((n,x)=>n+x,0)<=r.workers);}
  }
 }a.ok(full.checkpoints.at(-1).realms.some(r=>r.surveyDiscoveries.length>0));
 const b=run(17,5,{mixedStart:false,policyMode:'E32a'});a.ok(b.checkpoints.every(c=>c.realms.every(r=>r.naturalStocks.stone.regrown===0)));
});
