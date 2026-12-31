// Component-only scenarios, not AI policies or the game world.
const {Economy}=require('./core.cjs'),p=require('./parameters.json');
const hours=[1,5,24,100];
const scenarios=[
 ['near-partial','medium',1,1,15,'gold'],['near-full','medium',3,1,15,'gold'],
 ['far-full','medium',3,1,90,'gold'],['far-two-carriers','medium',3,2,90,'gold'],
 ['large-balanced','large',5,4,90,'iron'],['small-far','small',2,2,90,'iron']
];
function run([name,size,workers,carriers,distance,r]){
 const e=new Economy(p,{A:{}}),m=e.addMine('site',r,size,distance),captures=[],out=[];
 // Fixed work assignments are intentionally controlled experiments, not prescribed AI behavior.
 const dt=3,marks=new Set(hours.map(h=>h*3600));
 let extracted=0,carrierWait=0;const next=Array(carriers).fill(0);
 for(let time=dt;time<=hours.at(-1)*3600;time+=dt){
   if(!m.owner){m.claim(['A'],dt);if(m.owner)captures.push(time);}
   else{
     extracted+=e.extract('site','A',workers,dt);
     e.deliver(time);
     for(let c=0;c<carriers;c++){
       if(next[c]>time)continue;
       const stock=e.ledger.stock('mine:site',r);
       if(stock+1e-8>=p.mine.carry&&stock>=p.mine.carry){
         const q=e.dispatch('site','A',p.mine.carry,time,'carrier'+c);
         next[c]=time+2*distance/p.mine.walkSpeed;
       }else carrierWait+=dt;
     }
   }
   if(marks.has(time)){
     const storage=e.ledger.stock('mine:site',r),delivered=e.ledger.stock('A',r);
     const inTransit=e.shipments.filter(q=>!q.delivered).reduce((s,q)=>s+q.amount,0);
     if(Math.abs(extracted-delivered-storage-inTransit)>1e-6||!e.ledger.check())throw Error('mass balance mismatch');
     out.push({hours:time/3600,extracted,delivered,storage,inTransit,carrierIdleSeconds:carrierWait,totalLabor:workers+carriers});
   }
 }
 return {name,size,workers,carriers,distance,resource:r,captureAt:captures[0],results:out};
}
if(require.main===module)console.log(JSON.stringify({type:'component-only experimental',parameters:p.version,stepSeconds:3,scenarios:scenarios.map(run)},null,2));
module.exports={run};
