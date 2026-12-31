'use strict';
// E06 independent liability ledger. Currency never created by recognizing debt.
class Obligations{
 constructor(ledger,debtor){this.ledger=ledger;this.debtor=debtor;this.claims=[];this.head=0;this.due=0;this.dueCorrection=0;this.paid=0;this.paidCorrection=0;this.lastTime=0;}
 addCounter(k,n){const c=k+'Correction',y=n-this[c],t=this[k]+y;this[c]=(t-this[k])-y;this[k]=t;}
 accrue(creditor,amount,time){
  if(!creditor||creditor===this.debtor||!Number.isFinite(amount)||amount<0||!Number.isFinite(time)||time<this.lastTime)throw Error('invalid claim');
  this.lastTime=time;if(!amount)return;
  // Preserve ordering between creditors; adjacent rights of same recipient may be merged.
  const last=this.claims.at(-1);if(last&&this.claims.length>this.head&&last.creditor===creditor)last.amount+=amount;
  else this.claims.push({creditor,amount,firstTime:time});
  this.addCounter('due',amount);
 }
 owed(){return Math.max(0,this.due-this.paid);}
 settle(budget=Infinity){
  if(typeof budget!=='number'||Number.isNaN(budget)||budget<0)throw Error('invalid budget');
  let available=Math.min(budget,Math.max(0,this.ledger.stock(this.debtor,'gold'))),paid=0;
  while(available>0&&this.head<this.claims.length){
   const c=this.claims[this.head],n=Math.min(c.amount,available);if(n<=0){this.head++;continue;}
   this.ledger.transfer(this.debtor,c.creditor,'gold',n,'settle wage liability');c.amount-=n;available-=n;paid+=n;this.addCounter('paid',n);
   if(c.amount===0)this.head++;
  }
  if(this.head===this.claims.length){this.claims=[];this.head=0;}
  else if(this.head>256&&this.head*2>this.claims.length){this.claims=this.claims.slice(this.head);this.head=0;}
  return paid;
 }
}
module.exports={Obligations};
