const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('urgent farm upgrade is not mistaken for discretionary construction during food risk',()=>{
 const t=29*3600,opts={mixedStart:false,extraSeconds:[100890,t]};
 const old=run(34,29,{...opts,policyMode:'E20'}).checkpoints.at(-1).realms.find(r=>r.profile==='military');
 const next=run(34,29,{...opts,policyMode:'E21'}).checkpoints.at(-1).realms.find(r=>r.profile==='military');
 a.ok(old.unmet.food>1000);a.equal(old.project.type,'asset-upgrade');a.equal(old.assets.find(x=>x.id===old.project.id).type,'farm');a.equal(old.openSite.workDone,0);
 a.ok(next.unmet.food<old.unmet.food);a.ok(next.constructionFlow.completed>old.constructionFlow.completed);
});
