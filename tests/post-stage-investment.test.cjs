const {test}=require('node:test'),a=require('node:assert/strict'),{postStageOpportunities}=require('../lab/post-stage-investment.cjs');
const base={foodRisk:false,farmStaff:0,farmSlots:0,freeWorkers:3,unservedTrade:0,activeMerchants:0,marketSlots:1,occupiedHousing:10,housingSlots:20,jobVacancies:0,serviceActual:0,serviceCapacity:500,serviceDemand:30,householdGold:100};
test('wealth or inactive assets do not alone create an investment requirement after level five',()=>{
 a.deepEqual(postStageOpportunities({...base,wealth:1e12}),[]);
});
test('actual unserved trade and fully used merchant slots justify expanding the market, not other facilities',()=>{
 const x=postStageOpportunities({...base,unservedTrade:50,activeMerchants:1,marketSlots:1});
 a.equal(x[0].type,'market');a.equal(x[0].kind,'upgrade');
});
test('real work or service demand drives housing/food expansion, but extra plots cannot replace absent operators',()=>{
 a.ok(postStageOpportunities({...base,foodRisk:true,farmStaff:3,farmSlots:3,freeWorkers:0}).every(x=>x.type!=='farm'));
 const x=postStageOpportunities({...base,foodRisk:true,farmStaff:3,farmSlots:3,freeWorkers:2,occupiedHousing:20,housingSlots:20,jobVacancies:3,serviceActual:500,serviceDemand:600});
 a.ok(x.some(r=>r.type==='farm'));a.ok(x.some(r=>r.type==='house'));a.ok(x.some(r=>r.type==='bakery'));
});
