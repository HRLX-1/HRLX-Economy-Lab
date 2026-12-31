// Read-only headless B83 adapter: requires local authorized copy; no game code included.
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const KEYS=['food','wood','stone','gold','iron'];
const zero=()=>Object.fromEntries(KEYS.map(k=>[k,0]));
const sum=(a,b)=>Object.fromEntries(KEYS.map(k=>[k,(a[k]||0)+(b[k]||0)]));
function load(file){
 const src=fs.readFileSync(file,'utf8'); let count=0;const ctx=vm.createContext({console});
 for(const m of src.matchAll(/<script>([\s\S]*?)<\/script>/g))if(/deterministic island generation|game rules\. Plain serialisable/.test(m[1])){vm.runInContext(m[1],ctx);count++;}
 if(count!==2||!ctx.H?.Sim)throw Error('Expected two B83 rules scripts');
 return {S:ctx.H.Sim,hash:crypto.createHash('sha256').update(src).digest('hex')};
}
function placeNear(S,g,type,point){
 const x0=Math.floor(point.x),z0=Math.floor(point.z);
 for(let r=0;r<=12;r++)for(let z=z0-r;z<=z0+r;z++)for(let x=x0-r;x<=x0+r;x++){if(Math.max(Math.abs(x-x0),Math.abs(z-z0))!==r)continue;if(S.canPlace(g,type,x,z)){const b=S.place(g,type,x,z);if(b)return b;}}
 return null;
}
function monitor(g){
 const net=zero(), credit=zero(), debit=zero(), phase={};let category='engine';
 const p=g.res;g.res=new Proxy(p,{set(o,key,v){if(KEYS.includes(key)){if(!Number.isFinite(v)||v<-1e-7)throw Error('invalid stock '+key+' '+v);const d=v-(o[key]||0);net[key]+=d;if(d){const l=phase[category]??=( {credit:zero(),debit:zero()} );if(d>0){credit[key]+=d;l.credit[key]+=d;}else{debit[key]-=d;l.debit[key]-=d;}}}o[key]=v;return true;}});
 return {set:c=>{category=c},net,credit,debit,phase};
}
function simulate(S,seed,seconds,mode){
 const g=S.create(seed,{noBots:mode!=='native-ai'});const initial={...g.res},ledger=monitor(g);
 const bots=g.bots.map(b=>({b,initial:{...b.res},ledger:monitor(b)}));
 const wagon=g.units.find(u=>u.type==='wagon');
 const events=[];const checkpoints=[];const towns=[{stage:0,t:0}];let h=null,stage=0;
 ledger.set('construction');h=placeNear(S,g,'tent',wagon);if(!h)throw Error('no legal camp position');
 g.jobsEnabled=true;let lastPolicy=-1;
 function work(){
  const n=g.units.filter(u=>u.type==='villager').length;
  if(h.progress<1){S.setJobCounts(g,{build:n});return;}
  const cost=S.upgradeCost(g,h);
  if(cost&&S.upgradeRequirements(g,h).every(r=>r.ok)){ledger.set('upgrade');if(S.upgrade(g,h.id)){events.push({t:g.time,action:'upgrade',to:h.type});return;}}
  if(!cost){
    if(mode==='growth'&&S.popUsed(g)<S.popCap(g)&&g.res.food>200&&h.queue.length===0){ledger.set('recruitment');S.train(g,h.id,'villager');}
    S.setJobCounts(g,{food:Math.ceil(n/2),wood:Math.floor(n/3),stone:n-Math.ceil(n/2)-Math.floor(n/3)});return;
  }
  const jobs={};let left=n;
  if(S.stage(g)>=3)for(const [i,k] of ['gold','iron'].entries())if(g.res[k]<(cost[k]||0)){
    const guard=g.units.filter(u=>u.type==='swordsman')[i];const mines=g.nodes.filter(m=>m.mineSite&&m.type===k&&(m.owner===null||m.owner===undefined||m.owner===0)&&m.amount>0);
    const owned=mines.find(m=>m.owner===0);
    if(!owned&&guard&&!guard.task){const m=mines.sort((a,b)=>S.distTo(guard.x,guard.z,a)-S.distTo(guard.x,guard.z,b))[0];if(m)S.orderTarget(g,[guard.id],m.id);}
    if(owned&&left>1){jobs[k]=1;left--;}
  }
  if(mode==='growth'&&g.res.food>160&&S.popUsed(g)<S.popCap(g)&&h.queue.length===0){ledger.set('recruitment');S.train(g,h.id,'villager');}
  const demands=['food','wood','stone'].map(k=>({k,score:Math.max(0,(cost[k]||0)-g.res[k])/Math.max(1,cost[k]||1)})).sort((a,b)=>b.score-a.score);
  for(let i=0;i<left;i++){const k=demands[i%3].k;jobs[k]=(jobs[k]||0)+1;}
  S.setJobCounts(g,jobs);
 }
 function snapshot(realm,initial,ledger){
   const stock={...realm.res};for(const k of KEYS)if(Math.abs(stock[k]-initial[k]-ledger.net[k])>1e-6)throw Error('ledger mismatch '+k);
   return {stage:S.stage(realm),stock,delivered:{...realm.delivered},credit:{...ledger.credit},debit:{...ledger.debit},categories:JSON.parse(JSON.stringify(ledger.phase)),population:S.population(realm),jobs:S.jobCounts(realm),mines:realm.nodes.filter(m=>m.mineSite&&m.owner===(realm.realm||0)).map(m=>({type:m.type,amount:m.amount})),civil:{...S.civilEconomy(realm)},buildings:realm.buildings.filter(b=>!b.enemy).map(b=>b.type)};
 }
 const dt=.2,n=Math.round(seconds/dt),marks=new Set([3600,18000,86400,360000,seconds].map(x=>Math.round(x/dt)));
 for(let i=0;i<n;i++){
  if(i%50===0){ledger.set('policy');work();}
  ledger.set('engine');for(const b of bots)b.ledger.set('engine');S.step(g,dt);
  if(S.stage(g)!==stage){stage=S.stage(g);towns.push({stage,t:g.time});}
  if(marks.has(i+1)){checkpoints.push({t:g.time,player:snapshot(g,initial,ledger),ai:bots.map(({b,initial,ledger})=>snapshot(b,initial,ledger))});}
 }
 return {seed,mode,seconds,dt,initial,towns,events,checkpoints};
}
if(require.main===module){
 const [file,seconds='3600',seeds='17,21,34',mode='rush']=process.argv.slice(2);const {S,hash}=load(file);
 const out=[];for(const seed of seeds.split(',').map(Number)){const t=Date.now();out.push(simulate(S,seed,Number(seconds),mode));console.error('seed',seed,'elapsed',Date.now()-t,'ms',JSON.stringify(out.at(-1).towns));}
 console.log(JSON.stringify({sourceSha256:hash,mode,results:out},null,2));
}
module.exports={load,simulate,monitor,placeNear};
