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
const {SBStorage:storage,SBData:api,SBModel:{config,calculate,marketSaving,hourlyNet,hourlyRange},SBBrief:brief,SBUI:ui}=context;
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
const expectedSavings={
 excel:[19,6,12],information:[19,6,12],content:[10,20,20],prices:[20,20,20],catalog:[19,20,20]
};
const estimatedPackages=[];
for(const [service,percentages] of Object.entries(expectedSavings)){
 for(const [index,level] of config.levels.entries()){
  const tier=config.packages[service][level],saving=marketSaving(tier);
  assert.equal(saving.amount,tier.marketPrice-tier.price);
  assert.equal(saving.percent,percentages[index]);
  if(tier.estimated)estimatedPackages.push(service+' '+level);
  assert.equal(api.service(service).levels[level].marketPrice,tier.marketPrice);
 }
}
assert.deepEqual(estimatedPackages,['information S','information L','prices S','catalog M','catalog L']);
for(const [service,level,expected] of [['excel','S',2652],['excel','M',2448],['content','L',2448],['catalog','L',3627]]){
 const {price,hours}=config.packages[service][level];
 assert.equal(hourlyNet(price,hours),expected);
}
assert.deepEqual([...hourlyRange()],[2403,3627]);
console.log('PASS: market savings and performer hourly estimates.');
assert.deepEqual(round(calculate(6500)),[975,5525,221,5304,163,37,29,746]);
assert.deepEqual(round(calculate(15000)),[2250,12750,510,12240,375,86,68,1722]);
assert.equal(calculate(6500).cardFee,162.5);
assert.ok(Math.abs(calculate(6500).contribution-746.122)<1e-8);
const average=calculate(config.referencePrices.average);
assert.deepEqual([average.clientTotal,Math.round(average.commission),Math.round(average.contribution)],[20030,3005,2299]);
assert.deepEqual([...config.levels].map(level=>Math.round(calculate(config.referencePrices[level]).performerNet)),[6283,15667,33130]);
const matrix=[
 ['excel',[[6500,5525,5304],[15000,12750,12240],[26500,22525,21624]]],
 ['information',[[6500,5525,5304],[15000,12750,12240],[26500,22525,21624]]],
 ['content',[[4500,3825,3672],[18000,15300,14688],[42000,35700,34272]]],
 ['prices',[[8000,6800,6528],[16000,13600,13056],[28000,23800,22848]]],
 ['catalog',[[13000,11050,10608],[32000,27200,26112],[80000,68000,65280]]],
];
for(const [serviceId,expected] of matrix){
 const actual=[...config.levels].map(level=>{
  const q=api.quote({serviceId,level});
  assert.ok(q.contribution>0);
  assert.equal(api.service(serviceId).levels[level].price,q.clientTotal);
  return [q.clientTotal,q.performerGross,q.performerNet];
 });
 assert.deepEqual(actual,expected,serviceId);
}
for(const [lang,formatted] of [['ru','12 240 ₸'],['kz','12 240 ₸'],['en','12,240 ₸']]){
 api.changeLanguage(lang);assert.equal(ui.money(12240),formatted);
}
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
assert.match(api.service('content').levels.M.criteria.ru.join(' '),/плагиат.*0 грамматических/);

storage.reset();
const first=setup();payOpen(first);work(first);
const second=setup();payOpen(second);
assert.throws(()=>api.apply('s2',second.id,true));
assert.equal(api.quote(first).clientTotal,6500);
assert.equal(ledger(first,'held').amount,6500);
assert.equal(ledger(first,'freedom_card_fee').amount,162.5);
pass(first);
assert.throws(()=>api.qa('a1',first.id,true,'',[]));
api.revision('b1',first.id,'The fictitious sheet is missing its total.');
assert.equal(first.status,'revision_requested');
pass(first);
assert.throws(()=>api.revision('b1',first.id,'A second free revision is unavailable.'));
settle(first);
assert.equal(ledger(first,'platform_commission').amount,975);
assert.equal(ledger(first,'performer_net_payout').amount,5304);
assert.equal(ledger(first,'platform_contribution').amount,calculate(6500).contribution);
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
assert.equal(ledger(replacement,'performer_net_payout').amount,26112);
assert.equal(replacement.performerId,'s3');
console.log('PASS: scope checks, fixed payments, one free revision and backup performer settlement.');

storage.reset();
const custom=setup({custom:true,scopeAccepted:true});
assert.throws(()=>api.sendQuote('a1',custom.id,4499,'S',3));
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
assert.equal(ledger(refund,'demo_refund').amount,6500);
assert.equal(ledger(refund,'freedom_card_fee').amount,162.5);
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
assert.equal(storage.state().meta.schemaVersion,6);
assert.equal(storage.state().settings.language,'kz');
assert.equal(localStorage.getItem('skillbridge_demo_before_schema_6_v1'),saved);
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
