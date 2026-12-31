'use strict';
// Neutral-by-default rate layer. Research acquisition/center is not implemented or activated.
// Groups and leaves can stack explicitly; no hidden currency/stock bonus, no arbitrary upper cap.
const CHANNELS=new Set(['extraction','extraction.food','extraction.fishing','extraction.wood','extraction.stone','extraction.gold','extraction.iron','transport','transport.gather','transport.mine','transport.trade','transport.cart','transport.construction','transport.crop','transport.service','construction','construction.prepare','construction.assemble','training','training.worker','training.military','training.trader','farm','farm.prepare','farm.tend','farm.harvest','farm.growth','farm.yield','production','production.service','production.workshop','maintenance','maintenance.repair']);
class ResearchRates{
 constructor(effects=[]){this.setEffects(effects);}
 setEffects(effects){if(!Array.isArray(effects))throw Error('effects must be a list');const map=new Map(),seen=new Set();const rows=[];
  for(const e of effects){if(!e?.id||!CHANNELS.has(e.channel)||!Number.isFinite(e.factor)||e.factor<=0)throw Error('invalid research effect');const key=e.id+'|'+e.channel;if(seen.has(key))throw Error('duplicate research effect');seen.add(key);rows.push({id:e.id,channel:e.channel,factor:e.factor});}
  rows.sort((a,b)=>a.id.localeCompare(b.id)||a.channel.localeCompare(b.channel));for(const row of rows){const n=(map.get(row.channel)||1)*row.factor;if(!Number.isFinite(n)||n<=0)throw Error('research factor outside finite positive range');map.set(row.channel,n);}
  this.effects=rows;this.map=map;
 }
 factor(channel){if(!CHANNELS.has(channel))throw Error('unknown research channel');const parent=channel.split('.')[0],own=this.map.get(channel)||1,n=parent===channel||channel==='farm.yield'?own:own*(this.map.get(parent)||1);if(!Number.isFinite(n)||n<=0)throw Error('research factor outside finite positive range');return n;}
 crop(){return{prepare:this.factor('farm.prepare'),tend:this.factor('farm.tend'),harvest:this.factor('farm.harvest'),growth:this.factor('farm.growth'),yield:this.factor('farm.yield'),transport:this.factor('transport.crop')};}
}
module.exports={ResearchRates,CHANNELS};
