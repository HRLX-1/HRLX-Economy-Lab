'use strict';
const fs=require('fs'),zlib=require('zlib'),{run}=require('./flow.cjs'),{digest,unpack}=require('./snapshot.cjs');
const mode=process.argv[2],file=process.argv[3],args={mixedStart:true,policyMode:'E19'},seed=34,final=360000,at=86400;
function finalResult(r){return {finalTime:r.snapshot.state.time,sha256:r.snapshot.sha256,checkpointDigest:digest(r.checkpoints),finalStage:r.checkpoints.at(-1).realms.map(v=>[v.profile,v.stage]),conserved:r.checkpoints.every(c=>c.conserved)};}
if(mode==='save'){
 const r=run(seed,100,{...args,saveAt:at}),raw=JSON.stringify(r.snapshot),compressed=zlib.gzipSync(raw,{level:6});fs.writeFileSync(file+'.tmp',compressed);fs.renameSync(file+'.tmp',file);const s=unpack(JSON.parse(zlib.gunzipSync(fs.readFileSync(file))));
 console.log(JSON.stringify({saveTime:s.time,sha256:r.snapshot.sha256,rawBytes:Buffer.byteLength(raw),compressedBytes:compressed.length,executedTicks:r.executedTicks,construction:s.sites.length,contracts:s.contracts.length,training:s.population.reduce((n,[id,v])=>n+v.queue.length,0),mineTransit:s.economy.inFlightIds.length,crops:s.cropFarms.reduce((n,[id,v])=>n+v.length,0)}));
}else if(mode==='resume'){
 const snapshot=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),r=run(seed,100,{...args,resumeState:snapshot,saveAt:final});
 if(r.executedTicks!==(final-at)/30)throw Error('unexpected replay of elapsed ticks');console.log(JSON.stringify(finalResult(r)));
}else if(mode==='control'){
 const r=run(seed,100,{...args,saveAt:final});if(r.executedTicks!==final/30)throw Error('wrong control ticks');console.log(JSON.stringify(finalResult(r)));
}else throw Error('save|resume|control required');
