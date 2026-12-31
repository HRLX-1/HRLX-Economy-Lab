'use strict';
const keys=['wood','stone','iron'],zero=()=>Object.fromEntries(keys.map(k=>[k,0]));
class MaintenanceBook{
 constructor(ledger,owner,p,distance){this.l=ledger;this.owner=owner;this.p=p;this.distance=distance;this.embodied=new Map();this.due=zero();this.paid=zero();this.workerSeconds=0;}
 register(type,cost){const m=this.embodied.get(type)||zero();for(const k of keys){const n=cost[k]||0;if(!Number.isFinite(n)||n<0)throw Error('invalid embodied material');m[k]+=n;}this.embodied.set(type,m);}
 advance(dt,use){if(!Number.isFinite(dt)||dt<0)throw Error('invalid maintenance duration');for(const [type,mat] of this.embodied){const active=use[type]||0;if(!Number.isFinite(active)||active<0)throw Error('invalid facility utilisation');const fraction=(this.p.weatherFractionPerHour+this.p.activeFractionPerHour*active)*dt/3600;for(const k of keys)this.due[k]+=mat[k]*fraction;}}
 outstanding(){return Object.fromEntries(keys.map(k=>[k,Math.max(0,this.due[k]-this.paid[k])]));}
 unitWork(k){return this.p.repairWorkerSecondsPerUnit[k]+(2*this.distance/this.p.walkSpeed+this.p.handlingSeconds)/this.p.carry;}
 fundedWork(){const o=this.outstanding();return keys.reduce((s,k)=>s+Math.min(o[k],this.l.stock(this.owner,k))*this.unitWork(k),0);}
 repair(workers,dt,factor=1){if(!Number.isInteger(workers)||workers<0||!Number.isFinite(dt)||dt<0)throw Error('invalid repair work');let budget=workers*dt*this.p.workFraction*factor;const done=zero(),o=this.outstanding();
  for(const k of keys){const n=Math.min(o[k],this.l.stock(this.owner,k),budget/this.unitWork(k));if(n>0){this.l.remove(this.owner,k,n,'physically repaired infrastructure');this.paid[k]+=n;done[k]=n;budget-=n*this.unitWork(k);this.workerSeconds+=n*this.unitWork(k)/factor;}}
  return done;
 }
}
module.exports={MaintenanceBook};
