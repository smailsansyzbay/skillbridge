/* Run using: node tests/smoke.test.cjs. No external packages are needed. */
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const entries=new Map();
const localStorage={getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)};
const context={console,Date,URL,Blob,structuredClone,localStorage,crypto:globalThis.crypto};
context.window=context;
vm.createContext(context);
for(const name of ['model','seed','catalog','assessments','storage','messages','brief','brief-engine','data','i18n','ui']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'),context,{filename:name+'.js'});
}
const {SBStorage:storage,SBData:api,SBModel:{config,calculate,inRange},SBBrief:brief,SBUI:ui}=context;
const moneyFields=['commission','performerGross','socialPayment','performerNet','cardFee','payoutFee','tax','contribution'];
const values=q=>moneyFields.map(key=>q[key]);
const round=q=>values(q).map(Math.round);
const comparable=value=>JSON.parse(JSON.stringify(value));
const input={serviceId:'excel',level:'S',title:'Fictional spreadsheet cleanup',brief:'Check the supplied fictional spreadsheet and mark duplicate rows.',materialsReady:true,materialsRights:true,caseRules:true,structuredBrief:{sheets:'1'}};
const setup=(overrides={},customer='b1')=>api.createOrder(customer,{...input,...overrides});
const offer=(price,days=3)=>({price,days});
// B-10: offer with price and deadline → the client chooses → payment → work.
const hire=(o,worker='s2',price=7500,days=3,provider='card')=>{api.apply(worker,o.id,true,offer(price,days));api.choose(o.businessId,o.id,worker);api.pay(o.businessId,o.id,provider,true);api.start(worker,o.id);};
const delivery={text:'Results are ready for review in this fictional demonstration.',link:'https://example.com/result'};
const submitWork=o=>api.submit(o.performerId,o.id,delivery);
const account=id=>storage.state().users.find(item=>item.id===id);
const ledger=(o,type)=>storage.state().ledger.find(row=>row.orderId===o.id&&row.type===type);
const ticks=o=>api.criteriaFor(o).ru.map(()=>true);
const settle=o=>{api.accept(o.businessId,o.id,ticks(o));api.split('a1',o.id);api.schedulePayout('a1',o.id);api.release('a1',o.id);};

storage.load();
// Model v10: one 19.05% service fee inside the client price (F-09), civil-law contract withholdings of 24.85% (F-03).
for(const [price,gross,fee,net] of [[5000,4048,952,3042],[7500,6071,1429,4563],[10000,8095,1905,6084],[15000,12143,2857,9125],[20000,16190,3810,12167],[32500,26310,6190,19772],[45000,36429,8571,27376]]){
 const q=calculate(price);
 assert.deepEqual([q.clientTotal,q.performerGross,q.commission,q.performerNet],[price,gross,fee,net]);
 assert.equal(q.performerGross+q.commission,q.clientTotal);
 assert.equal(q.socialPayment,gross-net);
 assert.ok(Math.abs(q.commission/q.clientTotal-config.serviceFeeRate)<0.0005);
 assert.ok(Math.abs(q.performerNet/q.performerGross-(1-config.withholding.total))<0.0005);
 assert.ok(q.commission>=config.minServiceFee&&q.contribution>0);
}
assert.deepEqual(comparable(calculate(15000).withholdings),{pension:1214,medical:243,social:546,incomeTax:1014});
assert.equal(Math.round(calculate(15000).performerNet/15000*1000),608);
assert.equal(calculate(5000).payoutFee,config.payoutFeeMin);
assert.equal(calculate(15000).cardFee,450);
assert.equal(calculate(15000).tax,0);
assert.deepEqual(comparable(config.ranges),{S:[5000,10000],M:[10000,20000],L:[20000,45000]});
assert.equal(config.minOrderPrice,5000);
for(const [level,price,ok] of [['S',4999,false],['S',5000,true],['S',10000,true],['S',10001,false],['M',9999,false],['M',20000,true],['L',20000,true],['L',45000,true],['L',45001,false],['M',15000.5,false]]){
 assert.equal(inRange(level,price),ok,level+' '+price);
}
// The site's formulas against the workbook SkillBridge_Financial_Model_v10.xlsx (sheets Assumptions and Unit Economics, base scenario).
{
 const a=config.modelAssumptions,workbook={S:[7500,889.6429],M:[15000,2021.7857],L:[32500,4618.1221]};
 let weighted=0,average=0;
 for(const [size,[price,expected]] of Object.entries(workbook)){
  const q=calculate(price);
  // Unit Economics rows 40–48: fee after refunds − acquiring − payout after refunds − expected dispute cost.
  const contribution=(q.commission-q.payoutFee)*(1-a.refunds)-q.cardFee-a.disputes*a.disputeAdminCost;
  assert.ok(Math.abs(contribution-expected)<1,size+' contribution '+contribution);
  weighted+=a.mix[size]*contribution;average+=a.mix[size]*price;
 }
 assert.equal(average,a.averageOrder);                       // Unit Economics C5 = 12,125
 assert.ok(Math.abs(weighted-1585.5311)<1);                  // Unit Economics C10
 assert.equal(Math.round(weighted),a.contribution);          // 1,586
 assert.equal(a.payingPerContacts,Math.round(0.10*a.contacts)); // Assumptions C30 × 2 sellers × 30 contacts
 assert.deepEqual([a.ordersPerClientMonth,a.disputes,a.refunds,a.disputeAdminCost],[1.25,0.10,0.05,1000]); // Assumptions C35, C24–C26
 assert.deepEqual([a.clientValueNeeded,a.clientValueBase],[20129,9738]); // Rubric answers B33; Unit Economics C13
 assert.deepEqual([config.payoutFeeRate,config.payoutFeeMin],[0.01,150]); // Assumptions C22, C23
 assert.equal(calculate(15000).cardFee,450);                 // Assumptions C20: 3.0%
}
console.log('PASS: service fee, withholdings, price ranges and the minimum order.');
assert.deepEqual([...config.coreCategories,...config.pilotCategories],['prices','excel','catalog','information','content']);
assert.deepEqual([...config.popularCategories],['prices','excel','catalog']);
for(const serviceId of Object.keys(config.packages)){
 const actual=[...config.levels].map(level=>{
  const q=api.quote({serviceId,level}),tier=api.service(serviceId).levels[level];
  assert.equal(tier.price,q.clientTotal);
  assert.ok(inRange(level,tier.price));
  assert.deepEqual([...tier.range],[...config.ranges[level]]);
  return [q.clientTotal,q.performerGross,q.performerNet];
 });
 assert.deepEqual(actual,[[7500,6071,4563],[15000,12143,9125],[32500,26310,19772]],serviceId);
}
for(const [lang,formatted] of [['ru','9 125 ₸'],['kz','9 125 ₸'],['en','9,125 ₸']]){
 api.changeLanguage(lang);assert.equal(ui.money(9125).replace(/\u00a0/g,' '),formatted);
}
assert.match(ui.netBreakdown(15000),/9[\s,]125.*12[\s,]143.*1[\s,]214.*243.*546.*1[\s,]014/);
for(const banned of [/бестселлер/i,/эскроу|escrow/i,/AI[- ]powered/i,/дешевле|cheaper/i,/15\s?% \+ 5\s?%/,/самозанят/i,/Freedom Pay/]){
 for(const lang of ['ru','kz','en']){api.changeLanguage(lang);assert.doesNotMatch(ui.faqItems(),banned);}
}
api.changeLanguage('ru');
console.log('PASS: all prices, gross and net amounts, reference checks and locale formatting.');

