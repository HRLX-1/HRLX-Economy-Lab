const {test}=require('node:test'),a=require('node:assert/strict'),{ResourceLedger}=require('../lab/core.cjs'),{TradeContract}=require('../lab/trade-contract.cjs');
test('trade escrow reserves goods and real payment; carrier work delivers before either side can spend',()=>{
 const l=new ResourceLedger({A:{wood:50},B:{gold:25}}),s=new TradeContract(l,'trade1','A','B','wood',50,25,30,{carry:10,walkSpeed:1.5,handlingSeconds:12});
 a.ok(s.reserve());a.equal(s.reserve(),false);a.equal(l.stock('A','wood'),0);a.equal(l.stock('B','gold'),0);a.equal(l.stock('B','wood'),0);a.equal(l.stock('A','gold'),0);
 a.equal(s.advance(0,10000),0);a.equal(s.advance(1,51),0);a.equal(s.advance(1,1),10);
 a.equal(l.stock('B','wood'),10);a.equal(l.stock('A','gold'),5);
 a.equal(s.advance(1,208),40);a.equal(s.advance(1,1000),0);a.equal(l.stock('A','gold'),25);a.equal(l.stock('B','wood'),50);a.ok(l.check());
});
test('trade refuses unavailable balances atomically, with no external gold creation or forced quantity',()=>{
 const l=new ResourceLedger({a:{food:20},b:{gold:2}});
 const s=new TradeContract(l,'x','a','b','food',20,3,10,{carry:10,walkSpeed:1.5,handlingSeconds:12});
 a.equal(s.reserve(),false);a.equal(l.stock('a','food'),20);a.equal(l.stock('b','gold'),2);a.ok(l.check());
});
