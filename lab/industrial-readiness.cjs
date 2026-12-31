'use strict';
// Experimental evidence of industry: completed workshop material service, normalized by actual
// elapsed construction project time (not arbitrary global wait, inventory amount or idle building count).
function industrialServiceRate(rawRate,yard){
 if(!yard||!(yard.serviceProjectSeconds>0)||!Number.isFinite(rawRate))return 0;
 const fulfilled=Object.values(yard.fulfilled||{}).reduce((n,v)=>n+v,0);
 return Math.min(Math.max(0,rawRate),fulfilled*3600/yard.serviceProjectSeconds);
}
// E27 sensitivity: active work time is the tick union of actual material preparation and delivery.
function industrialActiveRate(rawRate,yard){
 if(!yard||!(yard.serviceActiveSeconds>0)||!Number.isFinite(rawRate))return 0;
 const fulfilled=Object.values(yard.fulfilled||{}).reduce((n,v)=>n+v,0);
 return Math.min(Math.max(0,rawRate),fulfilled*3600/yard.serviceActiveSeconds);
}
module.exports={industrialServiceRate,industrialActiveRate};
