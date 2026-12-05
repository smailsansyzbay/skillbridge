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
  URL,
  structuredClone,
  localStorage,
  setTimeout,
  crypto: globalThis.crypto || require('node:crypto').webcrypto
};
context.window = context;
vm.createContext(context);
for (const filename of ['seed.js', 'catalog.js', 'assessments.js', 'storage.js', 'messages.js', 'brief.js', 'data.js']) {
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
const submit=o=>{api.submit('s1',o.id,{text:'The complete fictional output is ready for review.',link:'https://example.com/demo-result'});api.qa('a1',o.id,true,'Reviewed every criterion.',[true,true,true,true]);};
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
assert.equal(storage.state().meta.schemaVersion,5);
const old=JSON.parse(exported);old.meta.schemaVersion=2;
assert.throws(()=>storage.importData(JSON.stringify(old)),/schema 3/);
localStorage.setItem('skillbridge_demo_v1',JSON.stringify(old));
storage.load();assert.equal(storage.consumeUpgrade(),true);
assert.equal(storage.state().meta.schemaVersion,5);
console.log('PASS: formula totals, schema 5, pilot, standard, custom Express, replacement, refund, automatic acceptance and practical screening.');
// Exercise standing with authored demo cases, separately from fictional portfolio samples.
function addStandingCases(){
 const data=storage.state();
 for(let index=1;index<=5;index++){
  const id='SB-DEMO-'+index,original=api.order(id);
  const fixture={...original,id:'standing-test-'+index,demoSeed:false};
  data.orders.push(fixture);
  data.reviews.push({...data.reviews.find(review=>review.orderId===id),orderId:fixture.id});
 }
}
assert.equal(api.performerStanding('s3').rating,null);
assert.equal(api.performerStanding('s3').completed,0);
addStandingCases();
const verified=api.performerStanding('s3');
assert.equal(verified.verified,true);
assert.equal(verified.limit,2);
const short=api.reviewChecklist({serviceId:'prices',level:'Plus',performerId:'s3'});
assert.equal(short.type,'short');
assert.equal(short.criteria.ru.length,2);
assert.equal(api.reviewChecklist({serviceId:'catalog',level:'Standard',performerId:'s1'}).criteria.ru.length,4);
const live=storage.state().settings;
const originalFee=live.freedom.qr;
live.freedom.qr=0.01;
assert.equal(api.quote({serviceId:'catalog',level:'Plus'}).freedomAcceptance,367.5);
live.freedom.qr=originalFee;
const plus=api.quote({serviceId:'catalog',level:'Plus'});
assert.ok(Math.abs(plus.freedomAcceptance-330.75)<1e-8);
assert.ok(Math.abs(plus.freedomPayout-221.76)<1e-8);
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
  ...[...logic.matchAll(/SBMessages\.render\('(\w+)'/g)].map(([, key]) => key)]);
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

storage.reset();
const pendingCases=[create(),create()];
for(const item of pendingCases){
 api.pay('b1',item.id);api.openPaid('a1',item.id);
}
api.apply('s1',pendingCases[0].id,true);
assert.equal(api.canTake('s1'),false);
assert.throws(()=>api.apply('s1',pendingCases[1].id,true),/лимит активных кейсов|Active case limit/);
api.assign('a1',pendingCases[0].id,'s1');
assert.equal(pendingCases[0].status,'confirmed');

