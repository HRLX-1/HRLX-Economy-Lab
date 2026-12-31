'use strict';
// Ruler planning, not a limit on population or army. Existing jobs/stock are never removed.
function foodStaffNeeded({slots,needPerSecond,delivery}){
 if(!Number.isInteger(slots)||slots<0||!Number.isFinite(needPerSecond)||needPerSecond<0)throw Error('invalid food staff plan');
 if(needPerSecond<=0||slots===0)return 0;
 if(delivery(slots)+1e-9<needPerSecond)return slots;
 let lo=0,hi=slots;while(lo<hi){const mid=Math.floor((lo+hi)/2);if(delivery(mid)+1e-9>=needPerSecond)hi=mid;else lo=mid+1;}return lo;
}
function jobPlan({food,raw,previous,merchantNeed=0,projectWorkers=0,traineeWorkers=0}){
 const excluded=new Set(['food','wood','stone','merchants','construction','instructors']);
 const services=Object.entries(previous||{}).filter(([k])=>!excluded.has(k)).reduce((n,[,v])=>n+v,0),material=(raw.wood||0)+(raw.stone||0),other=services+merchantNeed+projectWorkers+traineeWorkers;
 return {food,material,other,total:food+material+other};
}
function provisionRecruitment({stock,hireFood,delivered,demand,extraDemand,horizon}){
 const gap=Math.max(0,demand+extraDemand-delivered),required=hireFood+gap*horizon;
 return {allowed:stock+1e-8>=required,gap,required}; // no forced positive margin; actual reserves can fund a risk
}
module.exports={foodStaffNeeded,jobPlan,provisionRecruitment};
