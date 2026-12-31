'use strict';
// Optional ruler policy: collect for announced demand and real obligations, rather than a permanently busy worker.
// These are planned quantities, NOT store limits or rules that forbid anyone from gathering.
function materialPlan(x){
 const construction=Math.max(x.seat||0,x.intent||0),unprepared=Math.max(0,construction-(x.prepared||0));
 const operating=(x.maintenance||0)+(x.service||0)+(x.repair||0)+(x.training||0);
 const rawRequired=Math.max((x.marketReserve||0),unprepared+operating)+(x.published||0);
 const gap=Math.max(0,rawRequired-(x.stock||0)-(x.pending||0));
 return {construction,unprepared,operating,rawRequired,gap,workers:gap>1e-8?Math.min(x.capacity,Math.ceil(gap/x.carry)):0};
}
function fundedPublishedQuantity(publicBids,self){return publicBids.filter(b=>b.realm!==self).reduce((n,b)=>n+Math.min(Math.max(0,b.amount),Math.max(0,b.funded)),0);}
// Shared market reserve: keep actual local obligations, not an export opportunity treated as domestic consumption.
function marketMaterialTarget(plan,reserve=100){return Math.max(reserve,(plan?.unprepared||0)+(plan?.operating||0));}
module.exports={materialPlan,fundedPublishedQuantity,marketMaterialTarget};
