'use strict';
// E14 near-term scenario policy forecast. Not a constraint on hiring, immigration or the game.
function firstCropDelivery(farms,p){
 const candidate=[];
 for(const f of farms){const trip=(2*f.distance/p.walkSpeed+p.handlingSeconds)/p.workFraction;
  if(f.fieldStock>0)candidate.push(trip);
  for(const plot of f.plots){let left;
   if(plot.phase==='harvest')left=plot.left/p.workFraction;
   else if(plot.phase==='grow')left=Math.max(0,p.growSeconds-plot.age,plot.left/p.workFraction)+p.harvestWorkerSeconds/p.workFraction;
   else left=plot.left/p.workFraction+p.growSeconds+(p.tendWorkerSeconds+p.harvestWorkerSeconds)/p.workFraction;
   candidate.push(left+trip);
  }
 }
 return candidate.length?Math.min(...candidate):p.growSeconds+(p.prepareWorkerSeconds+p.tendWorkerSeconds+p.harvestWorkerSeconds+p.handlingSeconds)/p.workFraction;
}
function foodCoverage({stock,forageRate,demand,untilDelivery,timeStep}){const required=Math.max(0,demand-forageRate)*Math.max(timeStep,untilDelivery)+demand*timeStep;return {required,risky:stock+1e-8<required,shortfall:Math.max(0,required-stock)};}
module.exports={firstCropDelivery,foodCoverage};
