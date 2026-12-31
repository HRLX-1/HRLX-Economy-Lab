const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{ConstructionSite}=require('../lab/construction-site.cjs'),{MaterialYard}=require('../lab/material-yard.cjs'),p=require('../lab/construction-parameters.json');
test('prepared building materials require real work and can substitute for raw inputs only once',()=>{
 const l=new ResourceLedger({r:{wood:100,stone:20}}),y=new MaterialYard(l,'r','yard1',p,.7);
 a.equal(y.prepare(0,1000,1,{wood:60}).wood,0);
 const z=y.prepare(1,100,1,{wood:60});a.equal(z.wood,60);a.equal(l.stock('r','wood'),40);a.equal(l.stock(y.account,'wood'),60);a.ok(l.check());
 const site=new ConstructionSite(l,'r','site1',{wood:80,stone:10},100,p,10);a.ok(site.reserve(y.account));a.equal(l.stock(y.account,'wood'),0);a.equal(l.stock(site.readyId,'wood'),60);a.equal(l.stock(site.rawId,'wood'),20);a.equal(l.stock('r','wood'),20);a.ok(l.check());
 a.equal(site.reserve(y.account),false);
 y.prepareSite(site,1,100,1);site.haul(10,100);a.ok(site.assemble(10,100));y.fulfill(site);
 a.equal(y.fulfilled.wood,80);a.equal(y.fulfill(site),false);a.equal(l.out.wood,80);a.ok(l.check());
});
test('combined reservation is atomic if required raw and prepared totals are insufficient; a workshop cannot credit a project not completed',()=>{
 const l=new ResourceLedger({r:{wood:10,stone:0}}),y=new MaterialYard(l,'r','yard2',p,.7);y.prepare(1,100,1,{wood:10});
 const site=new ConstructionSite(l,'r','site2',{wood:10,stone:1},10,p,5);a.equal(site.reserve(y.account),false);a.equal(l.stock(y.account,'wood'),10);a.equal(y.fulfill(site),false);a.ok(l.check());
});
