// Chrome walkthrough of AI Brief Builder: categories, unusual requests, editing and handoff to the order form.
// Runs against file:// (DEMO mode) by default. For the AI path, serve the site with
// BRIEF_FAKE_PROVIDER=1 BRIEF_IP_LIMIT_10MIN=500 BRIEF_IP_LIMIT_DAY=500 node tools/dev-server.cjs and set SB_LOCAL_URL.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');

const scenarios=[
 {lang:'ru',text:'Найти 20 поставщиков упаковки в Алматы и собрать их цены, минимальную партию и доставку',sid:'prices'},
 {lang:'ru',text:'Собрать цены на 80 товаров у 3 конкурентов на Kaspi',sid:'information'},
 {lang:'en',text:'Build a monthly sales summary in Excel: 2 sheets and 3 charts',sid:'excel',level:'M'},
 {lang:'kz',text:'Сату және жарнама бойынша 3 жүктемеден есеп дайындау керек',sid:'content'},
 {lang:'ru',text:'Заполнить 25 карточек товаров для интернет-магазина на русском и казахском',sid:'catalog',level:'M'}
];

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
 const served=Boolean(process.env.SB_LOCAL_URL);
 try{
  for(const width of [390,1280]){
   const page=await browser.newPage({viewport:{width,height:860}});
   page.setDefaultTimeout(9000);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',message=>{if(message.type()==='error'&&!/Failed to load resource/.test(message.text()))errors.push(message.text());});
   const shell=step=>page.locator('.bb-shell.is-'+step).waitFor();
   const next=()=>page.locator('#bb-root [data-bb-next]').click();
   async function begin(lang,text){
    await page.goto(base+'?demo=reset&lang='+(lang==='kz'?'kk':lang));
    // The dashboard entry card is for a client without orders. The seeded clients all have a history, so a new client
    // profile is added the way the account picker adds one.
    await page.evaluate(()=>{const users=window.SBStorage.state().users;if(!users.some(u=>u.id==='bb-new-client'))users.push({id:'bb-new-client',role:'business',name:'Asel Demo',company:'Asel Bakery',legalForm:'ТОО',size:'2–50',skills:[],available:true,demo:true});window.SBStorage.save();window.SBApp.choose('bb-new-client');});
    await page.locator('.bb-entry textarea').fill(text);
    await page.locator('.bb-entry [type="submit"]').click();
   }
   async function answerAll(){
    for(const input of await page.locator('#bb-root .bb-q input[data-bb-answer]:not([type="radio"]), #bb-root .bb-q textarea[data-bb-answer]').all()){
     const numeric=await input.getAttribute('inputmode');
     if(await input.getAttribute('aria-required')!=='true')continue;
     await input.fill(numeric==='numeric'?'12':'название, цена, сайт');
    }
   }

   /* 1. Every catalog category reaches the review and hands off to the order form. */
   for(const scenario of scenarios){
    await begin(scenario.lang,scenario.text);
    await shell('clarify');
    assert.equal(await page.locator('#bb-root .bb-service-option.is-selected, #bb-root .bb-match').count()>0,true,scenario.text);
    await answerAll();
    await next();await shell('review');
    const state=await page.evaluate(()=>window.SBBriefAssistant.state());
    assert.equal(state.sid,scenario.sid,scenario.text);
    if(scenario.level)assert.equal(state.level,scenario.level,scenario.text);
    assert.ok(state.criteria.length>=3,'criteria for '+scenario.sid);
    await next();
    await page.locator('.modal [data-form="create-order"]').waitFor();
    assert.equal(await page.locator('.modal [name="sid"]').inputValue(),scenario.sid);
    assert.ok((await page.locator('.modal [name="brief"]').inputValue()).length>=25);
    assert.ok((await page.locator('.modal [name="acceptance"]').inputValue()).includes('•'));
    assert.equal(await page.locator('.modal [name="caseRules"]').isChecked(),false,'conditions stay unticked');
    assert.equal(await page.locator('.bb-handoff-banner').count(),1);
   }

   /* 2. Editing the brief: title, criteria, size and scope check; then the order is really created with provenance. */
   await begin('ru','Собрать цены на 80 товаров у 3 поставщиков упаковки');
   await shell('clarify');await next();await shell('review');
   await page.locator('#bb-title-input').fill('Сравнение цен поставщиков упаковки');
   await page.locator('#bb-root [data-bb-remove-criterion="0"]').click();
   await page.locator('#bb-root [data-bb-add-criterion]').click();
   await page.locator('#bb-root [data-bb-criterion]').last().fill('Цены сведены в одну таблицу без пустых строк');
   await page.locator('#bb-root .bb-size').filter({has:page.locator('input[value="S"]')}).click();
   await page.locator('#bb-root .bb-notice.is-warn').waitFor();
   await next();
   assert.equal(await page.locator('#bb-root .bb-notice.is-error').count(),1,'blocks a scope that does not fit');
   await page.locator('#bb-root [data-bb-pick-level]').click();
   assert.equal((await page.evaluate(()=>window.SBBriefAssistant.state())).level,'M');
   await next();
   await page.locator('.modal [data-form="create-order"]').waitFor();
   assert.equal(await page.locator('.modal [name="title"]').inputValue(),'Сравнение цен поставщиков упаковки');
   assert.ok((await page.locator('.modal [name="acceptance"]').inputValue()).includes('без пустых строк'));
   for(const name of ['materialsReady','materialsRights','caseRules'])await page.locator('.modal [name="'+name+'"]').check();
   await page.locator('.modal [type="submit"]').first().click();
   await page.waitForFunction(()=>!document.querySelector('.modal'));
   const order=await page.evaluate(()=>window.SBStorage.state().orders[0]);
   assert.equal(order.title,'Сравнение цен поставщиков упаковки');
   assert.equal(order.briefAssist.edited,true);
   assert.ok(['ai','demo'].includes(order.briefAssist.mode));
   assert.equal(order.price,null,'the assistant never sets the price: it comes from the chosen offer');assert.equal(order.status,'open_for_performers');

   /* 3. Out-of-scope work is refused honestly, with no way to the order form. */
   await begin('ru','Подготовить налоговую декларацию для ТОО за прошлый год');
   await shell('outside');
   assert.equal(await page.locator('#bb-root [data-bb-manual]').count(),0);

   /* 4. A vague request asks the customer to choose a service. */
   await begin('ru','Помогите с одной задачей для нашего бизнеса пожалуйста');
   await shell('clarify');
   if(!served)assert.equal(await page.locator('#bb-root .bb-service-grid').isVisible(),true);
   await page.locator('#bb-root [data-bb-service="excel"]').first().click();
   assert.equal((await page.evaluate(()=>window.SBBriefAssistant.state())).sid,'excel');

   /* 5. Scope above every catalog size becomes a custom order. */
   await begin('ru','Заполнить 300 карточек товаров для Kaspi');
   await shell('clarify');await next();await shell('review');
   assert.equal((await page.evaluate(()=>window.SBBriefAssistant.state())).custom,true);
   await next();
   await page.locator('.modal [data-form="create-order"]').waitFor();
   assert.equal(await page.locator('.modal [name="custom"]').inputValue(),'yes');

   /* 6. Personal data never leaves the browser. */
   await begin('ru','Позвоните мне по номеру +7 701 123 45 67 и сделайте таблицу');
   await page.locator('#bb-root .bb-notice.is-error').waitFor();
   assert.equal(await page.locator('.bb-shell.is-describe').count(),1);

   /* 7. Manual path keeps the typed text; Escape closes and keeps the brief. */
   await page.locator('#bb-text').fill('Нужна простая таблица для учёта заказов кафе');
   await page.locator('#bb-root [data-bb-manual]').click();
   await page.locator('.modal [data-form="create-order"]').waitFor();
   assert.ok((await page.locator('.modal [name="brief"]').inputValue()).includes('учёта заказов'));
   await page.keyboard.press('Escape');

   /* 8. Logged-out entry from the landing page goes through the account picker and resumes the builder. */
   await page.goto(base+'?demo=reset&lang=en');
   await page.locator('.bb-landing-link').click();
   await page.locator('[data-action="switch-account"][data-uid="b1"]').click();
   await shell('describe');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('.bb-shell').count(),0);

   assert.deepEqual(errors,[],'console errors at '+width);
   await page.close();
  }
  console.log('PASS: Brief Builder categories, edits, scope, custom, out-of-scope, privacy, manual and landing flows ('+(served?'served':'file, DEMO')+').');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