storage.reset();
const lifecycle=create();
ready(lifecycle);
const initialDeadline=lifecycle.deadline;
api.replacePerformer('a1',lifecycle.id,'Record an unavailable specialist.');
assert.equal(lifecycle.deadline,initialDeadline);
assert.equal(lifecycle.replacements[0].performerId,'s1');
api.apply('s1',lifecycle.id,true);api.assign('a1',lifecycle.id,'s1');api.start('s1',lifecycle.id);
api.submit('s1',lifecycle.id,{text:'An internally reviewed first version.',link:'https://example.com/demo-result'});
api.qa('a1',lifecycle.id,false,'A criterion requires correction.',[]);
assert.equal(lifecycle.internalCorrectionCount,1);
assert.equal(api.customerRevisions(lifecycle),0);
submit(lifecycle);
api.revision('b1',lifecycle.id,'Revise the missing agreed attributes.');
submit(lifecycle);
assert.equal(lifecycle.deliveryVersion,3);
assert.equal(lifecycle.deliveryVersions[0].customerVisible,false);
assert.equal(lifecycle.qualityReport.version,3);
assert.throws(()=>api.revision('b1',lifecycle.id,'Another revision should be blocked.'));
assert.throws(()=>api.accept('b2',lifecycle.id));
api.dispute('b1',lifecycle.id,'A documented demo dispute.');
api.processDue(Date.parse(lifecycle.autoAcceptAt));
assert.equal(lifecycle.status,'disputed');
assert.throws(()=>api.split('a1',lifecycle.id));
api.resolve('a1',lifecycle.id,'accept');
const acceptedDeadline=lifecycle.payoutDueAt;
const amounts=api.quote(lifecycle);
storage.state().settings.freedom.qr=0.5;
assert.deepEqual(api.quote(lifecycle),amounts);
assert.equal(lifecycle.agreedBrief.deadline,initialDeadline);
assert.throws(()=>api.pay('b1',lifecycle.id));
api.split('a1',lifecycle.id);
assert.throws(()=>api.split('a1',lifecycle.id));
api.schedulePayout('a1',lifecycle.id);
assert.equal(lifecycle.payoutDueAt,acceptedDeadline);
api.release('a1',lifecycle.id);
assert.throws(()=>api.release('a1',lifecycle.id));
assert.equal(storage.state().ledger.filter(row=>row.orderId===lifecycle.id&&row.type==='performer_net_payout').length,1);
storage.state().settings.nonWorkingDates=['2026-11-30'];
assert.equal(api.workingDeadline(1,Date.parse('2026-11-27T20:00:00Z')),'2026-11-30T20:00:00.000Z');
storage.reset();
const draftOnly=Array.from({length:12},(_,i)=>({id:'unpaid-'+i,role:'business'}));
storage.state().users.unshift(...draftOnly);
for(let i=0;i<11;i++){
 const buyer=draftOnly[11-i];
 const item=api.createOrder(buyer.id,input);
 api.pay(buyer.id,item.id);
 assert.equal(api.quote(item).pilotDiscount,i<10?5000:0);
}
assert.equal(api.promotion().remaining,0);
console.log('PASS: P0 correction allowance, snapshots, replacement and payout deadlines, finance replay protection, disputes and payment-order promotion cap.');

storage.reset();
const excelBrief={purpose:'Sales',rows:1000,sources:1,input:'CSV',output:'XLSX',formulas:'SUM',cleaning:'Remove duplicates',charts:3,missing:'Flag blanks',deliverable:'Workbook'};
const excelInput={...input,serviceId:'excel',structuredBrief:excelBrief,materialsReady:true};
assert.throws(()=>api.createOrder('b1',{...excelInput,structuredBrief:{}}));
assert.throws(()=>api.createOrder('b1',{...excelInput,level:'Mini'}),/Standard/);
assert.throws(()=>api.createOrder('b1',{...excelInput,structuredBrief:{...excelBrief,rows:3001}}));
const structured=api.createOrder('b1',excelInput);
api.pay('b1',structured.id);
excelBrief.rows=42;
assert.equal(structured.agreedBrief.structured.rows,'1000');
assert.throws(()=>api.proposeDeadline('b1',structured.id,1,'Test that the buyer cannot propose a coordinator extension.'));
api.openPaid('a1',structured.id);
api.proposeDeadline('a1',structured.id,2,'Record a documented demo extension.');
assert.throws(()=>api.answerDeadline('b2',structured.id,true));
const original=structured.deadline;
api.answerDeadline('b1',structured.id,true);
assert.equal(structured.originalDeadline,original);
assert.equal(structured.deadline,structured.deadlineRequest.proposedDeadline);
assert.ok(Date.parse(structured.deadline)>Date.parse(original));
assert.equal(api.sla(structured,Date.parse(structured.deadline)+60000).state,'overdue');
api.proposeDeadline('a1',structured.id,1,'Record a second proposed extension.');
api.answerDeadline('b1',structured.id,false);
assert.equal(structured.status,'disputed');
const event=storage.state().activityLog[0];
assert.equal(event.previousStatus,'open_for_performers');
assert.equal(event.actorRole,'business');
const schema3=JSON.parse(JSON.stringify(storage.state()));
schema3.meta.schemaVersion=3;
schema3.settings.language='kz';
const counts=['orders','ledger','reviews','messages','users'].map(key=>schema3[key].length);
localStorage.setItem('skillbridge_demo_v1',JSON.stringify(schema3));
storage.load();
assert.equal(storage.state().meta.schemaVersion,5);
assert.equal(storage.state().settings.language,'kz');
assert.equal(JSON.parse(localStorage.getItem('skillbridge_demo_previous_snapshot_v1')).meta.schemaVersion,3);
assert.deepEqual(['orders','ledger','reviews','messages','users'].map(key=>storage.state()[key].length),counts);
console.log('PASS: structured brief, scope recommendations, locked scope, reported SLA, authorized deadline decisions and backed-up schema 3 migration.');

