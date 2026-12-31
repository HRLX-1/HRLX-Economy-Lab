'use strict';
// Experimental ruler policy E03, not a rule imposed on players or AI engine.
function forecastFood({workers,military,civilians,slots,distance,rate,carry,speed,workFraction,workerConsumption,soldierConsumption,civilConsumption}){
 const staff=Math.max(0,Math.min(workers,slots));
 const delivered=staff*carry*workFraction/(carry/rate+2*distance/speed);
 const demand=workers*workerConsumption+military*soldierConsumption+civilians*civilConsumption;
 return {delivered,demand,margin:delivered-demand};
}
function hiringOpportunity({workers,capacity,forecast,nextForecast,food,hireCost,trainingSeconds}){
 if(workers>=capacity)return false;
 // A ruler may wait to hire if the marginal new job worsens operating balance.
 return food>=hireCost+Math.max(0,forecast.demand*trainingSeconds)&&nextForecast.margin>=0;
}
module.exports={forecastFood,hiringOpportunity};
