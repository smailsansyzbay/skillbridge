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
for(const name of ['model','seed','catalog','assessments','storage','messages','brief','data','i18n','ui']){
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
const settle=o=>{api.accept(o.businessId,o.id);api.split('a1',o.id);api.schedulePayout('a1',o.id);api.release('a1',o.id);};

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
 api.changeLanguage(lang);assert.equal(ui.money(9125),formatted);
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
assert.match(api.service('excel').levels.S.criteria.ru.join(' '),/0 дубликатов.*100%.*10%/);
assert.match(api.service('catalog').levels.M.criteria.ru.join(' '),/Каждая карточка/);

storage.reset();
const first=setup();
assert.deepEqual([first.status,first.price,first.demoPayment],['open_for_performers',null,false]);
assert.throws(()=>api.pay('b1',first.id,'card',true));
assert.throws(()=>api.apply('s2',first.id,true,offer(4999)));
assert.throws(()=>api.apply('s2',first.id,true,offer(10001)));
assert.throws(()=>api.apply('s2',first.id,true,{price:7500,days:0}));
assert.throws(()=>api.apply('s2',first.id,false,offer(7500)));
assert.throws(()=>api.apply('s1',first.id,true,offer(7500)));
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
assert.equal(first.status,'confirmed');
assert.ok(first.representativeAppointedAt);
assert.equal(first.deadline,api.workingDeadline(2,Date.parse(first.paidAt)));
assert.equal(api.quote(first).clientTotal,8000);
assert.equal(ledger(first,'held').amount,8000);
assert.equal(ledger(first,'provider_card_fee').amount,240);
const second=setup();
assert.throws(()=>api.apply('s2',second.id,true,offer(7500)));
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
account('s2').accessLevels.excel=2;
assert.equal(api.requiredAccessLevel(large),3);
assert.equal(api.canSeeCase(large,'s2'),false);
assert.throws(()=>api.apply('s2',large.id,true,offer(30000)));
account('s2').accessLevels.excel=3;
assert.equal(api.canSeeCase(large,'s2'),true);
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
api.dispute('b1',disputed.id,'The result still does not meet the checklist.','incomplete');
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

const legacyText=[
 ['Mi','ni'],['Stan','dard'],['Pl','us'],['Ex','press'],['самоза','нят'],['Hal','yk'],['Free','dom'],
 ['ски','дк'],['dis','count'],['жеңіл','дік'],['5','% fee'],['20','% commission']
].map(parts=>parts.join(''));
const key='skillbridge_demo_v1';
const saved=JSON.stringify({meta:{appName:'SkillBridge',schemaVersion:5},settings:{language:'kz'},orders:[{title:legacyText.join(' ')}]});
localStorage.setItem(key,saved);
storage.load();
assert.equal(storage.state().meta.schemaVersion,7);
assert.equal(storage.state().settings.language,'kz');
assert.equal(localStorage.getItem('skillbridge_demo_before_schema_7_v1'),saved);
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
