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
const payOpen=(o,provider='card')=>{api.pay(o.businessId,o.id,provider);api.openPaid('a1',o.id);};
const work=(o,worker='s2')=>{api.apply(worker,o.id,true);api.assign('a1',o.id,worker);api.start(worker,o.id);};
const delivery={text:'Results are ready for review in this fictional demonstration.',link:'https://example.com/result'};
const pass=o=>{api.submit(o.performerId,o.id,delivery);api.qa('a1',o.id,true,'',api.reviewChecklist(o).criteria.ru.map(()=>true));};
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
const first=setup();payOpen(first);work(first);
const second=setup();payOpen(second);
assert.throws(()=>api.apply('s2',second.id,true));
assert.equal(api.quote(first).clientTotal,7500);
assert.equal(ledger(first,'held').amount,7500);
assert.equal(ledger(first,'freedom_card_fee').amount,225);
pass(first);
assert.throws(()=>api.qa('a1',first.id,true,'',[]));
api.revision('b1',first.id,'The fictitious sheet is missing its total.');
assert.equal(first.status,'revision_requested');
pass(first);
assert.throws(()=>api.revision('b1',first.id,'A second free revision is unavailable.'));
settle(first);
assert.equal(ledger(first,'platform_commission').amount,1429);
assert.equal(ledger(first,'performer_net_payout').amount,4563);
assert.equal(ledger(first,'platform_contribution').amount,calculate(7500).contribution);
assert.throws(()=>api.resolve('a1',first.id,'refund','The order has already settled.'));
assert.throws(()=>api.split('a1',first.id));

storage.reset();
const replacement=setup({serviceId:'catalog',level:'M',structuredBrief:{count:'30'}});
payOpen(replacement,'invoice');work(replacement,'s1');
storage.state().skillTests.push({id:'fixture-qualified',userId:'s3',serviceId:'catalog',passed:true,practicalApproved:true});
const deadline=replacement.deadline;
api.submit('s1',replacement.id,delivery);api.qa('a1',replacement.id,false,'The fictional cards do not meet the criteria.',[]);
assert.equal(replacement.status,'revision_requested');
api.submit('s1',replacement.id,delivery);api.qa('a1',replacement.id,false,'The correction did not meet the agreed criteria.',[]);
assert.equal(replacement.status,'disputed');
api.resolve('a1',replacement.id,'replacement','The second result still misses the brief.');
assert.equal(replacement.deadline,api.workingDeadline(config.replacementExtraWorkingDays,Date.parse(deadline)));
assert.equal(api.canSeeCase(replacement,'s1'),false);
assert.equal(ledger(replacement,'performer_net_payout'),undefined);
work(replacement,'s3');pass(replacement);settle(replacement);
assert.equal(ledger(replacement,'performer_net_payout').amount,9125);
assert.equal(replacement.performerId,'s3');
console.log('PASS: scope checks, fixed payments, one free revision and backup performer settlement.');

storage.reset();
const custom=setup({custom:true,scopeAccepted:true});
assert.throws(()=>api.sendQuote('a1',custom.id,4999,'S',3));
api.sendQuote('a1',custom.id,9000,'S',2);
api.answerQuote('b1',custom.id,true);
payOpen(custom);work(custom);pass(custom);
assert.equal(api.quote(custom).clientTotal,9000);
const auto=Date.parse(custom.autoAcceptAt);
api.processDue(auto-1);assert.equal(custom.status,'client_review');
api.processDue(auto);assert.equal(custom.status,'approved');
api.split('a1',custom.id);api.schedulePayout('a1',custom.id);
api.processDue(Date.parse(custom.payoutDueAt));assert.equal(custom.status,'completed');

const refund=setup();payOpen(refund);work(refund);pass(refund);
api.dispute('b1',refund.id,'The result does not satisfy the agreed brief.','incomplete');
assert.throws(()=>api.resolve('a1',refund.id,'refund','too short'));
api.resolve('a1',refund.id,'refund','We cannot deliver the agreed result.');
assert.equal(ledger(refund,'demo_refund').amount,7500);
assert.equal(ledger(refund,'freedom_card_fee').amount,225);
assert.equal(ledger(refund,'platform_commission'),undefined);
assert.throws(()=>api.split('a1',refund.id));

const draft=api.saveDraft('b1',null,'excel',{title:input.title,brief:input.brief,level:'S','scope-sheets':'1'});
storage.load();assert.equal(api.drafts('b1')[0].id,draft.id);
const converted=api.convertDraft('b1',draft.id,input);
assert.equal(converted.status,'awaiting_payment');
assert.equal(api.drafts('b1').length,0);
const sample=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/example-demo.json')));
assert.ok(storage.isData(sample));
assert.ok(storage.isData(storage.state()));
console.log('PASS: custom quote, full refund before settlement, automatic acceptance and drafts.');

const legacyText=[
 ['Mi','ni'],['Stan','dard'],['Pl','us'],['Ex','press'],['Г','ПХ'],['Hal','yk'],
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
