'use strict';
// Each proposed level has independent alternative operational capability routes.
// No elapsed time, success counter, opponent assets, possession of mine or conquest requirement.
function readiness(level,metrics,rules){
 if(!Number.isInteger(level)||level<1||!rules.levels[level])throw Error('unknown target level');
 const def=rules.levels[level];
 const routes=def.routes.map(route=>{
   const checks=Object.entries(route.requirements).map(([metric,need])=>{
     const have=metrics[metric];return {metric,need,have:Number.isFinite(have)?have:null,ok:Number.isFinite(have)&&have>=need};
   });
   return {id:route.id,eligible:checks.every(c=>c.ok),checks};
 });
 return {level,eligible:routes.some(r=>r.eligible),routes};
}
module.exports={readiness};
