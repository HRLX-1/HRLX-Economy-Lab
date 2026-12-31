'use strict';
const {run}=require('./flow.cjs'),p=require('./access-shock-parameters.json'),mode=process.argv[2]||'E18';
if(!['E17','E18'].includes(mode))throw Error('unknown comparison mode');
const times=p.events.flatMap(e=>[e.startSeconds-30,e.startSeconds,e.startSeconds+e.durationSeconds-30,e.startSeconds+e.durationSeconds,e.startSeconds+e.durationSeconds+1200]);
console.log(JSON.stringify({version:mode==='E17'?'E17-post-stage-opportunity-investment':'E18-access-disruption-scenario',runs:[17,21,34].flatMap(seed=>[true,false].map(mixedStart=>run(seed,100,{mixedStart,policyMode:mode,extraSeconds:times})))},null,2));
