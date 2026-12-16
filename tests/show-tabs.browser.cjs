// Presentation mode and other tabs of the same browser. The tour keeps the visitor's data aside; another tab must never give
// it back in the middle of a tour, also when the tour tab sits in the background and the browser slows or freezes its timers.
// When the tour tab is closed, the next tab gives the data back in place (no reload). With storage blocked the tour still runs.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 try{
  const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  const context=await browser.newContext({viewport:{width:1366,height:768}});
  const errors=[];
  const watch=page=>{page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error'&&!/Failed to load resource/.test(message.text()))errors.push(message.text());});return page;};
  const visitor=watch(await context.newPage());
  await visitor.goto(base+'?demo=reset&lang=ru');
  await visitor.evaluate(()=>{const user=SBStorage.state().users.find(item=>item.id==='b2');user.name='Visitor mark';SBStorage.save();});
  await visitor.close();
  const tour=watch(await context.newPage());
  await tour.goto(base+'?show=1&lang=ru');
  await tour.locator('.show-bar').waitFor();
  await tour.keyboard.press('ArrowRight');await tour.waitForTimeout(600);
  const backupKept=async page=>page.evaluate(()=>localStorage.getItem('sb-show-backup')!==null);
  const mark=async page=>page.evaluate(()=>SBStorage.state().users.find(item=>item.id==='b2')?.name);
  const openTab=async()=>{const page=watch(await context.newPage());await page.goto(base+'?lang=ru');await page.waitForTimeout(1500);return page;};

  // 1. A second tab during the tour leaves the tour alone.
  let other=await openTab();
  assert.ok(await backupKept(other),'a second tab keeps the visitor data aside while the tour runs');
  await other.close();

  // 2. The tour tab's timers are slowed (no heartbeat for a minute): it still answers on the BroadcastChannel.
  await tour.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='sb-show-alive')return;return set.call(this,key,value);};});
  await tour.evaluate(()=>{localStorage.removeItem('sb-show-alive');});
  other=await openTab();
  await other.evaluate(()=>localStorage.setItem('sb-show-alive',JSON.stringify({at:Date.now()-60e3,hidden:false})));
  await other.close();other=await openTab();
  assert.ok(await backupKept(other),'a tour with a stale heartbeat that still answers is left alone');
  assert.notEqual(await mark(other),'Visitor mark','the tour data stays in place');
  await other.close();

  // 3. The tour tab went to the background and the browser froze it: it cannot answer, its last mark says "hidden".
  await tour.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});});
  const cdp=await context.newCDPSession(tour);
  other=await openTab();
  await other.evaluate(()=>localStorage.setItem('sb-show-alive',JSON.stringify({at:Date.now()-10*60e3,hidden:true})));
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
  await other.close();other=await openTab();
  assert.ok(await backupKept(other),'a frozen background tour is left alone');
  await other.close();
  await cdp.send('Page.setWebLifecycleState',{state:'active'});

  // 4. The tour tab is closed: the next tab gives the visitor's data back in place.
  // runBeforeUnload fires pagehide as a real close does; wait until the tab is really gone before the next one opens.
  const closed=tour.waitForEvent('close');await tour.close({runBeforeUnload:true});await closed;
  other=watch(await context.newPage());
  await other.goto(base+'?lang=ru');
  await other.evaluate(()=>{window.__samePage=true;});
  await other.waitForFunction(()=>localStorage.getItem('sb-show-backup')===null,null,{timeout:8000});
  await other.waitForTimeout(300);
  assert.equal(await mark(other),'Visitor mark','the visitor data is back after the tour tab is closed');
  assert.ok(await other.evaluate(()=>window.__samePage===true),'given back without a reload');
  await other.close();
  assert.deepEqual(errors,[],'no console errors');
  await context.close();

  // 5. Storage blocked by the browser: the tour still runs all seven steps and ends.
  const blocked=await browser.newContext({viewport:{width:1366,height:768}});
  await blocked.addInitScript(()=>{for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{configurable:true,get(){throw new DOMException('blocked','SecurityError');}});});
  const page=await blocked.newPage();const blockedErrors=[];page.on('pageerror',error=>blockedErrors.push(error.message));
  await page.goto(base+'?show=1&lang=ru');
  await page.locator('.show-bar').waitFor();
  for(let n=2;n<=7;n++){await page.keyboard.press('ArrowRight');await page.waitForFunction(k=>new RegExp('^\\s*'+k+'\\s*/\\s*7').test(document.querySelector('.show-count')?.innerText||''),n);await page.waitForTimeout(500);}
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(()=>!document.querySelector('.show-bar'));
  assert.deepEqual(blockedErrors,[],'no script errors with storage blocked');
  await blocked.close();
  console.log('presentation and other tabs passed');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
