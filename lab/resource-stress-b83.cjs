'use strict';
// Reads user-authorized B83 locally; only anonymous aggregate results are written.
const {load}=require('./b83-baseline.cjs'),{prepare,run}=require('./resource-stress.cjs');
const [file,seedsArg='17,21,34',hoursArg='24',mode='matrix']=process.argv.slice(2);
const {S,hash}=load(file),hours=Number(hoursArg),rows=[];
for(const seed of seedsArg.split(',').map(Number)){
 const g=S.create(seed,{noBots:true}),map={n:g.map.N,water:g.map.water,starts:[g.map.home,...g.map.realms].map(p=>({x:p.x,z:p.z})),nodes:g.nodes.filter(n=>!n.mineSite&&['tree','berry','stone'].includes(n.type)).map(n=>({type:n.type,x:n.x,z:n.z,amount:n.amount}))};
 const configs=mode==='empty'?[...[4,6].flatMap(count=>[1000,2000].map(workers=>({count,workers,stoneRegen:0,construction:false,search:'expand'})))]:mode==='smoke'?[{count:6,workers:2000,stoneRegen:0,construction:false,search:'expand'}]:mode==='tree'?[...[4,6].flatMap(count=>[900,1800,3600].map(woodRegen=>({count,workers:count===4?1000:2000,stoneRegen:14400,woodRegen,construction:true,search:'expand'})))]:mode==='long'?[{count:6,workers:2000,stoneRegen:0,construction:false,search:'expand'},{count:6,workers:2000,stoneRegen:14400,construction:true,search:'expand'}]:[
 ...[4,6].flatMap(count=>[1000,2000].flatMap(workers=>[{count,workers,stoneRegen:0,construction:false,search:'expand'},{count,workers,stoneRegen:14400,construction:true,search:'expand'}])),
 {count:6,workers:2000,stoneRegen:0,construction:true,search:'expand'},
 {count:6,workers:2000,stoneRegen:3600,construction:true,search:'expand'},
 {count:6,workers:2000,stoneRegen:0,construction:false,search:'local32'}
 ];
 const prepared=new Map();for(const c of configs){if(!prepared.has(c.count))prepared.set(c.count,prepare(map,c.count));const time=Date.now(),r=run(prepared.get(c.count),{...c,hours});rows.push({seed,...r});console.error(seed,c.count,c.workers,c.stoneRegen,c.construction,c.search,Date.now()-time+'ms',JSON.stringify(r.snapshots.at(-1).delivered));}
}
console.log(JSON.stringify({sourceHash:hash,mode,model:'actual B83 natural map geometry; synthetic high-scale workers, search and construction footprint; not the game runtime',runs:rows},null,2));
