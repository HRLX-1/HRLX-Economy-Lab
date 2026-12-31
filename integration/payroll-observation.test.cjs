'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{activePayroll}=require('../lab/worker-payroll.cjs');
const {observeWorkers,accumulateWages}=require('./payroll-observation.cjs');
test('idle, sleeping, resting, enemy and foreign units are not counted as physically working',()=>{
 const units=[{realm:2,type:'villager',job:'wood',working:true},{realm:2,type:'villager',job:'build',working:true},{realm:2,type:'villager',job:'wood',working:false},{realm:2,type:'villager',job:'farm',working:true,sleeping:true},{realm:2,type:'villager',job:'food',working:true,resting:true},{realm:2,type:'villager',working:true},{realm:3,type:'villager',job:'wood',working:true},{realm:2,type:'swordsman',working:true}];
 a.deepEqual(observeWorkers(units,2),{workers:6,assigned:5,physical:2});
});
test('observational comparison reuses E42 formula, no mutation and no fabricated wages',()=>{
 const snapshot={workers:10,assigned:6,physical:2};const initial={assignedWorkerSeconds:0,physicalWorkerSeconds:0,assignedGold:0,physicalGold:0};
 const next=accumulateWages(initial,snapshot,600,1.5);a.equal(next.assignedGold,activePayroll(10,{assigned:6},600,1.5));a.equal(next.physicalGold,.5);a.equal(next.assignedWorkerSeconds,3600);a.equal(next.physicalWorkerSeconds,1200);a.equal(initial.assignedGold,0);
});
test('reject negative time, impossible counts, and double-counting',()=>{for(const s of [{workers:1,assigned:2,physical:0},{workers:2,assigned:1,physical:2}])a.throws(()=>accumulateWages({},s,1,1.5));a.throws(()=>accumulateWages({}, {workers:1,assigned:1,physical:1},-1,1.5));});