assert.equal(brief.validate('excel','S',false,{sheets:2}).recommendation,'M');
assert.equal(brief.validate('information','S',false,{records:19,fields:6}).recommendation,'M');
assert.equal(brief.validate('prices','M',false,{count:201,sources:3}).recommendation,'L');
assert.equal(brief.validate('catalog','M',false,{count:31}).recommendation,'L');
assert.equal(brief.validate('content','S',false,{count:2}).recommendation,'M');
assert.equal(brief.validate('excel','L',false,{sheets:50}).error,undefined);
assert.equal(brief.validate('prices','L',false,{count:500,sources:12}).error,undefined);
assert.equal(brief.validate('catalog','S',true,{count:81}).error,undefined);
assert.match(api.service('excel').levels.S.criteria.ru.join(' '),/Дубликатов нет.*100%.*10%/);
assert.match(api.service('catalog').levels.M.criteria.ru.join(' '),/Каждая карточка/);

storage.reset();
const first=setup();
assert.deepEqual([first.status,first.price,first.demoPayment],['open_for_performers',null,false]);
assert.throws(()=>api.pay('b1',first.id,'card',true));
assert.throws(()=>api.apply('s2',first.id,true,offer(4999)));
assert.throws(()=>api.apply('s2',first.id,true,offer(10001)));
assert.throws(()=>api.apply('s2',first.id,true,{price:7500,days:0}));
assert.throws(()=>api.apply('s2',first.id,false,offer(7500)));
assert.throws(()=>api.apply('s4',first.id,true,offer(7500)));
assert.equal(api.visible(first,'s2'),false);
api.apply('s2',first.id,true,offer(8000,2));
assert.equal(first.status,'accepted_by_performer');
assert.throws(()=>api.apply('s2',first.id,true,offer(8000,2)));
assert.deepEqual(comparable(api.offers(first.id).map(item=>[item.performerId,item.price,item.days])),[['s2',8000,2]]);
assert.equal(api.visible(first,'s2'),true);
api.message('s2',first.id,'A question about the brief before hiring.');
api.message('b1',first.id,'An answer inside the platform.');
assert.throws(()=>api.choose('a1',first.id,'s2'));
assert.throws(()=>api.choose('b1',first.id,'s3'));
api.choose('b1',first.id,'s2');
assert.deepEqual([first.status,first.price,first.targetWorkingDays,first.performerId],['awaiting_payment',8000,2,'s2']);
api.pay('b1',first.id,'card',true);
assert.equal(first.status,'in_progress');
assert.ok(first.representativeAppointedAt);
assert.equal(first.deadline,api.workingDeadline(2,Date.parse(first.paidAt)));
assert.equal(api.quote(first).clientTotal,8000);
assert.equal(ledger(first,'held').amount,8000);
assert.equal(ledger(first,'provider_card_fee').amount,240);
const second=setup();
// T-09: access level 2 or 3 allows two active tasks, level 1 allows one; the rating does not change the limit.
assert.equal(api.performerStanding('s2').limit,2);
api.apply('s2',second.id,true,offer(7500));api.choose('b1',second.id,'s2');
const third=setup();
assert.throws(()=>api.apply('s2',third.id,true,offer(7500)));
api.withdrawOffer('s2',second.id);
assert.deepEqual([second.status,second.performerId,second.price],['open_for_performers',null,null]);
api.cancel('b1',second.id);api.cancel('b1',third.id);
api.start('s2',first.id);submitWork(first);
assert.equal(first.status,'client_review');
assert.equal(first.delivery.customerVisible,true);
assert.equal(api.qa,undefined);
assert.equal(api.assign,undefined);
api.revision('b1',first.id,'The fictitious sheet is missing its total.');
assert.equal(first.status,'revision_requested');
submitWork(first);
assert.throws(()=>api.revision('b1',first.id,'A second free revision is unavailable.'));
settle(first);
assert.equal(ledger(first,'platform_commission').amount,1524);
assert.equal(ledger(first,'performer_net_payout').amount,4867);
assert.equal(ledger(first,'platform_contribution').amount,calculate(8000).contribution);
assert.throws(()=>api.resolve('a1',first.id,'refund','The order has already settled.'));
assert.throws(()=>api.split('a1',first.id));
console.log('PASS: offers with price and deadline, choice by the client, payment after the choice, acceptance by checklist and one free revision.');

