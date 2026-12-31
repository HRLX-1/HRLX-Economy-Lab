'use strict';
// E20 optional depot relay. Gatherers deliver to physical waypoint, cart workers haul to spendable central stock.
class DepotRelay{
 constructor(ledger,owner,id,distance,p){this.l=ledger;this.owner=owner;this.id=id+':relay';this.distance=distance;this.p=p;this.work=0;this.gathered={wood:0,stone:0};this.delivered={wood:0,stone:0};this.carrierWorkerSeconds=0;}
 inventory(k){return this.l.stock(this.id,k);}
 receiveGathered(k,n){if(!['wood','stone'].includes(k)||!Number.isFinite(n)||n<0)throw Error('invalid relay material');if(n)this.l.add(this.id,k,n,'delivered natural material to depot');this.gathered[k]+=n;}
 ratePerCarrier(factor=1){return this.p.cartCarry*this.p.workFraction/(2*this.distance/this.p.cartSpeed+this.p.handlingSeconds)*factor;}
 haul(carriers,dt,slots,factor=1){if(!Number.isInteger(carriers)||carriers<0||!Number.isInteger(slots)||slots<0||!Number.isFinite(dt)||dt<0)throw Error('invalid relay work');
  const workers=Math.min(carriers,slots),done={wood:0,stone:0},stock=this.inventory('wood')+this.inventory('stone');if(!workers||!stock)return done;
  const cycle=2*this.distance/this.p.cartSpeed+this.p.handlingSeconds,w=Math.min(workers*dt*this.p.workFraction*factor,Math.max(0,Math.ceil(stock/this.p.cartCarry)*cycle-this.work));this.work+=w;this.carrierWorkerSeconds+=w/factor;
  const lots=Math.floor((this.work+1e-9)/cycle);this.work=Math.max(0,this.work-lots*cycle);let room=lots*this.p.cartCarry;
  for(const k of ['wood','stone']){const n=Math.min(room,this.inventory(k));if(n){this.l.transfer(this.id,this.owner,k,n,'cart relay delivery');room-=n;done[k]=n;this.delivered[k]+=n;}}
  if(!this.inventory('wood')&&!this.inventory('stone'))this.work=0;return done;
 }
}
function carrierPlan({workers,slots,directRate,shortRate,cartRate,pending=0}){
 const direct=workers*directRate;let best={carriers:0,direct,predicted:direct};
 for(let c=1;c<=Math.min(slots,workers-1);c++){const predicted=Math.min((workers-c)*shortRate,c*cartRate);if(predicted>best.predicted+1e-9)best={carriers:c,direct,predicted};}
 if(pending>0&&best.carriers===0&&workers>0&&slots>0)best={...best,carriers:1,pendingDelivery:true};return best;
}
module.exports={DepotRelay,carrierPlan};
