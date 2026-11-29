/* Run using: node tests/smoke.test.cjs. No external packages are needed. */
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const store = new Map();
const localStorage = {
  getItem(k) { return store.get(k) ?? null; },
  setItem(k, v) { store.set(k, String(v)); },
  removeItem(k) { store.delete(k); }
};
const context = {
  console,
  Date,
  Blob,
  structuredClone,
  localStorage,
  setTimeout,
  crypto: globalThis.crypto || require('node:crypto').webcrypto
};
context.window = context;
vm.createContext(context);
for (const filename of ['seed.js', 'catalog.js', 'assessments.js', 'storage.js', 'messages.js', 'data.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', filename), 'utf8'), context, { filename });
}
const { SBStorage: storage, SBData: api, SBTestBank: bank } = context;
storage.load();
const keys=['clientTotal','performerGross','performerNet','platformRevenue','marginY1','marginFromM13'];
const expected={Mini:[13125,10000,7920,3125,2357,1557],Standard:[21000,16000,12672,5000,3861,3061],Plus:[36750,28000,22176,8750,6797,5998]};
for(const [level,amounts] of Object.entries(expected)){
 const quote=api.quote({serviceId:'catalog',level});
 assert.deepEqual(keys.map(key=>Math.round(quote[key])),amounts);
}
assert.equal(storage.state().services.length,5);
const input={serviceId:'catalog',level:'Standard',title:'New catalog case',brief:'Prepare product listings from the supplied fictional materials.',materialsRights:true,caseRules:true,inputFile:{name:'demo.txt',content:'example'}};
const create=(extra={})=>api.createOrder('b1',{...input,...extra});
const ready=o=>{api.pay('b1',o.id,'qr');assert.equal(o.status,'paid_held');api.openPaid('a1',o.id);api.apply('s1',o.id,true);api.assign('a1',o.id,'s1');api.start('s1',o.id);};
const submit=o=>{api.submit('s1',o.id,{text:'The complete fictional output is ready for review.'});api.qa('a1',o.id,true,'Reviewed every criterion.',[true,true,true,true]);};
const finish=o=>{api.split('a1',o.id);api.schedulePayout('a1',o.id);api.release('a1',o.id);assert.equal(o.status,'completed');};
const fresh={id:'b-fresh',role:'business',name:'Demo',company:'Demo',skills:[],available:true};
storage.state().users.push(fresh);
const first=api.createOrder(fresh.id,input);
api.pay(fresh.id,first.id);
assert.equal(api.quote(first).pilotDiscount,5000);
assert.equal(api.chargeQuote(api.createOrder(fresh.id,input)).pilotDiscount,0);
const standard=create();ready(standard);submit(standard);
api.revision('b1',standard.id,'Please address the agreed missing item.');
submit(standard);api.accept('b1',standard.id);finish(standard);
assert.equal(standard.inputFile.content,undefined);
api.review('b1',standard.id,5,'Reviewed and accepted demo work.',true);
assert.equal(api.getPortfolio('s1').length,1);
const custom=create({custom:true,express:true,scopeAccepted:true});
assert.equal(custom.status,'quote_pending');
assert.throws(()=>api.pay('b1',custom.id));
api.sendQuote('a1',custom.id,20000,'Standard',3);
api.answerQuote('b1',custom.id,true);api.answerExpress('a1',custom.id,true);
assert.equal(api.quote(custom).caseprice,26000);
ready(custom);api.replacePerformer('a1',custom.id,'The specialist dropped out.');
assert.equal(custom.status,'open_for_performers');
api.apply('s1',custom.id,true);api.assign('a1',custom.id,'s1');api.start('s1',custom.id);
submit(custom);api.dispute('b1',custom.id,'A deliverable requirement remains unmet.');
assert.throws(()=>api.resolve('a1',custom.id,'refund'));
api.resolve('a1',custom.id,'refund','Documented failure to deliver.');
assert.equal(storage.state().ledger.find(entry=>entry.orderId===custom.id&&entry.type==='demo_refund').amount,api.quote(custom).clientTotal);
const automatic=create();ready(automatic);submit(automatic);
api.processDue(Date.parse(automatic.autoAcceptAt));assert.equal(automatic.status,'approved');finish(automatic);
const attempt=api.test('s4','excel',bank.excel.map(q=>q.correct),'I will preserve a source copy and verify duplicate keys.');
assert.ok(attempt.passed);assert.equal(api.qualification('s4','excel'),false);
api.reviewPractical('a1',storage.state().skillTests[0].id,true);
assert.equal(api.qualification('s4','excel'),true);
const exported=JSON.stringify(storage.state());storage.importData(exported);
assert.equal(storage.state().meta.schemaVersion,3);
const old=JSON.parse(exported);old.meta.schemaVersion=2;
assert.throws(()=>storage.importData(JSON.stringify(old)),/schema 3/);
localStorage.setItem('skillbridge_demo_v1',JSON.stringify(old));
storage.load();assert.equal(storage.consumeUpgrade(),true);
assert.equal(storage.state().meta.schemaVersion,3);
console.log('PASS: formula totals, schema 3, pilot, standard, custom Express, replacement, refund, automatic acceptance and practical screening.');
const verified=api.performerStanding('s3');
assert.equal(verified.verified,true);
assert.equal(verified.limit,2);
const short=api.reviewChecklist({serviceId:'prices',level:'Plus',performerId:'s3'});
assert.equal(short.type,'short');
assert.equal(short.criteria.ru.length,2);
assert.equal(api.reviewChecklist({serviceId:'catalog',level:'Standard',performerId:'s1'}).criteria.ru.length,4);
const live=storage.state().settings;
const originalFee=live.halyk.qr;
live.halyk.qr=0.01;
assert.equal(api.quote({serviceId:'catalog',level:'Plus'}).halykAcceptance,367.5);
live.halyk.qr=originalFee;
const plus=api.quote({serviceId:'catalog',level:'Plus'});
assert.ok(Math.abs(plus.halykAcceptance-330.75)<1e-8);
assert.ok(Math.abs(plus.halykPayout-221.76)<1e-8);
assert.ok(Math.abs(plus.reviewCost-799.8)<1e-8);

vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/i18n.js'),'utf8'),context);
for(const filename of ['app.js','ui.js','guide.js']){
 const code=fs.readFileSync(path.join(__dirname,'../js',filename),'utf8');
 for(const [,ru,kz] of code.matchAll(/\b(?:L|term|text)\('([^'\\]*)',\s*'([^'\\]*)'\)/g)){
  if(/[А-Яа-яЁё]/.test(ru))context.SBI18n.text(ru,kz);
 }
}
const missing=context.SBI18n.missingKeys();
console.log('Missing literal translation keys:',JSON.stringify(missing));
assert.equal(missing.kz.length+missing.en.length,0);
const logic = fs.readFileSync(path.join(__dirname, '../js/data.js'), 'utf8');
const messages = context.SBMessages;
const validationKeys = logic.split('requireThat(').slice(1).map(call => {
  const match = /,'([a-zA-Z]+)'\);/.exec(call);
  assert.ok(match, 'Every requireThat call must reference a dictionary key');
  return match[1];
});
const notificationKeys = [...logic.matchAll(/\bnotify(?:Admin)?\([^;]+?\);/g)]
  .flatMap(([call]) => [...call.matchAll(/'(\w+)'(?=,\{|[,:]\s*'|\s*\}|,\w+:)/g)].map(([, key]) => key))
  .filter(key => key !== 'info');
const seedNotice = storage.state().notifications.find(item => item.id === 'nt-1');
const usedKeys = new Set([...validationKeys, ...notificationKeys, seedNotice.key,
  ...[...logic.matchAll(/SBMessages\.render\('(\w+)'\)/g)].map(([, key]) => key)]);
const missingMessages = [];
for (const key of usedKeys) {
  const translations = messages.dictionary[key];
  for (const [index, lang] of ['ru', 'kz', 'en'].entries()) {
    if (!translations?.[index]?.trim()) missingMessages.push(`${key}:${lang}`);
  }
  if (!translations) continue;
  assert.doesNotMatch(translations[2], /\p{Script=Cyrillic}/u, key);
  const placeholders = text => [...text.matchAll(/\{\w+\}/g)].map(([field]) => field).sort();
  for (const translation of translations) assert.deepEqual(placeholders(translation), placeholders(translations[0]), key);
}
console.log(`Missing logic and notification translations: ${missingMessages.length}`, missingMessages);
assert.deepEqual(missingMessages, []);
assert.deepEqual([...usedKeys].sort(), Object.keys(messages.dictionary).sort());
const languageBeforeCheck = storage.state().settings.language;
for (const [index, lang] of ['ru', 'kz', 'en'].entries()) {
  api.changeLanguage(lang);
  assert.throws(() => api.order('nonexistent'), {message: messages.dictionary.orderMissing[index]});
  assert.throws(() => api.message('s4', 'SB-1001', 'hello'), {message: messages.dictionary.chatUnavailable[index]});
  assert.throws(() => api.message('b2', 'SB-1001', ''), {message: messages.dictionary.chatLength[index]});
  assert.throws(() => api.test('s4', 'missing', [], ''), {message: messages.dictionary.invalidTest[index]});
  assert.throws(() => api.changeLanguage('xx'), {message: messages.dictionary.unsupportedLanguage[index]});
  assert.equal(messages.notification(seedNotice), messages.dictionary.orderAwaitingConfirmation[index].replace('{orderId}', 'SB-1002'));
}
api.changeLanguage(languageBeforeCheck);
console.log('PASS: verified profile, short/full QA selection and unrounded finance amounts.');
const data=storage.state();
const originalRatings=data.reviews.filter(review=>review.performerId==='s3').map(review=>review.rating);
const priceCase=api.createOrder('b1',{...input,serviceId:'prices',level:'Plus'});
api.pay('b1',priceCase.id);api.openPaid('a1',priceCase.id);
assert.equal(api.canSeeCase(priceCase,'s3'),true);
data.users.push({id:'price-worker',role:'performer',name:'New price specialist',skills:['prices'],available:true});
data.skillTests.push({userId:'price-worker',serviceId:'prices',passed:true,practicalApproved:true});
assert.equal(api.canSeeCase(priceCase,'price-worker'),false);
priceCase.openedAt=new Date(Date.now()-25*3600000).toISOString();
assert.equal(api.canSeeCase(priceCase,'price-worker'),true);
const cases=Array.from({length:3},()=>api.createOrder('b1',{...input,serviceId:'prices'}));
for(const [index,item] of cases.entries()){
 api.pay('b1',item.id);api.openPaid('a1',item.id);
 if(index<2){api.apply('s3',item.id,true);api.assign('a1',item.id,'s3');}
 else assert.throws(()=>api.apply('s3',item.id,true),/лимит активных кейсов|Active case limit/);
}
const rated=data.reviews.filter(review=>review.performerId==='s3');
rated.forEach(review=>{review.rating=3;});
assert.equal(api.performerStanding('s3').paused,true);
rated.forEach((review,index)=>{review.rating=originalRatings[index];});
console.log('PASS: priority window, two-case limit and pause below threshold.');
