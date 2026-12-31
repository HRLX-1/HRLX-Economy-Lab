const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{ConstructionSite}=require('../lab/construction-site.cjs'),p=require('../lab/construction-parameters.json');
test('construction reserves real inputs once; nothing is built by waiting or working on undelivered materials',()=>{
 const l=new ResourceLedger({realm:{wood:40,stone:20}}),s=new ConstructionSite(l,'realm','site1',{wood:40,stone:20},100,p,15);
 a.equal(s.reserve(),true);a.equal(s.reserve(),false);a.equal(l.stock('realm','wood'),0);a.ok(l.check());
 a.equal(s.assemble(5,100),false);a.equal(s.workDone,0);a.equal(s.prepare(0,100),0);a.equal(s.haul(0,100),0);
 a.ok(s.prepare(10,100)>=60);a.equal(s.assemble(5,100),false);
 a.equal(s.haul(10,100),60);a.equal(s.assemble(1,99),false);a.equal(s.assemble(1,1),true);
 a.equal(l.out.wood,40);a.equal(l.out.stone,20);a.equal(s.assemble(1,100),false);a.ok(l.check());
});
test('insufficient resource reservation is atomic, and partial delivery allows only material-backed work',()=>{
 const l=new ResourceLedger({realm:{wood:100,stone:4}}),bad=new ConstructionSite(l,'realm','bad',{wood:50,stone:10},100,p,10);
 a.equal(bad.reserve(),false);a.equal(l.stock('realm','wood'),100);
 const s=new ConstructionSite(l,'realm','partial',{wood:40},100,p,15);a.ok(s.reserve());
 s.prepare(10,100);s.haul(1,32);a.equal(s.delivered().wood,10);s.assemble(2,100);a.equal(s.workDone,25);a.equal(s.completed,false);a.ok(l.check());
});
