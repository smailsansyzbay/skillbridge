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
// Team model: the client pays, the admin assigns a student who passed the category test, the student works.
const HOUR=3600000;
const hire=(o,worker='s2',provider='card')=>{api.pay(o.businessId,o.id,provider,true);api.assign('a1',o.id,worker);api.start(worker,o.id);};
const delivery={text:'Results are ready for review in this fictional demonstration.',link:'https://example.com/result'};
const submitWork=o=>api.submit(o.performerId,o.id,delivery);
const account=id=>storage.state().users.find(item=>item.id===id);
const ledger=(o,type)=>storage.state().ledger.find(row=>row.orderId===o.id&&row.type===type);
const ticks=o=>api.criteriaFor(o).ru.map(()=>true);
const settle=o=>{api.accept(o.businessId,o.id,ticks(o));api.split('a1',o.id);api.schedulePayout('a1',o.id);api.release('a1',o.id);};

storage.load();
// Team model (60-month model v4, sheets «Task catalog» and «Cost per task»): fixed packages, commission 20%, the student 80%.
for(const [price,student,fee] of [[7500,6000,1500],[12500,10000,2500],[35000,28000,7000]]){
 const q=calculate(price);
 assert.deepEqual([q.clientTotal,q.performerGross,q.commission,q.performerNet],[price,student,fee,student]);
 assert.equal(q.performerGross+q.commission,q.clientTotal);
 assert.equal(q.socialPayment,0); // the amount after the 4% is not shown until the team confirms the wording
 assert.ok(Math.abs(q.commission/q.clientTotal-config.serviceFeeRate)<1e-9);
 assert.ok(q.contribution>0);
}
assert.deepEqual(comparable(calculate(12500).withholdings),{});
assert.equal(calculate(12500).cardFee,312.5);   // acquiring 2.5% of the payment
assert.equal(calculate(12500).payoutFee,70);    // payout 0.7% of the student's 80%
assert.equal(calculate(12500).tax,375);         // simplified tax 3% of the whole order
assert.deepEqual(comparable(config.ranges),{S:[7500,7500],M:[12500,12500],L:[35000,35000]});
assert.deepEqual(comparable(config.packagePrice),{S:7500,M:12500,L:35000});
assert.equal(config.minOrderPrice,7500);
assert.equal(config.selfEmployedSocialRate,0.04);
for(const [level,price,ok] of [['S',7499,false],['S',7500,true],['S',7501,false],['M',12500,true],['M',10000,false],['L',35000,true],['L',45000,false],['M',12500.5,false]]){
 assert.equal(inRange(level,price),ok,level+' '+price);
}
// The site's formulas against the team workbook «SkillBridge - 60-month model 3 scenarios v4.xlsx» (sheets Cost per task, Break-even).
{
 const a=config.modelAssumptions,workbook={S:[7500,1008.51],M:[12500,1680.85],L:[35000,4706.38]};
 let weighted=0,average=0;
 for(const [size,[price,expected]] of Object.entries(workbook)){
  const q=calculate(price);
  // Cost per task: on 3% of orders the refund loses the commission net of the payout fee and the tax (student and tax not paid, acquiring kept).
  const contribution=q.contribution-(q.commission-q.payoutFee-q.tax)*a.refunds;
  assert.ok(Math.abs(contribution-expected)<0.01,size+' contribution '+contribution);
  weighted+=a.mix[size]*contribution;average+=a.mix[size]*price;
 }
 assert.ok(Math.abs(average-15681.82)<0.01*15682+1);          // Break-even: 15,682 with shares 18/64/18 (rounded)
 assert.equal(a.averageOrder,15682);
 assert.ok(Math.abs(weighted-2108.70)<40);                     // Break-even: 2,109 (shares 2/11, 7/11, 2/11 in the workbook)
 assert.equal(a.contribution,1680);                            // model v4.3, deck slide 54: left per order, average 1,680 ₸
 assert.deepEqual([a.ordersPerClientMonth,a.refunds,a.breakEvenOrders,a.breakEvenClients,a.paybackMonth],[1.9,0.03,433,228,35]); // deck slides 33 and 127
 assert.deepEqual([a.initialCapital,a.npv],[4061536,7.3e6]);                                                // deck slides 116 and 127
 assert.deepEqual([config.cardAcceptanceRate,config.payoutFeeRate,config.taxRate],[0.025,0.007,0.03]);
}
console.log('PASS: team model: fixed packages, 20% commission, the student 80%, tariffs and tax.');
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
 assert.deepEqual(actual,[[7500,6000,6000],[12500,10000,10000],[35000,28000,28000]],serviceId);
}
for(const [lang,formatted] of [['ru','10 000 ₸'],['kz','10 000 ₸'],['en','10,000 ₸']]){
 api.changeLanguage(lang);assert.equal(ui.money(10000).replace(/\u00a0/g,' '),formatted);
}
assert.match(ui.netBreakdown(12500),/10[\s\u00a0,]000.*12[\s\u00a0,]500.*2[\s\u00a0,]500.*4\s?%/);
for(const banned of [/бестселлер/i,/эскроу|escrow/i,/AI[- ]powered/i,/дешевле|cheaper/i,/15\s?% \+ 5\s?%/,/19[,.]05/,/24[,.]85/]){
 for(const lang of ['ru','kz','en']){api.changeLanguage(lang);assert.doesNotMatch(ui.faqItems(),banned);}
}
api.changeLanguage('ru');
console.log('PASS: all prices, gross and net amounts, reference checks and locale formatting.');

