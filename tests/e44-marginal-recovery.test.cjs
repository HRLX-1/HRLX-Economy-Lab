const {test}=require('node:test'),a=require('node:assert/strict'),{marginalRecoveryOpportunity}=require('../lab/marginal-recovery.cjs');
const base={workers:10,capacity:20,forecast:{demand:1,margin:-.4},nextForecast:{margin:-.2},food:250,hireCost:50,trainingSeconds:180};
test('a funded worker who reduces an existing production shortfall can be a voluntary recovery investment',()=>{
 a.equal(marginalRecoveryOpportunity(base),true);
 a.equal(marginalRecoveryOpportunity({...base,food:229}),false);
 a.equal(marginalRecoveryOpportunity({...base,nextForecast:{margin:-.5}}),false);
 a.equal(marginalRecoveryOpportunity({...base,capacity:10}),false);
 a.equal(marginalRecoveryOpportunity({...base,forecast:{demand:1,margin:.1},nextForecast:{margin:.2}}),false);
});
const {run}=require('../lab/flow.cjs');
test('funded marginal recovery scenario preserves exact state and all resources on resume',()=>{
 const opts={mixedStart:false,policyMode:'E44'},full=run(89,5,{...opts,saveAt:18000}),part=run(89,5,{...opts,saveAt:14400}),resume=run(89,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(JSON.stringify(full.snapshot),JSON.stringify(resume.snapshot));a.ok(full.checkpoints.every(c=>c.conserved));
});
