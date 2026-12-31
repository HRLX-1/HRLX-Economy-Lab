'use strict';
const resources=['food','wood'];
function accrueDemand(pending,residents,dt,p){return Math.min(residents,Math.max(0,pending)+residents*dt*p.needGainPer10s/(10*p.needThreshold));}
class CivicCounter{
 constructor(l,owner,id,type,p){if(!p.types[type])throw Error('unknown civic service');this.l=l;this.owner=owner;this.rawId=id+':inputs';this.type=type;this.p=p;this.haulWork=0;this.serviceWork=0;this.delivered={food:0,wood:0};this.consumed={food:0,wood:0};this.visits=0;this.sales=0;this.wages=0;this.transportWorkerSeconds=0;this.serviceWorkerSeconds=0;this.lastVisits=0;this.lastStaff=0;}
 def(){return this.p.types[this.type];}
 inventory(){return Object.fromEntries(resources.map(k=>[k,this.l.stock(this.rawId,k)]));}
 possibleVisits(){const d=this.def();return Math.floor(Math.min(...Object.entries(d.inputs).map(([k,n])=>this.l.stock(this.rawId,k)/n))+1e-9);}
 missing(requests,reserve){const d=this.def();return Object.entries(d.inputs).some(([k,n])=>this.l.stock(this.rawId,k)+1e-9<n*requests&&this.l.stock(this.owner,k)>(reserve[k]||0)+1e-9);}
 deliver(carriers,dt,distance,requests,reserve={},factor=1){if(!Number.isInteger(carriers)||carriers<0||dt<0||distance<0||requests<0||factor<=0)throw Error('invalid civic transport');const d=this.def();
 if(!carriers||!this.missing(requests,reserve))return 0;
 const cycle=2*distance/this.p.walkSpeed+this.p.handlingSeconds;this.haulWork+=carriers*dt*factor;this.transportWorkerSeconds+=carriers*dt;
 const lots=Math.floor(this.haulWork/cycle);if(!lots)return 0;this.haulWork-=lots*cycle;let carry=lots*this.p.carry,total=0;
 for(const [k,n] of Object.entries(d.inputs)){const amount=Math.min(Math.max(0,requests*n-this.l.stock(this.rawId,k)),Math.max(0,this.l.stock(this.owner,k)-(reserve[k]||0)),carry);if(amount>0){this.l.transfer(this.owner,this.rawId,k,amount,'civic material delivered');this.delivered[k]+=amount;carry-=amount;total+=amount;}}
 if(!this.missing(requests,reserve))this.haulWork=0;return total;
 }
 serve(hh,requests,staff,dt,speed=1,slots=this.p.staffSlots){
  if(hh===this.owner||!Number.isInteger(staff)||staff<0||!Number.isInteger(slots)||slots<1||dt<0||requests<0||speed<=0)throw Error('invalid civic service');
  const d=this.def(),consumed={food:0,wood:0};this.lastVisits=0;this.lastStaff=0;
  const max=Math.floor(Math.min(requests,this.possibleVisits(),this.l.stock(hh,'gold')/d.price)+1e-9);
  if(!staff||max<=0){if(max<=0)this.serviceWork=0;return {visits:0,gold:0,wages:0,consumed,staff:0};}
  const actualWork=Math.min(Math.min(staff,slots)*dt,Math.max(0,(max*this.p.visitWorkerSeconds-this.serviceWork)/speed),this.l.stock(this.owner,'gold')/this.p.wageGoldPerWorkerSecond);
  if(actualWork<=0)return {visits:0,gold:0,wages:0,consumed,staff:0};
  const pay=actualWork*this.p.wageGoldPerWorkerSecond;this.l.transfer(this.owner,hh,'gold',pay,'paid civic service work');this.wages+=pay;this.serviceWorkerSeconds+=actualWork;this.lastStaff=Math.min(staff,slots,Math.ceil(actualWork/dt));this.serviceWork+=actualWork*speed;
  const n=Math.min(max,Math.floor((this.serviceWork+1e-9)/this.p.visitWorkerSeconds));this.serviceWork=Math.max(0,this.serviceWork-n*this.p.visitWorkerSeconds);
  if(n){const gold=n*d.price;this.l.transfer(hh,this.owner,'gold',gold,'paid civic service visit');for(const [k,v] of Object.entries(d.inputs)){const q=n*v;this.l.remove(this.rawId,k,q,'civic service input consumed');this.consumed[k]+=q;consumed[k]=q;}this.visits+=n;this.sales+=gold;this.lastVisits=n;return {visits:n,gold,wages:pay,consumed,staff:this.lastStaff};}
  return {visits:0,gold:0,wages:pay,consumed,staff:this.lastStaff};
 }
}
module.exports={CivicCounter,accrueDemand};
