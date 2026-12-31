'use strict';
// Scenario events represent physical route disruptions; independent of any ruler's progress or stock.
function activeAccessEvent(t,p){return p.events.find(e=>t>=e.startSeconds&&t<e.startSeconds+e.durationSeconds)||null;}
function applyAccess(network,event){for(const site of network.sites)network.setAccess(site.id,!(event&&site.id.endsWith(event.remoteSiteSuffix)));}
module.exports={activeAccessEvent,applyAccess};
