// Presentation mode driven by the mouse and by touch, as a presenter really does it: the bar's buttons, paying in the
// dialog, assigning another student, ticking the checklist, back and exit. Guards against clicks being swallowed by the
// tour, against the pay and assign buttons falling below a 768 px screen, and checks that the notes keep the package numbers.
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
   const onScreen=async(locator,what)=>{const box=await locator.boundingBox(),bar=await page.locator('.show-bar').boundingBox();assert.ok(box&&box.y>=0&&box.y+box.height<=bar.y+1,what+' is on screen above the tour bar at '+width+'×'+height+' ('+JSON.stringify(box)+' bar '+Math.round(bar.y)+')');};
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
   // The notes toggle always points at an element that exists.
   assert.equal(await page.evaluate(()=>!!document.getElementById(document.querySelector('[data-show="notes"]').getAttribute('aria-controls'))),true,'aria-controls target present');

   // The bar's buttons do what they say: next, back, next again.
   await press(page.locator('[data-show="next"]'));await waitStep(2);
   await press(page.locator('[data-show="prev"]'));await waitStep(1);
   await press(page.locator('[data-show="next"]'));await waitStep(2);
   // A click anywhere else on the page does not move the tour.
   await page.mouse.click(Math.round(width/2),Math.round(height/3));await page.waitForTimeout(400);
   assert.equal(await step(),2,'a click on the page must not advance the tour');
   // Step 2: the client pays the package price in the dialog; the tour says on screen what is the platform.
   assert.match(await page.locator('.show-pilot').innerText(),lang==='en'?/platform[\s\S]*Freedom Pay/i:/платформ[\s\S]*Freedom Pay/i,'platform / pilot line on step 2');
   const pay=page.locator('.modal form[data-form="pay"] [type="submit"]');
   await pay.waitFor();await page.waitForTimeout(500);
   const sheet=await page.locator('.modal').boundingBox(),bar=await page.locator('.show-bar').boundingBox();
   assert.ok(sheet.y+sheet.height<=bar.y+1,'the dialog ends above the tour bar, so the tour controls stay usable ('+width+')');
   assert.ok(digits(await page.locator('.modal').innerText()).includes('7500'),'the pay dialog shows the package price');
   // The action is reachable without scrolling the dialog (sticky footer of the production modal).
   await onScreen(pay,'the pay button');
   for(const consent of await page.locator('.modal form[data-form="pay"] input[type="checkbox"]').all())if(!(await consent.isChecked()))await press(consent);
   assert.equal(await step(),2,'ticking the consents keeps the tour on step 2');
   await press(pay);
   await waitStep(3);
   // Step 3: the admin assigns a student; the list holds the students who passed the test, the presenter's pick is marked.
   const other=page.locator('.modal label.offer-compare-row').filter({has:page.locator('input[name="performerId"][value="s1"]')});
   await other.waitFor();
   await page.waitForTimeout(500); // the dialog's opening animation
   await press(other);
   assert.ok(await page.locator('.modal input[name="performerId"][value="s1"]').isChecked(),'the second student is selected');
   assert.equal(await step(),3,'choosing a student keeps the tour on step 3');
   const assign=page.locator('.modal form[data-form="assign"] [type="submit"]');
   await onScreen(assign,'the assign button');
   await press(assign);
   await waitStep(4);
   // The notes follow the package price and keep their numbers whole.
   if(!(await page.locator('.show-note').isVisible()))await press(page.locator('.show-notes-toggle'));
   await page.locator('.show-note').waitFor();
   const noteText=await page.locator('.show-note p').innerText(),note=digits(noteText);
   assert.ok(note.includes('7500')&&note.includes('6000'),'step 4 notes show the package (7 500 → 6 000): '+note.slice(0,160));
   assert.doesNotMatch(noteText,/\d \d{3}|\d [₸%]/,'numbers in the notes are glued with non-breaking spaces');
   await page.waitForTimeout(300);
   // The block the step talks about starts on screen, above the bar with its notes.
   const t=await page.locator('.order-payment-section').filter({visible:true}).first().boundingBox(),b=await page.locator('.show-bar').boundingBox();
   const chrome=await page.evaluate(()=>Math.max(0,...[...document.querySelectorAll('.app-header,.topnav')].filter(node=>getComputedStyle(node).position==='sticky'||getComputedStyle(node).position==='fixed').map(node=>node.getBoundingClientRect().bottom)));
   assert.ok(t&&t.y>=chrome-1&&t.y+40<=b.y,'step 4 money block starts under the header and above the bar with its notes ('+width+': '+Math.round(t?.y)+' vs header '+Math.round(chrome)+', bar '+Math.round(b.y)+')');
   await press(page.locator('.show-notes-toggle'));await page.locator('.show-note').waitFor({state:'hidden'});

   // Step 5: tick the checklist in the acceptance dialog, then accept.
   await press(page.locator('[data-show="next"]'));await waitStep(5);
   assert.match(await page.locator('.show-pilot').innerText(),lang==='en'?/platform[\s\S]*Freedom Pay/i:/платформ[\s\S]*Freedom Pay/i,'platform / pilot line on step 5');
   const ticks=page.locator('.modal form[data-form="acceptance"] input[data-accept-check]');
   await ticks.first().waitFor();await page.waitForTimeout(500);
   const n=await ticks.count();
   assert.ok(n>=3,'checklist items: '+n);
   for(let i=0;i<n;i++){await press(ticks.nth(i));assert.equal(await step(),5,'ticking item '+(i+1)+' keeps the tour on step 5');}
   const accept=page.locator('.modal form[data-form="acceptance"] [data-accept-submit]');
   await onScreen(accept,'the accept button');
   await press(accept);
   await waitStep(6);
   assert.ok(digits(await page.locator('[data-order-receipt]').first().innerText()).includes('7500'),'the receipt shows the package price');

   // Step 7, back to 6, then leave with the network gone: ✕ on the desktop runs, «Завершить» on 7 on the phone run.
   await press(page.locator('[data-show="next"]'));await waitStep(7);
   await press(page.locator('[data-show="prev"]'));await waitStep(6);
   await context.setOffline(true);
   await page.evaluate(()=>{window.__samePage=true;});
   if(touch){await press(page.locator('[data-show="next"]'));await waitStep(7);await page.waitForTimeout(500);await press(page.locator('[data-show="next"]'));}
   else await press(page.locator('[data-show="exit"]'));
   await page.waitForFunction(()=>!document.querySelector('.show-bar'));
   await page.waitForTimeout(300);
   assert.ok(await page.evaluate(()=>window.__samePage===true),'leaving the tour does not reload the page');
   assert.ok(!/^chrome-error/.test(page.url())&&await page.locator('#hero-title, h1').first().isVisible(),'the landing is shown offline after the tour');
   assert.equal(await page.evaluate(()=>Math.round(window.scrollY)),0,'the landing opens at the top');
   assert.deepEqual(await page.evaluate(()=>({mark:SBStorage.state().users.find(item=>item.id==='b2')?.name,backup:localStorage.getItem('sb-show-backup')})),{mark:'Visitor mark',backup:null},'the visitor data is back');
   await context.setOffline(false);
   assert.deepEqual(errors,[],'no console errors ('+lang+' '+width+')');
   console.log(lang,width,'presentation by clicks passed');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
