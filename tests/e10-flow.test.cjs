const {test}=require('node:test'),a=require('node:assert/strict'),{run}=require('../lab/flow.cjs');
test('E10 contracts settle only actual carried goods and real gold, with pending reservations conserved',()=>{
 const x=run(17,5,{mixedStart:true,policyMode:'E10'});
 a.equal(x.policyMode,'E10');let delivered=0,worked=0;
 for(const c of x.checkpoints){
  a.ok(c.conserved);a.ok(c.tradeContracts);
  for(const q of c.tradeContracts){a.ok(Math.abs(q.quantity-q.delivered-q.goodsReserved)<1e-6);a.ok(Math.abs(q.price-q.paid-q.goldReserved)<1e-6);}
  for(const r of c.realms){a.ok(r.tradeFlow);a.equal(r.tradeFlow.received,Object.values(r.trade.bought).reduce((n,v)=>n+v,0));a.equal(r.tradeFlow.sent,Object.values(r.trade.sold).reduce((n,v)=>n+v,0));delivered+=r.tradeFlow.received+r.tradeFlow.sent;worked+=r.tradeFlow.carrierWorkerSeconds;}
 }
 a.ok(delivered>0);a.ok(worked>0);
});
