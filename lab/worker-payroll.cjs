'use strict';
// Paid assigned labour, not resource creation; the physical headcount avoids double-counting a worker.
function activePayroll(workers,jobs,seconds,goldPerHour){
 const active=Math.min(workers,Math.max(0,Object.values(jobs).reduce((n,v)=>n+v,0)));
 return active*seconds*goldPerHour/3600;
}
module.exports={activePayroll};
