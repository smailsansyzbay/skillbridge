// Chrome rehearsal for the opt-in guided demonstration, separate from the normal checkout.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 try{
  const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  for(const width of [375,1024]){
   const page=await browser.newPage({viewport:{width,height:850}});
   page.setDefaultTimeout(6000);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
   const click=(action,extra='')=>page.locator('[data-action="'+action+'"]'+extra).filter({visible:true}).first().click();
   const check=name=>page.locator('.modal [name="'+name+'"]').check();
   const submit=()=>page.locator('.modal [type="submit"]').click();
   // Consents are asked once: a box that was already accepted (at publish, or the performer agreement) is not shown again.
   const checkIfAsked=async name=>{const box=page.locator('.modal input[type="checkbox"][name="'+name+'"]');if(await box.count())await box.check();};
   await page.goto(base+'?demo=reset&qa=1&lang=en');
   await click('quick-demo');
   await submit();
   await page.waitForFunction(()=>SBStorage.state().orders[0]?.quickDemo===true);
   const id=await page.evaluate(()=>SBStorage.state().orders[0].id);
   assert.equal(await page.evaluate(id=>SBData.order(id).status,id),'awaiting_payment','team model: the client pays first');
   await page.goto(base+'?lang=en#/orders/'+id);
   await click('open-pay');
   assert.equal(await page.locator('.modal [data-customer-total]').getAttribute('data-customer-total'),'12500');
   assert.ok(await page.locator('.modal form[data-form="pay"] input[type="checkbox"]').count()<=2,'at most two consents when paying');
   await check('representative');await checkIfAsked('checkout-consent');await submit();
   await page.waitForFunction(id=>SBData.order(id).status==='open_for_performers'&&!SBData.order(id).performerId,id);
   // The platform, not the client, assigns a student who passed the category test (slides 13, 24).
   await click('continue-as');await click('open-assign');
   await page.locator('.modal input[name="performerId"][value="s2"]').check();await submit();
   await page.waitForFunction(id=>SBData.order(id).status==='in_progress'&&SBData.order(id).performerId==='s2',id);
   await click('continue-as');await click('open-submit');await submit();
   await page.waitForFunction(id=>SBData.order(id).status==='qa_review',id);
   await click('continue-as');await click('open-qa');await page.locator('.modal select[name="decision"]').selectOption('pass');await submit();
   await page.waitForFunction(id=>SBData.order(id).status==='client_review',id);
   await click('continue-as');await click('client-approve');for(const box of await page.locator('.modal [data-accept-check]').all())await box.check();await page.locator('.modal [data-accept-submit]').click();
   await page.waitForFunction(id=>SBData.order(id).status==='completed',id);
   await click('open-review');await submit();
   await page.locator('[data-action="repeat-case"]').waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.deepEqual(errors,[]);
   console.log(width,'M package quick demonstration and review passed');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
