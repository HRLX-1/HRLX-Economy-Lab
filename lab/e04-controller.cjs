'use strict';
const {Infrastructure}=require('./infrastructure.cjs');
const {readiness}=require('./readiness.cjs');
const definitions=require('./infrastructure-parameters.json');
const rules=require('./readiness-parameters.json');
const config=require('./e04-parameters.json');
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
function createE04(realms,{readinessRules=rules,industrialMetric=null,additionalDefinitions=null}={}){
 const defs=additionalDefinitions?{...definitions,...additionalDefinitions}:definitions,infra=new Infrastructure(defs),history=new Map(),capacityCache=new Map();
 for(const r of realms){
  history.set(r.id,[]);
  for(const [type,n] of Object.entries(r.buildings))if(defs[type])for(let i=0;i<n;i++)infra.add(type,r.id);
  if(r.stage)r.stages=[{stage:r.stage,t:0,initial:true}];
 }
 function assets(r,type){return infra.physical(r.id).filter(a=>!type||a.type===type);}
 function capacities(r){
  let c=capacityCache.get(r.id);
  if(!c){const a=assets(r);c={slots:{},upgradedAssets:0,civilHousingSlots:0};
   for(const x of a){const n=infra.capacity(x.id,r.id);c.slots[x.type]=(c.slots[x.type]||0)+n;if(x.level>1)c.upgradedAssets++;if(x.type==='house')c.civilHousingSlots+=Math.floor(n*2.4);}
   capacityCache.set(r.id,c);
  }return c;
 }
 function slots(r,type){return capacities(r).slots[type]||0;}
 function invalidate(r){capacityCache.delete(r.id);}
 function upgradeWork(r,id,n,dt){const done=infra.work(id,r.id,n,dt);if(done)invalidate(r);return done;}
 function sample(r,t,demand,trade){
  const h=history.get(r.id);
  const entry={t,food:r.produced.food+r.trade.bought.food-r.trade.sold.food,material:r.produced.wood+r.produced.stone,trade,service:r.serviceVisits,...(r.bakeryVisits!==undefined?{bakeryService:r.bakeryVisits}:{}),demand:r.consumed.food+r.unmet.food};
  h.push(entry);
  while(h.length>2&&h[1].t<=t-config.rateWindowSeconds)h.shift();
 }
 function metrics(r,t){
  const h=history.get(r.id),first=h[0],last=h.at(-1);
  const rate=k=>first&&last&&last.t>first.t?(last[k]-first[k])*3600/(last.t-first.t):0;
  const settled=!!r.buildings.camp;
  return {founded:Number(settled),safeFoodMargin:rate('food')-rate('demand'),
   foodWorkSlots:(r.naturalSlots?.food??3)+slots(r,'farm')+(r.fishWorkSlots||0),foodDeliveredPerHour:rate('food'),materialDeliveredPerHour:rate('material'),
   ...(industrialMetric?{industrialServicePerHour:industrialMetric(r,rate('material'))}:{}),marketSlots:slots(r,'market'),tradeDeliveredPerHour:rate('trade'),depotSlots:slots(r,'depot'),
   housingSlots:slots(r,'house'),civilHousingSlots:capacities(r).civilHousingSlots,
   workersActive:sum(Object.values(r.workerJobs),n=>n),upgradedAssets:capacities(r).upgradedAssets,
   serviceVisitsPerHour:rate('service'),...(r.bakeryVisits!==undefined?{bakeryVisitsPerHour:rate('bakeryService')}:{}),militarySupplied:rate('food')>=rate('demand')?r.military:0};
 }
 function qualify(r,t){if(r.stage>=5||!r.buildings.camp||history.get(r.id).length<2)return null;return readiness(r.stage+1,metrics(r,t),readinessRules);}
 function completed(r,type){if(defs[type]){const id=infra.add(type,r.id);invalidate(r);return id;}}
 function saveState(){return {assets:[...infra.assets],nextId:infra.nextId,history:[...history]};}
 function restoreState(s){infra.assets=new Map(s.assets);infra.nextId=s.nextId;history.clear();for(const [k,v] of s.history)history.set(k,v);capacityCache.clear();}
 return {infra,assets,slots,sample,metrics,qualify,completed,upgradeWork,saveState,restoreState};
}
module.exports={createE04,config,rules};
