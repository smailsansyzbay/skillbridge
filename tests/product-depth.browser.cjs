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
   const click=(action,extra='')=>page.locator('[data-action="'+action+'"]'+extra).filter({visible:true}).first().click();
   const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'no horizontal scroll at '+width);
   const as=async(uid,target)=>{
    await page.evaluate(id=>id?sessionStorage.setItem('sb-current-user',id):sessionStorage.removeItem('sb-current-user'),uid);
    await page.goto(base+'?lang='+lang+'&t='+Math.random()+'#/'+target);
    await page.waitForFunction(()=>document.querySelector('#app')?.children.length>0);
   };
   const status=(id,value)=>page.waitForFunction(([id,value])=>SBData.order(id).status===value,[id,value]);
   await page.goto(base+'?demo=reset&lang='+lang);
   await page.waitForFunction(()=>window.SBData&&document.querySelector('#app')?.children.length>0);

   /* 0. Landing calculator: the same numbers as the model; first-steps card for a client and a performer. */
   assert.deepEqual(await page.locator('[data-calc-price]').evaluate(el=>[el.min,el.max,el.step,el.value]),['0','2','1','1'],'three stops: S, M, L');
   await page.locator('[data-calc-price]').fill('2');await page.waitForTimeout(350);
   assert.match((await page.locator('[data-calc-out]').innerText()).replace(/[\s,\u00a0\u202f]/g,''),/35000.*7000.*28000/s);
   await page.locator('[data-calc-price]').fill('0');await page.waitForTimeout(350);
   assert.match((await page.locator('[data-calc-out]').innerText()).replace(/[\s,\u00a0\u202f]/g,''),/1500.*6000/s);
   await fits();
   // Kamila (s6) is new: category test passed, nothing assigned yet. Veterans with a history see no card.
   await as('s6','dashboard');
   assert.equal(await page.locator('[data-journey] li').count(),3);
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

   /* 2. Passport: no access levels — a passed category test opens S, M and L (slide 83); students do not browse orders. */
   await as('s1','profile');
   assert.equal(await page.locator('[data-level-card="excel"]').getAttribute('data-level'),'1');
   assert.match(await page.locator('[data-level-card="excel"]').innerText(),/S, M, L/);
   assert.equal(await page.locator('.level-meter').count(),0);
   await fits();
   await as('s1','opportunities');
   assert.equal(await page.locator('[data-action="apply"]').count(),0);
   assert.equal(await page.locator('[data-locked-task]').count(),0);
   await fits();

   /* 3. Rules map from the passport. */
   await as('s1','profile');
   if(await page.locator('[data-action="open-rule"]').count()){await click('open-rule');await page.locator('[data-rule-card].is-focus').waitFor();}

   /* 4. An S order: the client pays first, the admin assigns a tested student (sorted by rating), the deadline runs from the assignment. */
   const id=await page.evaluate(()=>SBData.createOrder('b1',{pilotSession:sessionStorage.getItem('sb-pilot-session'),serviceId:'excel',level:'S',title:'Сверка продаж за ноябрь',brief:'Сверьте суммы продаж в таблице и отметьте дубликаты.',materialsReady:true,materialsRights:true,caseRules:true,briefDetails:{acceptance:'Дубликаты выделены цветом\nИтог по каждой неделе'}}).id);
   await as('b1','orders/'+id);
   await status(id,'awaiting_payment');
   await click('open-pay');
   assert.ok(await page.locator('.modal [data-receipt-pay]').isVisible());
   assert.ok(await page.locator('.modal form[data-form="pay"] input[type="checkbox"]').count()<=2,'at most two consents in the pay dialog');
   assert.match(await page.locator('.modal [data-receipt-pay]').innerText(),/7\D?500\D?₸/);
   assert.match(await page.locator('.modal form[data-form="pay"] [type="submit"]').innerText(),/DEMO/);
   await page.locator('.modal [name="representative"]').check();
   if(await page.locator('.modal [name="checkout-consent"]').count())await page.locator('.modal [name="checkout-consent"]').check();
   await page.locator('.modal form[data-form="pay"] [type="submit"]').click();
   await status(id,'open_for_performers');
   assert.equal(await page.locator('[data-action="open-assign"]').count(),0,'the client does not choose the student');
   await as('a1','orders/'+id);
   await click('open-assign');
   assert.ok(await page.locator('.modal .offer-compare-row').count()>=2);
   assert.equal(await page.locator('.modal .offer-compare-row').first().locator('.offer-cell').count(),4);
   await click('sort-offers','[data-sort="rating"]');
   await page.locator('.modal [data-sort="rating"][aria-pressed="true"]').waitFor();
   await fits();
   await page.locator('.modal input[name="performerId"][value="s2"]').check();
   await page.locator('.modal [type="submit"]').click();
   await status(id,'in_progress');
   assert.equal(await page.evaluate(id=>{const o=SBData.order(id);return o.deadline===SBData.workingDeadline(1,Date.parse(o.chosenAt));},id),true,'the deadline runs from the assignment');
   await as('b1','orders/'+id);
   if(!await page.locator('#content [data-money-trail]').first().isVisible())await page.locator('.order-tab[data-tab="money"]').click();
   assert.ok(await page.locator('#content [data-money-trail]').first().isVisible());
   assert.equal(await page.locator('[data-step-timer]').getAttribute('data-step-timer'),'work');
   assert.equal(await page.locator('[data-action="cancel-order"]').count(),0,'a paid order is not cancelled');
   await fits();

   /* 5. Work, a message with contacts, delivery; acceptance needs every checklist item. */
   await as('s2','orders/'+id);
   assert.equal(await page.locator('[data-action="start-work"]').count(),0);
   await page.locator('.trouble-menu > summary').click();
   assert.ok(await page.locator('[data-action="open-extension"]').isVisible());
   assert.ok(await page.locator('[data-action="open-refuse"]').isVisible());
   await page.locator('.order-tab[data-tab="chat"]').click();
   await page.locator('form[data-form="message"] [name="text"]').fill('Мой телеграм @aruzhan_demo, напишите туда.');
   await page.locator('form[data-form="message"] [type="submit"]').click();
   await page.locator('[data-contact-note]').waitFor();
   await page.evaluate(id=>SBData.submit('s2',id,{text:'Таблица сверена, дубликаты отмечены.',link:'https://example.com/result'}),id);
   await status(id,'qa_review');
   await as('b1','orders/'+id);
   assert.equal(await page.locator('[data-action="client-approve"]').count(),0,'nothing to accept before the team check');
   await as('a1','orders/'+id);
   assert.equal(await page.locator('[data-step-timer]').getAttribute('data-step-timer'),'qa');
   await click('open-qa');await page.locator('.modal select[name="decision"]').selectOption('pass');await page.locator('.modal [type="submit"]').click();
   await status(id,'client_review');
   await as('b1','orders/'+id);
   await click('client-approve');
   assert.equal(await page.locator('.modal .accept-item .own-criterion').count(),2,'the client criteria are checklist items');
   const accept=page.locator('.modal [data-accept-submit]');
   assert.equal(await accept.isDisabled(),true);
   const boxes=await page.locator('.modal [data-accept-check]').all();
   for(const box of boxes.slice(1))await box.check();
   assert.equal(await accept.isDisabled(),true);
   await fits();
   await page.locator('.modal [data-accept-problem]').click();
   await page.locator('.modal form[data-form="revision"]').waitFor();
   assert.equal(await page.locator('.modal select[name="criterion"]').inputValue(),'0');
   assert.match(await page.locator('.modal [name="reason"]').inputValue(),/:\n1\. /,'the unticked item prefills the revision');
   await click('close-modal');
   await click('client-approve');
   for(const box of await page.locator('.modal [data-accept-check]').all())await box.check();
   assert.equal(await page.locator('.modal [data-accept-submit]').isDisabled(),false);
   await page.locator('.modal [data-accept-submit]').click();
   await status(id,'approved');
   await page.locator('[data-acceptance-record]').waitFor();

   /* 6. A refusal sends the order back to the platform, which assigns another student; the payment stays held (slide 41). */
   const second=await page.evaluate(()=>{const o=SBData.createOrder('b2',{pilotSession:sessionStorage.getItem('sb-pilot-session'),serviceId:'excel',level:'S',title:'Проверка формул в отчёте',brief:'Проверьте формулы в таблице и исправьте ошибки.',materialsReady:true,materialsRights:true,caseRules:true});SBData.pay('b2',o.id,'card',true);SBData.assign('a1',o.id,'s1');return o.id;});
   await as('s1','orders/'+second);
   await page.evaluate(()=>document.querySelectorAll('.trouble-menu').forEach(menu=>menu.open=true));
   await click('open-refuse');
   await page.locator('.modal [name="reason"]').fill('Заболел и не смогу выполнить задачу в срок.');
   await page.locator('.modal [type="submit"]').click();
   await status(second,'open_for_performers');
   assert.equal(await page.evaluate(id=>SBData.order(id).performerId,second),null);
   await as('b2','orders/'+second);
   assert.equal(await page.locator('[data-action="deadline-republish"]').count(),0);
   assert.equal(await page.locator('[data-action="open-pay"]').count(),0,'the payment stays held');
   await as('a1','orders/'+second);
   await click('open-assign');
   assert.equal(await page.locator('.modal input[name="performerId"][value="s1"]').count(),0,'the student who refused is not offered again');
   await click('close-modal');

   /* 7. Admin: the model panel shows session facts (two paid orders: the accepted one and the reassigned one) and takes the sales contacts. */
   await as('a1','finance');
   const panel=page.locator('[data-model-panel]');
   assert.match(await panel.locator('thead th').nth(2).innerText(),/· 2 (заказа|тапсырыс|orders)( ·|$)/);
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
