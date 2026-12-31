'use strict';
// Starting geographic opportunities, physical worker positions and round-trip delivery.
class ResourceSites{
 constructor(sites){this.sites=[];this.progress=new Map();for(const s of sites)this.add(s);}
 add(s){if(!s.id||this.sites.some(x=>x.id===s.id)||!Number.isInteger(s.slots)||s.slots<1||!Number.isFinite(s.distance)||s.distance<0)throw Error('invalid site');this.sites.push({...s});}
 setAccess(id,open){const site=this.sites.find(s=>s.id===id);if(!site)throw Error('unknown natural site');site.closed=!open;}
 entries(resource,extras=[]){return [...this.sites,...extras].filter(x=>x.resource===resource&&x.slots>0&&!x.closed).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));}
 capacity(resource,extras=[]){return this.entries(resource,extras).reduce((n,s)=>n+s.slots,0);}
 assignments(resource,workers,q,extras=[]){if(!Number.isInteger(workers)||workers<0)throw Error('invalid worker count');let left=workers;const rows=[];for(const s of this.entries(resource,extras)){const n=Math.min(left,s.slots);if(!n)break;const cycle=q.carry/q.rate+2*Math.max(0,s.distance-(q.dropDistance||0))*q.distanceFactor/q.speed;rows.push({site:s,n,cycle});left-=n;}return rows;}
 forecast(resource,workers,q,extras=[]){return this.assignments(resource,workers,q,extras).reduce((n,x)=>n+x.n*q.carry*q.workFraction/x.cycle,0);}
 gather(resource,workers,dt,q,extras=[]){if(!Number.isFinite(dt)||dt<0)throw Error('invalid duration');let delivered=0,assigned=0;
  for(const x of this.assignments(resource,workers,q,extras)){const id=q.routeId?x.site.id+':'+q.routeId:x.site.id,progress=(this.progress.get(id)||0)+x.n*dt*q.workFraction/x.cycle,lots=Math.floor(progress);this.progress.set(id,progress-lots);delivered+=lots*q.carry;assigned+=x.n;}
  return {delivered,assigned};
 }
}
function scenarioSites(seed,locale,dist,p){
 const terrain=p.terrainProfiles[((seed+locale)%p.terrainProfiles.length+p.terrainProfiles.length)%p.terrainProfiles.length],sites=[];
 for(const [resource,n] of Object.entries(terrain.slots)){const a=Math.ceil(n/2),b=n-a;sites.push({id:resource+':0',resource,slots:a,distance:dist[resource]});if(b)sites.push({id:resource+':1',resource,slots:b,distance:dist[resource]+p.siteDistanceIncrement});}
 return {terrain:terrain.id,sites};
}
module.exports={ResourceSites,scenarioSites};