// ---- Team catalog limits (sheet «Task catalog») ----
assert.equal(brief.validate('excel','S',false,{sheets:2}).recommendation,'M');
assert.equal(brief.validate('information','S',false,{records:21}).recommendation,'M');
assert.equal(brief.validate('information','M',false,{records:51}).recommendation,'L');
assert.equal(brief.validate('information','L',false,{records:151}).recommendation,undefined,'more than 150 companies is a custom order');
assert.equal(brief.validate('prices','S',false,{count:31,sources:3}).recommendation,'M');
assert.equal(brief.validate('prices','M',false,{count:500,sources:10}).error,undefined,'the team sets no item count for M');
assert.equal(brief.validate('prices','M',false,{count:60,sources:11}).recommendation,'L');
assert.equal(brief.validate('catalog','M',false,{count:16}).recommendation,'L');
assert.equal(brief.validate('content','S',false,{kind:'Контент-план',topics:12}).recommendation,'M');
assert.equal(brief.validate('content','M',false,{kind:'Посты',posts:20}).recommendation,undefined,'no L text task: a custom order');
assert.equal(brief.validate('catalog','S',true,{count:81}).error,undefined);
assert.match(api.service('excel').levels.S.criteria.ru.join(' '),/Дубликатов нет.*100%.*10%/);
assert.match(api.service('catalog').levels.M.criteria.ru.join(' '),/Каждая карточка/);
assert.equal(api.service('content').levels.L.available,false);
assert.throws(()=>setup({serviceId:'content',level:'L',structuredBrief:undefined}),/размер|өлшем|size/i);

