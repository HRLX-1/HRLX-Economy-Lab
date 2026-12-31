'use strict';
// Independent local farm cluster geometry. World placement is abstracted, not B83 coordinate import.
function farmPosition(index){return{x:(index%6)*5,z:Math.floor(index/6)*5};}
function distanceToMill(f,m,p){return Math.hypot(Math.max(0,Math.abs(f.x-m.x)-p.size/2),Math.max(0,Math.abs(f.z-m.z)-p.size/2));}
function millNear(f,mills,p){return mills.some(m=>distanceToMill(f,m,p)<p.radius);}
function millRates(rates,position,mills,p,channel='yield'){if(!position||!millNear(position,mills,p))return rates;return {...rates,[channel]:rates[channel]*p.multiplier};}
function overlap(a,sizeA,b,sizeB){return Math.abs(a.x-b.x)<(sizeA+sizeB)/2&&Math.abs(a.z-b.z)<(sizeA+sizeB)/2;}
function chooseMillSite(farms,mills,p){
 if(!farms.length)return null;
 const uncovered=farms.filter(f=>!millNear(f,mills,p)&&f.weight>0);if(!uncovered.length)return null;
 const places=new Map();for(const f of uncovered)for(let dx=-7;dx<=7;dx++)for(let dz=-7;dz<=7;dz++){const x=f.x+dx,z=f.z+dz,k=x+','+z;if(places.has(k))continue;places.set(k,{x,z});}
 let best=null;for(const site of places.values()){
  if(farms.some(f=>overlap(f,p.farmSize,site,p.size))||mills.some(m=>overlap(m,p.size,site,p.size)))continue;
  const covered=uncovered.filter(f=>distanceToMill(f,site,p)<p.radius),weight=covered.reduce((n,f)=>n+f.weight,0),dist=covered.reduce((n,f)=>n+distanceToMill(f,site,p),0);
  if(weight>0&&(!best||weight>best.coveredWeight+1e-9||Math.abs(weight-best.coveredWeight)<1e-9&&dist<best.distance))best={...site,coveredWeight:weight,distance:dist};
 }return best;
}
module.exports={farmPosition,millNear,millRates,chooseMillSite};
