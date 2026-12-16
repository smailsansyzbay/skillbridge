(function(){
'use strict';

// Team financial model (60-month model, three scenarios, v4; decision of Smail, 16 Dec 2026): sheets «Assumptions»,
// «Task catalog», «Cost per task», «Break-even». Fixed package prices, no ranges and no bidding: S 7,500, M 12,500, L 35,000 ₸.
// Category ids are internal: prices = supplier and competitor prices, excel = spreadsheets, price lists and report tables,
// catalog = product cards, information = bases of potential clients or suppliers, content = texts (ad copy, a content
// plan, a commercial proposal). Five task types of the SME survey, as in the team catalog.
const packagePrice={S:7500,M:12500,L:35000};
const ranges={S:[packagePrice.S,packagePrice.S],M:[packagePrice.M,packagePrice.M],L:[packagePrice.L,packagePrice.L]};
const tier=(level,limits)=>({price:packagePrice[level],range:ranges[level],limits});
// Volumes follow the team's task catalog (sheet «Task catalog», 18 tasks). prices: S checks 5 suppliers or competitors,
// up to 30 items; M compares 10 suppliers' quotes or 5 competitors (the number of items is not set by the team); L collects
// prices of 10+ competitors × 50+ items. information: bases of 20, 50 and 150 potential clients or suppliers.
// content (texts): S ad copy, 3 posts or 1 ad; M a monthly content plan (12 topics) or a 1–2 page commercial proposal;
// the team catalog has no L text task, so content L is not offered (its limits never fit; a larger task is a custom order).
const packages={
 prices:{S:tier('S',{count:30,sources:5}),M:tier('M',{sources:10}),L:tier('L',{})},
 excel:{S:tier('S',{sheets:1,charts:0}),M:tier('M',{sheets:3}),L:tier('L',{})},
 catalog:{S:tier('S',{count:5}),M:tier('M',{count:15}),L:tier('L',{count:40})},
 information:{S:tier('S',{records:20}),M:tier('M',{records:50}),L:tier('L',{records:150})},
 content:{S:tier('S',{posts:3,topics:0,pages:0}),M:tier('M',{posts:12,topics:12,pages:2}),L:{...tier('L',{posts:-1}),available:false}}
};
const config={
 modelVersion:'team model v4, 16 Dec 2026',
 levels:['S','M','L'],packages,ranges,packagePrice,
 coreCategories:['prices','excel','catalog','information','content'],pilotCategories:[],
 popularCategories:['prices','excel','catalog'],
 // Team model: no access levels; a passed category test opens S, M and L.
 categoryMinAccessLevel:{prices:1,excel:1,catalog:1,information:1,content:1},
 accessLevels:{1:['S'],2:['S','M'],3:['S','M','L']},
 ndaCategories:[],
 // Platform commission: 20% of the package price; the student receives 80%. The client pays nothing on top.
 serviceFeeRate:0.2,performerShare:0.8,minOrderPrice:packagePrice.S,
 // Students work as self-employed (OKED 82990); the platform withholds their 4% social payments from their 80%.
 // The amount after the 4% is not shown until the team confirms the wording (the model and the slides show 6,000 / 10,000 / 28,000 ₸).
 selfEmployedSocialRate:0.04,
 // Freedom Bank tariffs used by the team model: card acquiring 2.5% of the payment, payout to the student's card 0.7%.
 cardAcceptanceRate:0.025,payoutFeeRate:0.007,
 // Simplified declaration (SNR), Almaty: 3% of the whole order value (Tax Code art. 724 p.3).
 taxRate:0.03,
 deliveryWorkingDays:3,deadlineGuide:{S:[1,1],M:[2,3],L:[5,5]},deadlineHoursS:24,
 qaTargetWorkingDays:1,autoAcceptWorkingDays:3,payoutWorkingDays:2,freeRevisions:1,
 replacementExtraWorkingDays:2,customQuoteHours:24,
 repeatLimit:{orders:3,days:60},
 minimumAge:18,targetStaff:[2,50],
 priorityHours:24,
 // Access level rules (B-07, T-09). Pilot hypotheses of chat 7, not part of the team model.
 // Level N opens after "tasks" accepted tasks of size "size" or larger in the category, from "clients" different
 // companies, with an average rating of at least "rating" and no lost dispute or missed deadline; or after a level assignment.
 levelRules:{2:{size:'S',tasks:3,clients:2,rating:4.5},3:{size:'M',tasks:5,clients:3,rating:4.7}},
 // One limit of active tasks for every performer: it protects clients' deadlines and does not depend on rating or level (T-12).
 activeTaskLimit:2,
 // Step windows of the order (B-10: "the offer window is limited"). Pilot hypotheses (T-15): every window is counted in
 // working days, like acceptance, payout and the dispute decision, so that a weekend never closes a step.
 stepWindows:{offersDays:{S:1,M:1,L:2},chooseDays:1,payDays:1,failureChoiceDays:2},
 extensionMaxDays:3,
 // The longest deadline a performer may offer: the package deadline of the team model (S 24 hours, M 2–3, L 5 working days).
 offerDaysMax:{S:1,M:3,L:5},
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
 // Team model, base scenario (sheets «Assumptions», «Break-even», «Summary»). Read-only reference for the pilot panel.
 modelAssumptions:{mix:{S:0.18,M:0.64,L:0.18},averageOrder:15682,refunds:0.03,ordersPerClientMonth:1.9,
  contribution:2109,breakEvenOrders:345,breakEvenClients:182,paybackMonth:23,npv:21.6e6,npvRate:0.2575,
  initialCapital:3811536,founders:7,
  // Kept for the existing panel functions; the team model has no dispute cost and no contact funnel.
  disputes:0,disputeAdminCost:0,payingPerContacts:null,contacts:null},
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
// caseprice is the package price the client pays. Commission 20%, the student 80%; acquiring 2.5% of the payment,
// payout fee 0.7% of the student's 80%, simplified tax 3% of the whole order. Contribution = commission − these costs.
function calculate(caseprice){
 const clientTotal=caseprice;
 const commission=Math.round(caseprice*config.serviceFeeRate);
 const performerGross=clientTotal-commission;
 const performerNet=performerGross;
 const socialPayment=0;
 const withholdings={};
 const cardFee=clientTotal*config.cardAcceptanceRate;
 const payoutFee=caseprice>0?performerNet*config.payoutFeeRate:0;
 const tax=clientTotal*config.taxRate;
 const contribution=commission-cardFee-payoutFee-tax;
 return {caseprice,clientTotal,commission,performerGross,socialPayment,withholdings,performerNet,cardFee,payoutFee,tax,contribution};
}
const range=level=>[...ranges[level]];
const inRange=(level,price)=>Number.isSafeInteger(price)&&price>=Math.max(config.minOrderPrice,ranges[level][0])&&price<=ranges[level][1];
window.SBModel={config:freeze(config),calculate,range,inRange};
})();