storage.reset();
const corporate=api.createOrder('demo-employee',input);
assert.equal(corporate.status,'approval_pending');
assert.equal(api.visible(corporate,'b1'),false);
assert.equal(api.visible(corporate,'demo-approver'),true);
assert.throws(()=>api.decideApproval('b1',corporate.id,true));
assert.throws(()=>api.pay('demo-approver',corporate.id));
api.decideApproval('demo-approver',corporate.id,true);
assert.throws(()=>api.pay('demo-employee',corporate.id));
const before=api.analytics();
api.pay('demo-approver',corporate.id);
assert.equal(corporate.payerId,'demo-approver');
assert.equal(api.analytics().payingBusinesses,before.payingBusinesses+1);
assert.equal(api.analytics().cash.held,before.cash.held+api.quote(corporate).clientTotal);
assert.equal(storage.state().notifications.filter(n=>n.key==='approvalRequested').length,1);
const revocable=create();
ready(revocable);submit(revocable);
api.revision('b1',revocable.id,'Please consider adding a separate catalog.',{criterion:0,classification:'new_requirement',expected:'A separate set of products'});
assert.equal(revocable.status,'client_review');
assert.equal(api.customerRevisions(revocable),0);
assert.equal(revocable.scopeRequests[0].status,'pending');
assert.throws(()=>api.decideScope('b1',revocable.id,0,'new_case','Business cannot decide its own scope request.'));
api.decideScope('a1',revocable.id,0,'new_case','This belongs in a separately priced case.');
assert.equal(revocable.scopeRequests[0].status,'new_case');
assert.equal(revocable.status,'client_review');
api.accept('b1',revocable.id);finish(revocable);
api.review('b1',revocable.id,5,'I approve the fictional deliverable.',true);
assert.throws(()=>api.withdrawConsent('b2',revocable.id));
api.withdrawConsent('b1',revocable.id);
assert.equal(storage.state().reviews.find(r=>r.orderId===revocable.id).publishedConsent,false);
console.log('PASS: same-company authorization, payers, ledger analytics, scope change isolation and publication consent withdrawal.');
const flagged=api.createOrder('b1',{...input,brief:'Collect public product notes that happen to mention password resets.'});
assert.equal(flagged.status,'brief_review');
assert.throws(()=>api.pay('b1',flagged.id));
assert.throws(()=>api.reviewBrief('b1',flagged.id,true,'There is no restricted work here.'));
api.reviewBrief('a1',flagged.id,true,'Accept public documentation only.');
assert.equal(flagged.status,'awaiting_payment');
const disputeCase=create();
ready(disputeCase);submit(disputeCase);
api.dispute('b1',disputeCase.id,'The result is incomplete and does not meet the agreed scope.','incomplete');
assert.throws(()=>api.respondToDispute('s4',disputeCase.id,'Unassigned account cannot respond.'));
api.respondToDispute('s1',disputeCase.id,'The submitted result included a partial demo sample.');
assert.equal(disputeCase.dispute.response.performerId,'s1');
api.resolve('a1',disputeCase.id,'refund','The agreed result was not supplied.');
assert.throws(()=>api.resolve('a1',disputeCase.id,'refund','Duplicate refund attempt.'));
assert.equal(storage.state().ledger.filter(row=>row.orderId===disputeCase.id&&row.type==='demo_refund').length,1);
assert.equal(storage.isData({...storage.state(),orders:[{id:'bad',status:'unexpected'}]}),false);
assert.equal(api.visible({businessId:'b1',performerId:null},null),false);
console.log('PASS: brief review holds payment, full refund replay is blocked and invalid imports are rejected.');

