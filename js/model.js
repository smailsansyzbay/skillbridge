(function(){
'use strict';

// Model v10 (frozen 14 Dec 2026). Decisions: B-08, B-09, F-03, F-09, F-12, F-13.
// Category ids are internal: prices = price and supplier comparison, excel = spreadsheets and price lists,
// catalog = product cards, information = competitor analysis, content = sales and ad reports (pilot).
// Volume limits are working guides proposed for the demo, not approved prices or rules.
const ranges={S:[5000,10000],M:[10000,20000],L:[20000,45000]};
const middle=level=>(ranges[level][0]+ranges[level][1])/2;
const tier=(level,limits)=>({price:middle(level),range:ranges[level],limits});
const packages={
 prices:{S:tier('S',{count:50,sources:1}),M:tier('M',{count:200,sources:3}),L:tier('L',{count:500})},
 excel:{S:tier('S',{sheets:1,charts:0}),M:tier('M',{sheets:3}),L:tier('L',{})},
 catalog:{S:tier('S',{count:10}),M:tier('M',{count:30}),L:tier('L',{count:80})},
 information:{S:tier('S',{records:20,fields:5,topics:1}),M:tier('M',{records:50,fields:10}),L:tier('L',{records:150})},
 content:{S:tier('S',{count:1}),M:tier('M',{count:5}),L:tier('L',{count:12})}
};
const config={
 modelVersion:'v10 (frozen), 14 Dec 2026',
 levels:['S','M','L'],packages,ranges,
 coreCategories:['prices','excel','catalog','information'],pilotCategories:['content'],
 popularCategories:['prices','excel','catalog'],
 // Categories with analysis are open from access level 2 (B-07, B-08).
 categoryMinAccessLevel:{prices:1,excel:1,catalog:1,information:2,content:2},
 accessLevels:{1:['S'],2:['S','M'],3:['S','M','L']},
 ndaCategories:['content'],
 // One service fee inside the client price, paid by the client (F-09): 19.05% of the client price.
 clientMarkup:0.05,performerBaseShare:0.85,serviceFeeRate:0.1905,minOrderPrice:5000,minServiceFee:950,
 // Civil-law contract withholdings, 2026, without the 30 MCI deduction (F-03). Rates to be verified against the law.
 withholding:{pension:0.10,medical:0.02,social:0.05,incomeTax:0.10,total:0.2485},
 // Payment provider tariffs, base scenario (F-12). Assumptions: no provider has confirmed them.
 cardAcceptanceRate:0.03,payoutFeeRate:0.01,payoutFeeMin:150,
 deliveryWorkingDays:3,deadlineGuide:{S:[1,1],M:[1,3],L:[5,7]},
 qaTargetWorkingDays:1,autoAcceptWorkingDays:3,payoutWorkingDays:2,freeRevisions:1,
 replacementExtraWorkingDays:2,customQuoteHours:24,
 repeatLimit:{orders:3,days:60},
 minimumAge:18,targetStaff:[2,50],
 priorityHours:24,
 // Access level rules (B-07, T-09). Pilot hypotheses of chat 7, not approved numbers of the financial model.
 // Level N opens after "tasks" accepted tasks of size "size" or larger in the category, from "clients" different
 // companies, with an average rating of at least "rating" and no lost dispute or missed deadline; or after a level assignment.
 levelRules:{2:{size:'S',tasks:3,clients:2,rating:4.5},3:{size:'M',tasks:5,clients:3,rating:4.7}},
 // One limit of active tasks for every performer: it protects clients' deadlines and does not depend on rating or level (T-12).
 activeTaskLimit:2,
 // Step windows of the order (B-10: "the offer window is limited"). Pilot hypotheses (T-15): every window is counted in
 // working days, like acceptance, payout and the dispute decision, so that a weekend never closes a step.
 stepWindows:{offersDays:{S:1,M:1,L:2},chooseDays:1,payDays:1,failureChoiceDays:2},
 extensionMaxDays:3,
 // The longest deadline a performer may offer: twice the guide of the size (B-09: S a day, M up to 3 days, L 5–7 days).
 offerDaysMax:{S:3,M:7,L:14},
 // T-15: the performer fixes the named checklist item within this many working days; after that the missed-deadline rule applies.
 revisionWorkingDays:2,
 // A refusal, a missed deadline or a lost dispute closes the history path to the next level for this many days (T-12).
 failureMarkDays:90,
 // After a declined level assignment the next attempt in the same category is possible after this many days (T-12).
 levelAssignmentRetryDays:14,
 // The admin decides a dispute within this many working days (B-11 п. 5; pilot hypothesis).
 disputeDecisionWorkingDays:2,
 // The client's own acceptance criteria become checklist items (B-10 step 5, B-17 п. 1).
 clientCriteria:{max:6,minLength:5,maxLength:200},
 // Assumptions of financial model v10, base scenario (doc. 23 and 24, F-15, F-21, F-45). Read-only reference for the pilot panel.
 modelAssumptions:{mix:{S:0.50,M:0.45,L:0.05},averageOrder:12125,disputes:0.10,refunds:0.05,ordersPerClientMonth:1.25,
  payingPerContacts:6,contacts:60,contribution:1586,disputeAdminCost:1000,clientValueNeeded:20129,clientValueBase:9738},
 exampleDate:{month:11,year:2026},
 examples:{
  excel:{level:'S',rawDates:['02.11.2026','2026/11/02','2 Nov','', '04.11.2026','2026-11-05'],
   rawAmounts:[1400,1400,850,null,1200,1600],uniqueRows:[0,2,4,5],days:[2,2,4,5]},
  information:{level:'S'},
  content:{level:'S'},
  prices:{level:'M',rows:[[450,480,460],[650,620,670],[320,350,340],[900,880,920],[1200,1150,1190]]},
  catalog:{level:'S',capacity:500}
 },
 launch:{clients:10,cases:15,onTime:80,rating:4,repeatOrders:5,repeatClients:3,months:2},
 acceptance:{duplicates:0,formatRate:1,sampleRate:0.10,grammarErrors:0,exampleCharts:3}
};
function freeze(value){
 for(const item of Object.values(value))if(item&&typeof item==='object')freeze(item);
 return Object.freeze(value);
}
// caseprice is the full amount the client pays. The performer's contract price and every withholding
// are calculated on unrounded values and rounded once, so that 15,000 gives 12,143 and 9,125.
function calculate(caseprice){
 const clientTotal=caseprice;
 const exactGross=caseprice*config.performerBaseShare/(1+config.clientMarkup);
 const performerGross=Math.round(exactGross);
 const commission=clientTotal-performerGross;
 const w=config.withholding;
 const pension=exactGross*w.pension;
 const medical=exactGross*w.medical;
 const social=(exactGross-pension)*w.social;
 const incomeTax=(exactGross-pension-medical-social)*w.incomeTax;
 const performerNet=Math.round(exactGross-pension-medical-social-incomeTax);
 const socialPayment=performerGross-performerNet;
 const withholdings={pension:Math.round(pension),medical:Math.round(medical),social:Math.round(social),incomeTax:Math.round(incomeTax)};
 const cardFee=clientTotal*config.cardAcceptanceRate;
 const payoutFee=caseprice>0?Math.max(config.payoutFeeMin,performerNet*config.payoutFeeRate):0;
 const tax=0;
 const contribution=commission-cardFee-payoutFee;
 return {caseprice,clientTotal,commission,performerGross,socialPayment,withholdings,performerNet,cardFee,payoutFee,tax,contribution};
}
const range=level=>[...ranges[level]];
const inRange=(level,price)=>Number.isSafeInteger(price)&&price>=Math.max(config.minOrderPrice,ranges[level][0])&&price<=ranges[level][1];
window.SBModel={config:freeze(config),calculate,range,inRange};
})();