// ---- The team flow: brief → payment → the platform assigns a student → work → team check → acceptance → payout ----
storage.reset();
const first=setup();
assert.deepEqual([first.status,first.price,first.targetWorkingDays,first.performerId,first.demoPayment],['awaiting_payment',7500,1,null,false]);
assert.equal(api.visible(first,'s2'),false,'students do not browse orders');
assert.throws(()=>api.assign('a1',first.id,'s2'),'no assignment before the payment');
api.pay('b1',first.id,'card',true);
assert.deepEqual([first.status,first.performerId,first.deadline],['open_for_performers',null,null]);
assert.equal(ledger(first,'held').amount,7500);
assert.equal(ledger(first,'provider_card_fee').amount,187.5);
assert.throws(()=>api.cancel('b1',first.id),'a paid order is not cancelled');
assert.ok(storage.state().notifications.some(n=>n.userId==='a1'&&n.key==='assignmentNeeded'&&n.params.orderId===first.id));
assert.throws(()=>api.assign('b1',first.id,'s2'),'only the admin assigns');
assert.throws(()=>api.assign('a1',first.id,'s4'),'a student without the category test cannot be assigned');
assert.ok(api.candidates(first).every(u=>api.qualification(u.id,'excel')));
api.assign('a1',first.id,'s2');
assert.deepEqual([first.status,first.performerId],['in_progress','s2']);
assert.equal(first.deadline,api.workingDeadline(1,Date.parse(first.chosenAt)),'the package deadline runs from the assignment');
assert.equal(api.visible(first,'s2'),true);
assert.equal(api.visible(first,'s1'),false);
api.message('s2',first.id,'A question about the brief inside the platform.');
api.start('s2',first.id);
submitWork(first);
assert.equal(first.status,'qa_review','the team checks every result first');
assert.equal(first.delivery.customerVisible,false);
assert.throws(()=>api.accept('b1',first.id,ticks(first)),'nothing to accept before the team check');
assert.throws(()=>api.qaDecision('b1',first.id,true,''));
assert.throws(()=>api.qaDecision('a1',first.id,false,'short'),'a failed check needs a reason');
api.qaDecision('a1',first.id,true,'');
assert.deepEqual([first.status,first.delivery.customerVisible],['client_review',true]);
assert.ok(first.autoAcceptAt);
api.revision('b1',first.id,'The fictitious sheet is missing its total.');
assert.equal(first.status,'revision_requested');
submitWork(first);assert.equal(first.status,'qa_review');api.qaDecision('a1',first.id,true,'');
assert.throws(()=>api.revision('b1',first.id,'A second free revision is unavailable.'));
settle(first);
assert.equal(ledger(first,'platform_commission').amount,1500);
assert.equal(ledger(first,'performer_net_payout').amount,6000);
assert.equal(ledger(first,'platform_contribution').amount,calculate(7500).contribution);
assert.throws(()=>api.resolve('a1',first.id,'refund','The order has already settled.'));
console.log('PASS: team flow — payment first, the admin assigns a tested student, deadline from the assignment, team check before release, checklist acceptance, one free revision, 80 / 20 payout.');

// ---- Failed team check: a full refund and no payout (sheet «Assumptions») ----
const failed=setup();hire(failed);submitWork(failed);
api.qaDecision('a1',failed.id,false,'The table misses half of the rows from the brief.');
assert.deepEqual([failed.status,failed.qaOutcome.refund],['refunded',true]);
assert.equal(ledger(failed,'demo_refund').amount,7500);
assert.equal(ledger(failed,'performer_net_payout'),undefined);
// ---- Refusal: the platform assigns another student; the payment stays held (slide 41) ----
const refused=setup();hire(refused,'s2');
assert.throws(()=>api.refuse('s2',refused.id,'short'));
api.refuse('s2',refused.id,'I cannot finish this in time, sorry.');
assert.deepEqual([refused.status,refused.performerId,refused.demoPayment,refused.deadline],['open_for_performers',null,true,null]);
assert.ok(!api.candidates(refused).some(u=>u.id==='s2'),'the student who refused is not offered again');
assert.throws(()=>api.assign('a1',refused.id,'s2'));
if(!api.qualification('s1','excel'))storage.state().skillTests.push({id:'fixture-s1-excel',userId:'s1',serviceId:'excel',passed:true,practicalApproved:true});
api.assign('a1',refused.id,'s1');
assert.equal(refused.performerId,'s1');
// ---- Missed deadline: a full refund; there is no re-posting (slide 77) ----
const late=setup();hire(late,'s2');
late.deadline=new Date(Date.now()-60000).toISOString();
assert.equal(api.failureKind(late),'deadline');
assert.throws(()=>api.deadlineChoice('b1',late.id,'republish'));
api.deadlineChoice('b1',late.id,'refund');
assert.deepEqual([late.status,ledger(late,'demo_refund').amount],['refunded',7500]);
const silentLate=setup();hire(silentLate,'s6');
silentLate.deadline=new Date(Date.now()-60000).toISOString();
api.processDue(Date.parse(api.failureUntil(silentLate))+HOUR);
assert.equal(silentLate.status,'refunded','without an action the client is refunded automatically');
// ---- One active-task limit; an unavailable student is not assigned ----
storage.reset();
const busy1=setup(),busy2=setup(),busy3=setup();
for(const o of [busy1,busy2,busy3])api.pay('b1',o.id,'card',true);
api.assign('a1',busy1.id,'s2');api.assign('a1',busy2.id,'s2');
assert.equal(api.canTake('s2',busy3.id),false);
assert.throws(()=>api.assign('a1',busy3.id,'s2'),/недоступен|unavailable|қолжетімсіз/i);
account('s2').available=false;
assert.throws(()=>api.assign('a1',busy3.id,'s2'));
account('s2').available=true;
// ---- No access levels: a tested student can be assigned S, M and L ----
storage.reset();
const big=setup({level:'L',structuredBrief:{sheets:'5'}});
assert.equal(big.price,35000);
api.pay('b1',big.id,'card',true);
if(!api.qualification('s6','excel'))storage.state().skillTests.push({id:'fixture-s6',userId:'s6',serviceId:'excel',passed:true,practicalApproved:true});
assert.equal(api.requiredAccessLevel(big),1);
api.assign('a1',big.id,'s6');
assert.equal(big.deadline,api.workingDeadline(5,Date.parse(big.chosenAt)));
// ---- "Hire again" without a limit (slide 77) ----
storage.reset();
let previous=setup();hire(previous,'s2');submitWork(previous);api.qaDecision('a1',previous.id,true,'');settle(previous);
for(let n=0;n<4;n++){
 const again=setup({repeatId:previous.id});
 assert.equal(again.preferredPerformer,'s2');
 assert.equal(api.repeatLimitReached('b1','s2','excel'),false);
 api.pay('b1',again.id,'card',true);api.assign('a1',again.id,'s2');submitWork(again);api.qaDecision('a1',again.id,true,'');settle(again);previous=again;
}
console.log('PASS: failed team check refunds in full, a refusal goes back to the platform for another student, a missed deadline refunds (no re-posting), one active-task limit, no levels, hire again without a limit.');

