// Chrome walk through the product-depth rules (T-09 … T-11): level passport and assignment, locked tasks, offer comparison,
// checklist acceptance, step window, refusal, contact mark, model panel and the rules map. Three languages, phone and desktop.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 try{
  const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  for(const [lang,width] of [['ru',1280],['kk',375],['en',375],['en',1024]]){
   const page=await browser.newPage({viewport:{width,height:850}});
   page.setDefaultTimeout(6000);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',message=>{if(message.type()==='error'&&!/Failed to load resource/.test(message.text()))errors.push(message.text());});
   // Phones keep the primary action in a sticky bar at the bottom: centre the target first so the bar does not cover it.
   const click=async(action,extra='')=>{const target=page.locator('[data-action="'+action+'"]'+extra).filter({visible:true}).first();await target.evaluate(node=>node.scrollIntoView({block:'center'})).catch(()=>{});return target.click();};
   const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'no horizontal scroll at '+width);
   const as=async(uid,target)=>{
    await page.evaluate(id=>id?sessionStorage.setItem('sb-current-user',id):sessionStorage.removeItem('sb-current-user'),uid);
    await page.goto(base+'?lang='+lang+'&t='+Math.random()+'#/'+target);
    await page.waitForFunction(()=>document.querySelector('#app')?.children.length>0);
   };
   const status=(id,value)=>page.waitForFunction(([id,value])=>SBData.order(id).status===value,[id,value]);
   await page.goto(base+'?demo=reset&lang='+lang);
   await page.waitForFunction(()=>window.SBData&&document.querySelector('#app')?.children.length>0);

   /* 0. Landing S/M/L receipts: the same numbers as the model (middle of each range, and the minimum order); first-steps card for a client and a performer. */
   const card=async level=>(await page.locator(`[data-size-card="${level}"]`).innerText()).replace(/[\s,\u00a0\u202f]/g,'');
   assert.match(await card('S'),/7500.*1429.*1508.*4563/s);
   assert.match(await card('M'),/15000.*2857.*3018.*9125/s);
   assert.match(await card('L'),/32500.*6190.*6538.*19772/s);
   assert.match((await page.locator('[data-calc-out]').innerText()).replace(/[\s,\u00a0\u202f]/g,''),/2857.*3018.*9125/s,'the M receipt is the 15 000 ₸ example');
   assert.match((await page.locator('#calc .ck-land-note').innerText()).replace(/[\s,\u00a0\u202f]/g,''),/5000.*3042/s);
   await fits();
   // Kamila (s6) is new: category test passed, first offer sent, nothing accepted yet. Veterans with a history see no card.
   await as('s6','dashboard');
   assert.equal(await page.locator('[data-journey] li').count(),4);
   await as('s2','dashboard');
   assert.equal(await page.locator('[data-journey]').count(),0);
   await as('b1','dashboard');
   assert.equal(await page.locator('[data-journey] li.is-current').count(),1);
   await fits();

   /* 1. Rules map is public; every card links to a section; a "why" link focuses its card. */
   await as(null,'rules');
   const cards=await page.locator('[data-rule-card]').count();
   assert.ok(cards>=15);
   assert.equal(await page.locator('[data-rule-card] .rule-where').count()>=cards,true);
   await click('rule-step','[data-step="5"]');
   const onStep=await page.locator('[data-rule-card]').count();
   assert.ok(onStep>0&&onStep<cards);
   assert.ok(await page.locator('[data-rule-card="checklist"]').isVisible());
   assert.equal(await page.locator('[data-rule-card] .rule-pilot').count(),onStep);
   await click('rule-step','[data-step="0"]');
   await fits();

   /* 2. Passport: level 1 in spreadsheets with a path to level 2; the M task is locked. */
   await as('s1','profile');
   assert.equal(await page.locator('[data-level-card="excel"]').getAttribute('data-level'),'1');
   assert.equal(await page.locator('[data-level-card="excel"] .level-meter').count(),3);
   await fits();
   // The seeded market has an open spreadsheet task of size M: Arman (level 1) sees it locked.
   const lockedId=await page.evaluate(()=>SBStorage.state().orders.find(o=>o.serviceId==='excel'&&o.level==='M'&&['open_for_performers','accepted_by_performer'].includes(o.status)).id);
   await as('s1','opportunities');
   assert.ok(await page.locator('[data-locked-task="'+lockedId+'"]').isVisible());
   assert.equal(await page.evaluate(id=>SBData.canSeeCase(SBData.order(id),'s1'),lockedId),false);
   await fits();

   /* 3. Level assignment: the performer submits, the admin checks every item, level 2 opens the M task. */
   await as('s1','profile');
   await click('open-level-assignment','[data-sid="excel"]');
   await page.locator('.modal [name="answer"]').fill('Соберу три листа в одну таблицу, проверю формулы, добавлю итоговый блок и три вывода с числами.');
   await page.locator('.modal [type="submit"]').click();
   await page.locator('[data-level-pending]').waitFor();
   await as('a1','admin-screening');
   await click('open-level-review');
   for(const box of await page.locator('.modal .accept-item input').all())await box.check();
   await fits();
   await page.locator('.modal [name="decision"][value="approve"]').click();
   await page.waitForFunction(()=>SBData.accessLevel('s1','excel')===2);
   await as('s1','opportunities');
   assert.equal(await page.locator('[data-locked-task="'+lockedId+'"]').count(),0);
   await as('s1','profile');
   await click('open-rule');
   await page.locator('[data-rule-card="levels"].is-focus').waitFor();

   /* 4. An S order: two offers, comparison with sorting, the client chooses, the performer withdraws, the client chooses again. */
   const id=await page.evaluate(()=>SBData.createOrder('b1',{pilotSession:sessionStorage.getItem('sb-pilot-session'),serviceId:'excel',level:'S',title:'Сверка продаж за ноябрь',brief:'Сверьте суммы продаж в таблице и отметьте дубликаты и пропуски.',materialsReady:true,materialsRights:true,caseRules:true,structuredBrief:{sheets:'1'},briefDetails:{acceptance:'50 строк без дубликатов\nИтог по каждому месяцу'}}).id);
   await page.evaluate(id=>{SBData.apply('s1',id,true,{price:8000,days:2});SBData.apply('s2',id,true,{price:6500,days:1});},id);
   await as('b1','orders/'+id);
   assert.equal(await page.locator('[data-step-timer]').getAttribute('data-step-timer'),'choose');
   await click('open-assign');
   const firstName=()=>page.locator('.modal .offer-compare-row strong').first().innerText();
   assert.equal(await firstName(),'Arman','offers keep the order of arrival until the client sorts them');
   await click('sort-offers','[data-sort="price"]');
   await page.locator('.modal [data-sort="price"][aria-pressed="true"]').waitFor();
   assert.equal(await firstName(),'Aruzhan Tulegenova');
   assert.equal(await page.locator('.modal .offer-compare-row').first().locator('.offer-cell').count(),7);
   await fits();
   await click('sort-offers','[data-sort="rating"]');
   await page.locator('.modal [data-sort="rating"][aria-pressed="true"]').waitFor();
   await page.locator('.modal input[name="performerId"][value="s1"]').check();
   await page.locator('.modal [type="submit"]').click();
   // "Выбрать" opens one sheet: the receipt, at most two consents and "Подтвердить DEMO-оплату"; nothing is chosen until it is confirmed.
   await page.locator('.modal form[data-form="pay"] input[name="pick"][value="s1"]').waitFor({state:'attached'});
   assert.ok(await page.locator('.modal .ckf-receipt').isVisible());
   assert.ok(await page.locator('.modal form[data-form="pay"] input[type="checkbox"]').count()<=2,'at most two consents in the payment sheet');
   assert.match(await page.locator('.modal .ckf-receipt').innerText(),/8\D?000\D?₸[\s\S]*DEMO/);
   assert.equal(await page.evaluate(id=>SBData.order(id).status,id),'accepted_by_performer');
   await click('close-modal');
   // A chosen but unpaid performer can still withdraw (the client chose; the payment window runs).
   await page.evaluate(id=>SBData.choose('b1',id,'s1'),id);
   await status(id,'awaiting_payment');
   await as('s1','orders/'+id);
   await click('withdraw-offer');await click('confirm-action');
   await status(id,'accepted_by_performer');
   assert.equal(await page.evaluate(id=>SBData.order(id).performerId,id),null);
   await as('b1','orders/'+id);
   await page.locator(`.ck-offers [data-action="open-assign"][data-pick="s2"]`).click();
   await page.locator('.modal form[data-form="pay"]').waitFor();
   assert.ok(await page.locator('.modal form[data-form="pay"] input[type="checkbox"]').count()<=2,'at most two consents in the payment sheet');
   await page.locator('.modal [name="representative"]').check();
   if(await page.locator('.modal [name="checkout-consent"]').count())await page.locator('.modal [name="checkout-consent"]').check();
   await page.locator('.modal form[data-form="pay"] [type="submit"]').click();
   await status(id,'in_progress');
   if(!await page.locator('#content [data-money-trail]').first().isVisible())await page.locator('[data-receipt-toggle]').click();
   assert.ok(await page.locator('#content [data-money-trail]').first().isVisible());
   assert.equal(await page.locator('[data-step-timer]').getAttribute('data-step-timer'),'work');
   assert.equal(await page.locator('[data-action="cancel-before-start"]').count(),0);
   await fits();

   /* 5. Work, a message with contacts, delivery; acceptance needs every checklist item. */
   await as('s2','orders/'+id);
   assert.equal(await page.locator('[data-action="start-work"]').count(),0);
   await page.locator('.trouble-menu > summary').click();
   assert.ok(await page.locator('[data-action="open-extension"]').isVisible());
   assert.ok(await page.locator('[data-action="open-refuse"]').isVisible());
   // the journal with the composer sits on the order page itself
   await page.locator('form[data-form="message"] [name="text"]').fill('Мой телеграм @aruzhan_demo, напишите туда.');
   await page.locator('form[data-form="message"] [type="submit"]').click();
   await page.locator('[data-contact-note]').waitFor();
   await page.evaluate(id=>SBData.submit('s2',id,{text:'Таблица сверена, дубликаты отмечены.',link:'https://example.com/result'}),id);
   await as('b1','orders/'+id);
   // Acceptance happens on the order page: the result and the checklist together, the payout button in the receipt.
   await click('client-approve');
   assert.equal(await page.locator('[data-accept-form] .own-criterion').count(),2,'the client criteria are checklist items');
   const accept=page.locator('[data-accept-submit]');
   assert.equal(await accept.isDisabled(),true);
   const boxes=await page.locator('[data-accept-form] [data-accept-check]').all();
   for(const box of boxes.slice(1))await box.check();
   assert.equal(await accept.isDisabled(),true);
   assert.match(await accept.innerText(),{ru:/1 пункт/,kk:/1 тармақ/,en:/1 more item/}[lang]);
   await fits();
   await page.locator('[data-accept-problem]').click();
   await page.locator('.modal form[data-form="revision"]').waitFor();
   assert.equal(await page.locator('.modal select[name="criterion"]').inputValue(),'0');
   assert.match(await page.locator('.modal [name="reason"]').inputValue(),/:\n1\. /,'the unticked item prefills the revision');
   await click('close-modal');
   assert.equal(await page.locator('[data-accept-form] [data-accept-check]:checked').count(),boxes.length-1,'ticks survive the dialog');
   for(const box of await page.locator('[data-accept-form] [data-accept-check]').all())await box.check();
   assert.equal(await page.locator('[data-accept-submit]').isDisabled(),false);
   assert.match(await page.locator('[data-accept-submit]').innerText(),/[\d\s\u00a0]+₸[\s\S]*DEMO/,'the payout amount and DEMO sit on the button');
   await page.locator('[data-accept-submit]').click();
   await status(id,'approved');
   await page.locator('[data-acceptance-record]').waitFor();
   assert.equal(await page.locator('[data-stamp]').count(),1,'the stamp lands once on the receipt');

   /* 6. Refusal after payment gives the client the refund or re-posting choice. */
   const second=await page.evaluate(()=>{const o=SBData.createOrder('b2',{pilotSession:sessionStorage.getItem('sb-pilot-session'),serviceId:'excel',level:'S',title:'Проверка формул в отчёте',brief:'Проверьте формулы в таблице и исправьте ошибки расчёта.',materialsReady:true,materialsRights:true,caseRules:true,structuredBrief:{sheets:'1'}});SBData.apply('s1',o.id,true,{price:7000,days:2});SBData.choose('b2',o.id,'s1');SBData.pay('b2',o.id,'card',true);return o.id;});
   await as('s1','orders/'+second);
   await page.evaluate(()=>document.querySelectorAll('.trouble-menu').forEach(menu=>menu.open=true));
   await click('open-refuse');
   await page.locator('.modal [name="reason"]').fill('Заболел и не смогу выполнить задачу в срок.');
   await page.locator('.modal [type="submit"]').click();
   await page.locator('[data-refused]').waitFor();
   await as('b2','orders/'+second);
   assert.equal(await page.locator('[data-deadline-missed]').getAttribute('data-deadline-missed'),'refusal');
   await click('deadline-republish');await click('confirm-action');
   await status(second,'open_for_performers');
   assert.equal(await page.evaluate(()=>SBData.categoryRecord('s1','excel').clean),false);

   /* 7. Admin: the model panel shows session facts and takes the sales contacts. */
   await as('a1','finance');
   const panel=page.locator('[data-model-panel]');
   assert.match(await panel.locator('thead th').nth(2).innerText(),/· 1 (заказ|тапсырыс|order)( ·|$)/);
   await panel.locator('[name="contacts"]').fill('20');
   await panel.locator('[type="submit"]').click();
   await page.waitForFunction(()=>SBData.pilotFacts(()=>true).contacts===20);
   await fits();

   assert.deepEqual(errors,[]);
   console.log(lang,width,'product depth passed');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
