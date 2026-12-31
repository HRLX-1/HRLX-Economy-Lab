'use strict';
const {activePayroll}=require('../lab/worker-payroll.cjs');
function observeWorkers(units,realm){
 let workers=0,assigned=0,physical=0;
 for(const u of units){if(u.type!=='villager'||u.enemy||(u.realm||0)!==realm)continue;workers++;
 if(!u.job||u.job==='idle')continue;assigned++;if(u.working&&!u.sleeping&&!u.resting)physical++;}
 return {workers,assigned,physical};
}
function accumulateWages(previous,snapshot,seconds,rate){
 const {workers,assigned,physical}=snapshot;
 if(![workers,assigned,physical].every(x=>Number.isInteger(x)&&x>=0)||physical>assigned||assigned>workers||!Number.isFinite(seconds)||seconds<0||!Number.isFinite(rate)||rate<0)throw Error('invalid workforce observation');
 return {assignedWorkerSeconds:(previous.assignedWorkerSeconds||0)+assigned*seconds,physicalWorkerSeconds:(previous.physicalWorkerSeconds||0)+physical*seconds,assignedGold:(previous.assignedGold||0)+activePayroll(workers,{assigned},seconds,rate),physicalGold:(previous.physicalGold||0)+activePayroll(workers,{physical},seconds,rate)};
}
module.exports={observeWorkers,accumulateWages};