storage.reset();
const draft=api.saveDraft('b4',null,'catalog',{title:'Unfinished fictional catalog'});
assert.equal(api.drafts('b2').length,0);
assert.throws(()=>api.deleteDraft('b2',draft.id));
assert.throws(()=>api.convertDraft('b2',draft.id,input));
storage.load();
assert.equal(api.drafts('b4')[0].values.title,'Unfinished fictional catalog');
const copied=api.duplicateDraft('b4',draft.id);
assert.notEqual(copied.id,draft.id);
api.deleteDraft('b4',copied.id);
assert.equal(api.promotion().reserved,0);
const clarified=api.convertDraft('b4',draft.id,input);
assert.throws(()=>api.convertDraft('b4',draft.id,input));
assert.equal(api.drafts('b4').length,0);
api.askClarification('a1',clarified.id,['Which fields are required?','What is the expected format?']);
assert.equal(api.operations().clarifications[0].id,clarified.id);
assert.throws(()=>api.pay('b4',clarified.id));
assert.throws(()=>api.answerClarification('b4',clarified.id,['Only one answer'],input));
api.answerClarification('b4',clarified.id,['Names and prices','A CSV table'],{...input,deliverables:'CSV table'});
assert.equal(api.operations().briefs[0].id,clarified.id);
assert.throws(()=>api.pay('b4',clarified.id));
api.reviewBrief('a1',clarified.id,true,'The customer confirmed the requested scope.');
assert.equal(clarified.clarifications[0].answers.length,2);
assert.equal(api.reservePromotion('b4',clarified.id),true);
const parallel=api.createOrder('b4',input);
assert.equal(api.reservePromotion('b4',parallel.id),false);
api.pay('b4',clarified.id);api.openPaid('a1',clarified.id);api.apply('s1',clarified.id,true);api.assign('a1',clarified.id,'s1');api.start('s1',clarified.id);
assert.equal(api.promotion().redeemed,1);
assert.equal(api.promotion().reserved,0);
submit(clarified);
api.dispute('b4',clarified.id,'The result is incomplete despite the approved brief.');
api.resolve('a1',clarified.id,'refund','Documented full platform delivery failure.',true);
assert.equal(api.promotion().redeemed,0);
assert.equal(api.reservePromotion('b4',parallel.id),true);
assert.equal(api.quote(clarified).pilotDiscount,5000);
assert.equal(api.calendarDeadline(24,Date.parse('2026-11-27T18:00:00Z')),'2026-11-28T18:00:00.000Z');
storage.reset();
for(let i=0;i<11;i++){
 const buyer='reserved-'+i;
 storage.state().users.push({id:buyer,role:'business'});
 const item=api.createOrder(buyer,input);
 assert.equal(api.reservePromotion(buyer,item.id),i<10);
}
assert.equal(api.promotion().reserved,10);
api.processDue(Date.now()+16*60000);
assert.equal(api.promotion().reserved,0);
assert.equal(storage.state().orders.filter(o=>o.promotionEvents?.some(event=>event.reason==='expired')).length,10);
const escalated=create();ready(escalated);
for(let attempt=0;attempt<3;attempt++){
 api.submit('s1',escalated.id,{text:'A fictional result requiring internal correction.',link:'https://example.com/demo-result'});
 api.qa('a1',escalated.id,false,'Required information is incomplete.',[]);
}
assert.equal(escalated.status,'disputed');
assert.equal(escalated.internalCorrectionCount,2);
assert.equal(api.customerRevisions(escalated),0);
assert.equal(api.operations().disputes[0].id,escalated.id);
console.log('PASS: persisted drafts, clarification and payment gate, promotion capacity and release, QA escalation and live queue counts.');
storage.reset();
const migratedOrder=create();
ready(migratedOrder);submit(migratedOrder);api.accept('b1',migratedOrder.id);finish(migratedOrder);
const existingV4=JSON.parse(JSON.stringify(storage.state()));
existingV4.meta.schemaVersion=4;
existingV4.schemaVersion=4;
delete existingV4.drafts;
const formerName=['hal','yk'].join('');
const frozen=existingV4.orders.find(order=>order.id===migratedOrder.id).financialSnapshot.amounts;
for(const suffix of ['Acceptance','Payout']){
 frozen[formerName+suffix]=frozen['freedom'+suffix];
 delete frozen['freedom'+suffix];
}
existingV4.ledger=existingV4.ledger.filter(row=>row.type!=='platform_net_revenue');
for(const row of existingV4.ledger){
 if(row.type.startsWith('freedom_'))row.type=formerName+row.type.slice(7);
}
const formerBrand=formerName[0].toUpperCase()+formerName.slice(1);
const oldOrder=existingV4.orders.find(order=>order.id===migratedOrder.id);
oldOrder.paymentLabel={ru:formerBrand+' QR · DEMO',kz:formerBrand+' QR · DEMO',en:formerBrand+' QR · DEMO'};
oldOrder.demoPaymentProvider=formerBrand+' QR';
oldOrder.financialSnapshot.provider=formerBrand+' QR';
existingV4.activityLog.find(event=>event.orderId===oldOrder.id).action=formerBrand+' ePay DEMO: payment held';
const oldArmanNote='(рады, но не целевой сегмент)';
existingV4.users.find(account=>account.id==='s1').bio.ru='Работающий выпускник, 23 года '+oldArmanNote;
localStorage.setItem('skillbridge_demo_v1',JSON.stringify(existingV4));
storage.load();
const savedV5=localStorage.getItem('skillbridge_demo_v1');
assert.ok(!savedV5.toLowerCase().includes(formerName));
assert.ok(!savedV5.includes(oldArmanNote));
assert.equal(api.order(oldOrder.id).paymentLabel.en,'Freedom QR · DEMO');
assert.equal(api.order(oldOrder.id).demoPaymentProvider,'qr');
assert.ok(storage.state().activityLog.some(event=>event.action==='Freedom Pay DEMO: payment held'));
assert.equal(api.drafts('b4').length,0);
assert.equal(storage.state().meta.schemaVersion,5);
assert.deepEqual(api.quote(api.order(migratedOrder.id)),migratedOrder.financialSnapshot.amounts);
assert.equal(storage.state().ledger.find(row=>row.orderId===migratedOrder.id&&row.type==='platform_net_revenue').amount,migratedOrder.financialSnapshot.amounts.platformRevenue);
assert.ok(storage.state().ledger.some(row=>row.orderId===migratedOrder.id&&row.type==='freedom_payout_fee'));
const firstHold=api.createOrder('b4',input);
const competing=api.createOrder('b4',input);
assert.equal(api.reservePromotion('b4',firstHold.id),true);
api.pay('b4',competing.id);
assert.equal(api.quote(competing).pilotDiscount,0);
assert.equal(api.promotion().reserved,0);
assert.equal(firstHold.promotionEvents.at(-1).reason,'company_paid');
assert.equal(api.reservePromotion('b4',firstHold.id),false);
console.log('PASS: additive schema 4 compatibility and competing checkout release.');

