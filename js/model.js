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
 shortCheck:{minRating:4.75,minCases:5},secondActiveCase:{minRating:4.9},
 activeCaseLimit:1,verifiedCaseLimit:2,priorityHours:24,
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