// ---- Corporate approval, custom size, content L, auto-acceptance, disputes ----
storage.reset();
const corporate=setup({},'demo-employee');
assert.equal(corporate.status,'approval_pending');
assert.throws(()=>api.pay('demo-employee',corporate.id,'card',true));
api.decideApproval('demo-approver',corporate.id,true);
assert.equal(corporate.status,'awaiting_payment');
api.pay('demo-approver',corporate.id,'card',true);
assert.equal(corporate.status,'open_for_performers');
const custom=setup({custom:true,scopeAccepted:true,structuredBrief:undefined});
assert.deepEqual([custom.status,custom.price],['quote_pending',null]);
assert.throws(()=>api.sendQuote('a1',custom.id,'XL'));
api.sendQuote('a1',custom.id,'M');api.answerQuote('b1',custom.id,true);
assert.deepEqual([custom.status,custom.price,custom.targetWorkingDays],['awaiting_payment',12500,3]);
const text=setup({serviceId:'content',level:'M',custom:true,scopeAccepted:true,structuredBrief:undefined});
assert.throws(()=>api.sendQuote('a1',text.id,'L'),'content L is not in the team catalog');
api.pay('b1',custom.id,'card',true);api.assign('a1',custom.id,'s2');submitWork(custom);api.qaDecision('a1',custom.id,true,'');
const auto=Date.parse(custom.autoAcceptAt);
api.processDue(auto-1);assert.equal(custom.status,'client_review');
api.processDue(auto);assert.equal(custom.status,'approved');
api.split('a1',custom.id);api.schedulePayout('a1',custom.id);
api.processDue(Date.parse(custom.payoutDueAt));assert.equal(custom.status,'completed');
const argued=setup();hire(argued);submitWork(argued);api.qaDecision('a1',argued.id,true,'');
assert.throws(()=>api.dispute('b1',argued.id,'Not all rows are there, see the checklist.','incomplete',0),'a dispute follows the free revision');
api.revision('b1',argued.id,'Rows are missing from the table.',{classification:'in_scope',criterion:0,expected:'All rows from the source file.'});
submitWork(argued);api.qaDecision('a1',argued.id,true,'');
api.dispute('b1',argued.id,'Still not all rows are there, see the checklist.','incomplete');
api.resolve('a1',argued.id,'refund','The checklist item is not met after the revision.');
assert.deepEqual([argued.status,ledger(argued,'demo_refund').amount],['refunded',7500]);
const unpaid=setup();api.cancel('b1',unpaid.id);assert.equal(unpaid.status,'cancelled');
console.log('PASS: corporate approval before payment, custom size by the admin with the package price, no content L, automatic acceptance after 3 working days, dispute after the revision, cancellation before payment.');