storage.reset();
const legacyPersonas=JSON.parse(JSON.stringify(storage.state()));
delete legacyPersonas.meta.personaSeedVersion;
legacyPersonas.users=legacyPersonas.users.filter(user=>user.id!=='demo-dana-director');
Object.assign(legacyPersonas.users.find(user=>user.id==='b1'),{size:'8',age:undefined});
localStorage.setItem('skillbridge_demo_v1',JSON.stringify(legacyPersonas));
storage.load();
for(const [id,age,size] of [['b1',36,'14'],['b2',41,'9'],['b3',27,'20']]){
 assert.equal(api.user(id).age,age);
 assert.equal(api.user(id).size,size);
}
assert.equal(storage.state().orders.length,legacyPersonas.orders.length);
assert.equal(JSON.parse(localStorage.getItem('skillbridge_demo_v1')).meta.personaSeedVersion,1);
const danaOrder=api.createOrder('b3',input);
assert.equal(danaOrder.status,'approval_pending');
assert.throws(()=>api.decideApproval('demo-approver',danaOrder.id,true));
api.decideApproval('demo-dana-director',danaOrder.id,true);
assert.equal(danaOrder.status,'awaiting_payment');
console.log('PASS: deck personas refresh existing saves and Dana Education has its own approver.');

for(const [level,fee,total,gross,net,revenue,discount] of [
 ['Mini',625,13125,10000,7920,3125,3125],
 ['Standard',1000,21000,16000,12672,5000,5000],
 ['Plus',1750,36750,28000,22176,8750,8750]
]){
 const q=api.quote({serviceId:'excel',level});
 assert.deepEqual([q.serviceFee,q.clientTotal,q.performerGross,q.performerNet,q.platformRevenue],[fee,total,gross,net,revenue]);
 const pilot=api.quote({serviceId:'excel',level,pilotEligible:true});
 assert.equal(pilot.pilotDiscount,discount);
 assert.equal(pilot.serviceFee,Math.round((q.caseprice-discount)*.05));
 assert.equal(pilot.clientTotal,q.caseprice-discount+pilot.serviceFee);
 assert.equal(pilot.performerNet,net);
}
console.log('PASS: defense deck tariff, fee, payout and pilot totals.');

storage.reset();
const quick=api.createOrder('b1',{...input,serviceId:'excel',level:'Standard',quickDemo:true});
assert.equal(api.reservePromotion('b1',quick.id),true);
api.pay('b1',quick.id);
assert.equal(quick.status,'paid_held');
const quickQuote=api.quote(quick);
assert.deepEqual([quickQuote.caseprice,quickQuote.pilotDiscount,quickQuote.serviceFee,quickQuote.clientTotal,quickQuote.commission,quickQuote.performerGross,quickQuote.performerNet],[20000,5000,750,15750,4000,16000,12672]);
assert.equal(api.promotion().remaining,9);
assert.throws(()=>api.acceptDemoContract('s3',quick.id,true));
api.acceptDemoContract('s2',quick.id,true);
assert.equal(quick.status,'confirmed');
api.start('s2',quick.id);
api.submitDemoDelivery('s2',quick.id,{text:'DEMO monthly Excel summary completed.',link:'https://example.com/demo-result'},'DEMO: coordinator review simulated.');
assert.equal(quick.status,'client_review');
api.acceptDemoDelivery('b1',quick.id);
assert.equal(quick.status,'completed');
api.review('b1',quick.id,5,'DEMO case reviewed and accepted.',true);
console.log('PASS: Quick Demo holds 15,750 ₸, confirms Aruzhan and completes the DEMO payout.');

storage.reset();
const invoice=api.createOrder('b1',input);
api.pay('b1',invoice.id,'invoice');
assert.equal(invoice.demoInvoice,'DEMO-INV-'+invoice.id);
assert.equal(invoice.status,'paid_held');
assert.equal(api.quote(invoice).freedomAcceptance,null);
assert.equal(api.quote(invoice).clientTotal,15750);
assert.equal(storage.isData(storage.state()),true);
storage.importData(JSON.stringify(storage.state()));
assert.equal(api.quote(api.order(invoice.id)).freedomAcceptance,null);
const unconfirmed=api.createOrder('b1',input);
unconfirmed.status='open_for_performers';
assert.equal(api.operations().matching.some(item=>item.id===unconfirmed.id),false);
assert.equal(api.operations().matching.some(item=>item.id===invoice.id),true);
console.log('PASS: Invoice DEMO preserves held status and skips unconfirmed provider fees; unpaid matching queue entries are excluded.');

vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/ui.js'),'utf8'),context,{filename:'ui.js'});
storage.reset();
const priceCheck=api.createOrder('b1',{...input,serviceId:'excel',level:'Standard'});
const totalFromMarkup=markup=>Number(/data-customer-total="(\d+)"/.exec(markup)[1]);
for(const [id,expectedTotal] of [['b1',15750],['b2',21000]]){
 const item=id==='b1'?priceCheck:api.createOrder(id,{...input,serviceId:'excel',level:'Standard'});
 const orderView=context.SBUI.orderPaymentBreakdown(item);
 const checkoutView=context.SBUI.orderPaymentBreakdown(item,true);
 assert.equal(totalFromMarkup(orderView),expectedTotal);
 assert.equal(totalFromMarkup(checkoutView),totalFromMarkup(orderView));
 if(id==='b1')assert.match(orderView,/−5/);
}
console.log('PASS: order page and checkout display the same total with pilot (15,750 ₸) and without pilot (21,000 ₸).');

context.SBI18n.set?.('en');
storage.state().settings.language='en';
assert.match(context.SBUI.orderPaymentBreakdown(priceCheck),/Price before discount/);
assert.match(context.SBUI.orderPaymentBreakdown(priceCheck),/20,000/);
const nonPilotPrice=api.createOrder('b2',{...input,serviceId:'excel',level:'Standard'});
assert.match(context.SBUI.orderPaymentBreakdown(nonPilotPrice),/>Price</);
assert.doesNotMatch(context.SBUI.orderPaymentBreakdown(nonPilotPrice),/before discount/);
console.log('PASS: Payment price label follows the same pilot eligibility as order and checkout totals.');

storage.reset();
api.changeLanguage('en');
const deckSettings=storage.state().settings;
assert.equal(deckSettings.serviceFeeRate,.05,'deck p80, p100 SME service fee');
assert.equal(deckSettings.commissionRate,.20,'deck p80, p102 commission');
assert.equal(deckSettings.expressRate,.30,'deck p80, p100 Express rate');
assert.equal(deckSettings.expressDeliveryHours,24,'deck p80 Express delivery');
assert.equal(deckSettings.expressConfirmHours,2,'deck p80 Express confirmation');
assert.equal(deckSettings.customQuoteHours,24,'deck p100 custom quote target');
assert.equal(deckSettings.customMinPrice,12500,'deck p80 custom minimum');
assert.deepEqual([deckSettings.pilotDiscountSlots,deckSettings.pilotDiscountRate],[10,.25],'deck p100, p141 pilot size and discount');
assert.equal(deckSettings.freedom.qr,.009,'deck p60 QR rate');
for(const [tier,...values] of [
 ['Mini',12500,13125,10000,7920,118,150,500,3125,2357,1557],
 ['Standard',20000,21000,16000,12672,189,150,800,5000,3861,3061],
 ['Plus',35000,36750,28000,22176,331,222,1400,8750,6797,5998]
]){
 const q=api.quote({serviceId:'excel',level:tier});
 assert.deepEqual(['base','clientTotal','performerGross','performerNet','freedomAcceptance','freedomPayout','so','platformRevenue','marginY1','marginFromM13'].map(key=>Math.round(q[key])),values,'deck p60, p80, p100, p102: '+tier);
}
const deckPilot=api.quote({serviceId:'excel',level:'Standard',pilotEligible:true});
assert.deepEqual([deckPilot.caseprice,deckPilot.pilotDiscount,deckPilot.serviceFee,deckPilot.clientTotal],[20000,5000,750,15750],'deck p100, p141 pilot fee');
assert.deepEqual(Object.values(context.SBUI.pilotGoals),[10,15,80,4,5,3],'deck p40 pilot targets');
assert.deepEqual([deckSettings.maxRevisions,deckSettings.autoAcceptWorkingDays,deckSettings.payoutWorkingDays],[1,3,2],'deck p100, p102 case rules');
for(const [id,name,age,size] of [['b1','Aigerim Zhumabayeva',36,'14'],['b2','Yerlan Saparov',41,'9'],['b3','Dana Kenzhebekova',27,'20'],['s2','Aruzhan Tulegenova',20,undefined],['s3','Alikhan Serikbayev',19,undefined]]){
 const u=api.user(id);
 assert.deepEqual([u.name,u.age,u.size,u.demo],[name,age,size,true],'deck p94, p96: '+id);
}
assert.equal(api.user('b3').companyMembership.role,'employee','deck p94, p96 director approval');
const proposedDeck=[];
for(const service of storage.state().services){
 const markup=context.SBUI.tierCards(service,false);
 assert.doesNotMatch(markup,/proposed|confirmed/i,'deck p80 public catalog must not characterize proposed tiers as confirmed');
 for(const [tier,cell] of Object.entries(service.levels))if(cell.proposed)proposedDeck.push(service.id+' '+tier);
}
assert.deepEqual(proposedDeck,['excel Plus','information Mini','information Standard','information Plus','content Mini','content Plus','prices Mini','prices Standard','catalog Plus'],'deck p80, p142: nine proposed sizes');
for(const [id,tier,pattern] of [['excel','Mini',/200 rows.*0 duplicates.*100%.*10% sample/],['catalog','Standard',/20 product cards.*all required fields.*every card/],['content','Standard',/8 Instagram post texts.*plagiarism check.*0 grammar errors/]]){
 assert.match(api.criteriaFor({serviceId:id,level:tier}).en[0],pattern,'deck p142: '+id);
}
assert.match(context.SBUI.expressCapacityNote(),/within 2 hours.*3 working days/,'deck p80 Express fallback');
assert.match(context.SBUI.statusProgress({status:'express_pending'}),/Coordinator confirms Express — target 2 h.*within 2 hours.*3 working days/,'deck p80 Express order status');
for(const language of ['ru','kz','en']){
 api.changeLanguage(language);
 const pilotCriteria=storage.state().services.flatMap(service=>Object.values(service.levels).filter(tier=>tier.pilotCase).map(tier=>tier.criteria[language][0]));
 assert.equal(pilotCriteria.length,3,'deck p142: three localized pilot acceptance standards');
 if(language==='en')assert.doesNotMatch(pilotCriteria.join(' '),/\p{Script=Cyrillic}/u,'deck p142: no Cyrillic in EN criteria');
 if(language==='kz')assert.match(pilotCriteria.join(' '),/[әғқңөұүі]/iu,'deck p142: Kazakh acceptance standards');
}
api.changeLanguage('en');
addStandingCases();
for(const [rating,verified,limit,paused] of [[4.74,false,1,false],[4.75,true,1,false],[4.9,true,2,false],[4,false,1,false],[3.99,false,1,true]]){
 storage.state().reviews.filter(r=>r.performerId==='s3').forEach(r=>{r.rating=rating;});
 const standing=api.performerStanding('s3');
 assert.deepEqual([standing.verified,standing.limit,standing.paused],[verified,limit,paused],'deck p102: '+rating);
}
const deckFaq=context.SBUI.faqItems();
assert.match(deckFaq,/quiz and a practical task, an NDA, and transactions kept on the platform/,'deck p97, p102 specialist requirements');
assert.match(deckFaq,/refund.{0,60}(only|only if).{0,90}(fail|deliver)/i,'deck p100 refund policy');
assert.match(context.SBUI.policyText('privacy'),/cloud in Kazakhstan.*Article 12.*only in your browser/,'deck p102 data storage');
assert.match(context.SBUI.exclusions(),/Academic assignments, fake reviews, spam and copied content/,'deck p102 exclusions');
assert.match(context.SBUI.tierCards(api.service('excel'),false),/\+5% fee/,'deck p80 SME fee next to tier price');
context.SBApp={pilotSession:()=>undefined};
assert.match(context.SBUI.pilotTargets(),/met → release MVP phase 2; missed → change and repeat once; missed twice → stop/i,'deck p40 pilot decision rule');
console.log('PASS: deck p40, p60, p80, p94, p96, p100, p102, p141 and p142 alignment.');

