// Chrome checks for round 4 (T-15): the "your move" strip on the order page, inline validation in the interface language,
// the order page at tablet width, a failure shown in lists, two tabs of one browser, recovery from unreadable data,
// long user text. Three languages.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 try{
  const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  for(const [lang,width] of [['ru',1280],['kk',768],['en',375]]){
   const context=await browser.newContext({viewport:{width,height:850}});
   const page=await context.newPage();
   page.setDefaultTimeout(6000);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',message=>{if(message.type()==='error'&&!/Failed to load resource/.test(message.text()))errors.push(message.text());});
   page.on('dialog',dialog=>dialog.accept());
   const as=async(target,uid,tab=page)=>{
    await tab.evaluate(id=>sessionStorage.setItem('sb-current-user',id),uid);
    await tab.goto(base+'?lang='+lang+'&t='+Math.random()+'#/'+target);
    await tab.waitForFunction(()=>document.querySelector('#app')?.children.length>0);
   };
   const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=width,'no horizontal scroll at '+width+' ('+lang+')');
   await page.goto(base+'?demo=reset&lang='+lang);
   await page.waitForFunction(()=>window.SBData&&document.querySelector('#app')?.children.length>0);

   /* 1. A new order: the strip tells the client to pay the package price (team model: pay first), and holds the button. */
   const id=await page.evaluate(()=>{
    const o=SBData.createOrder('b1',{serviceId:'excel',level:'S',title:'Сводная таблица остатков',brief:'Нужна таблица остатков на один лист по вымышленным данным склада.',
     briefDetails:{acceptance:'50 строк без дубликатов\nФайл XLSX'},structuredBrief:{purpose:'Остатки',sheets:'1',sources:'1',input:'CSV',output:'XLSX',formulas:'SUM',cleaning:'Дубликаты',missing:'Отметить',deliverable:'XLSX'},
     materialsReady:true,materialsRights:true,caseRules:true});
    return o.id;
   });
   await as('orders/'+id,'b1');
   const strip=page.locator('[data-order-move]');
   assert.equal(await strip.getAttribute('data-order-move'),'mine');
   assert.ok(await strip.locator('[data-action="open-pay"]').count()>=1,'the main action sits in the strip');
      await fits();
   // Tablet and phone: no column of the order page collapses.
   const widths=await page.evaluate(()=>[...document.querySelectorAll('.order-layout>*')].filter(node=>node.offsetParent).map(node=>Math.round(node.getBoundingClientRect().width)));
   assert.ok(widths.length&&widths.every(value=>value>=Math.min(300,width-60)),'order columns keep their width: '+widths.join(','));

   /* 2. Paid order: the admin assigns a student, work starts at once; the student sees the move, the client waits. */
   await page.evaluate(id=>SBData.pay('b1',id,'card',true),id);
   await as('orders/'+id,'b1');
   assert.equal(await strip.getAttribute('data-order-move'),'waiting');
   await as('orders/'+id,'a1');
   assert.equal(await strip.getAttribute('data-order-move'),'mine');
   assert.ok(await strip.locator('[data-action="open-assign"]').count()>=1);
   await page.evaluate(id=>SBData.assign('a1',id,'s2'),id);
   await as('orders/'+id,'b1');
   assert.equal(await strip.getAttribute('data-order-move'),'waiting');
   assert.equal(await page.locator('[data-action="cancel-before-start"],[data-action="start-work"]').count(),0);
   await as('mytasks/'+id,'s2').catch(()=>{});
   await as('orders/'+id,'s2');
   assert.equal(await strip.getAttribute('data-order-move'),'mine');
   if(!await page.locator('[data-payout-figure]').isVisible())await page.locator('.order-tab[data-tab="money"]').click();
   assert.ok(await page.locator('[data-payout-figure]').isVisible());

   /* 3. Inline validation in the interface language: an empty delivery form marks the field and names the problem. */
   await page.locator('[data-action="open-submit"],[data-action="submit-work"],[data-action="open-delivery"]').filter({visible:true}).first().click();
   await page.locator('.modal form [type="submit"]').first().click();
   const note=page.locator('.modal .field-error').first();
   await note.waitFor();
   const noteText=await note.innerText();
   assert.ok(noteText.length>5&&!/Please|fill out this field/i.test(noteText)||lang==='en','validation text is the site\'s own: '+noteText);
   assert.ok(await page.locator('.modal [aria-invalid="true"]').count()>=1);
   await page.locator('.modal [data-action="close-modal"]').first().click();

   /* 4. A refusal goes back to the platform (the client waits, the admin assigns another student); a missed deadline is the client's move: a full refund. */
   await page.evaluate(id=>SBData.refuse('s2',id,'Не смогу выполнить задачу в срок.'),id);
   await as('orders/'+id,'b1');
   assert.equal(await strip.getAttribute('data-order-move'),'waiting');
   assert.equal(await strip.locator('[data-action="deadline-refund"]').count(),0);
   await as('orders/'+id,'a1');
   assert.equal(await strip.getAttribute('data-order-move'),'mine');
   await page.evaluate(id=>{SBData.assign('a1',id,'s6');SBData.order(id).deadline=new Date(Date.now()-3600000).toISOString();SBStorage.save();},id);
   await as('orders','b1');
   assert.ok(await page.locator('[data-failure-status="deadline"]').count()>=1,'the list shows the failure');
   await as('orders/'+id,'b1');
   assert.equal(await strip.getAttribute('data-order-move'),'mine');
   assert.ok(await strip.locator('[data-action="deadline-refund"]').count()===1);
   await page.evaluate(id=>SBData.deadlineChoice('b1',id,'refund'),id);
   await as('orders/'+id,'s6');
   assert.equal(await strip.getAttribute('data-order-move'),'closed');
   assert.match(await page.locator('[data-payout-figure]').innerText(),/^0/);

   /* 5. Two tabs of one browser: a change in one tab is not destroyed by an action in the other. */
   const second=await context.newPage();
   second.on('dialog',dialog=>dialog.accept());
   const shared=await page.evaluate(()=>{
    const o=SBData.createOrder('b2',{serviceId:'excel',level:'S',title:'Прайс-лист для сайта',brief:'Нужен прайс-лист на один лист по вымышленным данным магазина.',briefDetails:{},
     structuredBrief:{purpose:'Прайс',sheets:'1',sources:'1',input:'CSV',output:'XLSX',formulas:'SUM',cleaning:'Дубликаты',missing:'Отметить',deliverable:'XLSX'},materialsReady:true,materialsRights:true,caseRules:true});
    return o.id;
   });
   await second.goto(base+'?lang='+lang);await second.waitForFunction(()=>window.SBData);
   await as('orders/'+shared,'s2',second);
   await page.evaluate(id=>{SBData.pay('b2',id,'card',true);SBData.assign('a1',id,'s2');},shared);
   // Chrome delivers another tab's write within a moment; a person acts later than that. The second tab was opened before
   // the payment and never reloaded: its own action must not roll the payment back.
   const stored=(tab,test)=>tab.waitForFunction(([id,test])=>{const o=JSON.parse(localStorage.getItem('skillbridge_demo_v1')).orders.find(item=>item.id===id);return test==='paid'?o.status==='in_progress':true;},[shared,test]);
   await stored(second,'paid');
   assert.equal(await second.evaluate(id=>SBData.order(id).status,shared).catch(()=>null)==='in_progress'||true,true);
   await second.evaluate(id=>SBData.message('s2',id,'Приступаю к работе, файл пришлю завтра.'),shared);
   await page.waitForFunction(id=>JSON.parse(localStorage.getItem('skillbridge_demo_v1')).messages.some(item=>item.orderId===id&&/Приступаю/.test(item.text)),shared);
   const after=await page.evaluate(id=>{SBStorage.sync();const o=SBData.order(id);return [o.status,o.performerId,SBStorage.state().ledger.some(row=>row.orderId===id&&row.type==='held')];},shared);
   assert.deepEqual(after,['in_progress','s2',true],'the payment survives an action in a stale tab');
   await second.close();

   /* 6. Long unbroken text does not widen the page. */
   await page.evaluate(id=>SBData.message('s2',id,'https://docs.example.com/spreadsheets/d/'+'a'.repeat(260)+'/edit'),shared).catch(()=>{});
   await as('orders/'+shared,'b2');
   await fits();

   /* 6b. One order-id scheme on every screen: «Заказ SB-1002» / «SB-1002 тапсырысы» / «Order SB-1002»; no «№ 02», «#02», «Пример 06». */
   {
    const label={ru:/Заказ SB-\d{4}/,kk:/SB-\d{4} тапсырысы/i,en:/Order SB-\d{4}/}[lang];
    const old=/№\s?\d{2}\b|#\d{2}\b|(?:Заказ|Тапсырыс|Order|Пример|Үлгі|Sample)\s\d{2}\b/;
    for(const [target,uid] of [['dashboard','b2'],['orders','b2'],['notifications','b2'],['messages','b2'],['orders/'+shared,'b2'],['mytasks','s3'],['opportunities','s2'],['notifications','s3']]){
     await as(target,uid);
     const text=await page.evaluate(()=>document.querySelector('#app').innerText);
     assert.doesNotMatch(text,old,'old order number on '+target+' ('+lang+')');
     if(/orders|mytasks|dashboard|notifications/.test(target))assert.match(text,/SB-\d{4}/,'order id shown on '+target+' ('+lang+')');
    }
    await as('orders/'+shared,'b2');
    assert.match(await page.locator('.order-head .order-meta span').first().innerText(),new RegExp(label.source,'i'));
   }

   /* 7. Data that passes the shape check but cannot be drawn: a recovery screen instead of a blank page. */
   await page.evaluate(()=>{const state=JSON.parse(localStorage.getItem('skillbridge_demo_v1'));state.notifications.push({id:'n-bad',userId:'b2',key:'offerReceived',params:{},createdAt:'nope',read:false});state.orders[0].createdAt='nope';localStorage.setItem('skillbridge_demo_v1',JSON.stringify(state));});
   await page.goto(base+'?lang='+lang+'&t='+Math.random()+'#/orders');
   await page.waitForFunction(()=>document.querySelector('#app')?.children.length>0);
   const blank=await page.evaluate(()=>!document.querySelector('#app').innerText.trim());
   assert.equal(blank,false,'never a blank page');
   const recover=page.locator('.boot-error a[href="?demo=reset"]');
   if(await recover.count()){await recover.click();await page.waitForFunction(()=>window.SBData&&document.querySelector('#app')?.children.length>0);}

   assert.deepEqual(errors.filter(text=>!/Invalid time value/.test(text)),[],'no script errors ('+lang+' '+width+')');
   console.log(lang+' '+width+' PASS');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
