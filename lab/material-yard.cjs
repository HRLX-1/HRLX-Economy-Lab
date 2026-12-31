'use strict';
const keys=['wood','stone','iron'],zero=()=>Object.fromEntries(keys.map(k=>[k,0]));
// E23 optional preparation service. Materials remain the same ledger resources, stored in a physical prepared account.
class MaterialYard{
 constructor(ledger,owner,id,p,workFraction){this.l=ledger;this.owner=owner;this.account=id+':prepared';this.p=p;this.workFraction=workFraction;this.prepared=zero();this.directPrepared=zero();this.fulfilled=zero();this.workerSeconds=0;}
 capacity(k){return this.workFraction/this.p.preparationWorkerSecondsPerUnit[k];}
 prepare(workers,dt,slots,targets,reserve={},factor=1){
  if(!Number.isInteger(workers)||workers<0||!Number.isInteger(slots)||slots<0||!Number.isFinite(dt)||dt<0)throw Error('invalid yard work');
  let budget=Math.min(workers,slots)*dt*this.workFraction*factor;const done=zero();
  for(const k of keys){const sec=this.p.preparationWorkerSecondsPerUnit[k],n=Math.min(Math.max(0,(targets[k]||0)-this.l.stock(this.account,k)),Math.max(0,this.l.stock(this.owner,k)-(reserve[k]||0)),budget/sec);
   if(n>0){this.l.transfer(this.owner,this.account,k,n,'workshop prepared material');this.prepared[k]+=n;done[k]=n;budget-=n*sec;this.workerSeconds+=n*sec/factor;}}
  return done;
 }
 prepareSite(site,workers,dt,slots,factor=1){
  if(site.owner!==this.owner||site.completed||!site.reserved)return zero();
  if(!Number.isInteger(workers)||workers<0||!Number.isInteger(slots)||slots<0||!Number.isFinite(dt)||dt<0)throw Error('invalid workshop site work');
  const before=Object.fromEntries(keys.map(k=>[k,this.l.stock(site.rawId,k)]));site.prepare(Math.min(workers,slots),dt*this.workFraction*factor);
  const done=zero();if(!site.workshopPrepared)site.workshopPrepared=zero();
  for(const k of keys){const n=before[k]-this.l.stock(site.rawId,k);done[k]=n;this.directPrepared[k]+=n;site.workshopPrepared[k]+=n;this.workerSeconds+=n*this.p.preparationWorkerSecondsPerUnit[k]/factor;}return done;
 }
 fulfill(site){if(site.owner!==this.owner||!site.completed||site.workshopFulfilled)return false;for(const k of keys)this.fulfilled[k]+=(site.preparedFromPool?.[k]||0)+(site.workshopPrepared?.[k]||0);site.workshopFulfilled=true;return true;}
 inventory(){return Object.fromEntries(keys.map(k=>[k,this.l.stock(this.account,k)]));}
}
module.exports={MaterialYard};
