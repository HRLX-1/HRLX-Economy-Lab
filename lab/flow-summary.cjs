const fs=require('fs');
const x=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const round=n=>Math.round(n*1000)/1000;
const output={version:x.version,runs:x.runs.map(run=>({seed:run.seed,mixedStart:run.mixedStart,checkpoints:run.checkpoints.map(c=>({hours:c.hours,conserved:c.conserved,realms:c.realms.map(r=>({profile:r.profile,stage:r.stage,stageTimes:r.stages.map(s=>[s.stage,s.t]),workers:r.workers,military:r.military,civil:r.civilians,stock:Object.fromEntries(Object.entries(r.stock).map(([k,v])=>[k,round(v)])),unmetFood:round(r.unmet.food),foodShortHours:round(r.foodShortSeconds/3600),tradeGold:r.trade.earned,serviceVisits:r.serviceVisits,maintenancePaid:round(r.maintenancePaid),maintenanceDue:round(r.maintenanceDue),farms:r.buildings.farm,workJobs:r.workerJobs}))}))}))};
console.log(JSON.stringify(output));
