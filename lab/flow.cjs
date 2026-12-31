'use strict';
// E02: headless synthetic economic flow experiment — not B83 implementation, not the AI engine.
const {Economy,Mine,ResourceLedger,buildingCapacity,quoteTrade}=require('./core.cjs');
const p=require('./flow-parameters.json'),mparams=require('./parameters.json');
const {forecastFood,hiringOpportunity}=require('./workforce-policy.cjs');
const {foodStaffNeeded,jobPlan,provisionRecruitment}=require('./labour-demand.cjs');
const {foodPlan}=require('./food-dispatch.cjs');
const {observeProvision,assessProvision}=require('./observed-provision.cjs');
const {activePayroll}=require('./worker-payroll.cjs'),workerPayrollRules=require('./worker-payroll-parameters.json');
const {prioritizeEmergencyFoodExpansion}=require('./food-investment-priority.cjs');
const {marginalRecoveryOpportunity}=require('./marginal-recovery.cjs');
const serviceTierRules=require('./service-infrastructure-parameters.json');
const unitRules=require('./unit-profession-parameters.json'),{chooseMilitaryVariant}=require('./profession-policy.cjs');
const {createE04,config:e04config}=require('./e04-controller.cjs');
const {Population}=require('./population.cjs'),populationRules=require('./population-parameters.json');
const {Obligations}=require('./obligations.cjs');
const {FoodService}=require('./food-service.cjs'),foodRules=require('./food-service-parameters.json');
const {rankInvestmentRoutes}=require('./investment-policy.cjs');
const {ConstructionSite}=require('./construction-site.cjs'),constructionRules=require('./construction-parameters.json');
const {TradeContract}=require('./trade-contract.cjs'),tradeRules=require('./trade-parameters.json');
const {ResourceSites,scenarioSites}=require('./resource-sites.cjs'),siteRules=require('./resource-sites-parameters.json');
const {FiniteResourceSites,worldSitePlan}=require('./finite-resource-sites.cjs'),finiteRules=require('./finite-resource-parameters.json');
const {materialPlan,fundedPublishedQuantity,marketMaterialTarget}=require('./material-dispatch.cjs');
const {completedServiceEvidence,industrialProvenCapacity}=require('./industrial-proof.cjs');
const {farmPosition,millNear,millRates,chooseMillSite}=require('./mill-service.cjs'),millRules=require('./mill-parameters.json');
const {FarmCycle}=require('./farm-cycle.cjs'),cropRules=require('./farm-cycle-parameters.json');
const {firstCropDelivery,foodCoverage}=require('./food-coverage.cjs');
const {MaintenanceBook}=require('./maintenance.cjs'),maintenanceRules=require('./maintenance-parameters.json');
const {postStageOpportunities}=require('./post-stage-investment.cjs');
const {activeAccessEvent,applyAccess}=require('./access-shock.cjs'),shockRules=require('./access-shock-parameters.json');
const {pack,unpack,digest,own,hydrate}=require('./snapshot.cjs');
const {DepotRelay,carrierPlan}=require('./depot-relay.cjs'),depotRules=require('./depot-relay-parameters.json');
const {ResearchRates}=require('./research-rates.cjs');
const {MaterialYard}=require('./material-yard.cjs');
const {scenarioShore,selectPier}=require('./fishing-pier.cjs'),fishRules=require('./fishing-parameters.json');
const {allocateCropWork}=require('./crop-allocation.cjs');
const {CivicCounter,accrueDemand}=require('./civic-counter.cjs'),civicRules=require('./civic-service-parameters.json');
const R=['food','wood','stone','gold','iron'];
const TYPES=['agricultural','commercial','military','industrial','balanced'];
const pref={agricultural:[1.5,1,.8,1.0,.7],commercial:[1,.9,.8,1.4,1.4],military:[1.1,1,1.1,.8,1.5],industrial:[.9,1.2,1.5,.9,1.3],balanced:[1,1,1,1,1]};
const clone=x=>JSON.parse(JSON.stringify(x));
const zero=()=>Object.fromEntries(R.map(k=>[k,0]));
function can(l,id,cost){return Object.entries(cost).every(([r,n])=>l.stock(id,r)>=n);}
function spend(l,id,cost,reason){if(!can(l,id,cost))return false;for(const [r,n] of Object.entries(cost))l.remove(id,r,n,reason);return true;}
function transferLot(l,offer,request,price,lot){
 if(offer.realm===request.realm||offer.r!==request.r||offer.r==='gold'||!Number.isFinite(price)||price<=0||lot<=0)return 0;
 if(offer.amount<lot||request.amount<lot||l.stock(offer.realm,offer.r)<lot||l.stock(request.realm,'gold')<price)return 0;
 // Settlement sees only the announced quantities and validates each actual balance.
 l.transfer(offer.realm,request.realm,offer.r,lot,'market goods');l.transfer(request.realm,offer.realm,'gold',price,'market payment');return lot;
}
function mapFor(seed,i){let z=Math.abs(Math.imul(seed+31,i+179));return {food:6+z%19,wood:5+(z>>>3)%22,stone:10+(z>>>5)%40,gold:25+(z>>>8)%68,iron:30+(z>>>10)%79};}
function buildCost(type,n){const b=type==='fish'?fishRules.dock:type==='mill'?millRules:type==='tradehouse'?unitRules.tradehouse:type==='guardhouse'?unitRules.guardhouse:civicRules.types[type]||p.buildings[type];const factor=['house','farm','market','bakery','shop','inn','tradehouse'].includes(type)?2**Math.min(n,3):1;return Object.fromEntries(Object.entries(b.cost).map(([k,v])=>[k,v*factor]));}
function makeRealm(id,profile,seed,i,established){
 return {id,profile,dist:mapFor(seed,i),stage:established?2:0,workers:established?12:p.initialWorkers,military:established?4:p.initialMilitary,civilians:established?8:0,
 buildings:{camp:established?1:0,house:established?2:0,farm:established?1:0,market:established?1:0,bakery:0,depot:0,barracks:established?1:0},
 project:null,levels:{farm:1},progress:zero(),produced:zero(),consumed:zero(),unmet:zero(),trade:{bought:zero(),sold:zero(),paid:0,earned:0},serviceVisits:0,serviceGold:0,employmentWages:0,maintenanceDue:0,maintenancePaid:0,stages:[{stage:established?2:0,t:0}],foodShortSeconds:0,recruits:0,created:0,workerJobs:{},mined:zero(),mineDelivered:zero()};
}
function run(seed,maxHours=100,{mixedStart=true,policyMode='E02',traceFood=false,traceTrade=false,extraSeconds=[],saveAt=null,resumeState=null,researchEffects=null}={}){
 const dt=p.timeStep,realms=TYPES.map((profile,i)=>makeRealm('R'+i,profile,seed,i,mixedStart&&i<2)),start={};
 for(const r of realms){start[r.id]=r.stage?{food:450,wood:480,stone:200,gold:150,iron:60}:clone(p.initial);start['household:'+r.id]={gold:0};}
 // A finite public exchange holds real assets; no currency or goods appear on an executed trade.
 start.exchange={food:100,wood:100,stone:100,gold:600,iron:0};
 const e=new Economy(mparams,Object.fromEntries(Object.entries(start).filter(([k])=>!k.startsWith('household:')&&k!=='exchange')));
 // Both treasury and household/market accounts in one journal.
 for(const [id,v] of Object.entries(start))if(id.startsWith('household:')||id==='exchange'){for(const [k,n] of Object.entries(v))if(n){e.ledger.account(id)[k]=n;e.ledger.open[k]=(e.ledger.open[k]||0)+n;}}
 const l=e.ledger,checkpoints=[],mstat={};let simTime=0;const foodEvents=[],tradeEvents=[];
 const fortyfour=policyMode==='E44',fortythree=policyMode==='E43'||fortyfour,fortytwo=policyMode==='E42'||fortythree,fortyone=policyMode==='E41'||fortytwo,forty=policyMode==='E40'||fortyone,thirtynine=policyMode==='E39'||forty,thirtyeight=policyMode==='E38'||policyMode==='E38a'||thirtynine,thirtyseven=policyMode==='E37',thirtysix=policyMode==='E36',thirtyfive=policyMode==='E35',thirtyfour=policyMode==='E34'||policyMode==='E34a'||thirtysix,thirtythree=policyMode==='E33'||thirtyfour||thirtyfive||thirtyseven||thirtyeight,thirtytwo=policyMode==='E32'||policyMode==='E32a'||thirtythree,thirty=policyMode==='E30'||thirtytwo,twentynine=policyMode==='E29',twentyeight=policyMode==='E28'||twentynine||thirty,twentyseven=policyMode==='E27',twentysix=policyMode==='E26'||twentyseven||twentyeight,twentyfive=policyMode==='E25'||twentysix,twentyfour=policyMode==='E24'||twentyfive,twentythree=policyMode==='E23'||twentyfour,twentytwo=policyMode==='E22'||twentythree,twentyone=policyMode==='E21'||twentytwo,twenty=policyMode==='E20'||twentyone,nineteen=policyMode==='E19'||twenty,eighteen=policyMode==='E18'||nineteen,seventeen=policyMode==='E17'||eighteen,sixteen=policyMode==='E16'||seventeen,fifteen=policyMode==='E15'||sixteen,fourteen=['E14','E14a','E15','E16','E17','E18','E19','E20','E21','E22','E23','E24','E25','E26','E27','E28','E29','E30','E32a','E32','E33','E34a','E34','E35','E36','E37','E38a','E38','E39','E40','E41','E42','E43','E44'].includes(policyMode),thirteen=policyMode==='E13'||fourteen,twelve=policyMode==='E12'||thirteen,eleven=policyMode==='E11'||twelve;
 if(forty)for(const r of realms){r.traders=0;r.traderSlotsAssigned=0;r.traderWorkSeconds=0;r.traderDelivered=0;r.militaryTypes={swordsman:r.military,archer:0,guard:0};r.buildings.tradehouse=0;r.buildings.guardhouse=0;if(fortyone){r.provisionHistory=[];r.observedProvisionSamples=0;r.observedProvisionDeferred=0;r.observedProvision=null;}}
 const activePopulationRules=forty?{...populationRules,training:{...populationRules.training,trader:unitRules.trainingVariants.trader},trainingVariants:unitRules.trainingVariants}:populationRules;
 const four=['E04','E05','E06','E06a','E07','E08','E09','E10','E11','E12','E13','E14','E14a','E15','E16','E17','E18','E19','E20','E21','E22','E23','E24','E25','E26','E27','E28','E29','E30','E32a','E32','E33','E34a','E34','E35','E36','E37','E38a','E38','E39','E40','E41','E42','E43','E44'].includes(policyMode)?createE04(realms,eleven?{readinessRules:twentysix?require('./readiness-parameters-e26.json'):twentytwo?require('./readiness-parameters-e22.json'):require('./readiness-parameters-e11.json'),...(thirtynine?{additionalDefinitions:forty?{...serviceTierRules.definitions,...unitRules.definitions}:serviceTierRules.definitions}:{}),...(twentysix?{industrialMetric:(r,rate)=>thirtysix?provenIndustry(r):require('./industrial-readiness.cjs')[twentyseven?'industrialActiveRate':'industrialServiceRate'](rate,yards.get(r.id))}:{})}:{ }):null;
 const ten=policyMode==='E10'||eleven,nine=policyMode==='E09'||ten,eight=policyMode==='E08'||nine,seven=policyMode==='E07'||eight,six=['E06','E06a','E07','E08','E09','E10','E11','E12','E13','E14','E14a','E15','E16','E17','E18','E19','E20','E21','E22','E23','E24','E25','E26','E27','E28','E29','E30','E32a','E32','E33','E34a','E34','E35','E36','E37','E38a','E38','E39','E40','E41','E42','E43','E44'].includes(policyMode),five=policyMode==='E05'||six;const wageBooks=six?new Map(realms.map(r=>[r.id,new Obligations(l,r.id)])):null;const pops=five?new Map(realms.map(r=>[r.id,new Population(r,activePopulationRules)])):null;
 const workerWages=fortytwo?new Map(realms.map(r=>[r.id,new Obligations(l,r.id)])):null;
 if(fortytwo)for(const r of realms){r.workerPayroll={due:0,paid:0,debt:0};if(fortythree)r.farmPriorityDeferred=0;if(fortyfour)r.recoveryRecruitments=0;}
 const bakeries=seven?new Map(realms.map(r=>[r.id,[]])):null;
 if(seven)for(const r of realms){r.civilFoodDemand=0;r.preparedCivilFood=0;r.rawCivilFood=0;r.unmetCivilFood=0;r.bakeryWages=0;}
 if(five)for(const r of realms)r.demographics={startPopulation:pops.get(r.id).total(),militaryWagesDue:0,militaryWagesPaid:0,militaryRepairDue:0,militaryRepairPaid:0};
 const upkeepBooks=sixteen?new Map(realms.map(r=>[r.id,new MaintenanceBook(l,r.id,maintenanceRules,Math.max(5,(r.dist.wood+r.dist.stone)/2))])):null;
 if(sixteen)for(const r of realms){const b=upkeepBooks.get(r.id);for(const [type,n] of Object.entries(r.buildings))for(let i=0;i<n;i++)b.register(type,p.buildings[type].cost);if(r.stage>=2)b.register('camp',e04config.seatUpgrade[2]);}
 const civicCounters=thirty?new Map(realms.map(r=>[r.id,[]])):null;
 if(thirtythree)for(const r of realms){r.marketDemand={wood:0,stone:0,...(thirtyseven||thirtyeight?{food:0}:{})};r.investmentIntent={};r.rawCollectionPlan={};r.idleWorkerSeconds=0;if(thirtyseven){r.jobDemand={};r.hiringDecisionSamples=0;r.deferredHireSamples=0;r.provisionDecisionSamples=0;r.deferredRecruitSamples=0;}if(thirtyeight){r.foodDispatch={};r.pausedPlantingSamples=0;}}
 if(thirty)for(const r of realms){r.buildings.shop=0;r.buildings.inn=0;r.civicNeed={shop:0,inn:0};r.civicVisits={shop:0,inn:0};r.civicSales={shop:0,inn:0};r.civicWages={shop:0,inn:0};r.bakeryVisits=0;}
 const relays=twenty?new Map():null,yards=twentyfour?new Map():null;
 function yardFor(r){if(!twentyfour||!r.buildings.depot)return null;let y=yards.get(r.id);if(!y){y=new MaterialYard(l,r.id,r.id+':material-yard',constructionRules,p.workFraction);yards.set(r.id,y);}return y;}
 function canProject(r,cost){const y=yardFor(r);return y?Object.entries(cost).every(([k,n])=>l.stock(r.id,k)+(['wood','stone','iron'].includes(k)?l.stock(y.account,k):0)>=n):can(l,r.id,cost);}
 function relayFor(r){if(!twenty||!r.buildings.depot)return null;let d=relays.get(r.id);if(!d){d=new DepotRelay(l,r.id,r.id+':depot',Math.min(r.dist.wood,r.dist.stone)*depotRules.depotFractionOfNearestRoute,depotRules);relays.set(r.id,d);}return d;}
 const verifiedResume=resumeState?unpack(resumeState):null;
 if(researchEffects===null)researchEffects=twentythree&&verifiedResume?.researchEffects?verifiedResume.researchEffects:{};
 if(!twentythree&&Object.keys(researchEffects).length)throw Error('explicit modifiers only permitted in research-ready test mode');
 if(Object.keys(researchEffects).some(id=>!realms.some(r=>r.id===id)))throw Error('invalid research realm');
 const research=twentythree?new Map(realms.map(r=>[r.id,new ResearchRates(researchEffects[r.id]||[])])):null;
 const factor=(r,channel)=>research?research.get(r.id).factor(channel):1;
 const cropRates=r=>research?research.get(r.id).crop():undefined;
 const farmSlots=r=>four?four.slots(r,'farm'):r.buildings.farm*buildingCapacity(mparams,'farm',r.levels.farm,Math.max(1,r.stage));
 const natural=twelve?new Map():null;
 if(twelve){const base=realms.map((r,i)=>scenarioSites(seed,i,r.dist,siteRules)),finite=thirtytwo?worldSitePlan(seed,base,finiteRules,finiteRules.renewal[policyMode==='E32a'?'B83':'candidate']):null;
 for(const [i,r] of realms.entries()){const x=base[i];r.terrain=x.terrain;r.resourceSites=x.sites;r.naturalSlots=Object.fromEntries(['food','wood','stone'].map(k=>[k,x.sites.filter(s=>s.resource===k).reduce((n,s)=>n+s.slots,0)]));
  if(thirtytwo){const net=new FiniteResourceSites(finite[i]);natural.set(r.id,net);r.naturalSlots=Object.fromEntries(['food','wood','stone'].map(k=>[k,net.capacity(k)]));r.surveyWorkerSeconds=0;r.surveyDiscoveries=[];}else natural.set(r.id,new ResourceSites(x.sites));
 }}
 if(twentyeight)for(const [i,r] of realms.entries()){r.fishSites=scenarioShore(seed,i,r.dist.food,fishRules.survey);r.builtFishSites=[];r.buildings.fish=0;r.fishWorkSlots=0;r.fishingProduced=0;r.fishingWorkerSeconds=0;r.fishingWorkers=0;}
 if(thirtyfour)for(const r of realms){r.buildings.mill=0;r.millSites=[];r.farmPositions={};r.farmPositionCursor=0;r.millServedWorkerSeconds=0;r.millExtraHarvest=0;}
 const cropFarms=thirteen?new Map(realms.map(r=>[r.id,new Map()])):null;
 function syncFarms(r){if(!thirteen)return;const farms=cropFarms.get(r.id);for(const a of four.assets(r,'farm')){const slots=four.infra.capacity(a.id,r.id),f=farms.get(a.id);if(f)f.setSlots(slots);else {const f=new FarmCycle(l,r.id,r.id+':farm:'+a.id,slots,cropRules,r.dist.food*(r.buildings.depot?.65:1));farms.set(a.id,f);if(thirtyfour){let p;do{p=farmPosition(r.farmPositionCursor++);}while(r.millSites.some(m=>Math.abs(p.x-m.x)<(millRules.farmSize+millRules.size)/2&&Math.abs(p.z-m.z)<(millRules.farmSize+millRules.size)/2));r.farmPositions[f.field]=p;}}}}
 const cropLocalRates=(r,crop)=>thirtyfour?millRates(cropRates(r),r.farmPositions[crop.field],r.millSites,millRules,policyMode==='E34a'?'harvest':'yield'):cropRates(r);
 if(thirteen)for(const r of realms){syncFarms(r);if(fifteen&&r.stage>0)for(const f of cropFarms.get(r.id).values()){const n=f.preplantExisting();r.consumed.food+=n*cropRules.seedFood;}}
 const farmExtras=r=>twelve&&!thirteen?four.assets(r,'farm').map(a=>({id:'farm:'+a.id,resource:'food',slots:four.infra.capacity(a.id,r.id),distance:r.dist.food})): [];
 const resourceCap=(r,k)=>twelve?(r.naturalSlots[k]+(k==='food'?farmSlots(r)+(twentyeight?r.fishWorkSlots:0):0)):k==='food'?3+farmSlots(r):k==='wood'?6:5;
 const resourceDelivery=(r,k)=>({rate:p.production[k]*(k==='food'&&r.buildings.farm?mparams.building.farm.effByLevel[r.levels.farm-1]:1)*factor(r,'extraction.'+k),carry:p.carry,speed:p.speed*factor(r,'transport.gather'),workFraction:p.workFraction,distanceFactor:r.buildings.depot?.65:1});
 
 for(const r of realms)for(const k of ['gold','iron']){const id=r.id+':'+k;const size=['small','medium','large'][(seed+Number(r.id.slice(1))+(k==='iron'?1:0))%3];e.addMine(id,k,size,r.dist[k]);mstat[id]={next:0};}
 const fishDelivery=r=>({rate:fishRules.dock.baseRate*factor(r,'extraction.fishing'),carry:p.carry,speed:p.speed*factor(r,'transport.gather'),workFraction:p.workFraction,distanceFactor:r.buildings.depot?.65:1});
 const millProposalCache=new Map();
 function millProposal(r){
   if(!thirtyfour||r.stage<millRules.unlock||!r.lastFarmStaff||!canProject(r,millRules.cost))return null;
   const farms=[...cropFarms.get(r.id).values()];let left=r.lastFarmStaff;
   const rows=farms.map(f=>{const n=Math.min(left,f.plots.length);left-=n;const rates=cropLocalRates(r,f),boost={...rates,[policyMode==='E34a'?'harvest':'yield']:rates[policyMode==='E34a'?'harvest':'yield']*millRules.multiplier};
     return {...r.farmPositions[f.field],weight:n*Math.max(0,f.estimatePerPlot(boost)-f.estimatePerPlot(rates))};});
   const key=JSON.stringify([rows,r.millSites]);const old=millProposalCache.get(r.id);if(old?.key===key)return old.value;const site=chooseMillSite(rows,r.millSites,millRules),value=site?{site,gain:site.coveredWeight}:null;millProposalCache.set(r.id,{key,value});return value;
 }
 function serviceSlotsFor(r,v,base){return thirtynine&&v.assetId!=null?four.infra.capacity(v.assetId,r.id):base;}
 function serviceTotal(r,type,base){return thirtynine?four.slots(r,type):r.buildings[type]*base;}
 function serviceBusy(r,a){
   if(!thirtynine||!(serviceTierRules.definitions[a.type]||forty&&unitRules.definitions[a.type]))return true;
   const cap=four.infra.capacity(a.id,r.id);
   if(a.type==='barracks')return (forty?pops.get(r.id).queue.filter(q=>q.kind==='military'&&q.variant!=='guard').length:pops.get(r.id).count('military'))>=serviceTotal(r,'barracks',2);
   if(forty&&a.type==='guardhouse')return pops.get(r.id).queue.filter(q=>q.variant==='guard').length>=serviceTotal(r,'guardhouse',1);
   if(forty&&a.type==='tradehouse')return pops.get(r.id).count('trader')>=serviceTotal(r,'tradehouse',1);
   if(a.type==='bakery'){const v=bakeries.get(r.id).find(v=>v.assetId===a.id);return !!v&&v.lastStaff>=cap&&v.lastServed>0;}
   const v=civicCounters.get(r.id).find(v=>v.assetId===a.id);return !!v&&v.lastStaff>=cap&&v.lastVisits>=Math.floor(cap*dt/civicRules.visitWorkerSeconds*factor(r,'production.service'));
 }
 function chooseServiceUpgrade(r,type){
   if(!thirtynine||!(serviceTierRules.definitions[type]||forty&&unitRules.definitions[type]))return null;
   const def=serviceTierRules.definitions[type]||unitRules.definitions[type],newCost=Object.values(buildCost(type,r.buildings[type])).reduce((n,v)=>n+v,0)/def.capacity[0];
   const options=four.assets(r,type).filter(a=>serviceBusy(r,a)).map(a=>({a,p:four.infra.proposal(a.id,r.id,r.stage)})).filter(x=>x.p&&canProject(r,x.p.cost)).map(x=>({...x,price:Object.values(x.p.cost).reduce((n,v)=>n+v,0)/(def.capacity[x.p.level-1]-def.capacity[x.a.level-1])})).filter(x=>x.price<=newCost||!canProject(r,buildCost(type,r.buildings[type]))).sort((a,b)=>a.price-b.price||a.a.id-b.a.id);
   return options[0]||null;
 }
 function preferredFoodBuilding(r){
   if(!twentyeight||r.stage<fishRules.dock.unlock)return 'farm';
   const q=fishDelivery(r),pier=selectPier(r.fishSites,r.builtFishSites,q);
   const fishYield=pier&&canProject(r,fishRules.dock.cost)?pier.slots*q.carry*q.workFraction/(q.carry/q.rate+2*pier.distance*q.distanceFactor/q.speed):0;
   const demo=new FarmCycle(l,r.id,'forecast-only',3,cropRules,r.dist.food*(r.buildings.depot?.65:1)),farmYield=3*demo.estimatePerPlot(cropRates(r));
   const farmPrice=buildCost('farm',r.buildings.farm).wood;
   const base=fishYield/fishRules.dock.cost.wood>farmYield/farmPrice?'fish':'farm';
   if(thirtyfour){const m=millProposal(r);if(m){
     const jobs=r.workerJobs||{},free=Math.max(0,r.workers-Object.values(jobs).reduce((n,v)=>n+v,0))+(stock(r,'wood')>Math.max(200,e04config.seatUpgrade[r.stage+1]?.wood||0)?(jobs.wood||0):0)+(stock(r,'stone')>Math.max(110,e04config.seatUpgrade[r.stage+1]?.stone||0)?(jobs.stone||0):0);
     const newFarmRate=farmYield*Math.min(1,free/3),newFishRate=fishYield*Math.min(1,free/Math.max(1,pier?.slots||1));
     if(m.gain/(millRules.cost.wood+millRules.cost.stone)>Math.max(newFarmRate/farmPrice,newFishRate/fishRules.dock.cost.wood))return 'mill';
   }}return base;
 }
 function provenIndustry(r){
   const y=yards.get(r.id);if(!y?.provenPeak)return 0;const slots=four.slots(r,'depot'),workers=r.workers,net=natural.get(r.id),ww=Math.min(workers,net.capacity('wood')),sw=Math.min(Math.max(0,workers-ww),net.capacity('stone'));
   const knownSupply=['wood','stone','iron'].reduce((n,k)=>n+stock(r,k)+(y.inventory()[k]||0),0)+3600*(net.forecast('wood',ww,resourceDelivery(r,'wood'))+net.forecast('stone',sw,resourceDelivery(r,'stone')));
   const units=Object.values(y.fulfilled).reduce((a,b)=>a+b,0);const mix=units>0?Object.entries(y.fulfilled).reduce((n,[k,v])=>n+v*constructionRules.preparationWorkerSecondsPerUnit[k],0)/units:Infinity;
   const workshopCapacity=Math.min(slots,workers)*p.workFraction*factor(r,'production.workshop')*3600/mix;
   return industrialProvenCapacity({peak:y.provenPeak.rate,slots,workers,knownSupply,workshopCapacity});
 }
 function stock(r,k){return l.stock(r.id,k);}
 function costSink(r,k,n,cause){const actual=Math.min(n,stock(r,k));if(traceFood&&k==='food'&&n-actual>1e-8&&!foodEvents.some(x=>x.realm===r.id)){const f=thirteen?cropFarms.get(r.id):null;foodEvents.push({time:simTime,realm:r.id,profile:r.profile,stage:r.stage,cause,stock:stock(r,k),demand:n,workers:r.workers,military:r.military,civilians:r.civilians,jobs:{...r.workerJobs},project:r.project?.type||null,projectLeft:r.project?.left??null,foodForecast:foodForecast(r),incoming:incoming(r.id,'food'),fields:f?[...f.values()].map(x=>({stock:l.stock(x.field,'food'),plots:x.plots.map(p=>({...p}))})):[]});}if(actual>0)l.remove(r.id,k,actual,cause);r.consumed[k]+=actual;r.unmet[k]+=n-actual;return actual;}
 function housing(r){if(four)return (r.buildings.camp?10:8)+four.slots(r,'house');return (r.stage?[0,10,12,16,24][r.stage]:8)+r.buildings.house*5;}
 function reserveSite(r,cost,work,distance=null){const site=new ConstructionSite(l,r.id,r.id+':project:'+nextSite++,cost,work,constructionRules,distance??Math.max(5,(r.dist.wood+r.dist.stone)/2));if(!site.reserve(yardFor(r)?.account||null))return false;sites.set(r.id,site);return true;}
 function enqueue(r,type,cost,work,distance=null){if(r.project||!(nine?reserveSite(r,cost,work,distance):spend(l,r.id,cost,type==='upgrade'?'seat upgrade':type==='farm-upgrade'?'building upgrade':'building')))return false;r.project={type,left:work};return true;}
 const sites=nine?new Map():null;let nextSite=1;
 const contracts=ten?new Map():null;let nextContract=1,accessEvent=null;
 if(ten)for(const r of realms)r.tradeFlow={received:0,sent:0,carrierWorkerSeconds:0,contractsStarted:0,contractsCompleted:0};
 const realmById=id=>realms.find(r=>r.id===id);
 const routeDistance=(a,b)=>Math.max(tradeRules.minimumDistance,((realmById(a)?.dist.wood||tradeRules.exchangeDistance)+(realmById(b)?.dist.wood||tradeRules.exchangeDistance))/2)+(eighteen?accessEvent?.tradeDetourDistance||0:0);
 function incoming(id,k){if(!ten)return 0;let q=0;for(const c of contracts.values())if(c.buyer===id&&c.resource===k)q+=c.quantity-c.delivered;return q;}
 function carryTrades(r,n,dedicated=0){if(!ten||!n)return;for(const [id,c] of contracts){if(n<=0)break;if(c.carrier!==r.id)continue;n--;r.tradeFlow.carrierWorkerSeconds+=dt;if(eighteen)c.distance=routeDistance(c.seller,c.buyer);const professional=forty&&dedicated>0;if(professional){dedicated--;r.traderWorkSeconds+=dt;}const oldPaid=c.paid,amount=c.advance(1,dt*factor(r,'transport.trade'),professional?unitRules.tradehouse.speed/tradeRules.walkSpeed:1),payment=c.paid-oldPaid;if(professional)r.traderDelivered+=amount;const a=realmById(c.seller),b=realmById(c.buyer);if(a){a.trade.sold[c.resource]+=amount;a.trade.earned+=payment;a.tradeFlow.sent+=amount;}if(b){b.trade.bought[c.resource]+=amount;b.trade.paid+=payment;b.tradeFlow.received+=amount;}if(c.delivered===c.quantity){if(traceTrade)tradeEvents.push({kind:'complete',time:simTime,id,cargo:c.resource,qty:c.delivered,paid:c.paid,seller:c.seller,buyer:c.buyer});r.tradeFlow.contractsCompleted++;contracts.delete(id);}}}
 if(seventeen)for(const r of realms){r.postStageInvestments=[];r.postStageCompleted=0;r.marketSignals={unserved:0,active:0};r.lastFarmStaff=0;}
 if(nine)for(const r of realms)r.constructionFlow={completed:0,workerSeconds:{prepare:0,haul:0,assemble:0}};
 const improved=policyMode==='E03'||!!four;
 function foodForecast(r,workers=r.workers){const f=forecastFood({workers,military:r.military,civilians:r.civilians+(five?pops.get(r.id).queue.length*populationRules.traineeFoodPerSecond/p.civilConsumption:0)+(forty?r.traders*p.workerConsumption/p.civilConsumption:0),slots:resourceCap(r,'food'),distance:r.dist.food*(r.buildings.depot?.65:1),rate:p.production.food*(r.buildings.farm?mparams.building.farm.effByLevel[r.levels.farm-1]:1),carry:p.carry,speed:p.speed,workFraction:p.workFraction,workerConsumption:p.workerConsumption,soldierConsumption:p.soldierConsumption,civilConsumption:p.civilConsumption});
 if(twelve){f.delivered=natural.get(r.id).forecast('food',workers,resourceDelivery(r,'food'),farmExtras(r));if(thirteen){let left=Math.max(0,workers-r.naturalSlots.food);if(twentyeight){const n=Math.min(left,r.fishWorkSlots);f.delivered+=natural.get(r.id).forecast('fish',n,fishDelivery(r));left-=n;}for(const crop of cropFarms.get(r.id).values()){const n=Math.min(left,crop.plots.length);f.delivered+=n*crop.estimatePerPlot(cropLocalRates(r,crop));left-=n;}}f.margin=f.delivered-f.demand;}return f;}
 function foodRisk(r,workers=r.workers,extraDemand=0,spentFood=0){
   const farms=[...cropFarms.get(r.id).values()].map(f=>({distance:f.distance,fieldStock:l.stock(f.field,'food'),plots:f.plots}));
   const usable=Math.max(0,workers-(r.project?2:0)),forageRate=natural.get(r.id).forecast('food',Math.min(usable,r.naturalSlots.food),resourceDelivery(r,'food'))+(twentyeight?natural.get(r.id).forecast('fish',Math.max(0,usable-r.naturalSlots.food),fishDelivery(r)):0);
   return foodCoverage({stock:Math.max(0,stock(r,'food')-spentFood),forageRate,demand:foodForecast(r,workers).demand+extraDemand,untilDelivery:thirtyfour&&farms.length?Math.min(...[...cropFarms.get(r.id).values()].map((c,i)=>firstCropDelivery([farms[i]],cropRules,cropLocalRates(r,c)))):firstCropDelivery(farms,cropRules,cropRates(r)),timeStep:dt});
 }
 function policy(r,time){
   if(r.stage===0&&!r.buildings.camp){if(!r.project)enqueue(r,'camp',p.buildings.camp.cost,p.buildings.camp.work);return;}
   if(improved&&r.pendingRecruit&&r.pendingRecruit<=time){r.workers++;r.recruits++;r.pendingRecruit=0;}
   if(r.project)return;
   const w=pref[r.profile],b=r.buildings,free=housing(r)-r.workers-r.military-1-(five?pops.get(r.id).queue.length:0)-(forty?r.traders:0),need=p.upgrade[r.stage]||{};
   if(four){e04Policy(r,time,w,free);return;}
   // Baseline-like cash upgrade rule deliberately retained in this probe to isolate flow; not final progression mechanic.
   if(r.stage<4&&can(l,r.id,need)&&stock(r,'food')>=(need.food||0)+(improved?foodForecast(r).demand*Math.max(60,p.upgradeWork[r.stage]):r.workers*25)){enqueue(r,'upgrade',need,p.upgradeWork[r.stage]);return;}
   if(improved){const now=foodForecast(r),next=foodForecast(r,r.workers+1),jobCapacity=3+b.farm*buildingCapacity(mparams,'farm',r.levels.farm,r.stage)+6+5+(r.stage>=3?6:0);
     if(now.margin<now.demand*.12&&can(l,r.id,buildCost('farm',b.farm))){enqueue(r,'farm',buildCost('farm',b.farm),p.buildings.farm.work);return;}
     if(!r.pendingRecruit&&free>0&&hiringOpportunity({workers:r.workers,capacity:jobCapacity,forecast:now,nextForecast:next,food:stock(r,'food'),hireCost:p.recruit.food,trainingSeconds:12})&&spend(l,r.id,p.recruit,'recruitment')){r.pendingRecruit=time+12;return;}
   }else if(free>0&&stock(r,'food')>Math.max(150,60+r.workers*18)&&spend(l,r.id,p.recruit,'recruitment')){r.workers++;r.recruits++;return;}
   const options=[
    {type:'house',score:(free<=1?3:0)+(r.civilians>=b.house*12?0.3:0)},
    {type:'farm',score:(stock(r,'food')<r.workers*60?3:.3)*w[0]/(1+b.farm*.6)},
    {type:'market',score:!b.market?2*w[3]:0},
    {type:'depot',score:!b.depot?1.35*w[2]:0},
    {type:'bakery',score:r.stage>=2&&r.civilians>1&&!b.bakery?1.4*w[3]:0},
    {type:'barracks',score:r.stage>=2&&!b.barracks?1.2*w[4]:0}
   ].filter(o=>o.score>0&&can(l,r.id,buildCost(o.type,b[o.type]))).sort((a,b)=>b.score-a.score||a.type.localeCompare(b.type));
   const top=options[0];
   if(top&&stock(r,'wood')>buildCost(top.type,b[top.type]).wood+10&&top.score>1){enqueue(r,top.type,buildCost(top.type,b[top.type]),p.buildings[top.type].work);return;}
   if(b.farm&&r.levels.farm<r.stage&&stock(r,'food')<r.workers*50&&stock(r,'wood')>150){
      enqueue(r,'farm-upgrade',{wood:100*r.levels.farm,stone:20*r.levels.farm},60*r.levels.farm);return;
   }
   if(b.barracks&&r.profile==='military'&&free>0&&stock(r,'food')>r.workers*70&&stock(r,'gold')>40&&spend(l,r.id,{food:60,gold:20},'military recruitment'))r.military++;
 }
 function desiredJobs(r,now,priorIntent){
   const growth=cropRules.growSeconds/factor(r,'farm.growth'),risk=foodRisk(r),pop=pops.get(r.id),housingNeed=stock(r,'food')<risk.required;
   const goal=Math.max(risk.required,now.demand*growth)+(e04config.seatUpgrade[r.stage+1]?.food||0)+(priorIntent.food||0);
   const properFood=now.demand+Math.max(0,goal-stock(r,'food')-incoming(r.id,'food'))/growth+(r.marketDemand.food||0)/growth;
   const staff=foodStaffNeeded({slots:resourceCap(r,'food'),needPerSecond:properFood,delivery:n=>foodForecast(r,n).delivered});
   const prior=r.workerJobs||{},raw={wood:r.rawCollectionPlan.wood?.workers??(prior.wood||0),stone:r.rawCollectionPlan.stone?.workers??(prior.stone||0)};
   const marketSlots=four.slots(r,'market'),merchantNeed=Math.min(marketSlots,(r.marketSignals.active||0)+((r.marketSignals.unserved||0)>0?1:0));
   const projectWorkers=r.project||Object.keys(priorIntent).length||housingNeed?2:0;
   return jobPlan({food:staff,raw,previous:prior,merchantNeed,projectWorkers,traineeWorkers:pop.queue.length});
 }
 function e04Policy(r,time,w,free){
   const b=r.buildings,now=foodForecast(r),next=foodForecast(r,r.workers+1),target=r.stage+1,pop=five?pops.get(r.id):null;
   const q=four.qualify(r,time),cost=e04config.seatUpgrade[target];
   const priorIntent=thirtyseven?{...r.investmentIntent}:{};
   if(thirtythree)r.investmentIntent={};
   if(r.pendingSeat&&q?.eligible){r.stage++;r.stages.push({stage:r.stage,t:time,qualification:q});delete r.pendingSeat;return;}
   if(!r.pendingSeat&&q?.eligible&&cost&&stock(r,'food')>=(cost.food||0)+now.demand*e04config.minimumOperationalFoodSeconds&&(!fourteen||!foodRisk(r,r.workers,0,cost.food||0).risky)&&enqueue(r,'upgrade',cost,e04config.seatWork[target])){r.project.qualification=q;return;}
   if(!r.stage)return;
   const jobs=resourceCap(r,'food')+resourceCap(r,'wood')+resourceCap(r,'stone')+four.slots(r,'market')+(r.stage>=3?6:0);
   const afford=type=>canProject(r,buildCost(type,b[type]))||!!chooseServiceUpgrade(r,type);
   const build=type=>{
     if(type==='farm'&&twentyeight)type=preferredFoodBuilding(r);
     const serviceUpgrade=chooseServiceUpgrade(r,type);
     if(serviceUpgrade&&four.infra.beginUpgrade(serviceUpgrade.a.id,r.id,r.stage,c=>reserveSite(r,c,serviceUpgrade.p.work))){r.project={type:'asset-upgrade',id:serviceUpgrade.a.id,left:serviceUpgrade.p.work};return true;}
     if(type==='mill'){const m=millProposal(r);if(!m||!enqueue(r,'mill',millRules.cost,millRules.work))return false;r.project.millSite=m.site;return true;}
     if(type==='fish'){const site=selectPier(r.fishSites,r.builtFishSites,fishDelivery(r));if(!site||!enqueue(r,'fish',fishRules.dock.cost,fishRules.dock.work,site.distance))return false;r.project.fishSite=site.id;return true;}
     return enqueue(r,type,buildCost(type,b[type]),(forty&&['tradehouse','guardhouse'].includes(type)?unitRules[type]:thirty?civicRules.types[type]||p.buildings[type]:p.buildings[type]).work);
   };
   let emergencyFoodPriority=true;
   if(fortythree){const urgent=now.margin<now.demand*.12||b.farm===0&&foodRisk(r).risky;emergencyFoodPriority=prioritizeEmergencyFoodExpansion({urgent,kind:preferredFoodBuilding(r),farms:b.farm,foodSlots:resourceCap(r,'food'),workers:r.workers,queued:pop.count('worker')});if(urgent&&!emergencyFoodPriority)r.farmPriorityDeferred++;}
   if(emergencyFoodPriority&&(now.margin<now.demand*.12||fourteen&&b.farm===0&&foodRisk(r).risky)&&afford(twentyeight?preferredFoodBuilding(r):'farm')){build('farm');return;}
   if(emergencyFoodPriority&&thirtythree&&(now.margin<now.demand*.12||b.farm===0&&foodRisk(r).risky))r.investmentIntent=buildCost(preferredFoodBuilding(r),b[preferredFoodBuilding(r)]||0);
   if((free<=1&&r.workers<jobs||five&&b.house===0)&&afford('house')){build('house');return;}
   if(thirtythree&&!Object.keys(r.investmentIntent).length&&(free<=1&&r.workers<jobs||b.house===0))r.investmentIntent=buildCost('house',b.house);
   if(forty&&b.market){const needsTrade=(r.marketSignals.active||0)>0||(r.marketSignals.unserved||0)>0;
     const open=four.slots(r,'market');
     if(needsTrade&&!b.tradehouse&&(r.profile==='commercial'||r.marketSignals.unserved>0&&r.marketSignals.active>=open)){
       if(afford('tradehouse')&&build('tradehouse'))return;
       if(!Object.keys(r.investmentIntent).length)r.investmentIntent=buildCost('tradehouse',b.tradehouse);
     }
     if(b.tradehouse&&needsTrade&&free>0&&r.traders+pop.count('trader')<open&&!foodRisk(r,r.workers,p.workerConsumption,unitRules.trainingVariants.trader.cost.food).risky&&pop.begin('trader',serviceTotal(r,'tradehouse',1),c=>spend(l,r.id,c,'trader training and equipment'),'trader'))return;
     if(b.tradehouse&&needsTrade&&r.traders+pop.count('trader')<open&&chooseServiceUpgrade(r,'tradehouse')&&build('tradehouse'))return;
   }
   if(five){let capacity=jobs;if(thirtyseven&&free>0){const plan=desiredJobs(r,now,priorIntent);r.jobDemand=plan;capacity=plan.total;r.hiringDecisionSamples++;if(r.workers+pop.count('worker')>=capacity)r.deferredHireSamples++;}
   const recovery=fortyfour&&free>0&&marginalRecoveryOpportunity({workers:r.workers+pop.count('worker'),capacity,forecast:now,nextForecast:next,food:stock(r,'food'),hireCost:populationRules.training.worker.cost.food,trainingSeconds:populationRules.training.worker.work/factor(r,'training.worker')});
   if(recovery&&pop.begin('worker',b.camp,c=>spend(l,r.id,c,'worker training and tools'))){r.recoveryRecruitments++;return;}
   if(free>0&&(!fourteen||!foodRisk(r,r.workers+1,0,populationRules.training.worker.cost.food).risky)&&hiringOpportunity({workers:r.workers+pop.count('worker'),capacity,forecast:now,nextForecast:next,food:stock(r,'food'),hireCost:populationRules.training.worker.cost.food,trainingSeconds:populationRules.training.worker.work/factor(r,'training.worker')})&&pop.begin('worker',b.camp,c=>spend(l,r.id,c,'worker training and tools')))return;}else if(!r.pendingRecruit&&free>0&&hiringOpportunity({workers:r.workers,capacity:jobs,forecast:now,nextForecast:next,food:stock(r,'food'),hireCost:p.recruit.food,trainingSeconds:12})&&spend(l,r.id,p.recruit,'recruitment')){r.pendingRecruit=time+12;return;}
   if(thirty&&r.civilians>0&&!foodRisk(r).risky){
     const candidates=[];for(const [type,d] of Object.entries(civicRules.types)){if(r.stage<d.unlock||!afford(type)){if(thirtythree&&r.stage>=d.unlock&&!b[type]&&r.civicNeed[type]>0&&l.stock('household:'+r.id,'gold')>=d.price&&!Object.keys(r.investmentIntent).length)r.investmentIntent=buildCost(type,b[type]);continue;}
      const demand=Math.min(Math.floor(r.civicNeed[type]),Math.floor(l.stock('household:'+r.id,'gold')/d.price));
      const existing=civicCounters.get(r.id).filter(v=>v.type===type),capacity=existing.reduce((n,v)=>n+serviceSlotsFor(r,v,civicRules.staffSlots),0)*dt/civicRules.visitWorkerSeconds*factor(r,'production.service');
      const saturated=existing.length>0&&existing.every(v=>v.lastStaff>=serviceSlotsFor(r,v,civicRules.staffSlots)&&v.lastVisits>=Math.floor(serviceSlotsFor(r,v,civicRules.staffSlots)*dt/civicRules.visitWorkerSeconds*factor(r,'production.service')));
      if(demand>0&&(!existing.length||saturated&&demand>capacity))candidates.push({type,demand,capacity});
     }
     candidates.sort((a,b)=>(b.demand-b.capacity)-(a.demand-a.capacity)||a.type.localeCompare(b.type));
     if(candidates.length&&build(candidates[0].type)){if(r.stage===5){r.project.postStage=true;r.postStageInvestments.push({time,type:r.project.type,reason:'funded unmet civic demand',kind:'build'});}return;}
   }
   if(seventeen&&r.stage===5){
     const m=four.metrics(r,time),upkeep=upkeepBooks.get(r.id).outstanding(),proposals=four.assets(r).map(a=>({a,p:four.infra.proposal(a.id,r.id,r.stage)})).filter(x=>x.p);
     const required=k=>upkeep[k]+Math.max(0,...proposals.map(x=>x.p.cost[k]||0));
     const freeWorkers=Math.max(0,r.workers-Object.values(r.workerJobs).reduce((n,v)=>n+v,0))+(stock(r,'wood')>required('wood')?(r.workerJobs.wood||0):0)+(stock(r,'stone')>required('stone')?(r.workerJobs.stone||0):0);
     const candidates=postStageOpportunities({foodRisk:foodRisk(r).risky,farmStaff:r.lastFarmStaff,farmSlots:farmSlots(r),freeWorkers,unservedTrade:r.marketSignals.unserved,activeMerchants:r.marketSignals.active,marketSlots:four.slots(r,'market'),occupiedHousing:r.workers+r.military+1+pops.get(r.id).queue.length+(forty?r.traders:0),housingSlots:housing(r),jobVacancies:Math.max(0,jobs-r.workers-pops.get(r.id).count('worker')),serviceActual:m.bakeryVisitsPerHour??m.serviceVisitsPerHour,serviceCapacity:serviceTotal(r,'bakery',foodRules.staffSlots)*foodRules.foodPerWorkerSecond*foodRules.yield*3600/p.service.food,serviceDemand:r.civilians*p.civilConsumption*3600/p.service.food,householdGold:l.stock('household:'+r.id,'gold')});
     for(const z of candidates){if(thirtythree&&!Object.keys(r.investmentIntent).length){const possible=proposals.filter(x=>x.a.type===z.type).sort((a,b)=>a.a.level-b.a.level||a.a.id-b.a.id)[0];r.investmentIntent=z.kind==='upgrade'&&possible?possible.p.cost:buildCost(z.type,b[z.type]);}const item=proposals.filter(x=>x.a.type===z.type&&canProject(r,x.p.cost)).sort((a,b)=>a.a.level-b.a.level||a.a.id-b.a.id)[0];let started=false;
      if(z.kind==='upgrade'&&item&&four.infra.beginUpgrade(item.a.id,r.id,r.stage,c=>reserveSite(r,c,item.p.work))){r.project={type:'asset-upgrade',id:item.a.id,left:item.p.work,postStage:true};started=true;}
      else if((z.kind==='build'||!proposals.some(x=>x.a.type===z.type))&&afford(z.type)&&build(z.type)){r.project.postStage=true;started=true;}
      if(started){r.postStageInvestments.push({time,type:twentyeight&&['fish','mill'].includes(r.project.type)?r.project.type:z.type,reason:z.reason,kind:r.project.type});return;}
     }
   }
   // Scenario ruler chooses a viable route using only own operational metrics; policy is not a game constraint.
   const routes=q?.routes||[], preferences={agricultural:'agriculture',commercial:'commerce',industrial:'industry',military:'military',balanced:'civil'};
   const investment=eight?rankInvestmentRoutes(routes,preferences[r.profile],{metrics:four.metrics(r,time),bakeries:b.bakery,bakeryCapacity:serviceTotal(r,'bakery',foodRules.staffSlots)*foodRules.foodPerWorkerSecond*foodRules.yield*3600/p.service.food,treasuryGold:stock(r,'gold'),householdGold:l.stock('household:'+r.id,'gold'),serviceWageCost:foodRules.wageGoldPerWorkerSecond*dt,marketCapacity:ten?four.slots(r,'market')*tradeRules.carry*3600/(2*routeDistance(r.id,'exchange')/tradeRules.walkSpeed+tradeRules.handlingSeconds)*factor(r,'transport.trade'):four.slots(r,'market')*p.tradeLot*60}):null;
   const scores=investment?investment.ranked:routes.map(z=>({z,score:z.checks.reduce((n,c)=>n+Math.min(1,Math.max(0,(c.have||0)/Math.max(1,c.need))),0)/z.checks.length+(z.id===preferences[r.profile]?.2:0)})).sort((a,b)=>b.score-a.score);
   const route=scores[0]?.z?.id||preferences[r.profile];
   const m=four.metrics(r,time);
   const needs=Object.fromEntries((scores[0]?.z?.checks||[]).map(c=>[c.metric,Math.max(0,c.need-(c.have||0))]));
   const plans=[
     ['farm',(needs.foodWorkSlots||0)+(needs.foodDeliveredPerHour||0)/200],
     ['market',(needs.marketSlots||0)+(needs.tradeDeliveredPerHour||0)/100],
     ['depot',(needs.depotSlots||0)+(needs.materialDeliveredPerHour||0)/250],
     ['house',(needs.housingSlots||0)/5+(needs.civilHousingSlots||0)/12+(free<=1?2:0)],
     ['bakery',(needs.serviceVisitsPerHour||0)/10],
     ['barracks',route==='military'&&!b.barracks?4:0]
   ];
   if(forty&&route==='military'&&!b.guardhouse&&(needs.militarySupplied||0)>0)plans.push(['guardhouse',b.barracks?2:3]);
   if(thirtythree&&needs.upgradedAssets>0&&!Object.keys(r.investmentIntent).length){const p=four.assets(r).map(a=>({a,proposal:four.infra.proposal(a.id,r.id,r.stage)})).filter(x=>x.proposal&&serviceBusy(r,x.a)).sort((x,y)=>x.a.level-y.a.level||x.proposal.work-y.proposal.work||x.a.id-y.a.id)[0];if(p)r.investmentIntent=p.proposal.cost;}
   const upgradeChoices=needs.upgradedAssets>0?four.assets(r).map(a=>({a,proposal:four.infra.proposal(a.id,r.id,r.stage)})).filter(x=>x.proposal&&serviceBusy(r,x.a)&&canProject(r,x.proposal.cost)).sort((x,y)=>x.a.level-y.a.level||x.proposal.work-y.proposal.work||x.a.id-y.a.id):[];
   if(needs.upgradedAssets>0&&upgradeChoices.length){
     const a=upgradeChoices[0].a;
     if(four.infra.beginUpgrade(a.id,r.id,r.stage,c=>nine?reserveSite(r,c,upgradeChoices[0].proposal.work):spend(l,r.id,c,'building upgrade'))){r.project={type:'asset-upgrade',id:a.id,...(nine?{left:upgradeChoices[0].proposal.work}:{})};return;}
   }
   if(needs.upgradedAssets>0&&!upgradeChoices.length&&four.assets(r).length<=m.upgradedAssets+needs.upgradedAssets)plans.push(['house',1.5]);
   if(!b.market)plans.push(['market',1.4]);if(!b.depot)plans.push(['depot',1.3]);if(r.stage>=2&&!b.bakery&&r.civilians>1)plans.push(['bakery',1.2]);
   if(route==='military'&&(b.barracks||forty&&b.guardhouse)&&free>0&&(forty?stock(r,'food')>now.demand*90:stock(r,'food')>60+now.demand*90&&stock(r,'gold')>=20)){if(five){if(forty){const slots={barracks:serviceTotal(r,'barracks',2),guardhouse:serviceTotal(r,'guardhouse',1)},variant=chooseMilitaryVariant({variants:unitRules.trainingVariants,slots,queue:pop.queue,counts:r.militaryTypes,afford:c=>can(l,r.id,c)});let permit=true;if(variant&&fortyone){const q=assessProvision({history:r.provisionHistory,stock:stock(r,'food'),hireFood:unitRules.trainingVariants[variant].cost.food||0,horizon:cropRules.growSeconds/factor(r,'farm.growth'),extraDemandPerSecond:Math.max(0,p.soldierConsumption-p.civilConsumption),pendingExtraPerSecond:pop.queue.filter(q=>q.kind==='military').length*Math.max(0,p.soldierConsumption-populationRules.traineeFoodPerSecond)});r.observedProvision=q;r.observedProvisionSamples++;if(!q.allowed)r.observedProvisionDeferred++;permit=q.allowed;}if(variant&&permit&&!foodRisk(r,r.workers,p.soldierConsumption,unitRules.trainingVariants[variant].cost.food||0).risky&&pop.begin('military',slots.barracks+slots.guardhouse,c=>spend(l,r.id,c,'typed military training '+variant),variant))return;}else{let permit=true;if(thirtyseven){const expected=provisionRecruitment({stock:stock(r,'food'),hireFood:populationRules.training.military.cost.food,delivered:now.delivered,demand:now.demand,extraDemand:p.soldierConsumption+pop.count('military')*Math.max(0,p.soldierConsumption-populationRules.traineeFoodPerSecond),horizon:cropRules.growSeconds/factor(r,'farm.growth')+populationRules.training.military.work/factor(r,'training.military')});permit=expected.allowed;r.provisionDecisionSamples++;if(!permit)r.deferredRecruitSamples++;}
      if(permit&&(!fourteen||!foodRisk(r,r.workers,p.soldierConsumption,populationRules.training.military.cost.food).risky)&&pop.begin('military',serviceTotal(r,'barracks',2),c=>spend(l,r.id,c,'military training and equipment')))return;}}else if(spend(l,r.id,{food:60,gold:20},'military recruitment')){r.military++;return;}}
   const choice=plans.filter(([type,score])=>score>0&&afford(twentyeight&&type==='farm'?preferredFoodBuilding(r):type)&&!investment?.blockedBuilds.includes(type)).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
   if(thirtythree&&!Object.keys(r.investmentIntent).length){const wanted=plans.filter(([type,score])=>score>0&&!investment?.blockedBuilds.includes(type)).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];if(wanted){const type=wanted[0]==='farm'?preferredFoodBuilding(r):wanted[0];r.investmentIntent=buildCost(type,b[type]);}}
   if(choice)build(choice[0]);
 }
 function finishProject(r,time,project){const type=project.type;if(type==='upgrade'){const q=four?four.qualify(r,time):null;if(!four||q?.eligible){r.stage++;r.stages.push({stage:r.stage,t:time,...(four?{qualification:q}:{})});}else if(four){r.pendingSeat=true;}}else if(type==='farm-upgrade')r.levels.farm++;else {r.buildings[type]++;r.created++;if(thirtyfour&&type==='mill'){if(!project.millSite)throw Error('missing mill placement');r.millSites.push({x:project.millSite.x,z:project.millSite.z});}if(twentyeight&&type==='fish'){const site=r.fishSites.find(s=>s.id===project.fishSite);if(!site||r.builtFishSites.includes(site.id))throw Error('invalid fishing pier');r.builtFishSites.push(site.id);natural.get(r.id).add({...site,resource:'fish'});r.fishWorkSlots=natural.get(r.id).capacity('fish');}const assetId=four?four.completed(r,type):null;if(thirteen&&(type==='farm'||type==='depot'))syncFarms(r);if(seven&&type==='bakery'){const v=new FoodService(l,r.id,r.id+':bakery:'+r.buildings.bakery,foodRules);if(thirtynine){v.assetId=assetId;v.lastStaff=0;v.lastServed=0;}bakeries.get(r.id).push(v);}
    if(thirty&&civicRules.types[type]){const v=new CivicCounter(l,r.id,r.id+':'+type+':'+r.buildings[type],type,civicRules);if(thirtynine)v.assetId=assetId;civicCounters.get(r.id).push(v);}if(type==='camp'&&!four){r.stage=1;r.stages.push({stage:1,t:time});}}}
 function work(r,time){
   const traderBefore=fortytwo?r.traderWorkSeconds:0;const assigned=zero();let available=r.workers;
   let construction=0,industrialDeliveryActive=false;
   if(r.project){const foodProject=r.project.type==='farm'||thirtyfour&&r.project.type==='mill'||twentyeight&&r.project.type==='fish'||r.project.type==='camp'||(twentyone&&r.project.type==='asset-upgrade'&&four.assets(r).find(a=>a.id===r.project.id)?.type==='farm');const b=fourteen&&r.stage>0&&!foodProject&&foodRisk(r).risky?0:Math.min(2,available);available-=b;construction=b;
    if(nine){
      const site=sites.get(r.id);if(!site)throw Error('missing construction site');if(twentysix)site.elapsed=(site.elapsed||0)+dt;
      const keys=Object.keys(site.cost);let phase=keys.some(k=>l.stock(site.rawId,k)>1e-9)?'prepare':keys.some(k=>l.stock(site.readyId,k)>1e-9)?'haul':'assemble';
      r.constructionFlow.workerSeconds[phase]+=b*dt;
      if(twentyseven&&phase==='haul'&&b>0&&['wood','stone','iron'].some(k=>(site.preparedFromPool?.[k]||0)+(site.workshopPrepared?.[k]||0)>0))industrialDeliveryActive=true;
      if(phase==='prepare')site.prepare(b,dt*factor(r,'construction.prepare'));else if(phase==='haul')site.haul(b,dt*factor(r,'transport.construction'));else site.assemble(b,dt*factor(r,'construction.assemble'));
      r.project.left=Math.max(0,site.requiredWork-site.workDone);
      if(site.completed){const project=r.project;r.project=null;sites.delete(r.id);r.constructionFlow.completed++;if(twentyfour&&yards.has(r.id)){const y=yards.get(r.id);if(y.fulfill(site)&&twentysix){y.serviceProjectSeconds=(y.serviceProjectSeconds||0)+(site.elapsed||0);if(thirtysix){const ev=completedServiceEvidence(site,constructionRules.preparationWorkerSecondsPerUnit,factor(r,'production.workshop'),p.workFraction);if(ev&&(!y.provenPeak||ev.rate>y.provenPeak.rate))y.provenPeak={...ev,time,projectType:project.type};}}}if(seventeen&&project.postStage)r.postStageCompleted++;if(sixteen){const type=project.type==='upgrade'?'camp':project.type==='asset-upgrade'?four.assets(r).find(a=>a.id===project.id).type:project.type;upkeepBooks.get(r.id).register(type,site.cost);}if(project.type==='asset-upgrade'){if(!four.upgradeWork(r,project.id,1,site.requiredWork))throw Error('asset upgrade mismatch');if(thirteen)syncFarms(r);}else finishProject(r,time,project);}
    }else if(four&&r.project.type==='asset-upgrade'){if(four.upgradeWork(r,r.project.id,b,dt))r.project=null;}
    else{r.project.left-=b*dt;if(r.project.left<=0){const project=r.project;r.project=null;finishProject(r,time,project);}}}
   if(!r.stage&&!(four&&r.buildings.camp)){if(nine){const need=dt*(r.workers*p.workerConsumption+r.military*p.soldierConsumption);if(costSink(r,'food',need,'caravan food')+1e-8<need)r.foodShortSeconds+=dt;}return;}
   if(thirty)for(const [type,d] of Object.entries(civicRules.types))r.civicNeed[type]=accrueDemand(r.civicNeed[type],r.civilians,dt,d);
   let instructors=0;
   if(five){const pop=pops.get(r.id);for(const kind of forty?['worker','military','trader']:['worker','military']){const n=Math.min(available,pop.count(kind));available-=n;instructors+=n;const completed=pop.work(kind,n,dt*factor(r,'training.'+kind));if(kind==='worker')r.recruits+=completed;}}
   const needs=(four?e04config.seatUpgrade[r.stage+1]:p.upgrade[r.stage])||{},w=pref[r.profile];
   const targets={food:Math.max(needs.food||0,r.workers*60+r.civilians*45),wood:Math.max(needs.wood||0,200),stone:Math.max(needs.stone||0,110),gold:Math.max(needs.gold||0,60),iron:Math.max(needs.iron||0,40)};
   let rawPlan=null,foodDispatch=null;
   if(thirtyeight){const risk=foodRisk(r),now=foodForecast(r),growth=cropRules.growSeconds/factor(r,'farm.growth'),fields=[...cropFarms.get(r.id).values()],fieldFood=fields.reduce((n,f)=>n+l.stock(f.field,'food'),0),inns=civicCounters.get(r.id).filter(v=>v.type==='inn'),d=civicRules.types.inn;
    const fundedInnFood=inns.length?Math.max(0,Math.min(Math.floor(r.civicNeed.inn),Math.floor(l.stock('household:'+r.id,'gold')/d.price))*d.inputs.food-inns.reduce((n,v)=>n+v.inventory().food,0)):0;
    foodDispatch=foodPlan({stock:stock(r,'food'),incoming:incoming(r.id,'food'),fieldFood,demandPerSecond:now.demand,cycleSeconds:growth,riskRequired:risk.required,projectFood:r.project?.type==='upgrade'?0:(needs.food||0),fundedInnFood,publishedFood:r.marketDemand.food||0,physicalSlots:resourceCap(r,'food'),delivery:n=>foodForecast(r,n).delivered,risky:risk.risky});
    r.foodDispatch=foodDispatch;
   }
   if(thirtythree){const ready=yardFor(r)?.inventory()||{},relay=relayFor(r),upkeep=upkeepBooks.get(r.id).outstanding(),service={wood:0,stone:0};let money=l.stock('household:'+r.id,'gold');
     for(const [type,d] of Object.entries(civicRules.types)){const counters=civicCounters.get(r.id).filter(v=>v.type===type);if(!counters.length)continue;const visits=Math.min(Math.floor(r.civicNeed[type]),Math.floor(money/d.price));money=Math.max(0,money-visits*d.price);for(const k of ['wood','stone'])service[k]+=Math.max(0,visits*(d.inputs[k]||0)-counters.reduce((n,v)=>n+(v.inventory()[k]||0),0));}
     rawPlan={};for(const k of ['wood','stone']){const seat=r.project?.type==='upgrade'?0:(needs[k]||0),intent=r.project?0:(r.investmentIntent[k]||0),marketReserve=r.buildings.market?(thirtyfive?100:Math.max(100,needs[k]||0)):0,bid=r.marketDemand[k]||0;
      rawPlan[k]=materialPlan({seat,intent,prepared:ready[k]||0,maintenance:upkeep[k]||0,service:service[k],repair:k==='wood'?pops.get(r.id).upkeep(3600).wood:0,training:0,published:bid>0?Math.max(101,bid):0,marketReserve,stock:stock(r,k),pending:(relay?.inventory(k)||0)+incoming(r.id,k),capacity:resourceCap(r,k),carry:p.carry});
      targets[k]=Math.max(1,rawPlan[k].rawRequired);
     }r.rawCollectionPlan=rawPlan;
   }
   let explorers=0;
   if(thirtytwo&&available>0){const net=natural.get(r.id),ready=yardFor(r)?.inventory()||{};
     const candidates=['food','wood','stone'].filter(k=>net.canSurvey(k)&&stock(r,k)+(ready[k]||0)<targets[k]&&net.capacity(k)===0&&(k!=='food'||foodRisk(r).risky&&foodForecast(r).margin<0));
     if(candidates.length){const k=candidates.sort((a,b)=>(targets[b]-stock(r,b))/targets[b]-(targets[a]-stock(r,a))/targets[a]||a.localeCompare(b))[0];explorers=1;available--;r.surveyWorkerSeconds+=dt;
       const found=net.survey(k,1,dt*p.workFraction,p.speed*factor(r,'transport.gather'));if(found){r.surveyDiscoveries.push({time,...found});r.resourceSites.push(found);r.naturalSlots[k]=net.capacity(k);}
     }
   }
   const workforceKeys=['food','wood','stone'];
   const cap={food:foodDispatch&&policyMode==='E38'?foodDispatch.staff:resourceCap(r,'food'),wood:rawPlan?rawPlan.wood.workers:resourceCap(r,'wood'),stone:rawPlan?rawPlan.stone.workers:resourceCap(r,'stone'),gold:0,iron:0};
   const mineJobs={};
   if(r.stage>=3)for(const k of ['gold','iron']){
     const m=e.mines.get(r.id+':'+k);
     if(stock(r,k)<targets[k]&&available>=2){if(!m.owner){m.claim([r.id],dt);}else {let n=Math.min(m.slots,Math.max(1,Math.floor(available/3)));mineJobs[k]=n;available-=n+1;assigned[k]=n;}}
   }
   let forageAssigned=0,farmAssigned=0,fishAssigned=0,millFarmWorkers=0,plantAllowed=true;
   if(twentyfive){const ready=yardFor(r)?.inventory()||{},cost=e04config.seatUpgrade[r.stage+1]||{},risk=foodRisk(r);
    const missingMaterial=['wood','stone'].some(k=>stock(r,k)+(ready[k]||0)+1e-8<(cost[k]||0));
    // A scenario governor can pause new sowing when its food reserve covers near-term needs and planned food spending, while required construction inputs are missing.
    // This neither imposes a stock cap nor prevents harvesting existing fields or trading stored food.
    plantAllowed=!(missingMaterial&&!risk.risky&&stock(r,'food')>=Math.max(targets.food,risk.required+(cost.food||0)));
   }
   if(thirtyeight&&foodDispatch){plantAllowed=plantAllowed&&foodDispatch.newPlanting;if(!plantAllowed)r.pausedPlantingSamples++;}
   if(thirteen&&available){const q=resourceDelivery(r,'food'),net=natural.get(r.id),demand=foodForecast(r).demand,max=Math.min(available,r.naturalSlots.food,thirtyeight?cap.food:Infinity);while((plantAllowed||thirtyeight)&&forageAssigned<max&&net.forecast('food',forageAssigned,q)<demand)forageAssigned++;
     available-=forageAssigned;
     if(twentyeight&&(plantAllowed||thirtyeight)){const base=net.forecast('food',forageAssigned,q),fq=fishDelivery(r),limit=Math.min(available,r.fishWorkSlots,thirtyeight?Math.max(0,cap.food-forageAssigned):Infinity);while(fishAssigned<limit&&base+net.forecast('fish',fishAssigned,fq)<demand)fishAssigned++;available-=fishAssigned;}
     const active=[...cropFarms.get(r.id).values()].some(f=>f.plots.some(x=>x.phase!=='prepare')||l.stock(f.field,'food')>0);
     if(available>0&&(plantAllowed||thirtyeight&&active)&&(stock(r,'food')<targets.food||r.profile==='agricultural'||active))farmAssigned=Math.min(available,farmSlots(r),thirtyeight?Math.max(0,cap.food-forageAssigned-fishAssigned):Infinity);
     available-=farmAssigned;assigned.food=forageAssigned+farmAssigned+fishAssigned;
   }else if(improved&&available){const f=foodForecast(r),perWorker=f.delivered/Math.max(1,Math.min(r.workers,cap.food));const n=Math.min(available,cap.food,Math.ceil(f.demand/Math.max(1e-9,perWorker)));assigned.food=n;available-=n;}
   let serviceCarriers=0;
   if(seven&&r.civilians>0&&available){
     for(const service of bakeries.get(r.id)){if(!available)break;const need=r.civilians*p.civilConsumption*120;if(service.raw()+service.inventory()<need&&stock(r,'food')>p.civilConsumption*r.civilians*dt){serviceCarriers++;available--;service.deliver(1,dt*factor(r,'transport.service'),r.dist.food*(r.buildings.depot?.65:1));}}
   }
   if(thirty&&available>0){const hh='household:'+r.id,upkeep=upkeepBooks.get(r.id).outstanding(),reserve={food:foodRisk(r).required,wood:upkeep.wood};
    for(const service of civicCounters.get(r.id)){if(!available)break;const d=service.def(),demand=Math.min(Math.floor(r.civicNeed[service.type]),Math.floor(l.stock(hh,'gold')/d.price));if(demand>0&&service.missing(demand,reserve)){serviceCarriers++;available--;service.deliver(1,dt,r.dist.food*(r.buildings.depot?.65:1),demand,reserve,factor(r,'transport.service'));}}
   }
   let merchants=0,dedicated=forty?Math.min(r.traders,four.slots(r,'market')):0;if(forty)r.traderSlotsAssigned=dedicated;if(four&&available>0){merchants=Math.min(available,Math.max(0,four.slots(r,'market')-dedicated));available-=merchants;}
   const carrierBefore=sixteen?r.tradeFlow.carrierWorkerSeconds:0;if(ten)carryTrades(r,merchants+dedicated,dedicated);
   let maintenanceWorkers=0;
   if(sixteen&&available>0){const book=upkeepBooks.get(r.id);if(book.fundedWork()>=dt*maintenanceRules.workFraction*factor(r,'maintenance.repair')){maintenanceWorkers=1;available--;const paid=book.repair(1,dt,factor(r,'maintenance.repair'));for(const [k,n] of Object.entries(paid))r.consumed[k]+=n;}}
   let relayCarriers=0,relayGather=false;const relay=relayFor(r);
   if(relay&&available>0){const n=Math.min(available,cap.wood+cap.stone),w=Math.min(cap.wood,Math.ceil(n/2)),st=Math.min(cap.stone,n-w),count=w+st;if(count>0){const net=natural.get(r.id),q=k=>({...resourceDelivery(r,k),distanceFactor:1}),short=k=>({...q(k),dropDistance:relay.distance});
      const direct=(net.forecast('wood',w,q('wood'))+net.forecast('stone',st,q('stone')))/count,local=(net.forecast('wood',w,short('wood'))+net.forecast('stone',st,short('stone')))/count;
      const plan=carrierPlan({workers:count,slots:four.slots(r,'depot'),directRate:direct,shortRate:local,cartRate:relay.ratePerCarrier(factor(r,'transport.cart')),pending:relay.inventory('wood')+relay.inventory('stone')});relayCarriers=plan.carriers;relayGather=relayCarriers>0&&!plan.pendingDelivery;available-=relayCarriers;}else if(thirtythree&&four.slots(r,'depot')>0&&(relay.inventory('wood')+relay.inventory('stone'))>0){relayCarriers=1;available--;}}
   let workshopWorkers=0;
   if(twentyfour&&available>0){const y=yardFor(r),site=sites.get(r.id),slots=Math.max(0,four.slots(r,'depot')-relayCarriers),speed=factor(r,'production.workshop');
    if(y&&slots>0){const raw=site&&construction>0?['wood','stone','iron'].reduce((sum,k)=>sum+l.stock(site.rawId,k)*constructionRules.preparationWorkerSecondsPerUnit[k],0):0;
     if(raw>1e-9){workshopWorkers=Math.min(available,slots,Math.ceil(raw/(dt*p.workFraction*speed)));available-=workshopWorkers;y.prepareSite(site,workshopWorkers,dt,slots,speed);}
     else if(r.stage<5&&r.project?.type!=='upgrade'&&!foodRisk(r).risky){const target=e04config.seatUpgrade[r.stage+1]||{},reserve=upkeepBooks.get(r.id).outstanding();const needed=['wood','stone','iron'].reduce((sum,k)=>sum+Math.min(Math.max(0,(target[k]||0)-l.stock(y.account,k)),Math.max(0,stock(r,k)-(reserve[k]||0)))*constructionRules.preparationWorkerSecondsPerUnit[k],0);if(needed>1e-9){workshopWorkers=Math.min(available,slots,Math.ceil(needed/(dt*p.workFraction*speed)));available-=workshopWorkers;y.prepare(workshopWorkers,dt,slots,target,reserve,speed);}}
    }
   }
   if(twentyseven&&(industrialDeliveryActive||workshopWorkers>0)){const y=yards.get(r.id);if(y)y.serviceActiveSeconds=(y.serviceActiveSeconds||0)+dt;}
   for(let i=0;i<available;i++){
     const cand=workforceKeys.filter(k=>assigned[k]<cap[k]).sort((a,b)=>(w[workforceKeys.indexOf(b)]*(1+Math.max(0,targets[b]-stock(r,b))/targets[b])/(1+assigned[b]))-(w[workforceKeys.indexOf(a)]*(1+Math.max(0,targets[a]-stock(r,a))/targets[a])/(1+assigned[a])));
     if(cand.length)assigned[cand[0]]++;
   }
   r.workerJobs={...assigned,...(thirtytwo?{explorers}:{}),carriers:Object.keys(mineJobs).length,construction:four?construction:r.project?2:0,...(four?{merchants}:{}),...(five?{instructors}:{}),...(seven?{serviceCarriers}:{}),...(sixteen?{maintenanceWorkers}:{}),...(twenty?{relayCarriers}:{}),...(twentyfour?{workshopWorkers}:{})};
   if(thirtythree)r.idleWorkerSeconds+=Math.max(0,r.workers-Object.values(r.workerJobs).reduce((n,v)=>n+v,0))*dt;
   for(const k of workforceKeys){
     if(twelve){if(thirteen&&k==='food'){const additional=assigned.food-forageAssigned-farmAssigned-fishAssigned,extraForage=Math.min(additional,Math.max(0,r.naturalSlots.food-forageAssigned));forageAssigned+=extraForage;
       const extraFish=twentyeight?Math.min(additional-extraForage,Math.max(0,r.fishWorkSlots-fishAssigned)):0;fishAssigned+=extraFish;farmAssigned+=additional-extraForage-extraFish;
       if(twentyeight){const fish=natural.get(r.id).gather('fish',fishAssigned,dt,fishDelivery(r));r.fishingWorkers=fish.assigned;r.fishingWorkerSeconds+=fish.assigned*dt;if(fish.delivered){l.add(r.id,'food',fish.delivered,'delivered coastal fishing');r.produced.food+=fish.delivered;r.fishingProduced+=fish.delivered;}}
       const z=natural.get(r.id).gather('food',forageAssigned,dt,resourceDelivery(r,'food'));if(z.delivered){l.add(r.id,'food',z.delivered,'delivered forage');r.produced.food+=z.delivered;}
       let left=farmAssigned,plan=null;if(twentynine){const fs=[...cropFarms.get(r.id).values()];for(const crop of fs)crop.distance=r.dist.food*(r.buildings.depot?.65:1);plan=allocateCropWork(fs,farmAssigned,dt,cropRates(r),plantAllowed);const employed=[...plan.values()].reduce((a,b)=>a+b,0),spare=farmAssigned-employed;farmAssigned=employed;left=employed;
        assigned.food-=spare;r.workerJobs.food=assigned.food;
        for(let j=0;j<spare;j++){const cand=['wood','stone'].filter(k=>assigned[k]<cap[k]).sort((a,b)=>(w[workforceKeys.indexOf(b)]*(1+Math.max(0,targets[b]-stock(r,b))/targets[b])/(1+assigned[b]))-(w[workforceKeys.indexOf(a)]*(1+Math.max(0,targets[a]-stock(r,a))/targets[a])/(1+assigned[a])));if(cand.length){assigned[cand[0]]++;r.workerJobs[cand[0]]=assigned[cand[0]];}}
       }if(seventeen)r.lastFarmStaff=farmAssigned;
       for(const crop of cropFarms.get(r.id).values()){crop.distance=r.dist.food*(r.buildings.depot?.65:1);const n=plan?plan.get(crop):Math.min(left,crop.plots.length),seedBefore=crop.seedUsed,harvestBefore=crop.harvested;left-=n;const rates=cropLocalRates(r,crop);r.produced.food+=crop.step(n,dt,rates,plantAllowed);r.consumed.food+=crop.seedUsed-seedBefore;
        if(thirtyfour&&millNear(r.farmPositions[crop.field],r.millSites,millRules)){millFarmWorkers+=n;r.millServedWorkerSeconds+=n*dt;if(policyMode!=='E34a')r.millExtraHarvest+=(crop.harvested-harvestBefore)*(1-1/millRules.multiplier); }}
     }else{const q=twenty&&k!=='food'?{...resourceDelivery(r,k),distanceFactor:1,...(relayGather?{dropDistance:relay.distance,routeId:'relay'}:{routeId:'direct'})}:resourceDelivery(r,k);const z=natural.get(r.id).gather(k,assigned[k],dt,q,k==='food'?farmExtras(r):[]);if(z.delivered){if(twenty&&k!=='food'&&relayGather)relay.receiveGathered(k,z.delivered);else{l.add(r.id,k,z.delivered,'delivered geographic production');r.produced[k]+=z.delivered;}}}continue;}
     const distance=r.dist[k]*(r.buildings.depot?.65:1);
     const eff=k==='food'&&r.buildings.farm?mparams.building.farm.effByLevel[r.levels.farm-1]:1;
     const cycle=p.carry/(p.production[k]*eff)+2*distance/p.speed;
     r.progress[k]+=assigned[k]*dt*p.workFraction/cycle;
     const lots=Math.floor(r.progress[k]);if(lots){r.progress[k]-=lots;const amount=lots*p.carry;l.add(r.id,k,amount,'delivered production');r.produced[k]+=amount;}
   }
   if(relay&&relayCarriers){const received=relay.haul(relayCarriers,dt,four.slots(r,'depot'),factor(r,'transport.cart'));for(const [k,n] of Object.entries(received))r.produced[k]+=n;}
   for(const [k,n] of Object.entries(mineJobs)){
    const id=r.id+':'+k,st=mstat[id];r.mined[k]+=e.extract(id,r.id,n,dt*p.workFraction,factor(r,'extraction.'+k));
    if(st.next<=time&&l.stock('mine:'+id,k)>=mparams.mine.carry){let q=e.dispatch(id,r.id,mparams.mine.carry,time,'carrier:'+k,factor(r,'transport.mine'));st.next=time+2*r.dist[k]/mparams.mine.walkSpeed/factor(r,'transport.mine');}
   }
   e.deliver(time);
   const civilianNeed=r.civilians*p.civilConsumption*dt;
   const demand=dt*((r.workers+(forty?r.traders:0))*p.workerConsumption+r.military*p.soldierConsumption+(seven?0:r.civilians*p.civilConsumption))+(five?pops.get(r.id).upkeep(dt).traineeFood:0);
   const got=costSink(r,'food',demand,'daily food');let shortage=got+1e-8<demand,serviceStaff=0,civicStaff={shop:0,inn:0};
   if(seven){
     let outstanding=civilianNeed,staffLeft=r.civilians;const hh='household:'+r.id;
     r.civilFoodDemand+=civilianNeed;
     for(const service of bakeries.get(r.id)){
       const wage=foodRules.wageGoldPerWorkerSecond*dt;
       const staff=service.raw()>0?Math.min(staffLeft,serviceSlotsFor(r,service,foodRules.staffSlots),Math.floor(stock(r,'gold')/wage)):0;
       if(staff){serviceStaff+=staff;const pay=staff*wage;l.transfer(r.id,hh,'gold',pay,'bakery wages');r.bakeryWages+=pay;r.employmentWages+=pay;staffLeft-=staff;const lossBefore=service.scrap;service.process(staff,dt*factor(r,'production.service'),serviceSlotsFor(r,service,foodRules.staffSlots));r.consumed.food+=service.scrap-lossBefore;}
       const meal=service.purchase(hh,outstanding);if(thirtynine){service.lastStaff=staff;service.lastServed=meal.consumed;}outstanding=Math.max(0,outstanding-meal.consumed);r.preparedCivilFood+=meal.consumed;r.serviceGold+=meal.gold;r.serviceVisits+=meal.consumed/p.service.food;if(thirty)r.bakeryVisits+=meal.consumed/p.service.food;r.consumed.food+=meal.consumed;
     }
     const raw=costSink(r,'food',outstanding,'civilian ration');r.rawCivilFood+=raw;r.unmetCivilFood+=outstanding-raw;if(raw+1e-8<outstanding)shortage=true;
     if(thirty){for(const v of civicCounters.get(r.id)){const type=v.type,z=v.serve(hh,r.civicNeed[type],Math.min(staffLeft,serviceSlotsFor(r,v,civicRules.staffSlots)),dt,factor(r,'production.service'),serviceSlotsFor(r,v,civicRules.staffSlots));staffLeft-=z.staff;civicStaff[type]+=z.staff;r.civicNeed[type]=Math.max(0,r.civicNeed[type]-z.visits);r.civicVisits[type]+=z.visits;r.civicSales[type]+=z.gold;r.civicWages[type]+=z.wages;r.serviceVisits+=z.visits;r.serviceGold+=z.gold;r.employmentWages+=z.wages;for(const [k,n] of Object.entries(z.consumed))r.consumed[k]+=n;}}

   }
   if(shortage)r.foodShortSeconds+=dt;
   if(sixteen){const book=upkeepBooks.get(r.id),ratio=(n,d)=>d>0?Math.min(1,n/d):0,activeTrade=(r.tradeFlow.carrierWorkerSeconds-carrierBefore)/dt;
     book.advance(dt,{camp:Number(!!r.buildings.camp),house:ratio(r.civilians+r.workers+r.military, housing(r)+four.metrics(r,time).civilHousingSlots),farm:ratio(farmAssigned,farmSlots(r)),...(thirtyfour?{mill:ratio(millFarmWorkers,farmSlots(r))}:{}),...(twentyeight?{fish:ratio(fishAssigned,r.fishWorkSlots)}:{}),market:ratio(activeTrade,four.slots(r,'market')),bakery:ratio(serviceStaff,serviceTotal(r,'bakery',foodRules.staffSlots)),...(thirty?{shop:ratio(civicStaff.shop,serviceTotal(r,'shop',civicRules.staffSlots)),inn:ratio(civicStaff.inn,serviceTotal(r,'inn',civicRules.staffSlots))}:{}),depot:ratio(twenty?relayCarriers+(twentyfour?workshopWorkers:0):serviceCarriers+activeTrade+Object.keys(mineJobs).length+construction,four.slots(r,'depot')),barracks:ratio(forty?pops.get(r.id).queue.filter(q=>q.kind==='military'&&q.variant!=='guard').length:pops.get(r.id).count('military'),serviceTotal(r,'barracks',2)),...(forty?{guardhouse:ratio(pops.get(r.id).queue.filter(q=>q.variant==='guard').length,serviceTotal(r,'guardhouse',1)),tradehouse:ratio(pops.get(r.id).count('trader')+r.traderSlotsAssigned,serviceTotal(r,'tradehouse',1)+four.slots(r,'market'))}:{})});
     r.maintenanceDue=book.due.wood;r.maintenancePaid=book.paid.wood;
   }else{const maintenance=Object.entries(r.buildings).reduce((s,[k,n])=>s+n*p.buildings[k].maintenance,0)*dt/3600;
   r.maintenanceDue+=maintenance;r.maintenancePaid+=costSink(r,'wood',maintenance,'building maintenance');}
   if(r.civilians<(four?four.metrics(r,time).civilHousingSlots:r.buildings.house*12)&&stock(r,'food')>r.workers*35&&time%60===0){
    if(five){const m=four.metrics(r,time),vacancies=Math.max(0,resourceCap(r,'food')+resourceCap(r,'wood')+resourceCap(r,'stone')+four.slots(r,'market')-r.workers-pops.get(r.id).count('worker')),civilJobs=(r.buildings.farm+r.buildings.market+r.buildings.bakery+(thirty?r.buildings.shop+r.buildings.inn+r.buildings.fish:0))*2;
      if((vacancies>0||r.civilians<civilJobs)&&foodForecast(r).margin>p.civilConsumption&&stock(r,'food')>=p.civilMigration.foodPerArrival&&(!fourteen||!foodRisk(r,r.workers,p.civilConsumption,p.civilMigration.foodPerArrival).risky)){costSink(r,'food',p.civilMigration.foodPerArrival,'immigration');pops.get(r.id).arrive(1,Math.max(0,m.civilHousingSlots-r.civilians));}}
    else{costSink(r,'food',p.civilMigration.foodPerArrival,'immigration');r.civilians++;}
   }
   const hh='household:'+r.id;
   if(five){const d=r.demographics,u=pops.get(r.id).upkeep(dt);d.militaryWagesDue+=u.gold;if(six){const w=wageBooks.get(r.id);w.accrue(hh,u.gold,time);w.settle();d.militaryWagesDue=w.due;d.militaryWagesPaid=w.paid;}else{const wages=Math.min(stock(r,'gold'),u.gold);if(wages>0)l.transfer(r.id,hh,'gold',wages,'military wages');d.militaryWagesPaid+=wages;}d.militaryRepairDue+=u.wood;d.militaryRepairPaid+=costSink(r,'wood',u.wood,'military repair');}
   if(fortytwo){const w=workerWages.get(r.id),amount=activePayroll(r.workers,r.workerJobs,dt,workerPayrollRules.goldPerWorkerHour)+(r.traderWorkSeconds-traderBefore)*workerPayrollRules.goldPerWorkerHour/3600;w.accrue(hh,amount,time);w.settle();r.workerPayroll={due:w.due,paid:w.paid,debt:w.owed()};}
   const employers=r.buildings.farm+r.buildings.market+r.buildings.bakery;
   const jobs=Math.min(r.civilians,employers*2,Math.floor(stock(r,'gold')));
   if(!seven&&jobs&&time%60===0){l.transfer(r.id,hh,'gold',jobs,'civil wages');r.employmentWages+=jobs;}
   if(!seven&&r.buildings.bakery&&time%60===0){const n=Math.min(r.civilians,r.buildings.bakery*6,Math.floor(l.stock(hh,'gold')/p.service.gold),Math.floor(stock(r,'food')/p.service.food));if(n){l.transfer(hh,r.id,'gold',n*p.service.gold,'bakery sales');costSink(r,'food',n*p.service.food,'bakery ingredients');r.serviceVisits+=n;r.serviceGold+=n*p.service.gold;}}
 }
 function market(){
  const capacity=four?Object.fromEntries(realms.map(r=>[r.id,((r.workerJobs.merchants||0)+(forty?r.traderSlotsAssigned:0))*p.tradeLot])):null;
  const carrierFree=ten?Object.fromEntries(realms.map(r=>[r.id,(r.workerJobs.merchants||0)+(forty?r.traderSlotsAssigned:0)])):null;
  if(ten)for(const c of contracts.values())carrierFree[c.carrier]--;
  if(seventeen)for(const r of realms){r.marketSignals={unserved:0,active:[...contracts.values()].filter(c=>c.carrier===r.id).length};}
  function signalBlocked(ask,bid,k,price){if(!seventeen||ask.realm===bid.realm||ask.amount<p.tradeLot||bid.amount<p.tradeLot||l.stock(ask.realm,k)<p.tradeLot||l.stock(bid.realm,'gold')<price)return;for(const id of [ask.realm,bid.realm]){const r=realmById(id);if(r&&carrierFree[id]<=0&&r.workerJobs.merchants>0)r.marketSignals.unserved=Math.max(r.marketSignals.unserved,Math.min(ask.amount,bid.amount));}}
  // Policy declares offers and requests from its own information only. The market sees announcements.
  for(const k of ['food','wood','stone','iron']){
   const offers=[],requests=[];
   for(const r of realms.filter(q=>q.buildings.market)){
    const need=(four?e04config.seatUpgrade[r.stage+1]:p.upgrade[r.stage])?.[k]||0,target=thirtyfive&&['wood','stone'].includes(k)?marketMaterialTarget(r.rawCollectionPlan[k],100):(policyMode==='E14'||fifteen)&&k==='food'?Math.max(need,foodRisk(r).required):Math.max(100,need,k==='food'?r.workers*80:0,fourteen&&k==='food'?foodRisk(r).required:0);
    const n=stock(r,k);if(n>target+((policyMode==='E14'||fifteen)&&k==='food'?p.tradeLot:100))offers.push({realm:r.id,r:k,amount:n-target});else{const pending=incoming(r.id,k)+(thirtyfive&&['wood','stone'].includes(k)?relayFor(r)?.inventory(k)||0:0);if(n+pending+50<target)requests.push({realm:r.id,r:k,amount:target-n-pending});}
   }
   const reserve=l.stock('exchange',k),money=l.stock('exchange','gold');
   if(reserve>=p.tradeLot)offers.push({realm:'exchange',r:k,amount:reserve});
   if(money>=10)requests.push({realm:'exchange',r:k,amount:Math.max(0,250-reserve-incoming('exchange',k))});
   const demand=requests.reduce((n,x)=>n+x.amount,0),supply=offers.reduce((n,x)=>n+x.amount,0);
   const price=Math.max(1,Math.round(quoteTrade(p.marketBaseGold,demand,supply)));
   for(const bid of requests)for(const ask of offers){
    if(bid.amount<p.tradeLot)break;
    if(capacity&&((capacity[ask.realm]??Infinity)<p.tradeLot||(capacity[bid.realm]??Infinity)<p.tradeLot)){signalBlocked(ask,bid,k,price);continue;}
    let amount=0;
    if(ten){if(ask.realm===bid.realm||ask.amount<p.tradeLot)continue;const carrier=carrierFree[ask.realm]>0?ask.realm:carrierFree[bid.realm]>0?bid.realm:null;if(!carrier){signalBlocked(ask,bid,k,price);continue;}
     const id='trade:'+nextContract,c=new TradeContract(l,id,ask.realm,bid.realm,k,p.tradeLot,price,routeDistance(ask.realm,bid.realm),tradeRules);if(!c.reserve())continue;if(traceTrade){const a=realmById(ask.realm),b=realmById(bid.realm);tradeEvents.push({kind:'reserve',time:simTime,id,cargo:k,qty:c.quantity,price,seller:ask.realm,buyer:bid.realm,sellerStockAfter:stock(a||{id:ask.realm},k),buyerStock:stock(b||{id:bid.realm},k),sellerRawNeed:a?.rawCollectionPlan?.[k]?.rawRequired??null,buyerRawNeed:b?.rawCollectionPlan?.[k]?.rawRequired??null,sellerIntent:a?.investmentIntent?.[k]||0,buyerIntent:b?.investmentIntent?.[k]||0,sellerProject:a?.project?.type||null,buyerProject:b?.project?.type||null});}nextContract++;c.carrier=carrier;contracts.set(id,c);carrierFree[carrier]--;realmById(carrier).tradeFlow.contractsStarted++;amount=p.tradeLot;
    }else amount=transferLot(l,ask,bid,price,p.tradeLot);
    if(!amount)continue;ask.amount-=amount;bid.amount-=amount;if(capacity){if(ask.realm in capacity)capacity[ask.realm]-=amount;if(bid.realm in capacity)capacity[bid.realm]-=amount;}
    if(!ten){const a=realms.find(r=>r.id===ask.realm),b=realms.find(r=>r.id===bid.realm);
    if(a){a.trade.sold[k]+=amount;a.trade.earned+=price;}if(b){b.trade.bought[k]+=amount;b.trade.paid+=price;}}
   }
   if(thirtythree&&(['wood','stone'].includes(k)||(thirtyseven||thirtyeight)&&k==='food')){const publicBids=requests.map(b=>({realm:b.realm,amount:b.amount,funded:Math.floor(l.stock(b.realm,'gold')/price)*p.tradeLot}));for(const r of realms)if(r.buildings.market)r.marketDemand[k]=fundedPublishedQuantity(publicBids,r.id);}
  }
 }
 const saveSignature=()=>digest([p,mparams,e04config,populationRules,foodRules,constructionRules,tradeRules,siteRules,cropRules,maintenanceRules,shockRules,require('./readiness-parameters-e11.json'),...(twenty?[depotRules]:[]),...(twentytwo?[require('./readiness-parameters-e22.json')]:[]),...(twentythree?[[...research].map(([id,v])=>[id,v.effects])]:[]),...(twentyfour?['E24-material-yard',p.workFraction]:[]),...(twentyfive?['E25-demand-aware-sowing']:[]),...(twentysix?[require('./readiness-parameters-e26.json')]:[]),...(twentyseven?['E27-active-industrial-service']:[]),...(twentyeight?[fishRules]:[]),...(twentynine?['E29-actual-crop-work']:[]),...(thirty?[civicRules]:[]),...(thirtytwo?[finiteRules,policyMode]:[]),...(thirtythree?['E33-demand-aware-raw-assignment']:[]),...(thirtyfour?[millRules]:[]),...(thirtyfive?['E35-aligned-market-reserve']:[]),...(thirtysix?['E36-proven-industrial-capacity']:[]),...(thirtyseven?['E37-demand-aware-employment']:[]),...(thirtyeight?['E38-demand-aware-food',policyMode]:[]),...(thirtynine?[serviceTierRules]:[]),...(forty?[unitRules]:[]),...(fortytwo?[workerPayrollRules]:[])]);
 let saved=null,restoredTime=0,executedTicks=0;
 if((saveAt!==null||resumeState)&&!nineteen)throw Error('snapshot mode requires E19');
 if(saveAt!==null&&(!Number.isInteger(saveAt)||saveAt<dt||saveAt%dt||saveAt>maxHours*3600))throw Error('invalid save time');
 function capture(){
   return pack({seed,mixedStart,policyMode,time:simTime,signature:saveSignature(),accessEvent:accessEvent?.id||null,realms,
    ...(twentythree?{researchEffects:Object.fromEntries([...research].map(([id,v])=>[id,v.effects]))}:{}),ledger:own(l),economy:{mines:[...e.mines].map(([id,m])=>[id,own(m,['p'])]),shipments:e.shipments,inFlightIds:[...e.inFlight].map(q=>q.id),carriers:[...e.carriers],next:e.next},
    controller:four.saveState(),mstat,nextSite,nextContract,checkpoints,foodEvents,...(traceTrade?{tradeEvents}:{}),
    ...(thirty?{civicCounters:[...civicCounters].map(([id,vs])=>[id,vs.map(v=>own(v,['l','p']))])}:{}),population:[...pops].map(([id,v])=>[id,own(v,['realm','rules'])]),wages:[...wageBooks].map(([id,v])=>[id,own(v,['ledger'])]),...(fortytwo?{workerWages:[...workerWages].map(([id,v])=>[id,own(v,['ledger'])])}:{}),
    bakeries:[...bakeries].map(([id,vs])=>[id,vs.map(v=>own(v,['l','p']))]),
    sites:[...sites].map(([id,v])=>[id,own(v,['l','p'])]),contracts:[...contracts].map(([id,v])=>[id,own(v,['l','p'])]),
    natural:[...natural].map(([id,v])=>[id,{sites:v.sites,progress:[...v.progress],...(thirtytwo?{time:v.time,surveyWork:v.surveyWork}:{})}]),
    cropFarms:[...cropFarms].map(([id,vs])=>[id,[...vs].map(([aid,v])=>[aid,own(v,['l','p'])])]),
    upkeep:[...upkeepBooks].map(([id,v])=>[id,{...own(v,['l','p','embodied']),embodied:[...v.embodied]}]),...(twenty?{relays:[...relays].map(([id,v])=>[id,own(v,['l','p'])])}:{}),...(twentyfour?{yards:[...yards].map(([id,v])=>[id,own(v,['l','p'])])}:{})});
 }
 function restore(s){
   if(s.seed!==seed||s.mixedStart!==mixedStart||s.policyMode!==policyMode||s.signature!==saveSignature()||!Number.isInteger(s.time)||s.time%dt||s.time>maxHours*3600)throw Error('save context mismatch');
   if(s.realms.length!==realms.length)throw Error('realm count mismatch');
   for(let i=0;i<realms.length;i++){if(realms[i].id!==s.realms[i].id)throw Error('realm identity mismatch');for(const k of Object.keys(realms[i]))delete realms[i][k];Object.assign(realms[i],s.realms[i]);}
   Object.assign(l,s.ledger);l.accounts=Object.assign(Object.create(null),l.accounts);l.open=Object.assign(Object.create(null),l.open);
   e.mines=new Map(s.economy.mines.map(([id,v])=>[id,hydrate(Mine,v,{p:mparams})]));e.shipments=s.economy.shipments;const ships=new Map(e.shipments.map(q=>[q.id,q]));e.inFlight=new Set(s.economy.inFlightIds.map(id=>{if(!ships.has(id))throw Error('missing shipment');return ships.get(id);}));e.carriers=new Map(s.economy.carriers);e.next=s.economy.next;
   four.restoreState(s.controller);Object.assign(mstat,s.mstat);nextSite=s.nextSite;nextContract=s.nextContract;checkpoints.push(...s.checkpoints);foodEvents.push(...s.foodEvents);if(traceTrade&&s.tradeEvents)tradeEvents.push(...s.tradeEvents);
   for(const [id,v] of s.population)Object.assign(pops.get(id),v);
   for(const [id,v] of s.wages)Object.assign(wageBooks.get(id),v);if(fortytwo)for(const [id,v] of s.workerWages)Object.assign(workerWages.get(id),v);
   if(thirty){civicCounters.clear();for(const [id,vs] of s.civicCounters)civicCounters.set(id,vs.map(v=>hydrate(CivicCounter,v,{l,p:civicRules})));}
   bakeries.clear();for(const [id,vs] of s.bakeries)bakeries.set(id,vs.map(v=>hydrate(FoodService,v,{l,p:foodRules})));
   sites.clear();for(const [id,v] of s.sites)sites.set(id,hydrate(ConstructionSite,v,{l,p:constructionRules}));
   contracts.clear();for(const [id,v] of s.contracts)contracts.set(id,hydrate(TradeContract,v,{l,p:tradeRules}));
   natural.clear();for(const [id,v] of s.natural)natural.set(id,hydrate(thirtytwo?FiniteResourceSites:ResourceSites,{sites:v.sites,progress:new Map(v.progress),...(thirtytwo?{time:v.time,surveyWork:v.surveyWork}:{})}));
   cropFarms.clear();for(const [id,vs] of s.cropFarms)cropFarms.set(id,new Map(vs.map(([aid,v])=>[aid,hydrate(FarmCycle,v,{l,p:cropRules})])));
   upkeepBooks.clear();for(const [id,v] of s.upkeep)upkeepBooks.set(id,hydrate(MaintenanceBook,v,{l,p:maintenanceRules,embodied:new Map(v.embodied)}));
   if(twenty){relays.clear();for(const [id,v] of s.relays)relays.set(id,hydrate(DepotRelay,v,{l,p:depotRules}));}
   if(twentyfour){yards.clear();for(const [id,v] of s.yards)yards.set(id,hydrate(MaterialYard,v,{l,p:constructionRules}));}
   accessEvent=activeAccessEvent(s.time,shockRules);if((accessEvent?.id||null)!==s.accessEvent)throw Error('save event mismatch');restoredTime=s.time;simTime=s.time;
   if(!l.check()||realms.some(r=>pops.get(r.id).total()!==r.demographics.startPopulation+pops.get(r.id).arrivals-pops.get(r.id).departures))throw Error('save conservation failed');
 }
 if(resumeState){restore(verifiedResume);if(saveAt!==null&&saveAt<=restoredTime)throw Error('save time must follow restore');}
 const marks=new Set([...([1,5,24,100,maxHours].filter(h=>h<=maxHours).map(h=>h*3600)),...extraSeconds.filter(t=>t>0&&t<=maxHours*3600)]);
 if(eighteen)for(const ev of shockRules.events)for(const t of [ev.startSeconds-dt,ev.startSeconds,ev.startSeconds+ev.durationSeconds-dt,ev.startSeconds+ev.durationSeconds,ev.startSeconds+ev.durationSeconds+cropRules.daySeconds])if(t<=maxHours*3600)marks.add(t);
 for(let t=restoredTime+dt;t<=maxHours*3600;t+=dt){
   simTime=t;executedTicks++;
   if(eighteen){const event=activeAccessEvent(t,shockRules);if(event!==accessEvent){accessEvent=event;for(const r of realms){const n=natural.get(r.id);applyAccess(n,event);r.naturalSlots=Object.fromEntries(['food','wood','stone'].map(k=>[k,n.capacity(k)]));}}}
   for(const r of realms){if(thirtytwo){const net=natural.get(r.id);net.advance(t);r.naturalSlots=Object.fromEntries(['food','wood','stone'].map(k=>[k,net.capacity(k)]));}if(policyMode==='E06'||seven)wageBooks.get(r.id).settle();policy(r,t);work(r,t);if(thirtytwo){const net=natural.get(r.id);r.naturalSlots=Object.fromEntries(['food','wood','stone'].map(k=>[k,net.capacity(k)]));}}
   if(t%60===0){market();if(fortyone)for(const r of realms)observeProvision(r.provisionHistory,{time:t,stock:stock(r,'food')},cropRules.growSeconds/factor(r,'farm.growth'));}
   if(four)for(const r of realms)four.sample(r,t,0,Object.values(r.trade.bought).reduce((n,x)=>n+x,0)+Object.values(r.trade.sold).reduce((n,x)=>n+x,0));
   if(marks.has(t)){
    if(!l.check()){const diffs=R.map(k=>{const actual=Object.values(l.accounts).reduce((n,a)=>n+a[k],0),expected=(l.open[k]||0)+l.in[k]-l.out[k];return {k,actual,expected,delta:actual-expected,totalIn:l.in[k],totalOut:l.out[k],negative:Object.entries(l.accounts).filter(([,a])=>a[k]<-1e-8).map(([id,a])=>[id,a[k]])};});throw Error('world conservation failed '+seed+' '+mixedStart+' at '+t+' '+JSON.stringify(diffs));}
    if(thirtytwo&&[...natural.values()].some(n=>!n.check()))throw Error('natural stock conservation failed');
    const world=clone({sources:l.in,sinks:l.out,initial:l.open});
    const summary=realms.map(r=>{const mines={};for(const k of ['gold','iron']){const id=r.id+':'+k,m=e.mines.get(id);const inflight=[...e.inFlight].filter(q=>q.realm===r.id&&q.r===k).reduce((v,q)=>v+q.amount,0);mines[k]={owner:m.owner,extracted:r.mined[k],atMine:l.stock('mine:'+id,k),inTransit:inflight,delivered:r.mined[k]-l.stock('mine:'+id,k)-inflight};}
      if(five){const pop=pops.get(r.id);Object.assign(r.demographics,{arrivals:pop.arrivals,departures:pop.departures,trainees:pop.queue.length,completed:{...pop.completed},training:clone(pop.queue)});if(pop.total()!==r.demographics.startPopulation+pop.arrivals-pop.departures)throw Error('population conservation failed');}
      const site=nine?sites.get(r.id):null;const openSite=site?{cost:site.cost,workDone:site.workDone,requiredWork:site.requiredWork,raw:Object.fromEntries(Object.keys(site.cost).map(k=>[k,l.stock(site.rawId,k)])),prepared:Object.fromEntries(Object.keys(site.cost).map(k=>[k,l.stock(site.readyId,k)])),delivered:site.delivered()}:null;
      const book=sixteen?upkeepBooks.get(r.id):null,relay=twenty?relays.get(r.id):null,yard=twentyfour?yards.get(r.id):null;
      return {...clone(r),...(thirtytwo?{naturalStocks:natural.get(r.id).summary()}:{}),...(thirty?{civicCounters:civicCounters.get(r.id).map(v=>({type:v.type,...(thirtynine?{assetId:v.assetId,level:four.infra.asset(v.assetId,r.id).level,slots:serviceSlotsFor(r,v,civicRules.staffSlots)}:{}),inventory:v.inventory(),delivered:{...v.delivered},consumed:{...v.consumed},visits:v.visits,sales:v.sales,wages:v.wages,transportWorkerSeconds:v.transportWorkerSeconds,serviceWorkerSeconds:v.serviceWorkerSeconds}))}:{}),...(twentyfour?{materialYard:yard?{prepared:{...yard.prepared},directPrepared:{...yard.directPrepared},fulfilled:{...yard.fulfilled},inventory:yard.inventory(),workerSeconds:yard.workerSeconds,...(twentysix?{serviceProjectSeconds:yard.serviceProjectSeconds||0}:{}) ,...(thirtysix?{provenPeak:yard.provenPeak||null}:{}) ,...(twentyseven?{serviceActiveSeconds:yard.serviceActiveSeconds||0}:{})}:null}:{}),...(twentythree?{researchEffects:research.get(r.id).effects}:{}),...(twenty?{depotRelay:relay?{gathered:{...relay.gathered},delivered:{...relay.delivered},inventory:{wood:relay.inventory('wood'),stone:relay.inventory('stone')},carrierWorkerSeconds:relay.carrierWorkerSeconds}:null}:{}),...(sixteen?{buildingMaintenance:{due:{...book.due},paid:{...book.paid},outstanding:book.outstanding(),workerSeconds:book.workerSeconds,embodied:Object.fromEntries(book.embodied)}}:{}),...(thirteen?{farmCycles:[...cropFarms.get(r.id).values()].map(f=>({plots:f.plots.map(x=>({...x})),planted:f.planted,seedUsed:f.seedUsed,harvested:f.harvested,delivered:f.delivered,fieldStock:l.stock(f.field,'food')}))}:{}),...(nine?{openSite}:{}),...(seven?{foodServices:bakeries.get(r.id).map(s=>({delivered:s.delivered,...(thirtynine?{assetId:s.assetId,level:four.infra.asset(s.assetId,r.id).level,slots:serviceSlotsFor(r,s,foodRules.staffSlots)}:{}),raw:s.raw(),prepared:s.prepared,inventory:s.inventory(),served:s.served,sales:s.sales,scrap:s.scrap}))}:{}),...(six?{payroll:{due:wageBooks.get(r.id).due,paid:wageBooks.get(r.id).paid,owed:wageBooks.get(r.id).owed()}}:{}),...(four?{assets:four.assets(r),metrics:four.metrics(r,t)}:{}),ruleset:forty?unitRules.version:thirtynine?serviceTierRules.version:thirtyeight?'E38-demand-aware-food-'+policyMode:thirtyseven?'E37-demand-aware-employment':thirtysix?'E36-proven-industrial-capacity':thirtyfive?'E35-aligned-market-reserve':thirtyfour?millRules.version+'-'+policyMode:thirtythree?'E33-demand-aware-raw-assignment':thirtytwo?finiteRules.version+'-'+policyMode:thirty?civicRules.version:twentynine?'E29-actual-crop-work':twentyeight?fishRules.version:twentyseven?'E27-active-industrial-service':twentysix?'E26-completed-industrial-service':twentyfive?'E25-demand-aware-sowing':twentyfour?'E24-material-yard-service':twentythree?'E23-research-ready-neutral':twentytwo?'E22-industrial-operational-readiness':twentyone?'E21-critical-farm-policy':twenty?depotRules.version:nineteen?'E19-resumable-state':eighteen?shockRules.version:seventeen?'E17-post-stage-opportunity-investment':sixteen?maintenanceRules.version:fifteen?'E15-established-crop-start':fourteen?'E14-near-term-food-policy':thirteen?cropRules.version:twelve?siteRules.version:eleven?'E11-commercial-operational-readiness':ten?tradeRules.version:nine?constructionRules.version:eight?'E08-marginal-investment-policy':seven?foodRules.version:six?'E06-payroll-liabilities':five?populationRules.version:four?e04config.version:p.version,stock:{...l.account(r.id)},household:l.stock('household:'+r.id,'gold'),mines};});
    const point={hours:t/3600,conserved:true,world,realms:summary,...(eighteen?{accessEvent:accessEvent?.id||null}:{}),...(ten?{tradeContracts:[...contracts.values()].map(c=>({id:c.id,seller:c.seller,buyer:c.buyer,resource:c.resource,carrier:c.carrier,quantity:c.quantity,price:c.price,delivered:c.delivered,paid:c.paid,goodsReserved:l.stock(c.goods,c.resource),goldReserved:l.stock(c.payment,'gold')}))}:{})};checkpoints.push(nineteen?clone(point):point);
   }
   if(saveAt===t){saved=capture();break;}
 }
 return {seed,mixedStart,...(improved?{policyMode}:{}),kind:'synthetic flow probe, not B83 or actual AI',checkpoints,...(traceFood?{foodEvents}:{}),...(traceTrade?{tradeEvents}:{}),...((saved||resumeState)?{executedTicks}:{}),...(saved?{snapshot:saved}:{})};
}
if(require.main===module){const h=Number(process.argv[2]||100),seeds=(process.argv[3]||'17,21,34').split(',').map(Number);const policyMode=process.argv[4]||'E02';console.log(JSON.stringify({version:policyMode==='E44'?'E44-funded-marginal-recovery':policyMode==='E43'?'E43-staffable-farm-priority':policyMode==='E42'?workerPayrollRules.version:policyMode==='E41'?'E41-observed-military-provision':policyMode==='E40'?unitRules.version:policyMode==='E39'?serviceTierRules.version:['E38','E38a'].includes(policyMode)?'E38-demand-aware-food-'+policyMode:policyMode==='E37'?'E37-demand-aware-employment':policyMode==='E36'?'E36-proven-industrial-capacity':policyMode==='E35'?'E35-aligned-market-reserve':['E34','E34a'].includes(policyMode)?millRules.version+'-'+policyMode:policyMode==='E33'?'E33-demand-aware-raw-assignment':['E32','E32a'].includes(policyMode)?finiteRules.version+'-'+policyMode:policyMode==='E30'?civicRules.version:policyMode==='E29'?'E29-actual-crop-work':policyMode==='E28'?fishRules.version:policyMode==='E27'?'E27-active-industrial-service':policyMode==='E26'?'E26-completed-industrial-service':policyMode==='E25'?'E25-demand-aware-sowing':policyMode==='E24'?'E24-material-yard-service':policyMode==='E23'?'E23-research-ready-neutral':policyMode==='E22'?'E22-industrial-operational-readiness':policyMode==='E21'?'E21-critical-farm-policy':policyMode==='E20'?depotRules.version:policyMode==='E19'?'E19-resumable-state':policyMode==='E18'?shockRules.version:policyMode==='E17'?'E17-post-stage-opportunity-investment':policyMode==='E16'?maintenanceRules.version:policyMode==='E15'?'E15-established-crop-start':policyMode==='E14a'?'E14a-forecast-only':policyMode==='E14'?'E14-near-term-food-policy':policyMode==='E13'?cropRules.version:policyMode==='E12'?siteRules.version:policyMode==='E11'?'E11-commercial-operational-readiness':policyMode==='E10'?tradeRules.version:policyMode==='E09'?constructionRules.version:policyMode==='E08'?'E08-marginal-investment-policy':policyMode==='E07'?foodRules.version:policyMode==='E06a'?'E06a-pre-policy-settlement-missing':policyMode==='E06'?'E06-payroll-liabilities':policyMode==='E05'?populationRules.version:policyMode==='E04'?e04config.version:policyMode==='E03'?'E03-workforce-policy':p.version,runs:seeds.flatMap(seed=>[true,false].map(mixedStart=>run(seed,h,{mixedStart,policyMode})))},null,2));}
module.exports={run,transferLot};
