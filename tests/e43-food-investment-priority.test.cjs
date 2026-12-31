const {test}=require('node:test'),a=require('node:assert/strict'),{prioritizeEmergencyFoodExpansion}=require('../lab/food-investment-priority.cjs');
test('repeated emergency farm expansion does not preempt worker hiring when existing food capacity already exceeds workers',()=>{
 a.equal(prioritizeEmergencyFoodExpansion({urgent:true,kind:'farm',farms:34,foodSlots:136,workers:10,queued:0}),false);
 a.equal(prioritizeEmergencyFoodExpansion({urgent:true,kind:'farm',farms:2,foodSlots:8,workers:10,queued:1}),true);
});
test('opening a new production type remains available and ordinary buildings are not forbidden',()=>{
 a.equal(prioritizeEmergencyFoodExpansion({urgent:true,kind:'fish',farms:34,foodSlots:136,workers:10,queued:0}),true);
 a.equal(prioritizeEmergencyFoodExpansion({urgent:true,kind:'farm',farms:0,foodSlots:12,workers:10,queued:0}),true);
 a.equal(prioritizeEmergencyFoodExpansion({urgent:false,kind:'farm',farms:0,foodSlots:0,workers:10,queued:0}),false);
});
const {run}=require('../lab/flow.cjs');
test('optional emergency investment order is retained exactly when restoring the world',()=>{
 const opts={mixedStart:false,policyMode:'E43'},full=run(89,5,{...opts,saveAt:18000}),part=run(89,5,{...opts,saveAt:14400}),resume=run(89,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(JSON.stringify(full.snapshot),JSON.stringify(resume.snapshot));
 a.ok(full.checkpoints.every(c=>c.conserved));
});
