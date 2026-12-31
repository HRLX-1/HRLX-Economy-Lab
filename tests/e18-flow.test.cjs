const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs'),p=require('../lab/access-shock-parameters.json');
test('E18 route stress occurs at known world times; all kingdoms conserve stock and reopen access afterwards',()=>{
 const x=run(17,5,{mixedStart:true,policyMode:'E18'});a.equal(x.policyMode,'E18');
 const e=p.events[0],before=x.checkpoints.find(c=>Math.abs(c.hours*3600-(e.startSeconds-30))<1e-7),during=x.checkpoints.find(c=>c.hours*3600===e.startSeconds),after=x.checkpoints.find(c=>c.hours*3600===e.startSeconds+e.durationSeconds);
 a.ok(before&&during&&after);a.equal(before.accessEvent,null);a.equal(during.accessEvent,e.id);a.equal(after.accessEvent,null);
 for(let i=0;i<before.realms.length;i++){const a0=before.realms[i],b=during.realms[i],d=after.realms[i];a.ok(b.naturalSlots.wood<a0.naturalSlots.wood);a.deepEqual(d.naturalSlots,a0.naturalSlots);}
 a.ok(x.checkpoints.every(c=>c.conserved));
});
