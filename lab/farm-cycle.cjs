'use strict';
// Real crop lifecycle. Time only advances planted crops; seed, tending, harvest and delivery require work.
class FarmCycle{
 constructor(ledger,owner,id,slots,p,distance){this.l=ledger;this.owner=owner;this.field=id+':crop';this.p=p;this.distance=distance;this.plots=[];this.haulWork=0;this.planted=0;this.harvested=0;this.delivered=0;this.seedUsed=0;this.setSlots(slots);}
 setSlots(n){if(!Number.isInteger(n)||n<0||n<this.plots.length)throw Error('invalid crop slots');while(this.plots.length<n)this.plots.push({phase:'prepare',left:this.p.prepareWorkerSeconds,age:0});}
 preplantExisting(){if(this.planted||this.plots.some(x=>x.phase!=='prepare'))return 0;const p=this.p,n=this.plots.length;if(this.l.stock(this.owner,'food')<n*p.seedFood)return 0;
  if(n)this.l.remove(this.owner,'food',n*p.seedFood,'initial established crop seed');
  for(let i=0;i<n;i++){const age=p.growSeconds*(i+1)/(n+1);this.plots[i]={phase:'grow',age,left:p.tendWorkerSeconds*(1-age/p.growSeconds)};}
  this.planted+=n;this.seedUsed+=n*p.seedFood;return n;
 }
 step(workers,dt,rates={prepare:1,tend:1,harvest:1,growth:1,yield:1,transport:1},plantAllowed=true){
  if(!Number.isInteger(workers)||workers<0||!Number.isFinite(dt)||dt<0)throw Error('invalid farm work');
  const p=this.p,budget0=Math.min(workers,this.plots.length)*dt*p.workFraction;let budget=budget0,delivered=0;
  // Growth only for seeds already planted at start; work can happen concurrently in different plots.
  for(const plot of this.plots)if(plot.phase==='grow'){plot.age+=dt*rates.growth;if(plot.age>=p.growSeconds&&plot.left<=1e-9){plot.phase='harvest';plot.left=p.harvestWorkerSeconds;}}
  // Existing harvested stock has a real transport cost. Allow partially loaded final trip.
  const cycle=2*this.distance/p.walkSpeed+p.handlingSeconds;
  if(this.l.stock(this.field,'food')>0&&budget>0){const needed=Math.ceil(this.l.stock(this.field,'food')/p.carry)*cycle-this.haulWork,w=Math.min(budget,Math.max(0,needed/rates.transport));this.haulWork+=w*rates.transport;budget-=w;const lots=Math.floor((this.haulWork+1e-9)/cycle);this.haulWork=Math.max(0,this.haulWork-lots*cycle);delivered=Math.min(lots*p.carry,this.l.stock(this.field,'food'));if(delivered){this.l.transfer(this.field,this.owner,'food',delivered,'delivered crop');this.delivered+=delivered;}if(!this.l.stock(this.field,'food'))this.haulWork=0;}
  // Each phase consumes its own work budget; a harvested plot can be prepared again with remaining labour.
  for(const phase of ['harvest','grow','prepare'])for(const plot of this.plots.filter(x=>x.phase===phase)){
   if(budget<=1e-9||phase==='prepare'&&!plantAllowed)break;
   const speed=phase==='grow'?rates.tend:rates[phase],w=Math.min(budget,plot.left/speed);plot.left-=w*speed;budget-=w;if(plot.left>1e-9)continue;
   if(phase==='harvest'){const yieldFood=p.yieldFood*rates.yield;this.l.add(this.field,'food',yieldFood,'harvested crop');this.harvested+=yieldFood;plot.phase='prepare';plot.left=p.prepareWorkerSeconds;plot.age=0;}
   else if(phase==='grow'&&plot.age>=p.growSeconds){plot.phase='harvest';plot.left=p.harvestWorkerSeconds;}
   else if(phase==='prepare'&&this.l.stock(this.owner,'food')>=p.seedFood){this.l.remove(this.owner,'food',p.seedFood,'crop seed');this.seedUsed+=p.seedFood;this.planted++;plot.phase='grow';plot.age=0;plot.left=p.tendWorkerSeconds;}
  }
  return delivered;
 }
 estimatePerPlot(rates={prepare:1,tend:1,harvest:1,growth:1,yield:1,transport:1}){const p=this.p,cycle=2*this.distance/p.walkSpeed+p.handlingSeconds,yieldFood=p.yieldFood*rates.yield;return (yieldFood-p.seedFood)/(p.growSeconds/rates.growth+(p.prepareWorkerSeconds/rates.prepare+p.tendWorkerSeconds/rates.tend+p.harvestWorkerSeconds/rates.harvest+Math.ceil(yieldFood/p.carry)*cycle/rates.transport)/p.workFraction);}
}
module.exports={FarmCycle};
