const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{Obligations}=require('../lab/obligations.cjs'),{activePayroll}=require('../lab/worker-payroll.cjs');
test('only real assigned labour incurs a wage, no duplication by counting multiple jobs',()=>{
 a.equal(activePayroll(5,{food:2,wood:1},3600,1.5),4.5);
 a.equal(activePayroll(5,{food:4,wood:4},3600,1.5),7.5);
 a.equal(activePayroll(5,{},3600,1.5),0);
});
test('worker payroll remains a liability if gold is unavailable and conserves real money',()=>{
 const ledger=new ResourceLedger({realm:{gold:3},household:{gold:0}}),book=new Obligations(ledger,'realm');
 book.accrue('household',activePayroll(5,{food:2,wood:1},3600,1.5),3600);
 a.equal(book.settle(),3);a.equal(book.owed(),1.5);a.equal(ledger.stock('household','gold'),3);a.ok(ledger.check());
});
const {run}=require('../lab/flow.cjs');
test('real worker wages and arrears survive exact restore and fund actual services',()=>{
 const opts={mixedStart:true,policyMode:'E42'},full=run(17,5,{...opts,saveAt:18000}),part=run(17,5,{...opts,saveAt:14400}),resume=run(17,5,{...opts,resumeState:JSON.parse(JSON.stringify(part.snapshot)),saveAt:18000});
 a.equal(JSON.stringify(full.snapshot),JSON.stringify(resume.snapshot));
 const rs=full.checkpoints.at(-1).realms;
 a.ok(rs.every(r=>r.workerPayroll.due>0&&r.workerPayroll.paid<=r.workerPayroll.due+1e-8));
 a.ok(rs.some(r=>r.profile!=='military'&&r.civicVisits.shop+r.civicVisits.inn>0));
 a.ok(full.checkpoints.every(c=>c.conserved));
});
