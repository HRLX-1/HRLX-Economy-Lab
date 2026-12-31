const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceSites}=require('../lab/resource-sites.cjs'),{activeAccessEvent,applyAccess}=require('../lab/access-shock.cjs'),p=require('../lab/access-shock-parameters.json');
test('temporary road closure blocks only distant natural work positions and restores access without deleting materials or progress',()=>{
 const s=new ResourceSites([{id:'food:0',resource:'food',slots:1,distance:10},{id:'food:1',resource:'food',slots:2,distance:20}]);
 const q={rate:.5,carry:10,speed:1.5,workFraction:1,distanceFactor:1};
 s.gather('food',3,10,q);const before=s.progress.get('food:1');
 a.equal(s.capacity('food'),3);const e=p.events[0];applyAccess(s,activeAccessEvent(e.startSeconds,p));a.equal(s.capacity('food'),1);
 s.gather('food',3,100,q);a.equal(s.progress.get('food:1'),before);
 applyAccess(s,activeAccessEvent(e.startSeconds+e.durationSeconds,p));a.equal(s.capacity('food'),3);a.equal(s.progress.get('food:1'),before);
});
test('events are predetermined physical circumstances, not triggered by kingdom wealth or stage',()=>{
 a.equal(activeAccessEvent(p.events[0].startSeconds-30,p),null);
 const a1=activeAccessEvent(p.events[0].startSeconds,p);a.equal(a1.id,p.events[0].id);
 a.equal(activeAccessEvent(p.events[0].startSeconds+p.events[0].durationSeconds,p),null);
});
