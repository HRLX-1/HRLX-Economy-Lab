'use strict';
// E08 scenario policy: prefer an investment that addresses the observed bottleneck.
// Never a hard building permission or forced strategy. The ruler can choose other policies.
function rankInvestmentRoutes(routes,preferred,{metrics:m,bakeries,bakeryCapacity,treasuryGold,householdGold,serviceWageCost,marketCapacity}){
 const blockedBuilds=[],penalties={},reasons={};
 if(bakeries>0&&(m.bakeryVisitsPerHour??m.serviceVisitsPerHour)<bakeryCapacity){
  blockedBuilds.push('bakery');reasons.bakery=treasuryGold<serviceWageCost&&householdGold<=0?'no working capital':'unused service throughput';
  if((m.bakeryVisitsPerHour??m.serviceVisitsPerHour)<=0&&treasuryGold<serviceWageCost&&householdGold<=0)penalties.civil=.5;
 }
 if(m.marketSlots>0&&m.tradeDeliveredPerHour<marketCapacity){
  blockedBuilds.push('market');reasons.market='unused transaction capacity';
  if(m.tradeDeliveredPerHour<=0)penalties.commerce=.3;
 }
 const ranked=routes.map(z=>({z,score:z.checks.reduce((n,c)=>n+Math.min(1,Math.max(0,(c.have||0)/Math.max(1,c.need))),0)/z.checks.length+(z.id===preferred?.2:0)-(penalties[z.id]||0)})).sort((a,b)=>b.score-a.score);
 return {ranked,blockedBuilds,reasons};
}
module.exports={rankInvestmentRoutes};
