'use strict';
// Voluntary choice among actual available training facilities, actual resources and current cohort.
function chooseMilitaryVariant({variants,slots,queue,counts,afford}){
 const candidates=Object.entries(variants).filter(([name,d])=>d.kind==='military'&&(slots[d.facility]||0)>queue.filter(x=>x.kind==='military'&&variants[x.variant]?.facility===d.facility).length&&afford(d.cost));
 return candidates.sort(([a,aa],[b,bb])=>((counts[a]||0)+queue.filter(x=>x.variant===a).length)-((counts[b]||0)+queue.filter(x=>x.variant===b).length)||a.localeCompare(b))[0]?.[0]||null;
}
module.exports={chooseMilitaryVariant};
