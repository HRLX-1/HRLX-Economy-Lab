'use strict';
// E10 physical trade contract pilot; no payment or delivered throughput until actual transport.
class TradeContract{
 constructor(ledger,id,seller,buyer,resource,quantity,price,distance,p){
  if(seller===buyer||resource==='gold'||!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(price)||price<=0||!Number.isFinite(distance)||distance<0)throw Error('invalid trade contract');
  this.l=ledger;this.id=id;this.seller=seller;this.buyer=buyer;this.resource=resource;this.quantity=quantity;this.price=price;this.distance=distance;this.p=p;this.goods=id+':goods';this.payment=id+':payment';this.reserved=false;this.delivered=0;this.paid=0;this.work=0;
 }
 reserve(){if(this.reserved||this.l.stock(this.seller,this.resource)<this.quantity||this.l.stock(this.buyer,'gold')<this.price)return false;
  this.l.transfer(this.seller,this.goods,this.resource,this.quantity,'reserve trade goods');this.l.transfer(this.buyer,this.payment,'gold',this.price,'reserve trade payment');this.reserved=true;return true;}
 advance(carriers,dt,speedFactor=1){
  if(!Number.isInteger(carriers)||carriers<0||!Number.isFinite(dt)||dt<0||!Number.isFinite(speedFactor)||speedFactor<=0)throw Error('invalid trade transport');
  if(!this.reserved||this.delivered>=this.quantity||!carriers)return 0;
  const cycle=2*this.distance/(this.p.walkSpeed*speedFactor)+this.p.handlingSeconds;this.work+=carriers*dt;const lots=Math.floor(this.work/cycle);this.work-=lots*cycle;
  const n=Math.min(lots*this.p.carry,this.quantity-this.delivered);if(n<=0)return 0;
  const complete=this.delivered+n>=this.quantity,coins=complete?this.l.stock(this.payment,'gold'):Math.min(this.l.stock(this.payment,'gold'),this.price*n/this.quantity);
  this.l.transfer(this.goods,this.buyer,this.resource,n,'trade delivery');this.l.transfer(this.payment,this.seller,'gold',coins,'settled trade payment');this.delivered+=n;this.paid+=coins;if(complete)this.work=0;return n;
 }
}
module.exports={TradeContract};
