const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{MaintenanceBook}=require('../lab/maintenance.cjs'),p=require('../lab/maintenance-parameters.json');
test('maintenance derives from embodied materials and actual use; repair consumes both real labour and materials',()=>{
 const l=new ResourceLedger({r:{wood:50,stone:10}}),m=new MaintenanceBook(l,'r',p,15);
 m.register('farm',{wood:100,stone:20});m.advance(3600,{farm:1});
 a.ok(m.outstanding().wood>m.outstanding().stone);const due=m.outstanding().wood;
 a.equal(m.repair(0,3600).wood,0);a.equal(l.stock('r','wood'),50);
 const paid=m.repair(1,3600);a.ok(Math.abs(paid.wood-due)<1e-9);a.ok(m.outstanding().wood<1e-9);a.ok(l.check());
});
test('idle facilities incur only exposure, active ones more; unpaid obligations persist without destroying assets',()=>{
 const l=new ResourceLedger({r:{wood:0}}),m=new MaintenanceBook(l,'r',p,10),n=new MaintenanceBook(l,'r',p,10);
 m.register('house',{wood:100});n.register('house',{wood:100});m.advance(3600,{house:0});n.advance(3600,{house:1});
 a.ok(n.outstanding().wood>m.outstanding().wood);a.equal(n.repair(10,3600).wood,0);assertOutstanding(n);
 l.add('r','wood',10,'actual delivery');n.repair(1,3600);a.ok(n.outstanding().wood<1e-9);a.ok(l.check());
 function assertOutstanding(x){a.ok(x.outstanding().wood>0);}
});
