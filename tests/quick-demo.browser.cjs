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
   assert.equal(await page.evaluate(id=>SBData.order(id).status,id),'open_for_performers');
   await page.locator('.profile-menu summary').click();await click('logout');
   await click('begin-demo','[data-role="performer"]');await click('switch-account','[data-uid="s2"]');
   // Phones reach the section from the tab bar, wider screens from the sidebar.
   await page.locator('.tabbar [data-route="opportunities"]:visible, #sidebar [data-route="opportunities"]:visible').first().click();
   await click('apply','[data-oid="'+id+'"]');await checkIfAsked('signed');await submit();
   await page.waitForFunction(id=>SBData.order(id).status==='accepted_by_performer',id);
   await click('continue-as');await click('open-assign');
   await page.locator('.modal input[name="performerId"]').first().check();await submit();
   assert.equal(await page.locator('.modal [data-customer-total]').getAttribute('data-customer-total'),'15000');
   assert.ok(await page.locator('.modal form[data-form="pay"] input[type="checkbox"]').count()<=2,'at most two consents when paying');
   await check('representative');await checkIfAsked('checkout-consent');await submit();
   await page.waitForFunction(id=>SBData.order(id).status==='in_progress',id);
   await click('continue-as');await click('open-submit');await submit();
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