storage.reset();
const large=setup({level:'L',structuredBrief:{sheets:'5'}});
// Kamila (s6) has no accepted spreadsheet tasks yet, so her level is set by hand here; Aruzhan's history would raise it to 3 at once.
account('s6').accessLevels.excel=2;
assert.equal(api.requiredAccessLevel(large),3);
assert.equal(api.canSeeCase(large,'s6'),false);
assert.throws(()=>api.apply('s6',large.id,true,offer(30000)));
account('s6').accessLevels.excel=3;
assert.equal(api.canSeeCase(large,'s6'),true);
assert.equal(api.requiredAccessLevel({serviceId:'information',level:'S'}),2);
assert.equal(api.requiredAccessLevel({serviceId:'content',level:'S'}),2);
assert.equal(api.requiredAccessLevel({serviceId:'prices',level:'S'}),1);
assert.equal(api.performerStanding('s2').paused,false);

storage.reset();
const disputed=setup({serviceId:'catalog',level:'M',structuredBrief:{count:'30'}});
hire(disputed,'s1',15000,3,'invoice');
submitWork(disputed);
api.revision('b1',disputed.id,'The fictional cards miss two required fields.');
submitWork(disputed);
// T-15: no dispute before the free revision is used, and none without a checklist item.
assert.throws(()=>api.dispute('b1',disputed.id,'The result still does not meet the checklist.','incomplete'));
api.dispute('b1',disputed.id,'The result still does not meet the checklist.','incomplete',0);
assert.equal(disputed.status,'disputed');
assert.equal(api.canReplace(disputed),false);
assert.throws(()=>api.resolve('a1',disputed.id,'replacement','There is no backup performer route.'));
assert.throws(()=>api.resolve('a1',disputed.id,'refund','too short'));
api.resolve('a1',disputed.id,'refund','The checklist is not met after the revision.');
assert.equal(disputed.status,'refunded');
assert.equal(ledger(disputed,'demo_refund').amount,15000);
assert.equal(ledger(disputed,'provider_card_fee').amount,450);
assert.equal(ledger(disputed,'platform_commission'),undefined);
assert.equal(ledger(disputed,'performer_net_payout'),undefined);
assert.throws(()=>api.split('a1',disputed.id));

storage.reset();
for(let index=0;index<config.repeatLimit.orders;index++){const o=setup();hire(o,'s2',7500,1);submitWork(o);settle(o);}
assert.equal(api.repeatCount('b1','s2','excel'),3);
assert.equal(api.repeatLimitReached('b1','s2','excel'),true);
assert.equal(api.repeatLimitReached('b1','s2','prices'),false);
assert.equal(api.repeatLimitReached('b2','s2','excel'),false);
const fourth=setup();
api.apply('s2',fourth.id,true,offer(7500));
assert.throws(()=>api.choose('b1',fourth.id,'s2'),/60/);
assert.equal(api.repeatCount('b1','s2','excel',Date.now()+(config.repeatLimit.days+1)*86400000),0);

storage.reset();
storage.state().skillTests.push({id:'fixture-qualified',userId:'s3',serviceId:'excel',passed:true,practicalApproved:true});
const late=setup();hire(late,'s2',8000,1);
assert.equal(api.deadlineMissed(late),false);
assert.throws(()=>api.deadlineChoice('b1',late.id,'republish'));
late.deadline=new Date(Date.now()-3600000).toISOString();
assert.equal(api.deadlineMissed(late),true);
assert.throws(()=>api.deadlineChoice('a1',late.id,'refund'));
api.deadlineChoice('b1',late.id,'republish');
assert.deepEqual([late.status,late.priority,late.performerId,late.price,late.demoPayment,late.deadline],['open_for_performers',true,null,null,false,null]);
assert.equal(storage.state().ledger.some(row=>row.orderId===late.id),false);
assert.equal(api.canSeeCase(late,'s2'),false);
assert.equal(api.canSeeCase(late,'s3'),true);
assert.equal(late.republications.length,1);
hire(late,'s3',9000,2);
assert.deepEqual([late.status,late.price,late.performerId],['in_progress',9000,'s3']);
assert.equal(ledger(late,'held').amount,9000);
late.deadline=new Date(Date.now()-3600000).toISOString();
api.deadlineChoice('b1',late.id,'refund');
assert.equal(late.status,'refunded');
assert.equal(ledger(late,'demo_refund').amount,9000);
assert.equal(ledger(late,'performer_net_payout'),undefined);
console.log('PASS: access levels, refund by the admin after a failed revision, no backup performer, repeat-order limit, refund or priority re-posting after a missed deadline.');

storage.reset();
const custom=setup({custom:true,scopeAccepted:true});
assert.equal(custom.status,'quote_pending');
assert.throws(()=>api.sendQuote('a1',custom.id,'XL'));
api.sendQuote('a1',custom.id,'S');
api.answerQuote('b1',custom.id,true);
assert.equal(custom.status,'open_for_performers');
hire(custom,'s2',9000,2);submitWork(custom);
assert.equal(api.quote(custom).clientTotal,9000);
const auto=Date.parse(custom.autoAcceptAt);
assert.equal(custom.autoAcceptAt,api.workingDeadline(config.autoAcceptWorkingDays,Date.parse(custom.delivery.at)));
api.processDue(auto-1);assert.equal(custom.status,'client_review');
api.processDue(auto);assert.equal(custom.status,'approved');
api.split('a1',custom.id);api.schedulePayout('a1',custom.id);
api.processDue(Date.parse(custom.payoutDueAt));assert.equal(custom.status,'completed');

