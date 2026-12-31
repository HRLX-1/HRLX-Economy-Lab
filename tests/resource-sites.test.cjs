const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceSites,scenarioSites}=require('../lab/resource-sites.cjs'),p=require('../lab/resource-sites-parameters.json');
test('natural sites represent work positions, not a reserve limit; each delivered lot needs actual extraction and travel',()=>{
 const n=new ResourceSites([{id:'a',resource:'wood',slots:1,distance:15}]);
 const q={rate:.5,carry:10,speed:1.5,workFraction:1,distanceFactor:1};
 a.equal(n.capacity('wood'),1);a.equal(n.gather('wood',100,39,q).delivered,0);a.equal(n.gather('wood',100,1,q).delivered,10);
 a.equal(n.gather('wood',100,400000,q).delivered,100000); // no global stock cap
 n.add({id:'b',resource:'wood',slots:2,distance:20});a.equal(n.capacity('wood'),3);
});
test('terrain opportunities depend on seed and locale rather than ruler preference; real alternatives vary',()=>{
 const dist={food:15,wood:20,stone:25};
 const a1=scenarioSites(17,0,dist,p),a2=scenarioSites(17,0,dist,p),b=scenarioSites(17,1,dist,p);
 a.deepEqual(a1,a2);a.notDeepEqual(a1,b);for(const k of ['food','wood','stone'])a.ok(a1.sites.some(s=>s.resource===k));
});
test('closer sites are assigned first; forecast and work use the same delivery cycle',()=>{
 const n=new ResourceSites([{id:'far',resource:'stone',slots:1,distance:30},{id:'near',resource:'stone',slots:1,distance:15}]);
 const q={rate:.5,carry:10,speed:1.5,workFraction:1,distanceFactor:1};
 a.equal(n.forecast('stone',1,q),.25);a.equal(n.gather('stone',1,40,q).delivered,10);
 a.equal(n.forecast('stone',2,q),.25+10/60);
});
