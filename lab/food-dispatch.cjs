'use strict';
const {foodStaffNeeded}=require('./labour-demand.cjs');
// Voluntary planning, not a food stock or production ceiling. Existing field work is preserved.
function foodPlan(x){
 if(!(x.cycleSeconds>0))throw Error('invalid crop planning horizon');
 const reserve=Math.max(x.riskRequired,x.demandPerSecond*x.cycleSeconds)+(x.projectFood||0)+(x.fundedInnFood||0),exportDemand=x.publishedFood||0,goal=reserve+exportDemand;
 const available=x.stock+x.incoming+x.fieldFood,gap=Math.max(0,goal-available),need=x.demandPerSecond+(gap/x.cycleSeconds);
 const staff=x.risky?x.physicalSlots:foodStaffNeeded({slots:x.physicalSlots,needPerSecond:need,delivery:x.delivery});
 return {reserve,exportDemand,goal,available,gap,needPerSecond:need,staff,newPlanting:x.risky||gap>1e-8};
}
module.exports={foodPlan};
