'use strict';
// E07 physical production/service pilot. All material and currency movements go through the same ledger.
class FoodService {
 constructor(ledger,owner,id,p){this.l=ledger;this.owner=owner;this.rawId=id+':raw';this.outId=id+':prepared';this.p=p;this.transportWork=0;this.delivered=0;this.prepared=0;this.served=0;this.sales=0;this.scrap=0;}
 raw(){return this.l.stock(this.rawId,'food');}
 inventory(){return this.l.stock(this.outId,'food');}
 deliver(carriers,dt,distance){if(!Number.isInteger(carriers)||carriers<0||!Number.isFinite(dt)||dt<0||!Number.isFinite(distance)||distance<0)throw Error('invalid transport');const p=this.p,cycle=2*distance/p.walkSpeed+p.handlingSeconds;
  if(!carriers||this.l.stock(this.owner,'food')<=0)return 0;
  this.transportWork+=carriers*dt;const lots=Math.floor(this.transportWork/cycle);if(!lots)return 0;
  this.transportWork-=lots*cycle;const amount=Math.min(lots*p.carry,this.l.stock(this.owner,'food'));this.l.transfer(this.owner,this.rawId,'food',amount,'bakery input delivered');this.delivered+=amount;return amount;
 }
 process(staff,dt,slots=this.p.staffSlots){if(!Number.isInteger(staff)||staff<0||!Number.isInteger(slots)||slots<1||!Number.isFinite(dt)||dt<0)throw Error('invalid processing');const p=this.p,n=Math.min(this.raw(),Math.min(staff,slots)*dt*p.foodPerWorkerSecond);if(!n)return 0;
  const output=n*p.yield,loss=n-output;this.l.transfer(this.rawId,this.outId,'food',output,'prepared food');if(loss>0)this.l.remove(this.rawId,'food',loss,'food processing loss');this.prepared+=output;this.scrap+=loss;return output;
 }
 purchase(buyer,need){if(!Number.isFinite(need)||need<0||buyer===this.owner)throw Error('invalid demand');const p=this.p,n=Math.min(need,this.inventory(),Math.max(0,this.l.stock(buyer,'gold'))/p.priceGoldPerFood),gold=n*p.priceGoldPerFood;if(n>0){this.l.transfer(buyer,this.owner,'gold',gold,'prepared food sale');this.l.remove(this.outId,'food',n,'prepared food consumed');this.served+=n;this.sales+=gold;}return {consumed:n,gold};}
}
module.exports={FoodService};
