const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');
const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const orderInput={serviceId:'excel',level:'Mini',title:'Демо: сверка продаж',brief:'Сверьте суммы продаж в вымышленной таблице и проверьте дубликаты.',materialsReady:true,materialsRights:true,caseRules:true};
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
 const fixture=(stage='awaiting_payment',extra={})=>page.evaluate(({stage,input})=>{
  const api=SBData,o=api.createOrder('b1',input);
  if(stage==='awaiting_payment')return o.id;
  api.pay('b1',o.id);
  if(stage==='paid_held')return o.id;
  api.openPaid('a1',o.id);api.apply('s2',o.id,true);api.assign('a1',o.id,'s2');api.start('s2',o.id);
  if(stage==='in_progress')return o.id;
  api.submit('s2',o.id,{text:'Демо: таблица сверена и подготовлена.',link:'https://example.com/result'});
  api.qa('a1',o.id,true,'',api.reviewChecklist(o).criteria.ru.map(()=>true));
  return o.id;
 },{stage,input:{...orderInput,...extra}});
 const state=async(id,status)=>{
  await page.waitForFunction(([id,status])=>SBData.order(id).status===status,[id,status]);
  await widthCheck();
 };
 const handoff=()=>click('continue-as');
 const pay=async (id,slot)=>{
  const total=Number(await page.locator('#content [data-customer-total]').getAttribute('data-customer-total'));
  await click('open-pay');
  if(slot)assert.match(await page.locator('.modal .pilot-pill').innerText(),new RegExp(slot+' из 10'));
  assert.equal(Number(await page.locator('.modal [data-customer-total]').getAttribute('data-customer-total')),total);
  await field('checkout-consent').check();await submit();await state(id,'paid_held');
  assert.equal((await ledger(id)).find(row=>row.type==='held').amount,total);
  return total;
 };
 const accept=async id=>{await click('client-approve');await click('confirm-action');await state(id,'approved');};
 const payout=async id=>{await handoff();await click('split-case');await state(id,'split_done');await click('schedule-payout');await click('release');await click('confirm-action');await state(id,'completed');};
 const qa=async id=>{await handoff();await click('open-qa');for(const box of await page.locator('.modal input[type=checkbox]').all())await box.check();await submit();await state(id,'client_review');await handoff();};
 const create=async ({custom=false,express=false,draft=false}={})=>{
  await route('b1','catalog/excel');
  await click('start-order',custom?'[data-sid="custom"]':'[data-level="Mini"]');
  await fill('title',orderInput.title);await fill('brief',orderInput.brief);
  for(const input of await page.locator('.modal input[type=number][required]:visible').all())await input.fill('1');
  for(const flag of ['materialsReady','materialsRights','caseRules',...(custom?['scopeAccepted']:[]),...(express?['express']:[])])await field(flag).check();
  if(draft)return;
  await submit();
  await page.waitForURL(/#\/orders\//);
  return page.url().split('/').at(-1);
 };
 try {
  await page.goto(base+'?demo=reset&lang=ru');
  await exercise({page,click,selector,field,fill,submit,route,open,order,ledger,fixture,state,handoff,pay,accept,payout,qa,create,widthCheck});
  assert.deepEqual(errors,[]);
  console.log(width,number,'PASS');
 }catch(error){
  console.error(width,number,'FAIL',error.message,'URL',page.url());
  process.exitCode=1;
 }finally{await page.close();}
}

