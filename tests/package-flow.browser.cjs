// PW_MODULE and CHROME_PATH can point to local Playwright Core and Chrome installations.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const timer = {timeout:6500};
const {chromium} = require(process.env.PW_MODULE || 'playwright-core');

(async () => {
 const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 const base = process.env.SB_LOCAL_URL || pathToFileURL(path.join(__dirname,'../index.html')).href;
 try {
  for (const lang of (process.env.SB_TEST_LANG?[process.env.SB_TEST_LANG]:['ru','kk','en'])) for(const width of (process.env.SB_TEST_WIDTH?[Number(process.env.SB_TEST_WIDTH)]:[375,1024])) {
   const page = await browser.newPage({viewport:{width,height:812},reducedMotion:'reduce'});
   page.setDefaultTimeout(6500);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
   page.on('dialog',async dialog=>{errors.push(dialog.type());await dialog.dismiss();});
   const click=(action,extra='')=>page.locator(`[data-action="${action}"]${extra}`).filter({visible:true}).first().click();
   const field=name=>page.locator(`.modal [name="${name}"]`);
   const submit=()=>page.locator('.modal [type="submit"]').click();
   const noOverflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await page.goto(base+'?demo=reset&lang='+lang);
   await noOverflow();
   if(await page.locator('.landing-menu > summary').isVisible()){
    await page.locator('.landing-menu > summary').click();
    await page.locator('.landing-menu [data-action="account-picker"]').click();
   }else await page.locator('.nav-actions [data-action="account-picker"]').click();
   assert.equal(await page.locator('.modal [data-uid="a1"]').count(),1);
   await click('switch-account','[data-uid="b1"]');
   await page.locator('#content [data-route="catalog"]').first().click();
   await click('open-department','[data-department="excel"]');
   await click('start-order','[data-level="S"]');
   // One flow: the catalog size opens «Новая задача» (the assistant); the manual form is its «Заполнить вручную» path.
   await page.locator('.bb-shell.is-describe').waitFor();
   await page.locator('#bb-root [data-bb-manual]').click();
   await page.locator('.modal [data-form="create-order"]').waitFor();
   assert.match(await page.locator('[data-order-tier-price]').innerText(),/^S/);
   assert.equal(await field('scope-charts').isVisible(),false);
   await field('level').filter({visible:true}).evaluateAll(radios=>radios.find(r=>r.value==='L').click());
   assert.match(await page.locator('[data-order-tier-price]').innerText(),/^L/);
   await field('level').filter({visible:true}).evaluateAll(radios=>radios.find(r=>r.value==='S').click());
   await field('brief').fill('Соберите и очистите одну вымышленную таблицу продаж.');
   await field('scope-sheets').fill('2');
   await page.locator('.modal .scope-more > summary').click();
   await field('scope-sources').fill('1');
   assert.equal(await page.locator('.modal [data-form="create-order"] input[type="checkbox"]').count(),1,'one consent at publish: documents were accepted once with the profile');
   await field('caseRules').check();
   await submit();
   assert.equal(await field('scope-sheets').getAttribute('aria-invalid'),'true');
   assert.match(await page.locator('[data-scope-key="sheets"] .scope-error').innerText(),/1/);
   await field('scope-sheets').fill('1');
   await submit();
   await page.waitForFunction(()=>/#\/orders\//.test(location.hash));
   const oid=await page.evaluate(()=>SBStorage.state().orders[0].id);
   const status=async expected=>{
    await page.waitForFunction(([id,value])=>window.SBData.order(id).status===value,[oid,expected]);
    await noOverflow();
   };
   const handoff=()=>click('continue-as');
   // B-10: the brief is published for offers; there is no payment before the client chooses.
   await status('open_for_performers');
   assert.equal(await page.locator('[data-action="open-pay"]').count(),0);
   await page.reload(); await status('open_for_performers');
   assert.match(page.url(),new RegExp('#/orders/'+oid+'$'));
   assert.equal(await page.evaluate(()=>SBApp.uid()),'b1');
   await handoff(); await click('apply');
   // The platform agreement is asked once per performer profile, inside the offer sheet.
   assert.equal(await page.locator('.modal [data-consents] input[name="signed"]').isVisible(),true);
   // Promise 19: the net amount and every withholding are visible before applying and follow the offered price.
   await field('offerPrice').fill('8000');
   await page.waitForFunction(()=>/4[\s\u00a0\u202f,]?867/.test(document.querySelector('[data-offer-net]').textContent));
   assert.ok(await page.locator('[data-offer-net] .ckf-ln').count()>=9,'client price, fee, contract price, four withholdings, total withheld and the amount to the card');
   assert.match(await page.locator('[data-offer-net]').textContent(),/DEMO/);
   await field('offerPrice').fill('12000'); await field('offerDays').fill('2');
   await field('signed').check(); await submit();
   assert.equal(await page.evaluate(id=>SBData.order(id).status,oid),'open_for_performers');
   await field('offerPrice').fill('8000');
   await submit(); await status('accepted_by_performer');
   // A clear confirmation instead of "Saved": who sees the offer, the price, the amount to the card, where it lives now.
   await page.locator('.modal [data-offer-sent]').waitFor();
   assert.match(await page.locator('.modal [data-offer-sent]').innerText(),new RegExp(oid));
   await page.locator('.modal [data-route="mytasks"]').click();
   await page.locator('[data-my-offers] [data-my-offer="'+oid+'"]').waitFor();
   await page.goto(base+'?lang='+lang+'#/orders/'+oid);await status('accepted_by_performer');
   await handoff(); await click('open-assign');
   await page.locator('.modal input[name="performerId"]').first().check();
   await submit(); await page.locator('.modal form[data-form="pay"]').waitFor();
   assert.equal(await page.locator('.modal [data-customer-total]').getAttribute('data-customer-total'),'8000');
   // The documents were accepted at publish: the payment sheet asks only for the representative step.
   assert.equal(await page.locator('.modal input[name="checkout-consent"]').count(),0);
   await submit();
   assert.equal(await page.evaluate(id=>SBData.order(id).status,oid),'accepted_by_performer');
   await field('representative').check();
   await submit(); await status('in_progress');
   await handoff(); await status('in_progress');
   await click('open-submit');
   await field('text').fill('DEMO: a fictional table checked for duplicate entries.');
   await submit();
   assert.equal(await page.evaluate(id=>SBData.order(id).status,oid),'in_progress');
   if(lang==='kk')await field('file').setInputFiles({name:'result.csv',mimeType:'text/csv',buffer:Buffer.from('Month,Sales\nJanuary,120000')});
   else await field('result-link').fill('https://example.com/');
   await submit(); await status('client_review');
   await handoff();
   const artifact=lang==='kk'?'#content a[download="result.txt"]':'#content a[href="https://example.com/"]';
   assert.ok(await page.locator(artifact).first().isVisible());
   for(const box of await page.locator('[data-accept-form] [data-accept-check]').all())await box.check();await page.locator('[data-accept-submit]').click(); await status('approved');
   // Admin closes the order in two clicks: one button, one confirmation that names the amounts.
   await handoff(); await click('settle-order');
   assert.match((await page.locator('.modal').innerText()).replace(/[\s\u00a0\u202f,]/g,''),/DEMO/);
   await click('confirm-action'); await status('completed');
   const amounts=await page.evaluate(id=>{
    const order=SBData.order(id),q=SBData.quote(order);
    const ledger=SBStorage.state().ledger.find(entry=>entry.orderId===id&&entry.type==='platform_contribution');
    return [q.clientTotal,q.performerGross,q.performerNet,q.commission,Math.round(ledger?.amount)];
   },oid);
   assert.deepEqual(amounts,[8000,6476,4867,1524,1134]);
   // The «Чек» shell has no in-page back/forward buttons: the browser's own history steps between demo roles.
   await page.goBack();
   await page.waitForFunction(()=>SBApp.uid()==='b1');
   await page.goForward();
   await page.waitForFunction(()=>SBApp.uid()==='a1');
   await page.goBack();
   await page.waitForFunction(()=>SBApp.uid()==='b1');
   // Phones keep only the back arrow in the header; the forward step is tested where the button is shown.
   if(await page.locator('[data-action="history-forward"]').isVisible())await click('history-forward');else await page.evaluate(()=>SBApp.forward?SBApp.forward():history.forward());
   await page.waitForFunction(()=>SBApp.uid()==='a1');
   assert.match(page.url(),new RegExp('#/orders/'+oid+'$'));
   if(new URL(base).protocol!=='file:'){
    await page.goto(new URL('/orders/'+oid,base).href);
    await status('completed');
    assert.equal(await page.evaluate(()=>SBApp.orderId()),oid);
    assert.equal(await page.evaluate(()=>SBApp.uid()),'a1');
    await page.goto(new URL('/missing',base).href);
    await page.locator('.not-found').waitFor(timer);
   }
   await page.goto(base+'?lang='+lang+'#/missing');
   await page.locator('.not-found').waitFor();
   assert.deepEqual(errors,[]);
   console.log(lang, 'Excel S completed',width,JSON.stringify(amounts));
   await page.close();
  }
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
