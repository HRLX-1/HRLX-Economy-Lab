'use strict';
// E17 optional ruler policy, not a game rule. Invest after the last stage only where actual demand/utilisation exists.
function postStageOpportunities(x){
 const out=[];
 if(x.foodRisk&&x.farmSlots>0&&x.farmStaff>=x.farmSlots&&x.freeWorkers>0)out.push({type:'farm',kind:'upgrade',score:1+x.freeWorkers/(1+x.farmSlots),reason:'food demand and occupied plots'});
 if(x.unservedTrade>0&&x.marketSlots>0&&x.activeMerchants>=x.marketSlots&&x.freeWorkers>0)out.push({type:'market',kind:'upgrade',score:1+x.unservedTrade/(50*x.marketSlots),reason:'feasible orders waiting for carrier capacity'});
 if(x.occupiedHousing>=x.housingSlots&&x.jobVacancies>0)out.push({type:'house',kind:'upgrade',score:1+x.jobVacancies/(1+x.housingSlots),reason:'occupied housing and real job vacancies'});
 if(x.serviceCapacity>0&&x.serviceActual>=x.serviceCapacity&&x.serviceDemand>x.serviceActual&&x.householdGold>0)out.push({type:'bakery',kind:'build',score:1+(x.serviceDemand-x.serviceActual)/x.serviceCapacity,reason:'paying service demand exceeds utilised capacity'});
 return out.sort((a,b)=>b.score-a.score||a.type.localeCompare(b.type));
}
module.exports={postStageOpportunities};
