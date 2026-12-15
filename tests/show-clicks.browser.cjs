// Presentation mode driven by the mouse and by touch, as a presenter really does it: rail buttons, choosing the second
// offer, paying in the sheet, ticking the checklist on the page, back and exit. Guards against clicks being swallowed by
// the tour, against the pay button falling below a 768 px screen, and checks that the notes follow the chosen offer.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 try{
  const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  for(const [lang,width,height,touch] of [['ru',1366,768,false],['en',1920,1080,false],['ru',390,844,true]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
   const page=await context.newPage();
   page.setDefaultTimeout(8000);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',message=>{if(message.type()==='error'&&!/Failed to load resource/.test(message.text()))errors.push(message.text());});
   const press=async locator=>{await locator.scrollIntoViewIfNeeded();if(touch)await locator.tap();else await locator.click();};
   const step=async()=>Number((await page.locator('.show-count').innerText()).match(/(\d+)\s*\/\s*7/)[1]);
   const waitStep=async n=>page.waitForFunction(k=>new RegExp('^\\s*'+k+'\\s*/\\s*7').test(document.querySelector('.show-count')?.innerText||''),n);
   const digits=s=>s.replace(/[\s\u00a0\u202f,]/g,'');
   await page.goto(base+'?demo=reset&lang='+lang);
   // The visitor's own data carries a mark; it must come back when the tour ends.
   await page.evaluate(()=>{const user=SBStorage.state().users.find(item=>item.id==='b2');user.name='Visitor mark';SBStorage.save();});
   if(width===1920){
    // From the landing button: the presentation code is loaded on that click (js/loader.js).
    await page.goto(base+'?lang='+lang);
    assert.equal(await page.evaluate(()=>!!window.SBShow),false,'show.js is not loaded on a normal visit');
    await press(page.locator('button.show-start[data-show="start"]').filter({visible:true}).first());
   }else await page.goto(base+'?show=1&lang='+lang);
   await page.locator('.show-bar').waitFor();
   assert.equal(await step(),1);
   if(!touch){
    // Keys work as well: → and ← move, N opens and closes the notes.
    await page.keyboard.press('ArrowRight');await waitStep(2);
    await page.keyboard.press('ArrowLeft');await waitStep(1);
    await page.keyboard.press('n');await page.locator('.show-note').waitFor();
    await page.keyboard.press('n');await page.locator('.show-note').waitFor({state:'hidden'});
   }

   // Rail buttons do what they say: next, back, next again.
   await press(page.locator('[data-show="next"]'));await waitStep(2);
   await press(page.locator('[data-show="prev"]'));await waitStep(1);
   await press(page.locator('[data-show="next"]'));await waitStep(2);
   // A click anywhere else on the page does not move the tour.
   await page.mouse.click(Math.round(width/2),Math.round(height/2));await page.waitForTimeout(400);
   assert.equal(await step(),2,'a click on the page must not advance the tour');
   await press(page.locator('[data-show="next"]'));await waitStep(3);

   // Step 3 opens the comparison sheet with the first offer marked. Choose the second offer (Arman, 9 000 ₸) in the sheet,
   // press «Выбрать» and pay in the sheet that follows.
   const other=page.locator('.modal label.offer-compare-row').filter({has:page.locator('input[name="performerId"][value="s1"]')});
   await other.waitFor();
   const sheet=await page.locator('.modal').boundingBox(),rail=await page.locator('.show-bar').boundingBox();
   assert.ok(sheet.y>=rail.y+rail.height-1,'the sheet starts below the rail, so the tour controls stay usable ('+width+')');
   await press(other);
   assert.ok(await page.locator('.modal input[name="performerId"][value="s1"]').isChecked(),'the second offer is selected');
   assert.equal(await step(),3,'choosing an offer keeps the tour on step 3');
   await press(page.locator('.modal form[data-form="assign"] [type="submit"]'));
   const pay=page.locator('.modal form[data-form="pay"] [type="submit"]');
   await pay.waitFor();
   assert.ok(digits(await page.locator('.modal').innerText()).includes('9000'),'the pay sheet shows the chosen price');
   await pay.scrollIntoViewIfNeeded();
   const box=await pay.boundingBox();
   assert.ok(box&&box.y+box.height<=height,'the pay button is on screen at '+width+'×'+height);
   for(const consent of await page.locator('.modal form[data-form="pay"] input[type="checkbox"]').all())if(!(await consent.isChecked()))await press(consent);
   assert.equal(await step(),3,'ticking the consents keeps the tour on step 3');
   await press(pay);
   await waitStep(4);
   // The notes follow the chosen offer.
   if(!(await page.locator('.show-note').isVisible()))await press(page.locator('.show-notes-toggle'));
   await page.locator('.show-note').waitFor();
   const note=digits(await page.locator('.show-note').innerText());
   // The notes band never covers the block the step talks about.
   await page.waitForTimeout(300);
   const band=await page.locator('.show-note').boundingBox(),target=await page.locator('[data-receipt]').filter({visible:true}).first().boundingBox();
   assert.ok(target&&target.y>=band.y+band.height-1,'step 4 notes do not cover the receipt ('+width+')');
   assert.ok(note.includes('9000')&&note.includes('5475'),'step 4 notes show the chosen offer (9 000 → 5 475): '+note.slice(0,160));

   // Step 5: tick the checklist on the page, then accept.
   await press(page.locator('[data-show="next"]'));await waitStep(5);
   const ticks=page.locator('input[data-accept-check]');
   const n=await ticks.count();
   assert.ok(n>=3,'checklist items on the page: '+n);
   for(let i=0;i<n;i++){await press(ticks.nth(i));assert.equal(await step(),5,'ticking item '+(i+1)+' keeps the tour on step 5');}
   await press(page.locator('[data-accept-submit]').first());
   await waitStep(6);
   assert.ok(digits(await page.locator('[data-receipt]').first().innerText()).includes('9000'),'the receipt shows the chosen price');

   // Step 7, back to 6, then leave with the network gone: ✕ on the desktop runs, «Завершить» on 7 on the phone run.
   await press(page.locator('[data-show="next"]'));await waitStep(7);
   await press(page.locator('[data-show="prev"]'));await waitStep(6);
   await context.setOffline(true);
   await page.evaluate(()=>{window.__samePage=true;});
   if(touch){await press(page.locator('[data-show="next"]'));await waitStep(7);await page.waitForTimeout(500);await press(page.locator('[data-show="next"]'));}
   else await press(page.locator('[data-show="exit"]'));
   await page.waitForFunction(()=>!document.querySelector('.show-bar'));
   assert.ok(await page.evaluate(()=>window.__samePage===true),'leaving the tour does not reload the page');
   assert.ok(!/^chrome-error/.test(page.url())&&await page.locator('#hero-title, h1').first().isVisible(),'the landing is shown offline after the tour');
   assert.deepEqual(await page.evaluate(()=>({mark:SBStorage.state().users.find(item=>item.id==='b2')?.name,backup:localStorage.getItem('sb-show-backup'),order:SBStorage.state().orders.some(order=>order.title===document.title)})),{mark:'Visitor mark',backup:null,order:false},'the visitor data is back');
   await context.setOffline(false);
   assert.deepEqual(errors,[],'no console errors ('+lang+' '+width+')');
   console.log(lang,width,'presentation by clicks passed');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