// ---- Contacts, criteria, pilot facts, rules map ----
{
 for(const t of ['+7 701 123 45 67','8 (701) 123-45-67','write to me@example.com','t.me/demo','Мой телеграм @arman_demo','Напишите мне в WhatsApp, так быстрее'])assert.ok(api.hasContacts(t),t);
 const chat=setup();api.message('b1',chat.id,'Call me on +7 701 123 45 67 please.');
 assert.equal(storage.state().messages.at(-1).contactWarning,true);
 assert.deepEqual(brief.lint('Сделать красиво и качественно').vague.length,2);
 assert.throws(()=>setup({briefDetails:{acceptance:'Сделать красиво'}}),/красиво/);
 const owned=setup({briefDetails:{acceptance:'• 50 строк без дубликатов\n2) Итог по каждому месяцу'}});
 const base=api.service('excel').levels.S.criteria.ru.length;
 assert.deepEqual([...api.criteriaFor(owned).ru.slice(base)],['50 строк без дубликатов','Итог по каждому месяцу']);
 hire(owned);submitWork(owned);api.qaDecision('a1',owned.id,true,'');
 assert.throws(()=>api.accept('b1',owned.id,Array(base).fill(true)),'the client items are part of the checklist');
 api.accept('b1',owned.id,ticks(owned));
 const facts=api.pilotFacts();
 assert.ok(Number.isFinite(facts.contribution));
 assert.throws(()=>api.setPilotContacts('b1',30));
 const sections=new Set('catalog orders opportunities profile screening disputes faq messages finance about earnings'.split(' '));
 for(const language of ['ru','kz','en']){
  api.changeLanguage(language);
  const rules=ui.rulesData();
  assert.ok(rules.length>=15&&new Set(rules.map(item=>item.id)).size===rules.length);
  for(const item of rules){
   assert.ok(['live','pilot','sample','mechanic'].includes(item.state)&&item.title&&item.what&&item.why&&/[BFT]-\d/.test(item.code),item.id);
   assert.ok(item.where.length&&item.where.every(([label,route])=>label&&sections.has(route)),item.id);
   assert.ok(!/отклик|өтінім береді|offers? with/i.test(item.what+item.title),item.id+' still speaks of offers');
  }
  const trail=ui.moneyTrail(calculate(12500));
  for(const amount of ['2500','10000','12500'])assert.ok(trail.replace(/[\s,  ]/g,'').includes(amount),amount);
 }
 api.changeLanguage('ru');
 assert.equal(ui.rulesData().find(rule=>rule.id==='refund').title,'Возврат — в трёх случаях');
 assert.equal(ui.rulesData().find(rule=>rule.id==='repeat').title,'«Нанять снова» — того же студента');
}
console.log('PASS: contacts marked, client criteria in the checklist, pilot facts, rules map in three languages without offers.');
const legacyText=[
 ['Mi','ni'],['Stan','dard'],['Pl','us'],['Ex','press'],['самоза','нят'],['Hal','yk'],['Free','dom'],
 ['ски','дк'],['dis','count'],['жеңіл','дік'],['5','% fee'],['20','% commission']
].map(parts=>parts.join(''));
const key='skillbridge_demo_v1';
const saved=JSON.stringify({meta:{appName:'SkillBridge',schemaVersion:5},settings:{language:'kz'},orders:[{title:legacyText.join(' ')}]});
localStorage.setItem(key,saved);
storage.load();
assert.equal(storage.state().meta.schemaVersion,11);
assert.equal(storage.state().settings.language,'kz');
assert.equal(localStorage.getItem('skillbridge_demo_before_schema_11_v1'),saved);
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
