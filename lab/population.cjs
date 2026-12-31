'use strict';
// E05: conserved human cohorts and actual paid training work. Not a forced ruler strategy.
function nonnegativeInteger(n){return Number.isInteger(n)&&n>=0;}
class Population{
 constructor(realm,rules){this.realm=realm;this.rules=rules;this.queue=[];this.completed={worker:0,military:0};this.arrivals=0;this.departures=0;}
 total(){const r=this.realm;return r.civilians+r.workers+r.military+this.queue.length;}
 count(kind){return this.queue.filter(x=>x.kind===kind).length;}
 begin(kind,slots,debit){
  const p=this.rules.training[kind];
  if(!p||!nonnegativeInteger(slots))throw Error('invalid training kind or slots');
  if(this.count(kind)>=slots||this.realm.civilians<=0)return false;
  if(!debit({...p.cost}))return false;
  this.realm.civilians--;this.queue.push({kind,left:p.work});return true;
 }
 work(kind,instructors,dt){
  if(!this.rules.training[kind]||!nonnegativeInteger(instructors)||!Number.isFinite(dt)||dt<0)throw Error('invalid training work');
  const tasks=this.queue.filter(x=>x.kind===kind).slice(0,instructors);let done=0;
  for(const t of tasks){t.left-=dt;if(t.left<=0){this.realm[kind==='worker'?'workers':'military']++;this.completed[kind]++;this.queue.splice(this.queue.indexOf(t),1);done++;}}
  return done;
 }
 arrive(n,availableHousing){
  if(!nonnegativeInteger(n)||!nonnegativeInteger(availableHousing))throw Error('invalid resident arrival');
  const count=Math.min(n,availableHousing);this.realm.civilians+=count;this.arrivals+=count;return count;
 }
 depart(n){
  if(!nonnegativeInteger(n))throw Error('invalid resident departure');
  const count=Math.min(n,this.realm.civilians);this.realm.civilians-=count;this.departures+=count;return count;
 }
 upkeep(dt){
  if(!Number.isFinite(dt)||dt<0)throw Error('invalid duration');
  return {gold:this.realm.military*this.rules.militaryUpkeep.goldPerHour*dt/3600,wood:this.realm.military*this.rules.militaryUpkeep.woodPerHour*dt/3600,traineeFood:this.queue.length*this.rules.traineeFoodPerSecond*dt};
 }
}
module.exports={Population};
