'use strict';
// Prioritize real work that can deliver food now, instead of assigning all labour by farm insertion order.
function cropWork(f,dt,rates,plantAllowed){
 const p=f.p,stock=f.l.stock(f.field,'food'),cycle=2*f.distance/p.walkSpeed+p.handlingSeconds;
 let work=stock?Math.max(0,Math.ceil(stock/p.carry)*cycle-f.haulWork)/rates.transport:0,priority=stock>0?4:0;
 for(const q of f.plots){
  if(q.phase==='harvest'){work+=q.left/rates.harvest;priority=Math.max(3,priority);}
  else if(q.phase==='grow'){if(q.left>0){work+=q.left/rates.tend;priority=Math.max(priority,2);}
   if(q.age+dt*rates.growth>=p.growSeconds){work+=p.harvestWorkerSeconds/rates.harvest;priority=Math.max(priority,3);}
  }else if(q.phase==='prepare'&&plantAllowed&&f.l.stock(f.owner,'food')>=p.seedFood){work+=q.left/rates.prepare;priority=Math.max(priority,1);}
 }
 return {work,priority,wanted:Math.min(f.plots.length,Math.ceil(Math.max(0,work-1e-9)/(dt*p.workFraction)))};
}
function allocateCropWork(farms,workers,dt,rates,plantAllowed=true){
 const out=new Map(farms.map(f=>[f,0])),rows=farms.map((f,i)=>({f,i,...cropWork(f,dt,typeof rates==='function'?rates(f):rates,plantAllowed)})).sort((a,b)=>b.priority-a.priority||b.work-a.work||a.i-b.i);
 let left=workers;for(const x of rows){const n=Math.min(left,x.wanted);out.set(x.f,n);left-=n;if(!left)break;}return out;
}
module.exports={allocateCropWork,cropWork};