storage.reset();
api.changeLanguage('en');
const r7Session='round-seven-session';
context.SBApp={pilotSession:()=>r7Session};
const currentPilot=()=>api.analytics(o=>api.inPilotSession(o,r7Session));
const pilotValues=a=>[a.payingBusinesses,a.completed,a.onTime,a.averageRating,a.repeatOrders,a.repeatOrderClients];
assert.deepEqual(pilotValues(currentPilot()),[0,0,null,null,0,0]);
assert.deepEqual(Object.values(api.analytics().cash),[0,0,0,0]);
assert.equal(api.analytics().repeatRate,null);
assert.equal(api.analytics().averageRating,null);
assert.equal((context.SBUI.pilotTargets().match(/Not started/g)||[]).length,6);
assert.match(context.SBUI.pilotTargets(),/Counts only orders created in this demo session. No real clients or payments/);
console.log('PASS: pilot reset',JSON.stringify(pilotValues(currentPilot())));
const other=api.createOrder('b1',{...input,pilotSession:'previous-session'});
const current=api.createOrder('b1',{...input,serviceId:'excel',quickDemo:true,pilotSession:r7Session});
api.pay('b1',current.id,'qr');
api.acceptDemoContract('s2',current.id,true);
api.start('s2',current.id);
api.submitDemoDelivery('s2',current.id,{text:'DEMO results ready for review.',link:'https://example.com/demo-result'},'DEMO review completed.');
api.acceptDemoDelivery('b1',current.id);
api.review('b1',current.id,4,'DEMO: accepted the result.',true);
api.pay('b1',other.id,'qr');
assert.deepEqual(pilotValues(currentPilot()),[1,1,1,4,0,0]);
assert.equal(currentPilot().cash.held,15750);
assert.equal(currentPilot().repeatRate,0);
assert.equal(api.performerStanding('s2').rating,4);
console.log('PASS: pilot after one completed Quick Demo order',JSON.stringify(pilotValues(currentPilot())));
for(const [locale,all,category] of [['en','5 categories · 15 packages','3 packages'],['ru','5 категорий · 15 пакетов','3 пакета'],['kz','5 санат · 15 пакет','3 пакет']]){
 api.changeLanguage(locale);
 let department=null;
 Object.assign(context.SBApp,{route:()=> 'catalog',catalogDepartment:()=>department,filters:()=>({query:''})});
 assert.ok(context.SBUI.renderContent().includes(all));
 department='excel';
 assert.match(context.SBUI.renderContent(),new RegExp('catalog-results-head[^<>]*"><h3>[^<]+</h3><span>'+category+'</span>'));
}
console.log('PASS: both catalog counters in EN, RU and KK.');

