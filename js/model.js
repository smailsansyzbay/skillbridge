(function(){
'use strict';

const packages={
 excel:{S:{price:6500,hours:2,limits:{sheets:1,charts:0}},M:{price:15000,hours:5,limits:{sheets:3}},L:{price:26500,hours:9,limits:{}}},
 information:{S:{price:6500,hours:2,limits:{records:20,fields:5,topics:1}},M:{price:15000,hours:5,limits:{records:50,fields:10}},L:{price:26500,hours:9,limits:{records:150}}},
 content:{S:{price:4500,hours:1.5,limits:{count:1}},M:{price:18000,hours:6,limits:{count:5}},L:{price:42000,hours:14,limits:{count:12}}},
 prices:{S:{price:8000,hours:2,limits:{count:50,sources:1}},M:{price:16000,hours:5,limits:{count:200,sources:3}},L:{price:28000,hours:8,limits:{count:500}}},
 catalog:{S:{price:13000,hours:3,limits:{count:10}},M:{price:32000,hours:8,limits:{count:30}},L:{price:80000,hours:18,limits:{count:80}}}
};
const config={
 modelVersion:'v8.1 (IFRS), 5 Dec 2026',
 levels:['S','M','L'],packages,
 commissionRate:0.15,performerShare:0.85,selfEmployedSocialRate:0.04,
 cardAcceptanceRate:0.025,payoutFeeRate:0.007,simplifiedTaxRate:0.03,
 deliveryWorkingDays:3,qaTargetWorkingDays:1,autoAcceptWorkingDays:3,payoutWorkingDays:2,freeRevisions:1,
 replacementExtraWorkingDays:2,customQuoteHours:24,customCaseMinPrice:4500,
 selfEmploymentCode:'82990',minimumAge:18,targetStaff:[2,50],
 shortCheck:{minRating:4.75,minCases:5},secondActiveCase:{minRating:4.9},pauseBelowRating:4,
 activeCaseLimit:1,verifiedCaseLimit:2,priorityHours:24,
 referencePrices:{S:7700,M:19200,L:40600,average:20030},
 marketReference:{typicalSaving:0.20,averageSaving:0.17},
 launch:{clients:10,cases:15,onTime:80,rating:4,repeatOrders:5,repeatClients:3,months:2},
 acceptance:{duplicates:0,formatRate:1,sampleRate:0.10,grammarErrors:0,exampleCharts:3}
};
function freeze(value){
 for(const item of Object.values(value))if(item&&typeof item==='object')freeze(item);
 return Object.freeze(value);
}
function calculate(caseprice){
 const clientTotal=caseprice;
 const commission=caseprice*config.commissionRate;
 const performerGross=caseprice*config.performerShare;
 const socialPayment=performerGross*config.selfEmployedSocialRate;
 const performerNet=performerGross-socialPayment;
 const cardFee=clientTotal*config.cardAcceptanceRate;
 const payoutFee=performerNet*config.payoutFeeRate;
 const tax=commission*config.simplifiedTaxRate;
 const contribution=commission-cardFee-payoutFee-tax;
 return {caseprice,clientTotal,commission,performerGross,socialPayment,performerNet,cardFee,payoutFee,tax,contribution};
}
const range=level=>{
 const prices=Object.values(packages).map(service=>service[level].price);
 return [Math.min(...prices),Math.max(...prices)];
};
window.SBModel={config:freeze(config),calculate,range};
})();