const cases={
 '8 revision and Excel attachment':async({page,fixture,open,click,fill,submit,state,order,handoff,field,qa,accept})=>{
  const id=await fixture('client_review');const original=(await order(id)).deadline;
  await open('b1',id);await click('open-revision');
  await fill('reason',explanation);await fill('expected','Добавить итоговую строку.');
  await submit();await state(id,'revision_requested');
  assert.equal((await order(id)).customerRevisionCount,1);
  assert.equal((await order(id)).deadline,original);
  await handoff();await click('open-submit');await fill('text',explanation);
  await field('file').setInputFiles({name:'revised.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from('DEMO test metadata only')});
  await submit();await state(id,'qa_review');await qa(id);
  assert.match(await page.locator('#content .delivery-file').first().innerText(),/revised\.xlsx.*файл не хранится/s);
  assert.deepEqual(Object.keys((await order(id)).delivery.file).sort(),['name','size','type']);
  assert.equal(await page.locator('[data-action="open-revision"]').count(),0);
  assert.match(await page.locator('[data-revision-used]').innerText(),/уже использована/);
  await accept(id);
 },
 '9 dispute refund and payout':async({page,fixture,open,click,fill,submit,state,handoff,route,order,field,ledger})=>{
  for(const resolution of ['refund','accept']){
   const id=await fixture('client_review');await open('b1',id);await click('open-dispute');
   await fill('reason',explanation);await submit();await state(id,'disputed');
   await handoff();await route('a1','disputes');await click('open-resolve','[data-oid="'+id+'"]');
   await field('resolution').selectOption(resolution);await fill('reason',explanation);await submit();
   await state(id,resolution==='refund'?'refunded':'approved');
   assert.equal((await order(id)).dispute.resolution,resolution);
   if(resolution==='refund'){
    const rows=await ledger(id);
    assert.equal(rows.find(x=>x.type==='demo_refund').amount,rows.find(x=>x.type==='held').amount);
    assert.ok(!rows.some(row=>row.type==='performer_net_payout'));
    await open('b1',id);
    assert.equal(Number(await page.locator('[data-refund-amount]').getAttribute('data-refund-amount')),rows.find(x=>x.type==='held').amount);
   }else{
    await open('a1',id);await click('split-case');await click('schedule-payout');await click('release');await click('confirm-action');await state(id,'completed');
    const payout=(await ledger(id)).find(x=>x.type==='performer_net_payout').amount;
    assert.equal(payout,(await order(id)).financialSnapshot.amounts.performerNet);
   }
  }
 },
 '10 custom quote':async({page,create,handoff,click,fill,submit,state,pay,order,field,qa,accept,payout,route})=>{
  const id=await create({custom:true});await state(id,'quote_pending');await handoff();await click('send-quote');await fill('price','15000');await submit();
  await state(id,'quote_sent');await handoff();await click('quote-decision','[data-accept="yes"]');await state(id,'awaiting_payment');
  assert.equal((await order(id)).price,15000);assert.equal(await pay(id),11813);
  await handoff();await click('publish-case');await handoff();await click('apply');await field('signed').check();await submit();
  await handoff();await click('open-assign');await submit();await handoff();await click('start-work');
  await click('open-submit');await fill('text',explanation);await field('result-link').fill('https://example.com/deliverable');await submit();
  await qa(id);await accept(id);await payout(id);
  const completed=await order(id),amounts=completed.financialSnapshot.amounts;
  const expected=await page.evaluate(values=>values.map(SBUI.money),[amounts.clientTotal,amounts.performerNet]);
  await route(completed.performerId,'earnings');
  assert.ok((await page.locator('#content').innerText()).includes(expected[1]));
  await route('a1','finance');
  for(const [index,key] of ['clientTotal','performerNet'].entries()){
   assert.equal(await page.locator('[data-finance-total="'+key+'"] strong').textContent(),expected[index]);
  }
 },
 '11 Express approval and fallback':async({page,create,handoff,click,fill,submit,state,pay,order})=>{
  for(const allowed of [true,false]){
   await page.goto(base+'?demo=reset&lang=ru&flow='+ ++sequence);
   const id=await create({express:true});await state(id,'express_pending');await handoff();
   await click('express-decision','[data-accept="'+(allowed?'yes':'no')+'"]');
   if(!allowed){await fill('reason',explanation);await submit();}
   await state(id,'awaiting_payment');await handoff();
   assert.match(await page.locator('#content').innerText(),allowed?/24 часа с момента оплаты/:/Обычный срок с момента оплаты/);
   assert.equal(await pay(id),allowed?12796:9844);
   const paid=await order(id),q=paid.financialSnapshot.amounts;
   assert.equal(q.caseprice,allowed?16250:12500);
   if(allowed)assert.equal(Date.parse(paid.deadline)-Date.parse(paid.paidAt),86400000);
   else assert.equal(paid.deadline,await page.evaluate(at=>SBData.workingDeadline(3,Date.parse(at)),paid.paidAt));
  }
 },
 '12 replacement and deadline':async({fixture,open,click,fill,submit,handoff,state,order})=>{
  const id=await fixture('in_progress');await open('s2',id);await click('request-replacement');await fill('reason',explanation);await submit();
  assert.equal((await order(id)).replacementRequest.pending,true);
  await handoff();await click('replace-performer');await fill('reason',explanation);await submit();await state(id,'open_for_performers');
  const current=await order(id);
  assert.equal(current.performerId,null);assert.equal(current.deadline,current.originalDeadline);
  await click('propose-deadline');await fill('days','2');await fill('reason',explanation);await submit();await handoff();
  await click('deadline-decision','[data-accept="yes"]');
  const extended=await order(id);assert.equal(extended.deadline,extended.deadlineRequest.proposedDeadline);
  assert.ok(Date.parse(extended.deadline)>Date.parse(current.deadline));
 },
 '13 cancellation':async({page,fixture,open,click,ledger,state})=>{
  const unpaid=await fixture();await open('b1',unpaid);await click('cancel-order');await click('confirm-action');await state(unpaid,'cancelled');assert.deepEqual(await ledger(unpaid),[]);
  const paid=await fixture('paid_held');await open('b1',paid);assert.equal(await page.locator('[data-action="cancel-order"]').count(),0);
  assert.equal(await page.evaluate(id=>{try{SBData.cancel('b1',id);return false;}catch{return true;}},paid),true);
  assert.deepEqual((await ledger(paid)).map(row=>row.type),['held']);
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
  for(const pass of [false,true]){
   await click('open-test','[data-sid="'+sid+'"]');
   const answers=await page.evaluate(sid=>SBTestBank[sid].map(question=>({correct:question.correct,count:question.a.length})),sid);
   for(const [i,item] of answers.entries())await field('q'+i).filter({visible:true}).nth(pass?item.correct:(item.correct+1)%item.count).check();
   await fill('practical',explanation);await submit();
   assert.equal(await page.locator(pass?'.assessment-result.passed':'.assessment-result.retry').count(),1);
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
  assert.equal(JSON.parse(json).meta.schemaVersion,5);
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
 '17 pilot ten unique companies':async({page,open,pay})=>{
  const orders=await page.evaluate(input=>{
   const api=SBData,ids=[];
   for(let i=1;i<=11;i++){
    const uid='pilot-'+i;
    SBStorage.state().users.push({id:uid,name:'Демо '+i,company:'Компания '+i,role:'business',demo:true,available:true});
    ids.push(api.createOrder(uid,input).id);
   }
   return ids;
  },orderInput);
  await open('pilot-1',orders[0]);assert.equal(await pay(orders[0],1),9844);
  const middle=await page.evaluate(({ids,input})=>{
   const api=SBData,paid=[];
   const repeat=api.createOrder('pilot-1',input);api.pay('pilot-1',repeat.id);paid.push(api.quote(repeat).pilotDiscount);
   for(let i=1;i<9;i++){
    const o=api.order(ids[i]);api.pay(o.businessId,o.id);paid.push(api.quote(o).pilotDiscount);
   }
   return {paid,remaining:api.promotion().remaining};
  },{ids:orders,input:orderInput});
  assert.deepEqual(middle.paid,[0,...Array(8).fill(3125)]);assert.equal(middle.remaining,1);
  await open('pilot-10',orders[9]);assert.equal(await pay(orders[9],10),9844);
  await open('pilot-11',orders[10]);assert.equal(await pay(orders[10]),13125);
  assert.equal(await page.evaluate(()=>SBData.promotion().remaining),0);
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
