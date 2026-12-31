const {test}=require('node:test'),a=require('node:assert/strict'),{rankInvestmentRoutes}=require('../lab/investment-policy.cjs'),{readiness}=require('../lab/readiness.cjs'),rules=require('../lab/readiness-parameters.json');
test('a cashless kingdom with idle bakery capacity sees the true bottleneck and can choose an alternative',()=>{
 const m={foodWorkSlots:6,foodDeliveredPerHour:6480,safeFoodMargin:1008,marketSlots:1,tradeDeliveredPerHour:0,civilHousingSlots:32,serviceVisitsPerHour:0,upgradedAssets:2,materialDeliveredPerHour:7440,depotSlots:1};
 const o=rankInvestmentRoutes(readiness(3,m,rules).routes,'civil',{metrics:m,bakeries:1,bakeryCapacity:583,treasuryGold:0,householdGold:0,serviceWageCost:1,marketCapacity:3000});
 a.ok(['agriculture','industry'].includes(o.ranked[0].z.id));a.ok(o.blockedBuilds.includes('bakery'));a.ok(o.blockedBuilds.includes('market'));
});
test('successful service with genuinely occupied capacity may invest in more production, no artificial building cap',()=>{
 const m={civilHousingSlots:90,serviceVisitsPerHour:59,upgradedAssets:7,safeFoodMargin:200};
 const o=rankInvestmentRoutes(readiness(5,m,rules).routes,'civil',{metrics:m,bakeries:20,bakeryCapacity:59,treasuryGold:100,householdGold:100,serviceWageCost:1,marketCapacity:0});
 a.ok(!o.blockedBuilds.includes('bakery'));
});
