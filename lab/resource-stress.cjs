'use strict';
// Independent stress simulator. Inputs may be synthetic or an authorized local geometry snapshot.
// No game source, hidden resource knowledge, resource caps or real-device performance claim.
const resources=['wood','food','stone'],typeMap={tree:'wood',berry:'food',stone:'stone'};
const rules={wood:{yield:90,regen:900,rate:.6},food:{yield:150,regen:300,rate:.58},stone:{yield:280,regen:0,rate:.42}};
const key=(x,z,n)=>z*n+x,xy=(k,n)=>[k%n,Math.floor(k/n)],sum=a=>a.reduce((s,q)=>s+q,0);
function landDistances(n,water,origin){
 const d=new Int32Array(n*n);d.fill(-1);const q=new Int32Array(n*n);let head=0,tail=0;const k=key(origin.x,origin.z,n);if(water[k])throw Error('origin water');d[k]=0;q[tail++]=k;
 while(head<tail){const k=q[head++],[x,z]=xy(k,n);for(const [a,b] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){if(a<0||b<0||a>=n||b>=n)continue;const v=key(a,b,n);if(!water[v]&&d[v]<0){d[v]=d[k]+1;q[tail++]=v;}}}return d;
}
function chooseCapitals(map,count){
 const {n,water}=map;const starts=map.starts.filter(p=>p.x>=0&&p.z>=0&&p.x<n&&p.z<n&&!water[key(p.x,p.z,n)]).slice(0,count).map(p=>({x:p.x,z:p.z}));
 if(!starts.length)throw Error('no initial settlement');const reachable=landDistances(n,water,starts[0]);
 while(starts.length<count){let best=null,bestScore=-1;for(let z=4;z<n-4;z+=4)for(let x=4;x<n-4;x+=4){const k=key(x,z,n);if(water[k]||reachable[k]<0)continue;const score=Math.min(...starts.map(p=>(p.x-x)**2+(p.z-z)**2));if(score>bestScore){bestScore=score;best={x,z};}}if(!best||bestScore<16)throw Error('not enough distinct settlements');starts.push(best);}
 return starts;
}
function prepare(map,realmCount){
 const {n,water}=map,starts=chooseCapitals(map,realmCount),distances=starts.map(p=>landDistances(n,water,p));
 const nodes=map.nodes.filter(s=>typeMap[s.type]).map((s,i)=>{
   const resource=typeMap[s.type],slots=[];for(const [a,b] of [[s.x-1,s.z],[s.x+1,s.z],[s.x,s.z-1],[s.x,s.z+1]])if(a>=0&&b>=0&&a<n&&b<n&&!water[key(a,b,n)])slots.push(key(a,b,n));
   return {id:i,x:s.x,z:s.z,resource,amount:s.amount,slots};
 });
 const eligible= Array.from({length:realmCount},(_,r)=>Object.fromEntries(resources.map(k=>[k,nodes.filter(s=>s.resource===k&&s.slots.some(id=>distances[r][id]>=0)).map(s=>({id:s.id,d:Math.min(...s.slots.map(id=>distances[r][id]).filter(x=>x>=0))})).sort((a,b)=>a.d-b.d||a.id-b.id)])));
 const cellNodes=new Map();for(const s of nodes){const k=key(s.x,s.z,n);if(!cellNodes.has(k))cellNodes.set(k,[]);cellNodes.get(k).push(s.id);}
 const waypoints=starts.map((p,r)=>{const a=[];for(let z=6;z<n;z+=12)for(let x=6;x<n;x+=12){const d=distances[r][key(x,z,n)];if(d>=0)a.push({x,z,d});}return a.sort((a,b)=>a.d-b.d||a.z-b.z||a.x-b.x);});
 return {n,nodes,starts,distances,eligible,waypoints,cellNodes};
}
function run(prep,{workers=1000,hours=24,stoneRegen=0,woodRegen=900,foodRegen=300,construction=false,search='expand',step=60,stage=4}={}){
 const {n,nodes,starts,distances,eligible,waypoints,cellNodes}=prep,N=starts.length,carry=stage===4?18:10,speed=stage===4?1.8:1.5,eff=stage===4?1.5:1,workFraction=.675;
 const state=nodes.map(s=>({stock:s.amount,due:Infinity,blocked:false,regrown:0,delivered:0,regenCount:0,blockedAt:0})),known=starts.map(()=>new Uint8Array(nodes.length)),observed=starts.map(()=>new Uint8Array(nodes.length)),done=starts.map(()=>Object.fromEntries(resources.map(k=>[k,0]))),progress=starts.map(()=>new Float64Array(nodes.length)),metrics=starts.map(()=>({searches:0,scoutSeconds:0,workerSeconds:0,idleSeconds:0,noKnownSeconds:0,contendedSeconds:0,maxDistance:0,tripDistance:0,trips:0,assignmentCount:0,observations:0})),scouts=starts.map(()=>({i:0,left:0}),),firstEmpty={wood:null,food:null,stone:null},hoursSet=new Set([1,5,24,100,hours].filter(h=>h<=hours)),snapshots=[];
 function reveal(r,x,z){let hit=0;for(let b=Math.max(0,z-14);b<=Math.min(n-1,z+14);b++)for(let a=Math.max(0,x-14);a<=Math.min(n-1,x+14);a++){if((a-x)**2+(b-z)**2>196)continue;for(const id of cellNodes.get(key(a,b,n))||[]){if(!known[r][id]){known[r][id]=1;hit++;}}}metrics[r].observations+=hit;}
 for(let r=0;r<N;r++)reveal(r,starts[r].x,starts[r].z);
 const initial=Object.fromEntries(resources.map(k=>[k,sum(nodes.filter(s=>s.resource===k).map(s=>s.amount))])),occupied=new Int16Array(n*n);
 const demandCounts=[Math.floor(workers*.5),Math.floor(workers*.2),workers-Math.floor(workers*.5)-Math.floor(workers*.2)];
 function snapshot(t){const total={},remaining={},regrown={},blocked={},activeNodes={},exhausted={},regrowths={};for(const k of resources){const ids=nodes.filter(s=>s.resource===k).map(s=>s.id);total[k]=sum(ids.map(id=>state[id].delivered));remaining[k]=sum(ids.map(id=>state[id].stock));regrown[k]=sum(ids.map(id=>state[id].regrown));blocked[k]=ids.filter(id=>state[id].blocked).length;activeNodes[k]=ids.filter(id=>state[id].stock>1e-8).length;exhausted[k]=ids.filter(id=>state[id].stock<=1e-8&&!state[id].blocked).length;regrowths[k]=sum(ids.map(id=>state[id].regenCount));if(Math.abs(total[k]+remaining[k]-initial[k]-regrown[k])>1e-6)throw Error('physical conservation '+k);}
 const ms=metrics.map((m,r)=>({realm:r,delivered:{...done[r]},known:resources.reduce((o,k)=>(o[k]=nodes.filter(s=>s.resource===k&&known[r][s.id]).length,o),{}),workerUtilization:m.workerSeconds/(workers*t),idleWorkerHours:m.idleSeconds/3600,workersSearchingHours:m.scoutSeconds/3600,noKnownWorkerHours:m.noKnownSeconds/3600,contendedWorkerHours:m.contendedSeconds/3600,avgTripDistance:m.trips?m.tripDistance/m.trips:0,maxDistance:m.maxDistance,completedTrips:m.trips,scoutTrips:m.searches}));
 return {hour:t/3600,delivered:total,remaining,regrown,regrowths,blocked,activeNodes,exhausted,realms:ms,conserved:true};}
 for(let t=step;t<=hours*3600;t+=step){
  for(let id=0;id<nodes.length;id++){const s=nodes[id],v=state[id];if(construction&&t>=5*3600&&v.stock<=1e-8&&!v.blocked&&starts.some(p=>Math.abs(p.x-s.x)<=8&&Math.abs(p.z-s.z)<=8)){v.blocked=true;v.blockedAt=t;v.due=Infinity;}
   if(!v.blocked&&v.due<=t){v.stock=s.amount;v.regrown+=s.amount;v.regenCount++;v.due=Infinity;}
  }
  occupied.fill(0);
  for(let turn=0;turn<N;turn++){const r=(turn+Math.floor(t/step))%N,m=metrics[r],sc=scouts[r];let scoutWorkers=0;
   if(search==='expand'&&sc.i<waypoints[r].length){scoutWorkers=Math.min(workers,Math.max(1,Math.floor(workers/1000)));let budget=step*workFraction*scoutWorkers;m.scoutSeconds+=scoutWorkers*step;
    while(budget>0&&sc.i<waypoints[r].length){const point=waypoints[r][sc.i];if(sc.left<=0)sc.left=Math.max(1,2*point.d/speed);const use=Math.min(budget,sc.left);sc.left-=use;budget-=use;if(sc.left<=1e-9){reveal(r,point.x,point.z);sc.i++;m.searches++;}}
   }
   for(let ki=0;ki<resources.length;ki++){const k=resources[ki],want=Math.max(0,demandCounts[ki]-(ki===0?scoutWorkers:0));let left=want,seenAvailable=0,assigned=0;
    for(const c of eligible[r][k]){if(left<=0)break;const id=c.id,s=nodes[id],v=state[id];if(!known[r][id]||v.stock<=1e-8||(search==='local32'&&c.d>32))continue;seenAvailable++;
     const open=[];for(const slot of s.slots)if(!occupied[slot]&&distances[r][slot]>=0)open.push(slot);const num=Math.min(left,open.length);if(!num)continue;
     if(!observed[r][id]){observed[r][id]=1;reveal(r,s.x,s.z);}
     const chosen=open.sort((a,b)=>distances[r][a]-distances[r][b]).slice(0,num),d=sum(chosen.map(x=>distances[r][x]))/num;for(const cell of chosen)occupied[cell]=1;
     const cycle=carry/(rules[k].rate*eff)+2*d/speed,prior=progress[r][id],credit=prior+num*step*workFraction/cycle,lots=Math.floor(credit);progress[r][id]=credit-lots;
     const amount=Math.min(v.stock,lots*carry);if(amount>0){v.stock-=amount;v.delivered+=amount;done[r][k]+=amount;m.trips+=Math.ceil(amount/carry);m.tripDistance+=Math.ceil(amount/carry)*2*d;}
     if(v.stock<=1e-8){v.stock=0;for(let p=0;p<N;p++)progress[p][id]=0;const delay=k==='stone'?stoneRegen:k==='wood'?woodRegen:foodRegen;if(delay>0)v.due=t+delay;if(construction&&t>=5*3600&&starts.some(p=>Math.abs(p.x-s.x)<=8&&Math.abs(p.z-s.z)<=8)){v.blocked=true;v.blockedAt=t;v.due=Infinity;}}
     m.maxDistance=Math.max(m.maxDistance,d);left-=num;assigned+=num;
    }
    m.workerSeconds+=assigned*step;m.assignmentCount+=assigned;m.idleSeconds+=left*step;if(!seenAvailable)m.noKnownSeconds+=left*step;else m.contendedSeconds+=left*step;
   }
  }
  for(const k of resources)if(firstEmpty[k]===null&&!nodes.some(s=>s.resource===k&&state[s.id].stock>1e-8))firstEmpty[k]=t;
  if(hoursSet.has(t/3600))snapshots.push(snapshot(t));
 }
 return {realmCount:N,workers,hours,stoneRegen,woodRegen,foodRegen,construction,search,stage,step,initial,firstEmpty,snapshots};
}
module.exports={prepare,run,chooseCapitals,landDistances,rules};