api.changeLanguage(new URLSearchParams('?lang=en').get('lang'));
const pilotChips=()=>[...context.SBUI.pilotTargets().matchAll(/<span class="tag [^"]+">([^<]+)<\/span>/g)].map(match=>match[1]);
assert.deepEqual(pilotChips(),['Missed','Missed','Early · n=1','Early · n=1','Missed','Missed']);
for(let index=0;index<2;index++){
 const one=api.createOrder('b1',{...input,serviceId:'excel',quickDemo:true,pilotSession:r7Session});
 api.pay('b1',one.id,'qr');
 api.acceptDemoContract('s2',one.id,true);
 api.start('s2',one.id);
 api.submitDemoDelivery('s2',one.id,{text:'DEMO results ready for review.',link:'https://example.com/demo-result'},'DEMO review completed.');
 api.acceptDemoDelivery('b1',one.id);
 api.review('b1',one.id,5,'DEMO: accepted the result.',true);
}
assert.deepEqual([currentPilot().onTimeSample,currentPilot().ratingSample],[3,3]);
assert.deepEqual(pilotChips(),['Missed','Missed','Met','Met','Missed','Missed']);
console.log('PASS: one measured order shows Early and three meeting the targets show Met.');

const admin=api.user('a1');
assert.equal(Object.hasOwn(admin,'name'),false,'built-in coordinator does not store a translated name in seed data');
admin.name='Координатор SkillBridge'; // Legacy saved session.
let adminRoute='dashboard';
Object.assign(context.SBApp,{
 uid:()=>admin.id,route:()=>adminRoute,orderId:()=>current.id,
 filters:()=>({query:'',status:'',category:''}),
 canGoBack:()=>false,canGoForward:()=>false,mobileOpen:()=>false
});
context.innerWidth=1440;
for(const route of ['dashboard','admin-orders','order-detail']){
 adminRoute=route;
 const markup=context.SBUI.shell(context.SBUI.renderContent());
 const visible=markup.replace(/<[^>]+>/g,' ');
 assert.doesNotMatch(visible,/\p{Script=Cyrillic}/u,route+' English admin UI');
 assert.match(visible,/SkillBridge Coordinator \(demo\)/,route+' localized coordinator name');
}
const loginToast=context.SBUI.loginNotice(admin);
assert.equal(loginToast,'Selected SkillBridge Coordinator (demo)');
assert.doesNotMatch(loginToast,/\p{Script=Cyrillic}/u);
console.log('PASS: no Cyrillic in English coordinator overview, orders, timeline or login toast.');

const assignment=storage.state().notifications.find(event=>event.key==='assignmentConfirmed'&&event.params.orderId===current.id);
assert.equal(messages.notification(assignment),'SkillBridge Coordinator (demo) confirmed case '+current.id+'.');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
 assert.doesNotMatch(asset,/^(?:\/|[a-z]+:)/i,'runtime asset uses a relative URL');
 assert.ok(fs.existsSync(path.join(__dirname,'..',asset)),asset+' exists');
}
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/version.js'),'utf8'),context);
adminRoute='about';
assert.match(context.SBUI.renderContent(),/Version: [0-9a-f]{7} · built \d{4}-\d{2}-\d{2}/);
console.log('PASS: coordinator notifications, relative assets and About version stamp.');
const {sourceDigest}=require('../tools/stamp.cjs');
assert.equal(context.SBVersion.sourceDigest,sourceDigest(),'js/version.js must cover the latest JS and CSS contents');
console.log('PASS: version stamp matches every current JS and CSS source.');
const git=(...args)=>require('node:child_process').execFileSync('git',args,{cwd:path.join(__dirname,'..'),encoding:'utf8'}).trim();
if(git('rev-parse','--is-shallow-repository')==='false'){
 const latestSource=git('log','-1','--format=%H','--','js','css',':(exclude)js/version.js');
 git('merge-base','--is-ancestor',latestSource,context.SBVersion.revision);
 console.log('PASS: checkout stamp includes the latest committed JS and CSS revision.');
}
