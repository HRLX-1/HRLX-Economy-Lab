'use strict';
// Optional ruler forecast from its own physically accessible stock history, not a recruitment rule.
function observeProvision(history,sample,window){
 if(history.length&&sample.time<=history.at(-1).time)throw Error('non-monotonic observation');
 history.push({time:sample.time,stock:sample.stock});
 while(history.length>1&&history[1].time<=sample.time-window)history.shift();
}
function assessProvision({history,stock,hireFood,horizon,extraDemandPerSecond,pendingExtraPerSecond}){
 const oldest=history[0],last=history.at(-1);
 if(!oldest||!last||last.time-oldest.time<horizon)return {known:false,allowed:true};
 const netPerSecond=(last.stock-oldest.stock)/(last.time-oldest.time);
 const projectedStock=stock-hireFood+(netPerSecond-extraDemandPerSecond-pendingExtraPerSecond)*horizon;
 return {known:true,allowed:projectedStock>=0,netPerSecond,projectedStock};
}
module.exports={observeProvision,assessProvision};
