'use strict';
// A project proving workshop ability must complete real prepared materials and delivery.
// Include the cost of work done in advance. Conservatively account for preparation from storage as serial worker time.
function completedServiceEvidence(site,secondsPerUnit,factor=1,workFraction=1){
 if(!site.completed||!Number.isFinite(site.elapsed)||site.elapsed<=0||factor<=0||workFraction<=0)return null;
 const keys=['wood','stone','iron'];let units=0,poolSeconds=0;
 for(const k of keys){const before=site.preparedFromPool?.[k]||0,direct=site.workshopPrepared?.[k]||0;units+=before+direct;poolSeconds+=before*secondsPerUnit[k]/(factor*workFraction);}
 if(!(units>0))return null;const seconds=site.elapsed+poolSeconds;return {units,seconds,rate:units*3600/seconds};
}
function industrialProvenCapacity({peak,slots,workers,knownSupply,workshopCapacity}){
 if(!(peak>0&&slots>0&&workers>0&&knownSupply>0&&workshopCapacity>0))return 0;
 return Math.min(peak,knownSupply,workshopCapacity);
}
module.exports={completedServiceEvidence,industrialProvenCapacity};
