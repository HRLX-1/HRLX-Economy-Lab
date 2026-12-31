const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E06 real payroll rights remain payable and never create currency',()=>{
 const x=run(17,5,{mixedStart:false,policyMode:'E06'});
 a.equal(x.policyMode,'E06');
 for(const c of x.checkpoints)for(const r of c.realms){
  a.ok(c.conserved);a.ok(r.payroll);
  a.ok(Math.abs(r.payroll.due-r.payroll.paid-r.payroll.owed)<1e-5);
  a.ok(r.payroll.owed>=0);
  a.ok(Math.abs(r.demographics.militaryWagesDue-r.payroll.due)<1e-5);
  a.ok(Math.abs(r.demographics.militaryWagesPaid-r.payroll.paid)<1e-5);
 }
});
test('payroll-first scenario settles delivered gold before discretionary spending, unlike late-settlement probe',()=>{
 const early=run(17,100,{mixedStart:false,policyMode:'E06'}).checkpoints.at(-1).realms.find(r=>r.profile==='military');
 const late=run(17,100,{mixedStart:false,policyMode:'E06a'}).checkpoints.at(-1).realms.find(r=>r.profile==='military');
 a.ok(early.payroll.owed<late.payroll.owed*.01);
 a.ok(early.military<late.military);
 a.ok(early.military>0);
});
