const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{Obligations}=require('../lab/obligations.cjs');
test('unpaid wage is a real liability; later funds settle oldest creditor first without minting',()=>{
 const l=new ResourceLedger({realm:{gold:3},soldiers:{gold:0},civilians:{gold:0}}),o=new Obligations(l,'realm');
 o.accrue('soldiers',5,30);o.accrue('civilians',4,60);a.equal(o.owed(),9);
 a.equal(o.settle(),3);a.equal(o.owed(),6);a.equal(l.stock('soldiers','gold'),3);a.equal(l.stock('civilians','gold'),0);a.ok(l.check());
 l.add('realm','gold',7,'delivered mining');a.equal(o.settle(),6);a.equal(l.stock('soldiers','gold'),5);a.equal(l.stock('civilians','gold'),4);a.equal(o.owed(),0);a.equal(o.settle(),0);a.ok(l.check());
});
test('choosing partial wage payments does not erase claims or force an artificial cash reserve',()=>{
 const l=new ResourceLedger({realm:{gold:100}}),o=new Obligations(l,'realm');o.accrue('households',20,10);
 a.equal(o.settle(4),4);a.equal(o.owed(),16);a.equal(l.stock('realm','gold'),96);
 o.accrue('households',3,20);a.equal(o.owed(),19);a.equal(o.settle(),19);a.equal(o.owed(),0);a.equal(l.stock('households','gold'),23);a.ok(l.check());
});
test('no out of order or invalid claims; no repeated settlement after empty queue',()=>{
 const l=new ResourceLedger({realm:{gold:10}}),o=new Obligations(l,'realm');
 a.throws(()=>o.accrue('realm',1,1));a.throws(()=>o.accrue('x',-1,1));o.accrue('x',1,2);a.throws(()=>o.accrue('x',1,1));o.settle();a.equal(o.settle(),0);a.ok(l.check());
});
