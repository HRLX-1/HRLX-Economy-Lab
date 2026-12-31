'use strict';
const {ResourceSites}=require('./resource-sites.cjs');
const keys=['wood','food','stone'];
// Aggregate nodes per local site. The site holds real stock and a queue of exhausted natural nodes.
// The aggregate avoids visiting each individual tree per simulation tick. One ledger credit only on delivery.
class FiniteResourceSites extends ResourceSites{
 constructor(sites){super(sites);this.time=0;this.surveyWork={};}
 add(s){
  if(s.nodeCount===undefined){super.add(s);return;} // e.g. infinite B83 fishing workplaces, not natural land nodes
  if(!Number.isInteger(s.nodeCount)||s.nodeCount<0||!Number.isFinite(s.nodeYield)||s.nodeYield<=0||!Number.isFinite(s.regenDelay)||s.regenDelay<0||typeof s.known!=='boolean')throw Error('invalid natural node definition');
  super.add({...s,initial:s.nodeCount*s.nodeYield,stock:s.nodeCount*s.nodeYield,extracted:0,regrown:0,regen:[],blocked:false});
 }
 advance(time){
  if(!Number.isFinite(time)||time<this.time)throw Error('natural clock reversed');this.time=time;
  for(const s of this.sites){if(s.nodeCount===undefined||s.blocked)continue;while(s.regen.length&&s.regen[0].at<=time){const z=s.regen.shift(),n=z.count*s.nodeYield;s.stock+=n;s.regrown+=n;}}
 }
 entries(resource,extras=[]){
  return [...this.sites,...extras].filter(s=>s.resource===resource&&!s.closed&&s.known!==false&&!s.blocked&&(s.stock===undefined||s.stock>1e-8)).map(s=>s.nodeCount===undefined?s:{...s,slots:Math.min(s.slots,Math.ceil(s.stock/s.nodeYield)*4)}).filter(s=>s.slots>0).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
 }
 gather(resource,workers,dt,q,extras=[]){
  if(!Number.isFinite(dt)||dt<0)throw Error('invalid natural work duration');let delivered=0,assigned=0;
  for(const x of this.assignments(resource,workers,q,extras)){
   const s=this.sites.find(s=>s.id===x.site.id)||x.site,id=q.routeId?s.id+':'+q.routeId:s.id;
   const work=(this.progress.get(id)||0)+x.n*dt*q.workFraction/x.cycle,lots=Math.floor(work);this.progress.set(id,work-lots);const n=s.nodeCount===undefined?lots*q.carry:Math.min(s.stock,lots*q.carry);assigned+=x.n;delivered+=n;
   if(s.nodeCount!==undefined&&n>0){const old=s.stock;s.stock-=n;s.extracted+=n;const empty=Math.ceil(old/s.nodeYield)-Math.ceil(s.stock/s.nodeYield);
    if(empty>0&&s.regenDelay>0&&!s.blocked){const at=this.time+s.regenDelay,last=s.regen.at(-1);if(last&&last.at===at)last.count+=empty;else s.regen.push({at,count:empty});}
    if(s.stock<=1e-8){s.stock=0;for(const k of this.progress.keys())if(k===s.id||k.startsWith(s.id+':'))this.progress.delete(k);}
   }
  }
  return {delivered,assigned};
 }
 // The presence of an unvisited survey zone is map geography; its stock is not exposed.
 canSurvey(resource){return this.sites.some(s=>s.resource===resource&&s.known===false&&!s.closed);}
 survey(resource,workers,dt,speed){
  if(!Number.isInteger(workers)||workers<0||!Number.isFinite(dt)||dt<0||!Number.isFinite(speed)||speed<=0)throw Error('invalid scout work');
  const s=this.sites.filter(s=>s.resource===resource&&s.known===false&&!s.closed).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id))[0];
  if(!s||!workers)return null;const done=(this.surveyWork[s.id]||0)+workers*dt;
  if(done+1e-8<2*s.distance/speed){this.surveyWork[s.id]=done;return null;}
  s.known=true;delete this.surveyWork[s.id];return {id:s.id,resource:s.resource,slots:s.slots,distance:s.distance};
 }
 // Called only when the actual location has been cleared and is occupied by a building.
 // Existing live stock cannot disappear by calling this method.
 blockCleared(id){const s=this.sites.find(s=>s.id===id);if(!s||s.nodeCount===undefined||s.stock>1e-8)return false;s.blocked=true;s.regen=[];return true;}
 check(){return this.sites.every(s=>s.nodeCount===undefined||s.stock>=0&&Math.abs(s.initial+s.regrown-s.extracted-s.stock)<1e-6);}
 summary(){
  const out={};for(const k of keys){const a=this.sites.filter(s=>s.resource===k&&s.nodeCount!==undefined);out[k]={initial:a.reduce((n,s)=>n+s.initial,0),remaining:a.reduce((n,s)=>n+s.stock,0),extracted:a.reduce((n,s)=>n+s.extracted,0),regrown:a.reduce((n,s)=>n+s.regrown,0),knownSites:a.filter(s=>s.known).length,unvisitedZones:a.filter(s=>!s.known).length,blocked:a.filter(s=>s.blocked).length};}return out;
 }
}
function allocateCounts(total,weights){
 if(!Number.isInteger(total)||total<0||!weights.length||weights.some(w=>!Number.isFinite(w)||w<0)||weights.reduce((a,b)=>a+b,0)<=0)throw Error('invalid world partition');
 const den=weights.reduce((a,b)=>a+b,0),rows=weights.map((w,i)=>{const exact=total*w/den;return{i,n:Math.floor(exact),f:exact-Math.floor(exact)};});
 let left=total-rows.reduce((n,r)=>n+r.n,0);for(const r of [...rows].sort((a,b)=>b.f-a.f||a.i-b.i)){if(!left)break;r.n++;left--;}return rows.map(r=>r.n);
}
function worldSitePlan(seed,base,params,renewal){
 const count=params.treeCountBySeed[seed]??params.defaultTreeCount,totals={wood:count,food:params.berryCount,stone:params.stoneCount},out=base.map(()=>[]);
 for(const k of keys){const weights=base.map(x=>x.sites.filter(s=>s.resource===k).reduce((a,s)=>a+s.slots,0)),shares=allocateCounts(totals[k],weights);
  for(let i=0;i<base.length;i++){const local=base[i].sites.filter(s=>s.resource===k),near=Math.round(shares[i]*params.localFraction[k]),far=shares[i]-near,localShares=allocateCounts(near,local.map(s=>s.slots)),r=params.resources[k],regenDelay=renewal[k];
   local.forEach((s,j)=>out[i].push({...s,nodeCount:localShares[j],nodeYield:r.nodeYield,regenDelay,known:true}));
   // Two physically distinct survey zones at increasing distance. Node counts are preallocated, not created by exploration.
   const distant=allocateCounts(far,[1,1]),last=Math.max(...local.map(s=>s.distance));
   distant.forEach((c,j)=>out[i].push({id:k+':survey'+j,resource:k,slots:Math.max(1,Math.ceil(weights[i]/2)),distance:last+params.surveyDistanceIncrement*(j+1),nodeCount:c,nodeYield:r.nodeYield,regenDelay,known:false}));
  }
 }return out;
}
module.exports={FiniteResourceSites,allocateCounts,worldSitePlan};