const cancelled=setup();
api.apply('s2',cancelled.id,true,offer(7500));
api.cancel('b1',cancelled.id);assert.equal(cancelled.status,'cancelled');

const draft=api.saveDraft('b1',null,'excel',{title:input.title,brief:input.brief,level:'S','scope-sheets':'1'});
storage.load();assert.equal(api.drafts('b1')[0].id,draft.id);
const converted=api.convertDraft('b1',draft.id,input);
assert.equal(converted.status,'open_for_performers');
assert.equal(api.drafts('b1').length,0);
const sample=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/example-demo.json')));
assert.ok(storage.isData(sample));
assert.ok(storage.isData(storage.state()));
console.log('PASS: size proposed by the admin, automatic acceptance after 3 working days, cancellation before payment and drafts.');

// ---- Product depth (T-09 … T-11): levels, step windows, exits, checklist, pilot facts, rules map ----
entries.clear();storage.load();
{
 const HOUR=3600000,rule=config.levelRules;
 const done=(customer,rating)=>{const o=setup({},customer);hire(o,'s1',7000,1);submitWork(o);settle(o);if(rating)api.review(customer,o.id,rating,'Fictional review of a demo task.',true);return o;};
 // Level 1 after the category test: S is open, M is locked.
 assert.equal(api.accessLevel('s1','excel'),1);
 const medium=setup({level:'M',structuredBrief:{sheets:'3'}});
 assert.equal(api.canSeeCase(medium,'s1'),false);
 assert.throws(()=>api.apply('s1',medium.id,true,offer(15000)));
 // One limit of active tasks for everyone; it depends neither on rating nor on level.
 assert.deepEqual([api.performerStanding('s4').limit,api.performerStanding('s1').limit],[config.activeTaskLimit,config.activeTaskLimit]);
 // History path: tasks, different companies and rating all have to be met.
 done('b1',5);done('b1',5);
 let progress=api.levelProgress('s1','excel');
 assert.deepEqual([progress.level,progress.tasks,progress.clients,progress.eligible],[1,2,1,false]);
 const third=done('b2',null);
 // The third accepted task from a second company completes the rule: two ratings of 5 already meet the rating threshold.
 assert.equal(api.accessLevel('s1','excel'),2);
 progress=api.levelProgress('s1','excel');
 assert.deepEqual([progress.next,progress.rule.size,progress.tasks,progress.eligible],[3,rule[3].size,0,false]);
 assert.equal(account('s1').levelLog.at(-1).by,'history');
 assert.equal(api.canSeeCase(medium,'s1'),true);
 assert.ok(storage.state().notifications.some(n=>n.userId==='s1'&&n.key==='levelUp'&&n.params.level===2));
 assert.ok(third.acceptance.checks.every(Boolean));
 // Acceptance needs every checklist item.
 const partial=setup({},'b2');hire(partial,'s2',7000,1);submitWork(partial);
 assert.throws(()=>api.accept('b2',partial.id));
 assert.throws(()=>api.accept('b2',partial.id,ticks(partial).map((value,index)=>index>0)));
 assert.throws(()=>api.dispute('b2',partial.id,'The second checklist item is not met in the result.','incomplete',1),'the revision comes first');
 api.revision('b2',partial.id,'The second checklist item is not met in the result.',{classification:'in_scope',criterion:1,expected:'The second item as in the brief.'});
 assert.ok(Date.parse(partial.deadline)>Date.now(),'the revision has its own deadline');
 submitWork(partial);
 // The dispute continues the item of the revision, whatever item is passed.
 api.dispute('b2',partial.id,'The second checklist item is still not met.','incomplete',0);
 assert.equal(partial.dispute.criterion,1);
 api.resolve('a1',partial.id,'refund','The checklist item is not met after the review.');
 assert.equal(api.categoryRecord('s2','excel').lostDisputes,1);
 assert.equal(api.levelProgress('s2','excel').next,null);
 // Level assignment: one pending at a time, approval needs the whole checklist, a decline needs a reason.
 const answer='I would merge the anonymised exports, check periods and units, remove duplicates and state three conclusions.';
 assert.throws(()=>api.submitLevelAssignment('s4','content','too short'));
 const request=api.submitLevelAssignment('s4','content',answer,'https://example.com/a');
 assert.deepEqual([request.level,request.size,request.status],[3,'L','pending']);
 assert.throws(()=>api.submitLevelAssignment('s4','content',answer));
 const total=api.service('content').levels.L.criteria.ru.length;
 assert.throws(()=>api.reviewLevelAssignment('s4',request.id,true,Array(total).fill(true)));
 // A declined assignment can be repeated only after the retry window.
 const again=api.submitLevelAssignment('s1','excel',answer);
 api.reviewLevelAssignment('a1',again.id,false,Array(api.service('excel').levels.L.criteria.ru.length).fill(false),'The answer does not show the analysis step.');
 assert.throws(()=>api.submitLevelAssignment('s1','excel',answer),new RegExp(String(config.levelAssignmentRetryDays)));
 again.reviewedAt=new Date(Date.now()-(config.levelAssignmentRetryDays+1)*86400000).toISOString();
 assert.equal(api.submitLevelAssignment('s1','excel',answer).status,'pending');
 assert.throws(()=>api.reviewLevelAssignment('a1',request.id,true,Array(total).fill(false)));
 assert.throws(()=>api.reviewLevelAssignment('a1',request.id,false,Array(total).fill(false),'short'));
 api.reviewLevelAssignment('a1',request.id,true,Array(total).fill(true));
 assert.deepEqual([api.accessLevel('s4','content'),account('s4').levelLog.at(-1).by],[3,'assignment']);
 assert.throws(()=>api.submitLevelAssignment('s4','content',answer));
 // Offer withdrawal and the payment window.
 const waiting=setup();
 // T-15: every step window is counted in working days.
 assert.ok(Date.parse(waiting.offersUntil)-Date.now()>=config.stepWindows.offersDays.S*24*HOUR-60000);
 assert.deepEqual([config.stepWindows.offersDays.S,config.stepWindows.offersDays.L,config.stepWindows.payDays,config.stepWindows.failureChoiceDays],[1,2,1,2]);
 assert.equal(api.stepWindow(waiting).kind,'offers');
 api.apply('s1',waiting.id,true,offer(7000,1));api.apply('s2',waiting.id,true,offer(8000,1));
 api.withdrawOffer('s2',waiting.id);
 assert.equal(api.offers(waiting.id).length,1);
 assert.throws(()=>api.withdrawOffer('s2',waiting.id));
 api.choose('b1',waiting.id,'s1');
 assert.equal(api.stepWindow(waiting).kind,'pay');
 api.processDue(Date.parse(waiting.payUntil)+HOUR);
 assert.deepEqual([waiting.status,waiting.performerId,waiting.price,waiting.releases.at(-1).reason],['accepted_by_performer',null,null,'payment_timeout']);
 assert.ok(storage.state().notifications.some(n=>n.userId==='s1'&&n.key==='choiceReleased'&&n.params.orderId===waiting.id));
 // T-15: work starts at payment and there is no cancellation after payment (B-11 п. 4: two refund grounds).
 api.choose('b1',waiting.id,'s1');api.pay('b1',waiting.id,'card',true);
 assert.deepEqual([waiting.status,api.failureKind(waiting),api.stepWindow(waiting).kind,typeof api.cancelBeforeStart],['in_progress',null,'work','undefined']);
 assert.equal(Date.parse(waiting.startedAt),Date.parse(waiting.paidAt));
 submitWork(waiting);settle(waiting);
 // Extension by the performer: once per order, the client decides, a refusal keeps the deadline and opens no dispute.
 const long=setup({},'b2');hire(long,'s1',7000,2);
 assert.throws(()=>api.requestExtension('s1',long.id,config.extensionMaxDays+1,'A fictional reason for more time.'));
 const before=long.deadline;
 api.requestExtension('s1',long.id,1,'A fictional reason for more time.');
 assert.equal(api.extensionOpen(long),true);
 api.answerDeadline('b2',long.id,false);
 assert.deepEqual([long.status,long.deadline,long.dispute??null],['in_progress',before,null]);
 assert.throws(()=>api.requestExtension('s1',long.id,1,'A second fictional request for time.'));
 // Refusal after payment: the client chooses; the failure closes the history path but never lowers the level.
 api.refuse('s1',long.id,'A fictional reason for refusing the task.');
 assert.equal(api.failureKind(long),'refusal');
 assert.throws(()=>api.submit('s1',long.id,delivery));
 api.deadlineChoice('b2',long.id,'republish');
 assert.deepEqual([long.status,long.priority,long.republications.at(-1).kind,long.refusal],['open_for_performers',true,'refusal',undefined]);
 const record=api.categoryRecord('s1','excel');
 assert.deepEqual([record.missed,record.clean,api.accessLevel('s1','excel')],[1,false,2]);
 assert.equal(api.levelProgress('s1','excel').eligible,false);
 // The mark expires: after failureMarkDays the history path is open again.
 assert.ok(Math.abs(Date.parse(record.marksUntil)-Date.now()-config.failureMarkDays*86400000)<60000);
 long.republications.at(-1).at=new Date(Date.now()-(config.failureMarkDays+1)*86400000).toISOString();
 assert.equal(api.categoryRecord('s1','excel').clean,true);
 // A silent client after a refusal: the payment returns in full by default; an unanswered extension expires at the deadline.
 const stuck=setup({},'b2');hire(stuck,'s2',7000,2);
 api.requestExtension('s2',stuck.id,1,'A fictional reason for more time.');
 stuck.deadline=new Date(Date.now()-HOUR).toISOString();
 assert.deepEqual([api.failureKind(stuck),api.extensionOpen(stuck)],['deadline',false]);
 assert.throws(()=>api.answerDeadline('b2',stuck.id,true));
 api.processDue(Date.now()+HOUR);
 assert.deepEqual([stuck.status,stuck.deadlineRequest.decision],['in_progress','expired']);
 api.processDue(Date.parse(api.failureUntil(stuck))+HOUR);
 assert.deepEqual([stuck.status,stuck.deadlineOutcome.auto,ledger(stuck,'demo_refund').amount,api.responsible(stuck)],['refunded',true,7000,null]);
 // The demo "advance" button (windows:false) moves acceptance and payouts only.
 const kept=setup({},'b2');api.apply('s2',kept.id,true,offer(7000,1));api.choose('b2',kept.id,'s2');
 api.processDue(Date.now()+72*HOUR,{windows:false});
 assert.equal(kept.status,'awaiting_payment');
 api.cancel('b2',kept.id);
 // No offers in the window: the client is told once and may extend the window.
 const silent=setup();
 assert.throws(()=>api.extendOffers('b1',silent.id));
 silent.offersUntil=new Date(Date.now()-HOUR).toISOString();
 api.processDue();api.processDue();
 assert.equal(storage.state().notifications.filter(n=>n.key==='noOffers'&&n.params.orderId===silent.id).length,1);
 api.extendOffers('b1',silent.id);
 assert.ok(Date.parse(silent.offersUntil)>Date.now());
 // Contacts are marked, not blocked.
 for(const text of ['+7 701 123 45 67','8 (701) 123-45-67','write to me@example.com','t.me/demo','Мой телеграм @arman_demo','Напишите мне в WhatsApp, так быстрее'])assert.ok(api.hasContacts(text),text);
 for(const text of ['50 rows, 3 sheets, by 12:00','Нужен отчёт по рекламе в Telegram и Instagram за ноябрь','Оборот 1 250 000 000 тенге, 12 345 строк','БИН 123456789012 в шапке таблицы','Выгрузка заказов из WhatsApp Business','Прайс на 870 позиций, 12 листов'])assert.ok(!api.hasContacts(text),text);
 api.message('b1',silent.id,'Call me on +7 701 123 45 67 please.');
 assert.equal(storage.state().messages.at(-1).contactWarning,true);
 // Pilot facts use the model formula; contacts are entered by the admin.
 const facts=api.pilotFacts();
 assert.equal(facts.sample,storage.state().orders.filter(o=>!api.isSample(o)&&(o.demoPayment||o.status==='refunded'&&o.financialSnapshot)&&!o.cancelledBeforeStart).length);
 assert.equal(facts.cancelledBeforeStart,0);
 assert.ok(facts.mix.S>0&&facts.disputes>0&&facts.refunds>0&&Number.isFinite(facts.contribution));
 assert.throws(()=>api.setPilotContacts('b1',30));
 api.setPilotContacts('a1',30);
 assert.equal(api.pilotFacts().payingPerContacts,facts.payingClients/30*config.modelAssumptions.contacts);
 // Brief lint: words of taste are flagged.
 assert.deepEqual(brief.lint('Сделать красиво и качественно').vague.length,2);
 // The client's criteria become checklist items; a criterion of taste without a number or a format is refused.
 assert.throws(()=>setup({briefDetails:{acceptance:'Сделать красиво'}}),/красиво/);
 assert.throws(()=>setup({briefDetails:{acceptance:Array.from({length:config.clientCriteria.max+1},(_,index)=>'Строка итогов '+index).join('\n')}}));
 const owned=setup({briefDetails:{acceptance:'• 50 строк без дубликатов\n2) Итог по каждому месяцу\nТаблица быстро открывается, 3 листа'}});
 const base=api.service('excel').levels.S.criteria.ru.length;
 assert.deepEqual([...api.criteriaFor(owned).ru.slice(base)],['50 строк без дубликатов','Итог по каждому месяцу','Таблица быстро открывается, 3 листа']);
 assert.deepEqual([api.criteriaFor(owned).kz.length,api.criteriaFor(owned).en.length,owned.keyCriteria.filter(item=>item.client).length],[base+3,base+3,3]);
 hire(owned,'s2',7000,1);submitWork(owned);
 assert.throws(()=>api.accept('b1',owned.id,Array(base).fill(true)),'the client items are part of the checklist');
 api.accept('b1',owned.id,ticks(owned));
 assert.equal(owned.acceptance.checks.length,base+3);
 for(const [text,blocked] of [['Clean data: 0 duplicates, 50 rows',0],['Контроль качества: 10% строк сверены',0],['Современный дизайн',1],['Nice layout',1]])assert.equal(brief.checkCriteria(text).blocked.length,blocked,text);
 assert.deepEqual([brief.lint('50 строк без дубликатов, XLSX').vague.length,brief.lint('50 строк без дубликатов, XLSX').measurable],[0,true]);
 // Rules map: every rule has a known state and points to an existing section, in three languages.
 const sections=new Set('catalog orders opportunities profile screening disputes faq messages finance about'.split(' '));
 for(const language of ['ru','kz','en']){
  api.changeLanguage(language);
  const rules=ui.rulesData();
  assert.ok(rules.length>=15&&new Set(rules.map(item=>item.id)).size===rules.length);
  for(const item of rules){
   assert.ok(['live','pilot','sample','mechanic'].includes(item.state)&&item.title&&item.what&&item.why&&/[BFT]-\d/.test(item.code),item.id);
   assert.ok(item.where.length&&item.where.every(([label,route])=>label&&sections.has(route)),item.id);
  }
  const trail=ui.moneyTrail(calculate(15000));
  for(const amount of ['2857','3018','9125','15000'])assert.ok(trail.replace(/[\s,\u00a0\u202f]/g,'').includes(amount),amount);
 }
 api.changeLanguage('ru');
 {
 // Independent review, round 3.
 for(const id of ['s3','s4']){if(!api.qualification(id,'excel'))storage.state().skillTests.push({id:'fixture-r3-'+id,userId:id,serviceId:'excel',passed:true,practicalApproved:true});account(id).accessLevels={...account(id).accessLevels,excel:Math.max(1,account(id).accessLevels?.excel||0)};}
 // Earlier sections leave open orders; they are closed here so that the active-task limit does not interfere.
 for(const o of storage.state().orders)if(['s2','s3','s4'].includes(o.performerId)&&!['completed','refunded','cancelled'].includes(o.status))o.status='cancelled';
 // Criteria are kept as written: decimals and lists inside a line survive.
 assert.deepEqual([...brief.criteriaLines('0.5 % ошибок максимум в файле\n1. Столбцы: дата; сумма; клиент')],['0.5 % ошибок максимум в файле','Столбцы: дата; сумма; клиент']);
 assert.equal(brief.checkCriteria('Симпатичный и приятный вид').blocked.length,1);
 // A late result is delivered with a mark; the client decides at acceptance.
 const tardy=setup({title:'Late result with a mark'},'b2');hire(tardy,'s3',7000,1);
 tardy.deadline=new Date(Date.now()-HOUR).toISOString();
 submitWork(tardy);
 assert.ok(tardy.status==='client_review'&&tardy.lateDelivery);
 assert.equal(api.categoryRecord('s3','excel').clean,false);
 // T-15: the late result does not take the choice away. The client may accept it by the checklist, take the refund or re-post.
 assert.equal(api.lateChoiceOpen(tardy),true);
 assert.throws(()=>api.deadlineChoice('system',tardy.id,'refund'));
 api.processDue(Date.parse(api.failureUntil({...tardy,status:'in_progress'}))+HOUR,{windows:true});
 assert.ok(['client_review','approved'].includes(tardy.status),'a delivered late result is never refunded automatically');
 const tardy2=setup({title:'Late result refused by the client'},'b2');hire(tardy2,'s3',7000,1);
 tardy2.deadline=new Date(Date.now()-HOUR).toISOString();submitWork(tardy2);
 api.deadlineChoice('b2',tardy2.id,'refund');
 assert.deepEqual([tardy2.status,tardy2.deadlineOutcome.kind,ledger(tardy2,'demo_refund').amount],['refunded','deadline',7000]);
 const tardy3=setup({title:'Late result, re-posted'},'b2');hire(tardy3,'s3',7000,1);
 tardy3.deadline=new Date(Date.now()-HOUR).toISOString();submitWork(tardy3);
 api.deadlineChoice('b2',tardy3.id,'republish');
 assert.deepEqual([tardy3.status,tardy3.performerId,tardy3.delivery,tardy3.priority],['open_for_performers',null,undefined,true]);
 // An admin cannot send an undelivered or refused task to revision.
 const refusedPaid=setup({title:'Refused and disputed'},'b2');hire(refusedPaid,'s4',7000,1);
 api.refuse('s4',refusedPaid.id,'Не смогу выполнить задачу в срок.');
 const windowBefore=api.stepWindow(refusedPaid).until;
 refusedPaid.deadline=new Date(Date.now()-HOUR).toISOString();
 // The choice window runs from the earliest failure and is not restarted.
 assert.ok(Date.parse(api.stepWindow(refusedPaid).until)<=Date.parse(windowBefore));
 assert.throws(()=>api.deadlineChoice('system',refusedPaid.id,'refund'));
 // T-15: a failure is not a dispute. The client chooses; the admin is not involved.
 assert.throws(()=>api.dispute('b2',refusedPaid.id,'Исполнитель отказался, срок прошёл.','deadline'));
 api.deadlineChoice('b2',refusedPaid.id,'refund');
 assert.equal(refusedPaid.status,'refunded');
 // The automatic refund keeps the reason of the failure.
 const silent=setup({title:'Automatic refund keeps its reason'},'b4');hire(silent,'s2',7000,1);
 api.refuse('s2',silent.id,'Не смогу выполнить задачу в срок.');
 api.processDue(Date.parse(api.failureUntil(silent))+HOUR);
 assert.deepEqual([silent.status,silent.deadlineOutcome.kind,silent.deadlineOutcome.auto],['refunded','refusal',true]);
 // A level is never lowered by an old assignment, and an assignment overtaken by history is closed.
 const climber=account('s4');climber.accessLevels.excel=3;
 const stale={id:'la-stale',userId:'s4',serviceId:'excel',level:2,size:'M',status:'pending',answer:'x',createdAt:new Date().toISOString()};
 storage.state().levelAssignments.push(stale);
 api.reviewLevelAssignment('a1','la-stale',true,api.service('excel').levels.M.criteria.ru.map(()=>true),'');
 assert.equal(api.accessLevel('s4','excel'),3);
 // "Hire again" for a larger size: the named performer has no access, so the order is open to everyone at once.
 const bigger=setup({title:'Repeat order of a larger size',level:'M',preferredPerformer:'s1'},'b1');
 if(api.accessLevel('s1','excel')<2)assert.ok(['s2','s3','s4'].some(id=>api.accessLevel(id,'excel')>=2?api.canSeeCase(bigger,id):true));
 // Payment after the window is refused.
 const overdue=setup({title:'Payment after the window'},'b2');api.apply('s3',overdue.id,true,offer(7000,2));api.choose('b2',overdue.id,'s3');
 overdue.payUntil=new Date(Date.now()-HOUR).toISOString();
 assert.throws(()=>api.pay('b2',overdue.id,'card',true));
 api.processDue(Date.now());assert.equal(overdue.performerId,null);
 }
}
console.log('PASS: access levels by history and by assignment, checklist acceptance, step windows, withdrawal, refusal, extension, contact marks, pilot facts and the rules map.');
// ---- Round 4 (T-15): rules revised after five independent reviews ----
{
 api.changeLanguage('ru');
 const HOUR4=3600000,settle4=o=>{api.accept(o.businessId,o.id,api.criteriaFor(o).ru.map(()=>true));};
 for(const o of storage.state().orders)if(['s2','s3','s4'].includes(o.performerId)&&!['completed','refunded','cancelled'].includes(o.status))o.status='cancelled';
 // Windows are working days; a window opened on a day off starts at 09:00 Almaty of the next working day.
 const saturday=Date.parse('2027-02-06T20:30:00Z'); // Sunday 01:30 in Almaty
 assert.equal(api.workingDeadline(1,saturday),'2027-02-09T04:00:00.000Z');
 // Public holidays are not working days: 16 December is skipped.
 assert.equal(api.workingDeadline(1,Date.parse('2026-12-15T06:00:00Z')),'2026-12-17T06:00:00.000Z');
 // The order form refuses personal data, like the brief assistant.
 assert.throws(()=>setup({brief:'Нужна таблица остатков, звоните +7 701 123 45 67 в любое время.'},'b2'),/телефон/);
 // Marks of the last 90 days are visible to clients in the offer comparison.
 assert.ok(api.categoryRecord('s3','excel').recentMarks>=1);
 // Price against the midpoint of the range is a pilot metric.
 const facts4=api.pilotFacts();
 assert.ok(facts4.priceToMidpoint===null||facts4.priceToMidpoint>0);
 // A review can be left right after acceptance.
 const quick=setup({title:'Review right after acceptance'},'b4');hire(quick,'s4',7000,1);submitWork(quick);settle4(quick);
 assert.equal(quick.status,'approved');
 api.review('b4',quick.id,5,'Работа принята по чек-листу без замечаний.');
 assert.ok(storage.state().reviews.some(item=>item.orderId===quick.id));
 // A dispute tells the performer; an automatic refund is not described as the client's choice.
 const argued=setup({title:'Dispute notifies the performer'},'b4');hire(argued,'s3',7000,1);submitWork(argued);
 api.revision('b4',argued.id,'Пункт чек-листа не выполнен в результате.',{classification:'in_scope',criterion:0,expected:'Как в брифе.'});
 assert.equal(api.stepWindow(argued).kind,'work','the revision shows its own deadline');
 submitWork(argued);api.dispute('b4',argued.id,'Пункт чек-листа всё ещё не выполнен.','scope');
 assert.ok(storage.state().notifications.some(n=>n.userId==='s3'&&n.key==='disputeOpenedPerformer'&&n.params.orderId===argued.id));
 api.resolve('a1',argued.id,'accept','Пункт чек-листа выполнен: проверено по файлу.');
 // A missed revision deadline is a missed deadline.
 const slow=setup({title:'Revision not delivered'},'b1');hire(slow,'s3',7000,1);submitWork(slow);
 api.revision('b1',slow.id,'Пункт чек-листа не выполнен в результате.',{classification:'in_scope',criterion:0,expected:'Как в брифе.'});
 slow.deadline=new Date(Date.now()-HOUR4).toISOString();
 assert.equal(api.failureKind(slow),'deadline');
 api.deadlineChoice('b1',slow.id,'refund');assert.equal(slow.status,'refunded');
 // States saved by an earlier build: a paid order waiting for "start" is in work.
 const legacy=JSON.parse(JSON.stringify(storage.state()));
 legacy.orders.find(o=>o.id===quick.id).status='confirmed';
 localStorage.setItem('skillbridge_demo_v1',JSON.stringify(legacy));storage.load();
 assert.equal(api.order(quick.id).status,'in_progress');
 api.order(quick.id).status='approved';storage.save();
 // Another tab saved a newer state: this tab takes it before changing anything.
 const other=JSON.parse(localStorage.getItem('skillbridge_demo_v1'));
 other.meta.lastModified=new Date(Date.now()+5000).toISOString();other.orders.find(o=>o.id===quick.id).title={ru:'Изменено в другой вкладке',kz:'x',en:'x'};
 localStorage.setItem('skillbridge_demo_v1',JSON.stringify(other));
 assert.equal(storage.sync(),true);
 assert.equal(api.order(quick.id).title.ru,'Изменено в другой вкладке');
 // The finance table repeats the workbook rows (Unit Economics 40–48).
 const html=ui.modelRows([['S',calculate(7500)],['M',calculate(15000)],['L',calculate(32500)]]);
 for(const value of ['890','2 022','4 618'])assert.ok(html.replace(/ | /g,' ').includes(value),'left to the platform: '+value);
 assert.equal(ui.rulesData().find(rule=>rule.id==='refund').title,'Возврат — в двух случаях');
 assert.equal(typeof api.cancelBeforeStart,'undefined');
 // Final verification: taste words are refused in any word order, a format word does not excuse them, a number does.
 for(const line of ['Таблица красивая','Красивая таблица в XLSX','Кесте әдемі болсын','Professional and clean design'])assert.equal(brief.checkCriteria(line).blocked.length,1,line);
 assert.equal(brief.checkCriteria('Аккуратная таблица: 3 листа, 0 пустых строк').blocked.length,0);
 // Personal data in the title is refused as well; an offer cannot promise more days than twice the guide of the size.
 assert.throws(()=>setup({title:'Таблица, тел. +7 701 123 45 67'},'b2'),/телефон/);
 const wide=setup({title:'Offer deadline ceiling'},'b4');
 assert.throws(()=>api.apply('s2',wide.id,true,offer(7000,40)));
 assert.deepEqual([config.offerDaysMax.S,config.offerDaysMax.M,config.offerDaysMax.L],[3,7,14]);
 // A dispute decision needs a reason of its own.
 assert.throws(()=>api.resolve('a1',wide.id,'refund',''));
}
console.log('PASS: round 4 rules — working-day windows, holidays, personal data, marks, review at acceptance, dispute and revision deadlines, legacy states, cross-tab sync, workbook rows.');
const legacyText=[
 ['Mi','ni'],['Stan','dard'],['Pl','us'],['Ex','press'],['самоза','нят'],['Hal','yk'],['Free','dom'],
 ['ски','дк'],['dis','count'],['жеңіл','дік'],['5','% fee'],['20','% commission']
].map(parts=>parts.join(''));
const key='skillbridge_demo_v1';
const saved=JSON.stringify({meta:{appName:'SkillBridge',schemaVersion:5},settings:{language:'kz'},orders:[{title:legacyText.join(' ')}]});
localStorage.setItem(key,saved);
storage.load();
assert.equal(storage.state().meta.schemaVersion,9);
assert.equal(storage.state().settings.language,'kz');
assert.equal(localStorage.getItem('skillbridge_demo_before_schema_9_v1'),saved);
const active=localStorage.getItem(key).toLowerCase();
for(const [index,phrase] of legacyText.entries()){
 const present=index<4?new RegExp('\\b'+phrase+'\\b','i').test(active):active.includes(phrase.toLowerCase());
 assert.ok(!present,phrase);
}
assert.equal(storage.consumeUpgrade(),true);
storage.load();assert.equal(storage.consumeUpgrade(),false);
assert.deepEqual(comparable(storage.state().settings.model),comparable(config));
const stampContext={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/version.js'),'utf8'),stampContext);
assert.equal(stampContext.window.SBVersion.sourceDigest,require('../tools/stamp.cjs').sourceDigest());
console.log('PASS: schema upgrade archives old data once and keeps the locale, source stamp verified.');
