'use strict';
// Independent experimental engine; no game implementation or proprietary assets copied.
const R=Object.freeze(['food','wood','stone','gold','iron']);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
function quantity(n){if(!finite(n)||n<0)throw new RangeError('invalid quantity');return n;}
function resource(r){if(!R.includes(r))throw new RangeError('invalid resource');return r;}
const empty=()=>Object.fromEntries(R.map(r=>[r,0]));
// Compensated summation avoids cancellation drift across long source/sink histories.
function accumulate(values,correction,r,n){const y=n-correction[r],t=values[r]+y;correction[r]=(t-values[r])-y;values[r]=t;}
class ResourceLedger{
 constructor(accounts={}){this.accounts=Object.create(null);this.open=Object.create(null);this.in=empty();this.out=empty();this.inCorrection=empty();this.outCorrection=empty();this.events=[];for(const [id,values] of Object.entries(accounts)){const a=this.account(id);for(const [r,n] of Object.entries(values)){resource(r);a[r]=quantity(n);this.open[r]=(this.open[r]||0)+n;}}}
 account(id){if(typeof id!=='string'||!id)throw Error('account id required');return this.accounts[id]??(this.accounts[id]=empty());}
 stock(id,r){return this.account(id)[resource(r)];}
 add(id,r,n,cause){quantity(n);resource(r);if(!cause)throw Error('source required');this.account(id)[r]+=n;accumulate(this.in,this.inCorrection,r,n);if(n)this.events.push({kind:'source',id,r,n,cause});}
 remove(id,r,n,cause){quantity(n);resource(r);if(!cause)throw Error('sink required');if(this.stock(id,r)+1e-10<n)throw Error('insufficient '+r);this.account(id)[r]-=n;accumulate(this.out,this.outCorrection,r,n);if(n)this.events.push({kind:'sink',id,r,n,cause});}
 transfer(from,to,r,n,cause){quantity(n);resource(r);if(!cause||from===to)throw Error('invalid transfer');if(this.stock(from,r)+1e-10<n)throw Error('insufficient '+r);this.account(from)[r]-=n;this.account(to)[r]+=n;if(n)this.events.push({kind:'transfer',from,to,r,n,cause});}
 check(){for(const r of R){let total=0;for(const v of Object.values(this.accounts)){if(!finite(v[r])||v[r]<-1e-8)return false;total+=v[r];}const expected=(this.open[r]||0)+this.in[r]-this.out[r];if(Math.abs(total-expected)>Math.max(1e-8,Math.abs(expected)*1e-10))return false;}return true;}
}
class Mine{
 constructor(id,r,size,distance,p){if(!['gold','iron'].includes(r))throw Error('mine resource');if(!p.mine.sizeSlots[size])throw Error('mine size');this.id=id;this.r=r;this.slots=p.mine.sizeSlots[size];this.distance=quantity(distance);this.p=p;this.owner=null;this.claimant=null;this.progress=0;this.setup=0;}
 claim(realms,dt){quantity(dt);if(this.owner)return this.owner;const unique=[...new Set(realms)];if(unique.length>1)return null;if(unique.length===0){this.progress=Math.max(0,this.progress-dt);if(!this.progress)this.claimant=null;return null;}if(this.claimant!==unique[0]){this.claimant=unique[0];this.progress=0;}this.progress+=dt;if(this.progress>=this.p.mine.captureSeconds){this.owner=this.claimant;this.claimant=null;this.progress=this.p.mine.captureSeconds;}return this.owner;}
 work(owner,workers,dt,eff=1){quantity(workers);quantity(dt);quantity(eff);if(!Number.isInteger(workers))throw Error('integer workforce');if(owner!==this.owner||!owner)return 0;let seconds=Math.min(workers,this.slots)*dt;
  const setup=Math.min(seconds,Math.max(0,this.p.mine.setupWorkerSeconds-this.setup));this.setup+=setup;seconds-=setup;return Math.max(0,seconds*this.p.workRate[this.r]*eff);}
}
function buildingCapacity(p,type,level,kingdom){const def=p.building[type];if(!def||!Number.isInteger(level)||level<1||level>kingdom||level>def.slotsByLevel.length)throw Error('invalid building level');return def.slotsByLevel[level-1];}
function quoteTrade(base,demand,supply){quantity(base);quantity(demand);quantity(supply);return base*Math.sqrt((1+demand)/(1+supply));}
class Economy{
 constructor(p,realms){this.p=p;this.ledger=new ResourceLedger(realms);this.realms=new Set(Object.keys(realms));this.mines=new Map();this.shipments=[];this.inFlight=new Set();this.carriers=new Map();this.next=1;}
 addMine(id,r,size,distance){if(this.mines.has(id))throw Error('duplicate site');const m=new Mine(id,r,size,distance,this.p);this.mines.set(id,m);return m;}
 requireRealm(id){if(!this.realms.has(id))throw Error('unknown realm');}
 extract(id,realm,workers,dt,eff=1){this.requireRealm(realm);const m=this.mines.get(id);if(!m)throw Error('unknown mine');const n=m.work(realm,workers,dt,eff);if(n)this.ledger.add('mine:'+id,m.r,n,'mining');return n;}
 dispatch(id,realm,amount,time,carrier='default',speedFactor=1){if(!Number.isFinite(speedFactor)||speedFactor<=0)throw Error('invalid transport modifier');this.requireRealm(realm);quantity(amount);quantity(time);const m=this.mines.get(id);if(!m||m.owner!==realm)throw Error('no ownership');if(!amount||amount>this.p.mine.carry)throw Error('load exceeds cart');const k=realm+':'+carrier;if((this.carriers.get(k)||0)>time)throw Error('carrier busy');const n=this.next++;const account='shipment:'+n;
  this.ledger.transfer('mine:'+id,account,m.r,amount,'dispatch');const travel=m.distance/this.p.mine.walkSpeed/speedFactor;const q={id:n,realm,r:m.r,amount,eta:time+travel,account,delivered:false};this.shipments.push(q);this.inFlight.add(q);this.carriers.set(k,time+2*travel);return {...q};}
 deliver(time){quantity(time);for(const q of this.inFlight)if(q.eta<=time){this.ledger.transfer(q.account,q.realm,q.r,q.amount,'delivery');q.delivered=true;this.inFlight.delete(q);}}
 trade(seller,buyer,r,n,coins){this.requireRealm(seller);this.requireRealm(buyer);quantity(n);quantity(coins);resource(r);if(r==='gold'||seller===buyer||!n||!coins)throw Error('invalid trade');if(this.ledger.stock(seller,r)<n||this.ledger.stock(buyer,'gold')<coins)throw Error('insufficient trade balance');this.ledger.transfer(seller,buyer,r,n,'sale');this.ledger.transfer(buyer,seller,'gold',coins,'payment');}
}
module.exports={ResourceLedger,Mine,Economy,buildingCapacity,quoteTrade};
