'use strict';
// Independent shoreline geometry: a land footprint, one usable fishing workplace
// for each distinct tile touching water. The survey lists known accessible opportunities, not a global resource cap.
function pierSlots(x,z,size,water){
 let n=0;for(let j=z;j<z+size;j++)for(let i=x;i<x+size;i++){
  if(water(i,j))return 0;
  if(water(i-1,j)||water(i+1,j)||water(i,j-1)||water(i,j+1))n++;
 }return n;
}
function mix(n){n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;}
function scenarioShore(seed,locale,baseDistance,survey={maxInitialKnownPatches:3,distanceIncrement:12}){
 const h=mix(seed*53+locale*149),count=h%(survey.maxInitialKnownPatches+1),out=[];
 // Distinct local coastal patches; geometry is explicitly synthetic, not copied from the actual world or hidden knowledge.
 const edge=[[-1,0],[-1,1],[0,-1],[1,-1],[2,0],[2,1],[0,2],[1,2]];
 for(let i=0;i<count;i++){
  const bits=mix(h+i*157+17),water=new Set(edge.filter((_,j)=>(bits>>>j)&1).map(p=>p.join(',')));
  const slots=pierSlots(0,0,2,(a,b)=>water.has(a+','+b));if(slots)out.push({id:'shore:'+i,slots,distance:baseDistance+survey.distanceIncrement*(i+1),known:true});
 }return out;
}
function selectPier(sites,built,q){
 const rate=s=>s.slots*q.carry*q.workFraction/(q.carry/q.rate+2*s.distance*q.distanceFactor/q.speed);
 return sites.filter(s=>s.slots>0&&!built.includes(s.id)).sort((a,b)=>rate(b)-rate(a)||a.id.localeCompare(b.id))[0]||null;
}
module.exports={pierSlots,scenarioShore,selectPier};
