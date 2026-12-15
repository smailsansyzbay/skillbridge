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
   const digits=s=>s.replace(/[\s  ]/g,'');
   await page.goto(base+'?demo=reset&lang='+lang);
   await page.goto(base+'?show=1&lang='+lang);
   await page.locator('.show-bar').waitFor();
   assert.equal(await step(),1);

   // Rail buttons do what they say: next, back, next again.
   await press(page.locator('[data-show="next"]'));await waitStep(2);
   await press(page.locator('[data-show="prev"]'));await waitStep(1);
   await press(page.locator('[data-show="next"]'));await waitStep(2);
   // A click anywhere else on the page does not move the tour.
   await page.mouse.click(Math.round(width/2),Math.round(height/2));await page.waitForTimeout(400);
   assert.equal(await step(),2,'a click on the page must not advance the tour');
   await press(page.locator('[data-show="next"]'));await waitStep(3);

   // Step 3: choose the second offer (Arman, 9 000 ₸) and pay in the sheet.
   const pick=page.locator('[data-action="open-assign"][data-pick="s1"]').filter({visible:true}).first();
   await pick.waitFor();await press(pick);
   const pay=page.locator('.modal [type="submit"]').last();
   await pay.waitFor();
   const box=await pay.boundingBox();
   assert.ok(box&&box.y+box.height<=height,'the pay button is on screen at '+width+'×'+height);
   for(const consent of await page.locator('.modal input[type="checkbox"]').all())if(!(await consent.isChecked()))await press(consent);
   await press(pay);
   await waitStep(4);
   // The notes follow the chosen offer.
   if(!(await page.locator('.show-note').isVisible()))await press(page.locator('[data-show="notes"]'));
   const note=digits(await page.locator('.show-note').innerText());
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

   // Step 7, back to 6, exit.
   await press(page.locator('[data-show="next"]'));await waitStep(7);
   await press(page.locator('[data-show="prev"]'));await waitStep(6);
   await press(page.locator('[data-show="exit"]'));
   await page.waitForFunction(()=>!document.querySelector('.show-bar'));
   assert.deepEqual(errors,[],'no console errors ('+lang+' '+width+')');
   console.log(lang,width,'presentation by clicks passed');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
