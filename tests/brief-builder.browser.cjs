// Chrome walkthrough of the brief assistant («Новая задача»): categories, ambiguous and unusual requests, editing, consents and publishing in the same assistant.
// Runs against file:// by default, or against a served copy when SB_LOCAL_URL is set (node tools/dev-server.cjs <port>).
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');

const scenarios=[
 {lang:'ru',text:'Найти 20 поставщиков упаковки в Алматы и собрать их цены, минимальную партию и доставку',sid:'prices'},
 // Team catalog: competitor prices belong to «Цены поставщиков и конкурентов», reports to «Таблицы и прайсы».
 {lang:'ru',text:'Собрать цены на 80 товаров у 3 конкурентов на Kaspi',sid:'prices'},
 {lang:'en',text:'Build a monthly sales summary in Excel: 2 sheets and 3 charts',sid:'excel',level:'M'},
 {lang:'kz',text:'Сату және жарнама бойынша 3 жүктемеден есеп дайындау керек',sid:'excel'},
 {lang:'ru',text:'Найти 50 потенциальных клиентов: кофейни Алматы с контактами',sid:'information',level:'M'},
 {lang:'ru',text:'Написать 3 поста для Instagram о новой коллекции',sid:'content',level:'S'},
 {lang:'ru',text:'Заполнить 25 карточек товаров для интернет-магазина на русском и казахском',sid:'catalog',level:'L'}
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
    // An ambiguous description first asks which of two categories it is.
    const alt=page.locator('#bb-root [data-bb-alternatives] .bb-service-option');
    if(await alt.count()){assert.equal(await alt.count(),2,'two category alternatives');await alt.first().click();}
    for(const input of await page.locator('#bb-root .bb-q input[data-bb-answer]:not([type="radio"]), #bb-root .bb-q textarea[data-bb-answer]').all()){
     const numeric=await input.getAttribute('inputmode');
     if(await input.getAttribute('aria-required')!=='true')continue;
     await input.fill(numeric==='numeric'?'12':'название, цена, сайт');
    }
   }
   // describe → (≤ 2 questions) → review: the clarify step is skipped when nothing is missing.
   async function toReview(){
    await page.locator('.bb-shell.is-clarify, .bb-shell.is-review').first().waitFor();
    if(await page.locator('.bb-shell.is-clarify').count()){
     assert.ok(await page.locator('#bb-root .bb-q').count()<=2,'at most two clarifying questions');
     await answerAll();await next();
    }
    await shell('review');
   }
   async function publish(){
    // One consent at publish (documents were accepted once with the profile); publishing without it is blocked.
    assert.equal(await page.locator('#bb-root [data-consents] input[type="checkbox"]').count(),1);
    // Materials: a link, a DEMO file name or "after the choice"; a bad link is refused inline.
    await page.locator('#bb-matkind-link').check();await page.locator('#bb-mat-link').fill('not a link');
    await page.locator('#bb-consent-rules').check();
    await next();
    await page.locator('#bb-root .bb-notice.is-error').waitFor();
    await page.locator('#bb-mat-link').fill('https://example.com/skillbridge-demo/source.xlsx');
    await page.locator('#bb-consent-rules').uncheck();
    await next();
    await page.locator('#bb-root .bb-notice.is-error').waitFor();
    await page.locator('#bb-consent-rules').check();
    await next();
    await page.waitForFunction(()=>!document.querySelector('.bb-shell'));
    await page.waitForFunction(()=>/#\/orders\/SB-\d+$/.test(location.hash));
    // The same assistant publishes: no second "Новая задача" form, no ghost draft.
    assert.equal(await page.locator('.modal [data-form="create-order"]').count(),0,'no second form');
    assert.equal(await page.evaluate(()=>SBData.drafts(SBApp.uid()).length),0,'no draft left after publishing');
    return page.evaluate(()=>{const o=SBStorage.state().orders[0];return {...o,checklist:SBData.criteriaFor(o)};});
   }

   /* 1. Every catalog category: describe, clarify, review the brief and checklist, publish in the same assistant. */
   for(const scenario of scenarios){
    await begin(scenario.lang,scenario.text);
    await toReview();
    const state=await page.evaluate(()=>window.SBBriefAssistant.state());
    assert.equal(state.sid,scenario.sid,scenario.text);
    if(scenario.level)assert.equal(state.level,scenario.level,scenario.text);
    assert.ok(state.criteria.length>=3,'criteria for '+scenario.sid);
    assert.equal(await page.locator('#bb-root .bb-mode').innerText().then(t=>/шаблон|үлгі|template/i.test(t)),true,'template honesty label');
    assert.equal(await page.locator('#bb-root [data-bb-standard] li').count()>0,true,'standard items of the size are shown');
    const scope=await page.evaluate(()=>{const st=SBBriefAssistant.state();return SBData.service(st.sid).levels[st.level].deliverable;});
    const order=await publish();
    assert.equal(order.serviceId,scenario.sid);
    assert.equal(order.status,'awaiting_payment','team model: the client pays the package next');
    assert.ok(order.acceptances.some(a=>a.doc==='offer')&&order.acceptances.some(a=>a.doc==='case-rules'),'consents recorded on the order');
    assert.equal(order.materials?.kind,'link');assert.equal(order.materials.value,'https://example.com/skillbridge-demo/source.xlsx');
    for(const lang of ['ru','kz','en'])assert.notEqual(order.checklist[lang][0],scope[lang],'the size scope line is not a checklist item');
    assert.equal(order.price,await page.evaluate(level=>SBModel.config.packagePrice[level],order.level),'the price is the fixed package price');
    assert.match(await page.locator('#toast-root').innerText(),new RegExp(order.id));
   }

   /* 2. Editing the brief: title, criteria, size and scope check; then the order is published with provenance. */
   await begin('ru','Собрать цены на 80 товаров у 3 поставщиков упаковки');
   await toReview();
   await page.locator('#bb-title-input').fill('Сравнение цен поставщиков упаковки');
   await page.locator('#bb-root [data-bb-remove-criterion="0"]').click();
   await page.locator('#bb-root [data-bb-add-criterion]').click();
   await page.locator('#bb-root [data-bb-criterion]').last().fill('Цены сведены в одну таблицу без пустых строк');
   await page.locator('#bb-root .bb-size').filter({has:page.locator('input[value="S"]')}).click();
   await page.locator('#bb-root .bb-notice.is-warn').waitFor();
   await page.locator('#bb-consent-rules').check();
   await next();
   assert.equal(await page.locator('#bb-root .bb-notice.is-error').count(),1,'blocks a scope that does not fit');
   await page.locator('#bb-root [data-bb-pick-level]').click();
   // Team catalog: S holds up to 30 items; M (quotes of up to 10 suppliers) sets no item count, so 80 items from 3 suppliers is M.
   assert.equal((await page.evaluate(()=>window.SBBriefAssistant.state())).level,'M');
   await next();
   await page.waitForFunction(()=>!document.querySelector('.bb-shell'));
   const order=await page.evaluate(()=>window.SBStorage.state().orders[0]);
   assert.equal(order.title,'Сравнение цен поставщиков упаковки');
   assert.ok(order.clientCriteria.some(item=>item.includes('без пустых строк')));
   assert.equal(order.briefAssist.edited,true);
   assert.equal(order.briefAssist.mode,'demo');
   assert.equal(order.price,await page.evaluate(level=>SBModel.config.packagePrice[level],order.level),'the price is the fixed package price');assert.equal(order.status,'awaiting_payment');

   /* 3. Out-of-scope work is refused honestly, with no way to the order form. */
   await begin('ru','Подготовить налоговую декларацию для ТОО за прошлый год');
   await shell('outside');
   assert.equal(await page.locator('#bb-root [data-bb-manual]').count(),0);

   /* 4. A vague request asks the client to choose a category. */
   await begin('ru','Помогите с одной задачей для нашего бизнеса пожалуйста');
   await shell('clarify');
   await page.locator('#bb-root [data-bb-service="excel"]').first().click();
   assert.equal((await page.evaluate(()=>window.SBBriefAssistant.state())).sid,'excel');

   /* 5. Words that fit two categories: the engine's two alternatives are offered as chips, never picked silently. */
   await begin('ru','Сделать таблицу цен поставщиков');
   await shell('clarify');
   assert.equal(await page.locator('#bb-root [data-bb-alternatives] .bb-service-option').count(),2);
   await page.locator('#bb-root [data-bb-alternatives] .bb-service-option').nth(1).click();
   assert.equal((await page.evaluate(()=>window.SBBriefAssistant.state())).picked,true);

   /* 6. Scope above every catalog size becomes a custom order, published for the admin's size proposal. */
   await begin('ru','Заполнить 300 карточек товаров для Kaspi');
   await toReview();
   assert.equal((await page.evaluate(()=>window.SBBriefAssistant.state())).custom,true);
   const custom=await publish();
   assert.equal(custom.custom,true);assert.equal(custom.status,'quote_pending');

   /* 7. Personal data never leaves the browser. */
   await begin('ru','Позвоните мне по номеру +7 701 123 45 67 и сделайте таблицу');
   await page.locator('#bb-root .bb-notice.is-error').waitFor();
   assert.equal(await page.locator('.bb-shell.is-describe').count(),1);

   /* 8. Manual path keeps the typed text; Escape closes it. */
   await page.locator('#bb-text').fill('Нужна простая таблица для учёта заказов кафе');
   await page.locator('#bb-root [data-bb-manual]').click();
   await page.locator('.modal [data-form="create-order"]').waitFor();
   assert.ok((await page.locator('.modal [name="brief"]').inputValue()).includes('учёта заказов'));
   assert.equal(await page.locator('.modal [data-form="create-order"] input[type="checkbox"]').count(),1,'manual form: one consent');
   await page.keyboard.press('Escape');

   /* 9. Phones: the back gesture closes the assistant and keeps the page. */
   if(width<=760){
    await page.locator('[data-bb-open]').filter({visible:true}).first().click().catch(async()=>{await page.evaluate(()=>SBBriefAssistant.open({}));});
    await shell('describe');
    const before=await page.evaluate(()=>location.hash);
    await page.goBack();
    await page.waitForFunction(()=>!document.querySelector('.bb-shell'));
    assert.equal(await page.evaluate(()=>location.hash),before,'back closes the sheet and stays on the page');
   }

   /* 10. Logged-out entry from the landing page goes through the account picker and resumes the builder. */
   await page.goto(base+'?demo=reset&lang=en');
   const landingLink=page.locator('.bb-landing-link, [data-bb-open]').filter({visible:true}).first();
   await landingLink.click();
   await page.locator('[data-action="switch-account"][data-uid="b1"]').click();
   await shell('describe');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('.bb-shell').count(),0);

   assert.deepEqual(errors,[],'console errors at '+width);
   await page.close();
  }
  console.log('PASS: Brief assistant categories, two alternatives, edits, scope, consents, publish without a second form, custom, out-of-scope, privacy, manual, back gesture and landing flows ('+(served?'served':'file, DEMO')+').');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
