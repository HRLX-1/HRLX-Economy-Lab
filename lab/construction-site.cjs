'use strict';
// E09 project material flow: reserve, prepare, carry, assemble. All accounts hold existing resources.
class ConstructionSite{
 constructor(ledger,owner,id,cost,work,p,distance){
  if(!Number.isFinite(work)||work<=0||!Number.isFinite(distance)||distance<0)throw Error('invalid construction site');
  this.l=ledger;this.owner=owner;this.cost={...cost};this.id=id;this.p=p;this.distance=distance;this.requiredWork=work;this.workDone=0;this.reserved=false;this.completed=false;this.haulWork=0;
  this.rawId=id+':reserved';this.readyId=id+':prepared';this.siteId=id+':site';
  for(const [k,n] of Object.entries(cost)){if(!Number.isFinite(n)||n<0||!(k in p.preparationWorkerSecondsPerUnit))throw Error('invalid construction input');}
 }
 reserve(preparedAccount=null){if(this.reserved||Object.entries(this.cost).some(([k,n])=>this.l.stock(this.owner,k)+(preparedAccount&&['wood','stone','iron'].includes(k)?this.l.stock(preparedAccount,k):0)<n))return false;
  if(preparedAccount)this.preparedFromPool={wood:0,stone:0,iron:0};
  for(const [k,n] of Object.entries(this.cost))if(n>0){const ready=preparedAccount&&['wood','stone','iron'].includes(k)?Math.min(n,this.l.stock(preparedAccount,k)):0;if(ready){this.l.transfer(preparedAccount,this.readyId,k,ready,'reserve prepared project input');this.preparedFromPool[k]=ready;}if(n>ready)this.l.transfer(this.owner,this.rawId,k,n-ready,'reserve project input');}this.reserved=true;return true;
 }
 validate(workers,dt){if(!Number.isInteger(workers)||workers<0||!Number.isFinite(dt)||dt<0)throw Error('invalid assigned work');return this.reserved&&!this.completed;}
 prepare(workers,dt){if(!this.validate(workers,dt)||!workers)return 0;let budget=workers*dt,total=0;
  for(const k of Object.keys(this.cost)){const sec=this.p.preparationWorkerSecondsPerUnit[k],stock=this.l.stock(this.rawId,k),n=Math.min(stock,sec>0?budget/sec:stock);if(n>0){this.l.transfer(this.rawId,this.readyId,k,n,'prepare construction inputs');budget=Math.max(0,budget-n*sec);total+=n;}}return total;
 }
 haul(workers,dt){if(!this.validate(workers,dt)||!workers)return 0;
  const cycle=2*this.distance/this.p.walkSpeed+this.p.handlingSeconds;let inventory=Object.keys(this.cost).reduce((s,k)=>s+this.l.stock(this.readyId,k),0);if(inventory<=0){this.haulWork=0;return 0;}
  this.haulWork+=workers*dt;let lots=Math.floor(this.haulWork/cycle);this.haulWork-=lots*cycle;let capacity=lots*this.p.carry,delivered=0;
  for(const k of Object.keys(this.cost)){const n=Math.min(capacity,this.l.stock(this.readyId,k));if(n>0){this.l.transfer(this.readyId,this.siteId,k,n,'deliver construction inputs');capacity-=n;delivered+=n;}}
  if(capacity>0)this.haulWork=0;return delivered;
 }
 delivered(){return Object.fromEntries(Object.keys(this.cost).map(k=>[k,this.l.stock(this.siteId,k)]));}
 assemble(workers,dt){if(!this.validate(workers,dt)||!workers)return false;
  const inputs=Object.entries(this.cost).filter(([,n])=>n>0),fraction=inputs.length?Math.min(...inputs.map(([k,n])=>this.l.stock(this.siteId,k)/n)):1;
  this.workDone=Math.min(this.requiredWork*fraction,this.workDone+workers*dt);
  if(this.workDone+1e-8<this.requiredWork||fraction<1-1e-10)return false;
  for(const [k,n] of inputs)this.l.remove(this.siteId,k,Math.min(n,this.l.stock(this.siteId,k)),'completed construction');
  this.completed=true;return true;
 }
}
module.exports={ConstructionSite};
