const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');
const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const orderInput={serviceId:'excel',level:'S',title:'Демо: сверка продаж',brief:'Сверьте суммы продаж в вымышленной таблице и проверьте дубликаты.',materialsReady:true,materialsRights:true,caseRules:true};
const explanation='Демо: эта причина относится к синтетическому заказу.';
let sequence=0;

async function exercise(browser,width,number,exercise){
 const page=await browser.newPage({viewport:{width,height:850},acceptDownloads:true});
 page.setDefaultTimeout(3800);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 const selector=(action,suffix='')=>page.locator('[data-action="'+action+'"]'+suffix).filter({visible:true}).first();
 const click=(action,suffix)=>selector(action,suffix).click();
 const field=name=>page.locator('.modal [name="'+name+'"]');
 const fill=(name,value)=>field(name).fill(value);
 const submit=()=>page.locator('.modal [type="submit"]').click();
 const widthCheck=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 const route=async(uid,target)=>{
  if(uid)await page.evaluate(id=>sessionStorage.setItem('sb-current-user',id),uid);
  await page.goto(base+'?lang=ru&flow='+ ++sequence+'#/'+target);
  if(uid)assert.equal(await page.evaluate(()=>SBApp.uid()),uid);
  await widthCheck();
 };
 const open=(uid,oid)=>route(uid,'orders/'+oid);
 const order=id=>page.evaluate(id=>SBData.order(id),id);
 const ledger=id=>page.evaluate(id=>SBStorage.state().ledger.filter(row=>row.orderId===id),id);
 // Team model: create → the client pays → the admin assigns a tested student → the student submits → the team checks → client review.
 const fixture=(stage='open',extra={})=>page.evaluate(({stage,input})=>{
  const api=SBData,o=api.createOrder('b1',input);
  if(stage==='open'||stage==='awaiting_payment')return o.id;
  api.pay('b1',o.id,'card',true);
  if(stage==='paid')return o.id;
  api.assign('a1',o.id,'s2');
  if(stage==='confirmed'||stage==='in_progress')return o.id;
  api.submit('s2',o.id,{text:'Демо: таблица сверена и подготовлена.',link:'https://example.com/result'});
  if(stage==='qa_review')return o.id;
  api.qaDecision('a1',o.id,true,'');
  return o.id;
 },{stage,input:{...orderInput,...extra}});
 const state=async(id,status)=>{
  await page.waitForFunction(([id,status])=>SBData.order(id).status===status,[id,status]);
  await widthCheck();
 };
 const handoff=()=>click('continue-as');
 // Team model (slides 13, 24): the client pays the package price, then the admin assigns a student who passed the test.
 const hire=async id=>{
  await click('open-pay');await page.locator('.modal form[data-form="pay"]').waitFor();
  const total=Number(await page.locator('.modal [data-customer-total]').getAttribute('data-customer-total'));
  assert.ok(await page.locator('.modal form[data-form="pay"] input[type="checkbox"]').count()<=2,'at most two consents on the pay dialog');
  await field('representative').check();if(await page.locator('.modal input[name="checkout-consent"]').count())await field('checkout-consent').check();await submit();await state(id,'open_for_performers');
  assert.equal((await ledger(id)).find(row=>row.type==='held').amount,total);
  assert.equal((await order(id)).performerId,null,'nobody is assigned before the admin decides');
  await handoff();await click('open-assign');
  const pick=await page.locator('.modal input[name="performerId"]').first().getAttribute('value');
  assert.equal(await page.evaluate(([id,pick])=>SBData.qualification(pick,SBData.order(id).serviceId),[id,pick]),true,'only students who passed the category test are offered');
  await page.locator('.modal input[name="performerId"]').first().check();await submit();await state(id,'in_progress');
  assert.equal((await order(id)).performerId,pick);
  return total;
 };
 const accept=async id=>{await click('client-approve');for(const box of await page.locator('.modal [data-accept-check]').all())await box.check();await page.locator('.modal [data-accept-submit]').click();await state(id,'approved');};
 const payout=async id=>{await handoff();await click('settle-order');await click('confirm-action');await state(id,'completed');};
 // The team checks each result before release (sheet «Assumptions»); then the client reviews it.
 const review=async id=>{await state(id,'qa_review');await handoff();await click('open-qa');await page.locator('.modal select[name="decision"]').selectOption('pass');await submit();await state(id,'client_review');await handoff();};
 const create=async ({custom=false,draft=false,category='excel',level='S'}={})=>{
  await route('b1','catalog/'+category);
  await click('start-order',custom?'[data-sid="custom"]':'[data-level="'+level+'"]');
  // A catalog size opens the assistant; these flows use its manual path.
  if(!custom){await page.locator('.bb-shell').waitFor();await page.locator('#bb-root [data-bb-manual]').click();await page.locator('.modal [data-form="create-order"]').waitFor();}
  await fill('title',orderInput.title);await fill('brief',orderInput.brief);
  for(const input of await page.locator('.modal input[type=number][required]:visible').all())await input.fill('1');
  assert.equal(await page.locator('.modal [data-form="create-order"] input[type="checkbox"]').count(),1,'one consent at publish');
  await field('caseRules').check();
  if(draft)return;
  await submit();
  await page.waitForURL(/#\/orders\//);
  return page.url().split('/').at(-1);
 };
 try {
  await page.goto(base+'?demo=reset&lang=ru');
  await exercise({page,click,selector,field,fill,submit,route,open,order,ledger,fixture,state,handoff,hire,accept,payout,review,create,widthCheck});
  assert.deepEqual(errors,[]);
  console.log(width,number,'PASS');
 }catch(error){
  console.error(width,number,'FAIL',error.message,'URL',page.url());
  process.exitCode=1;
 }finally{await page.close();}
}

const cases={
 '8 revision and Excel attachment':async({page,fixture,open,click,fill,submit,state,order,handoff,field,review,accept})=>{
  // An M order: the S deadline (24 hours) is shorter than the two working days a revision gets.
  const id=await fixture('client_review',{level:'M'});const original=(await order(id)).deadline;
  await open('b1',id);await click('open-revision');
  await fill('reason',explanation);await fill('expected','Добавить итоговую строку.');
  await submit();await state(id,'revision_requested');
  assert.equal((await order(id)).customerRevisionCount,1);
  assert.equal((await order(id)).deadline,original);
  await handoff();await click('open-submit');await fill('text',explanation);
  await field('file').setInputFiles({name:'revised.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from('DEMO test metadata only')});
  await submit();await review(id);
  assert.match(await page.locator('#content .delivery-file').first().innerText(),/revised\.xlsx.*файл не хранится/s);
  assert.deepEqual(Object.keys((await order(id)).delivery.file).sort(),['name','size','type']);
  assert.equal(await page.locator('[data-action="open-revision"]').count(),0);
  assert.match(await page.locator('[data-revision-used]').innerText(),/доработка уже использована/);
  await accept(id);
 },
 '9 dispute refund and payout':async({page,fixture,open,click,fill,submit,state,handoff,route,order,field,ledger})=>{
  for(const resolution of ['refund','accept']){
   const id=await fixture('client_review');
   await page.evaluate(id=>{SBData.revision('b1',id,'Пункт чек-листа не выполнен в результате.',{classification:'in_scope',criterion:0,expected:'Как в брифе заказа.'});SBData.submit('s2',id,{text:'Демо: исправленная версия таблицы.',link:'https://example.com/result2'});SBData.qaDecision('a1',id,true,'');},id);
   await open('b1',id);assert.ok(await page.locator('[data-dispute-item]').count()===0);await click('open-dispute');assert.ok(await page.locator('.modal [data-dispute-item]').isVisible());
   await fill('reason',explanation);await submit();await state(id,'disputed');
   await handoff();await route('a1','disputes');await click('open-resolve','[data-oid="'+id+'"]');
   await page.locator(`.modal input[name="resolution"][value="${resolution}"]`).check();await fill('reason',explanation);await submit();
   await state(id,resolution==='refund'?'refunded':'approved');
   assert.equal((await order(id)).dispute.resolution,resolution);
   if(resolution==='refund'){
    const rows=await ledger(id);
    assert.equal(rows.find(x=>x.type==='demo_refund').amount,rows.find(x=>x.type==='held').amount);
    assert.ok(!rows.some(row=>row.type==='performer_net_payout'));
    await open('b1',id);
    assert.equal(Number(await page.locator('[data-refund-amount]').getAttribute('data-refund-amount')),rows.find(x=>x.type==='held').amount);
   }else{
    await open('a1',id);await click('settle-order');await click('confirm-action');await state(id,'completed');
    const payout=(await ledger(id)).find(x=>x.type==='performer_net_payout').amount;
    assert.equal(payout,(await order(id)).financialSnapshot.amounts.performerNet);
   }
  }
 },
 '10 size proposed by the admin':async({page,create,handoff,click,fill,submit,state,hire,order,field,review,accept,payout,route})=>{
  // The seeded month already has closed orders: the finance block must grow by exactly this order's amounts.
  const totals=async()=>{await route('a1','finance');const read=async key=>Number((await page.locator('[data-finance-total="'+key+'"] strong').textContent()).replace(/\D/g,''));return [await read('clientTotal'),await read('performerNet')];};
  const before=await totals();
  const id=await create({custom:true});await state(id,'quote_pending');await handoff();await click('send-quote');await field('level').selectOption('M');await submit();
  await state(id,'quote_sent');await handoff();await click('quote-decision','[data-accept="yes"]');await state(id,'awaiting_payment');
  assert.equal((await order(id)).level,'M');assert.equal((await order(id)).price,12500,'the size chosen by the admin keeps the package price');assert.equal(await hire(id),12500);
  await handoff();
  await click('open-submit');await fill('text',explanation);await field('result-link').fill('https://example.com/deliverable');await submit();
  await review(id);await accept(id);await payout(id);
  const completed=await order(id),amounts=completed.financialSnapshot.amounts;
  const expected=await page.evaluate(values=>values.map(SBUI.money),[amounts.clientTotal,amounts.performerNet]);
  await route(completed.performerId,'earnings');
  assert.ok((await page.locator('#content').innerText()).includes(expected[1]));
  const now=await totals();
  assert.deepEqual([now[0]-before[0],now[1]-before[1]],[amounts.clientTotal,amounts.performerNet]);
  for(const [index,key] of ['clientTotal','performerNet'].entries()){
   assert.equal(await page.locator('[data-finance-total="'+key+'"] strong').textContent(),await page.evaluate(value=>SBUI.money(value),now[index]));
  }
 },
 '12 deadline extension, no backup performer':async({page,fixture,open,click,fill,submit,handoff,order})=>{
  const id=await fixture('in_progress');await open('s2',id);
  assert.equal(await page.locator('[data-action="request-replacement"]').count(),0);
  await open('a1',id);
  assert.equal(await page.locator('[data-action="replace-performer"]').count(),0);
  assert.equal(await page.locator('[data-action="open-qa"]').count(),0);
  const current=await order(id);
  assert.equal(await page.locator('[data-action="propose-deadline"]').count(),0,'the admin does not propose deadlines: the performer asks, the client decides');
  await open('s2',id);
  await page.evaluate(()=>document.querySelectorAll('.trouble-menu').forEach(menu=>menu.open=true));
  await click('open-extension');await fill('days','2');await fill('reason',explanation);await submit();await open('b1',id);
  await click('deadline-decision','[data-accept="yes"]');
  const extended=await order(id);assert.equal(extended.deadline,extended.deadlineRequest.proposedDeadline);
  assert.ok(Date.parse(extended.deadline)>Date.parse(current.deadline));
 },
 '13 cancellation':async({page,fixture,open,click,ledger,state})=>{
  const unpaid=await fixture();await open('b1',unpaid);await click('cancel-order');await click('confirm-action');await state(unpaid,'cancelled');assert.deepEqual(await ledger(unpaid),[]);
  const paid=await fixture('confirmed');await open('b1',paid);assert.equal(await page.locator('[data-action="cancel-order"]').count(),0);
  assert.equal(await page.evaluate(id=>{try{SBData.cancel('b1',id);return false;}catch{return true;}},paid),true);
  assert.deepEqual((await ledger(paid)).map(row=>row.type).sort(),['held','provider_card_fee']);
 },
 '14 automatic acceptance and missed deadline':async({page,fixture,route,click,state,order,open})=>{
  const id=await fixture('client_review');await route('a1','finance');await click('advance-demo');await state(id,'approved');
  assert.ok(Date.parse((await order(id)).acceptedAt)>=Date.parse((await order(id)).autoAcceptAt));
  const late=await fixture('in_progress');
  await page.evaluate(id=>{SBData.order(id).deadline=new Date(Date.now()-3600000).toISOString();SBStorage.save();},late);
  await open('a1',late);
  assert.match(await page.locator('#content').innerText(),/Срок истёк/);
 },
 '15 draft reload':async({page,create,click,field,submit,state})=>{
  await create({draft:true});await click('save-draft');await page.reload();await click('resume-draft');
  assert.equal(await field('title').inputValue(),orderInput.title);
  assert.equal(await field('brief').inputValue(),orderInput.brief);
  await submit();await page.waitForURL(/#\/orders\//);await state(page.url().split('/').at(-1),'awaiting_payment');
 },
 '16 workspaces, profile and data':async({page,fixture,route,click,field,fill,submit,order,widthCheck})=>{
  const id=await fixture('client_review');
  await route('s2','screening');
  const sid=await page.locator('[data-action="open-test"]').first().getAttribute('data-sid');
  let firstAttempt=[];
  for(const pass of [false,true]){
   await click('open-test','[data-sid="'+sid+'"]');
   await page.waitForFunction(sid=>window.SBTestBank?.[sid]&&document.querySelector('.modal [name="q0"]'),sid);
   // A retry draws mostly new questions from the category pool.
   const ids=await page.evaluate(sid=>SBTestBank[sid].map(question=>question.id),sid);
   if(pass)assert.ok(ids.filter(id=>firstAttempt.includes(id)).length<=1,'retry repeats '+ids);else firstAttempt=ids;
   const answers=await page.evaluate(sid=>SBTestBank[sid].map(question=>({correct:question.correct,count:question.a.length})),sid);
   // The pass mark is 5 of 6: one wrong answer still passes, two wrong answers do not.
   const misses=pass?1:2;
   for(const [i,item] of answers.entries())await page.locator(`.modal [name="q${i}"][value="${i<misses?(item.correct+1)%item.count:item.correct}"]`).check();
   await fill('practical',explanation);await submit();
   assert.equal(await page.locator(pass?'.assessment-result.passed':'.assessment-result.retry').count(),1);
   assert.equal((await page.locator('.assessment-score').innerText()).replace(/\s/g,''),`${answers.length-misses}/${answers.length}`);
   if(!pass){
    // A failed attempt marks the wrong answers but never shows the right option, and the retry waits for the next working day.
    assert.equal(await page.locator('.modal [data-test-retry]').count(),1);
    assert.equal(await page.locator('.modal .assessment-review').innerText().then(text=>/Рекомендуемый подход/.test(text)),false);
    await click('close-modal');
    assert.equal(await page.locator('[data-test-cooldown]').count(),1,'no instant retry');
    await page.evaluate(sid=>{const t=SBStorage.state().skillTests.find(x=>x.userId==='s2'&&x.serviceId===sid&&!x.passed);t.retryAt=new Date(Date.now()-60000).toISOString();SBStorage.save();},sid);
    await route('s2','screening');
    continue;
   }
   await click('close-modal');
  }
  for(const [actor,target,head] of [['s2','portfolio','Портфолио'],['s2','earnings','Вознаграждения'],['a1','finance','Финансы'],['b1','customer-finance','Финансы']]){
   await route(actor,target);assert.match(await page.locator('main h1').innerText(),new RegExp(head,'i'));
  }
  for(const actor of ['b1','s2','a1']){
   await route(actor,'messages');
   await page.locator('.inbox-thread[data-oid="'+id+'"]').click();
   await page.locator('#inbox-message-input').fill('Демо сообщение '+actor);
   await page.locator('.inbox-compose button[type=submit]').click();
   assert.match(await page.locator('#inbox-chat-feed').innerText(),new RegExp('Демо сообщение '+actor));
   await widthCheck();
  }
  await route('b1','notifications');await click('read-all');
  assert.equal(await page.evaluate(()=>SBData.stats('b1').unread),0);
  await route('s2','profile');
  const profile=page.locator('form[data-form="profile"]');
  // The performer's profile form sits folded under the skill passport.
  await page.locator('.profile-edit > summary').click();
  await profile.locator('[name="name"]').fill('Аружан Демо');
  await profile.locator('button[type=submit]').click();
  await page.reload();
  assert.equal(await profile.locator('[name="name"]').inputValue(),'Аружан Демо');
  await route('a1','data');
  await page.evaluate(()=>{delete window.showSaveFilePicker;});
  await page.locator('.profile-menu summary').click();
  const download=page.waitForEvent('download');
  await click('save-json');
  const file=await download;
  const json=await fs.readFile(await file.path(),'utf8');
  assert.equal(JSON.parse(json).meta.schemaVersion,11);
  await route(null,'');
  await click('reset-defense');await click('confirm-action');
  assert.equal(await page.evaluate(id=>SBStorage.state().orders.some(order=>order.id===id),id),false);
  if(await page.locator('.landing-menu summary').isVisible()){
   await page.locator('.landing-menu summary').click();
   await page.locator('.landing-menu [data-action="account-picker"]').click();
  }else await click('account-picker');
  await click('add-demo-user','[data-role="business"]');
  await fill('name','Демо Заказчик');await fill('company','Демо Компания');
  for(const box of await page.locator('.modal input[type=checkbox][required]').all())await box.check();
  await submit();assert.match(await page.locator('main h1').innerText(),/Демо/);
  await route('a1','data');
  await page.locator('#json-import').setInputFiles({name:'demo.json',mimeType:'application/json',buffer:Buffer.from(json)});
  await page.waitForFunction(id=>SBStorage.state().orders.some(order=>order.id===id),id);
  assert.equal((await order(id)).status,'client_review');
 },
 '17 catalog M through payout':async({page,create,handoff,click,fill,submit,state,hire,order,field,review,accept,payout,route,ledger})=>{
  // The seeded month already has closed orders: the fee total grows by exactly this order's fee.
  const fee=async()=>{await route('a1','finance');return Number((await page.locator('[data-finance-total="commission"] strong').innerText()).replace(/\D/g,''));};
  const before=await fee();
  const id=await create({category:'catalog',level:'M'});
  await state(id,'awaiting_payment');assert.equal(await hire(id),12500);
  await handoff();
  await click('open-submit');await fill('text',explanation);await field('result-link').fill('https://example.com/catalog');await submit();
  await review(id);await accept(id);await payout(id);
  const q=(await order(id)).financialSnapshot.amounts;
  assert.deepEqual([q.clientTotal,q.performerGross,q.performerNet,q.commission],[12500,10000,10000,2500]);
  const recorded=await ledger(id);
  assert.equal(recorded.find(row=>row.type==='platform_contribution').amount,q.contribution);
  assert.equal(await fee()-before,2500);
 },

};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 try{
  await Promise.all([375,1024].map(async width=>{
   for(const [number,check] of Object.entries(cases))await exercise(browser,width,number,check);
  }));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
