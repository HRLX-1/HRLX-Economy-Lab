'use strict';
// Optional scenario recovery policy: a funded productive increment may shrink an existing deficit.
function marginalRecoveryOpportunity({workers,capacity,forecast,nextForecast,food,hireCost,trainingSeconds}){
 return workers<capacity&&forecast.margin<0&&nextForecast.margin>forecast.margin&&food>=hireCost+Math.max(0,forecast.demand*trainingSeconds);
}
module.exports={marginalRecoveryOpportunity};
