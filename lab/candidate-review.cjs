'use strict';
// Compare independent laboratory runs; each input is a synthetic probe, not game source or map geometry.
const fs=require('fs'),fields=['food','wood','stone','gold','iron'],round=n=>Math.round(n*1000)/1000;
const sum=(rs,f)=>round(rs.reduce((v,r)=>v+f(r),0));
const output=[];
for(const file of process.argv.slice(2)){
 const x=JSON.parse(fs.readFileSync(file,'utf8')),rounds=[];
 for(const hours of [1,5,24,100]){
  const cs=x.runs.map(r=>r.checkpoints.find(c=>c.hours===hours));if(cs.some(c=>!c))throw Error('missing milestone '+file+' '+hours);const rs=cs.flatMap(c=>c.realms);
  rounds.push({hours,conserved:cs.every(c=>c.conserved),stage:Object.fromEntries([0,1,2,3,4,5].map(k=>[k,rs.filter(r=>r.stage===k).length])),resources:Object.fromEntries(fields.map(k=>[k,Object.fromEntries(['stock','produced','consumed','unmet'].map(f=>[f,sum(rs,r=>r[f]?.[k]||0)]))])),population:Object.fromEntries(['workers','military','civilians','traders'].map(k=>[k,sum(rs,r=>r[k]||0)])),contracts:sum(rs,r=>r.tradeFlow.contractsCompleted),services:sum(rs,r=>r.civicVisits.shop+r.civicVisits.inn),idleWorkerHours:sum(rs,r=>r.idleWorkerSeconds/3600)});
 }
 const rs=x.runs.flatMap(r=>r.checkpoints.at(-1).realms.map(a=>({...a,seed:r.seed,mixedStart:r.mixedStart})));
 const times=Object.fromEntries([1,2,3,4,5].map(k=>{const t=rs.map(r=>r.stages.find(s=>s.stage===k)?.t/60).filter(t=>Number.isFinite(t)&&t>0).sort((a,b)=>a-b);return [k,{n:t.length,min:t[0]??null,median:t.length?round((t[Math.floor((t.length-1)/2)]+t[Math.floor(t.length/2)])/2):null,max:t.at(-1)??null}]}));
 output.push({version:x.version,worlds:x.runs.length,numberOfRealmCheckpoints:x.runs.reduce((n,r)=>n+r.checkpoints.reduce((m,c)=>m+c.realms.length,0),0),rounds,timesMinutesFromStartExcludingInitial:times,finalByProfile:Object.fromEntries(['agricultural','commercial','military','industrial','balanced'].map(k=>{const r=rs.filter(r=>r.profile===k);return [k,{reachedFive:r.filter(v=>v.stage===5).length,foodDeficit:sum(r,v=>v.unmet.food),contracts:sum(r,v=>v.tradeFlow.contractsCompleted),services:sum(r,v=>v.civicVisits.shop+v.civicVisits.inn),workforce:sum(r,v=>v.workers),army:sum(r,v=>v.military)}]})),shortages:rs.filter(r=>r.unmet.food>0).map(r=>({seed:r.seed,mixedStart:r.mixedStart,profile:r.profile,amount:round(r.unmet.food)}))});
}
console.log(JSON.stringify(output,null,2));
