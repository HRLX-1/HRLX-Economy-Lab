'use strict';
// E14 near-term scenario policy forecast. Not a constraint on hiring, immigration or the game.
function firstCropDelivery(farms,p,rates={prepare:1,tend:1,harvest:1,growth:1,yield:1,transport:1}){
 const candidate=[];
 for(const f of farms){const trip=(2*f.distance/p.walkSpeed+p.handlingSeconds)/p.workFraction/rates.transport;
  if(f.fieldStock>0)candidate.push(trip);
  for(const plot of f.plots){let left;
   if(plot.phase==='harvest')left=plot.left/p.workFraction/rates.harvest;
   else if(plot.phase==='grow')left=Math.max(0,(p.growSeconds-plot.age)/rates.growth,plot.left/p.workFraction/rates.tend)+p.harvestWorkerSeconds/p.workFraction/rates.harvest;
   else left=plot.left/p.workFraction/rates.prepare+p.growSeconds/rates.growth+(p.tendWorkerSeconds/rates.tend+p.harvestWorkerSeconds/rates.harvest)/p.workFraction;
   candidate.push(left+trip);
  }
 }
 return candidate.length?Math.min(...candidate):p.growSeconds/rates.growth+(p.prepareWorkerSeconds/rates.prepare+p.tendWorkerSeconds/rates.tend+p.harvestWorkerSeconds/rates.harvest+p.handlingSeconds/rates.transport)/p.workFraction;
}
function foodCoverage({stock,forageRate,demand,untilDelivery,timeStep}){const required=Math.max(0,demand-forageRate)*Math.max(timeStep,untilDelivery)+demand*timeStep;return {required,risky:stock+1e-8<required,shortfall:Math.max(0,required-stock)};}
module.exports={firstCropDelivery,foodCoverage};
