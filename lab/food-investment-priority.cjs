'use strict';
// Scenario priority, never a game construction eligibility rule.
function prioritizeEmergencyFoodExpansion({urgent,kind,farms,foodSlots,workers,queued}){
 if(!urgent)return false;
 return kind!=='farm'||farms===0||foodSlots<workers+queued;
}
module.exports={prioritizeEmergencyFoodExpansion};
