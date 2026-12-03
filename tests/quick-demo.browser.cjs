// Run with Playwright Core available. PW_MODULE and CHROME_PATH override local installations.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PW_MODULE || 'playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH, headless: true});
  const pilotOnly = process.env.SB_DECK_EVIDENCE === 'pilot';
  const evidence = process.env.SB_DECK_EVIDENCE === '1' || pilotOnly;
  const output = path.join(__dirname, '../docs/screenshots', evidence ? 'deck' : '');
  const url=process.env.SB_LOCAL_URL||pathToFileURL(path.join(__dirname,'../index.html')).href;
  const clearToasts = page => page.locator('#toast-root .toast').first().waitFor({state:'hidden',timeout:6500});
  fs.mkdirSync(output, {recursive: true});
  try {
    for (const lang of (process.env.SB_TEST_LANG ? [process.env.SB_TEST_LANG] : evidence ? ['en'] : ['en', 'ru', 'kk'])) for (const width of (process.env.SB_TEST_WIDTH ? [Number(process.env.SB_TEST_WIDTH)] : (evidence ? [1600, 390] : [1440, 1280, 1024, 390]))) {
      const page = await browser.newPage({viewport: {width, height: ({390:844,1280:720,1024:768})[width]||900}, deviceScaleFactor:evidence?2:1,reducedMotion: 'reduce'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', message => {if (message.type()==='error') errors.push(message.text());});
      const nativeDialogs=[];
      page.on('dialog', async dialog => {nativeDialogs.push(dialog.type()+': '+dialog.message());await dialog.dismiss();});
      const action = (name, suffix='') => page.locator(`[data-action="${name}"]${suffix}`).first();
      const click = (name,suffix) => action(name,suffix).click();
      const field = name => page.locator(`.modal [name="${name}"]`);
      const logout = async () => {
        await page.locator('.profile-menu > summary').click();
        await click('logout');
      };
      const submit = () => page.locator('.modal button[type=submit]').click();
      const targets=new Map();
      const widthCheck = async label => {
        if(width===390){
          const controls=await page.locator('button:visible,a[href]:visible,[role=button]:visible,.chip:visible,input:visible,textarea:visible,select:visible,summary:visible').all();
          for(const control of controls){
            const box=await control.boundingBox();
            if(!box)continue;
            const key=await control.evaluate(el=>el.name||el.dataset.action||el.getAttribute('aria-label')||el.textContent.trim().slice(0,38)||el.tagName);
            if(box.width<43.95||box.height<43.95)targets.set(key,`${box.width.toFixed(1)}×${box.height.toFixed(1)}`);
          }
        }
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,label+' overflow');
      };
      const assertStepper = async () => {
        await page.evaluate(()=>document.fonts.ready);
        const labels=page.locator('.step-label:visible,.mobile-stepper strong:visible');
        const issues=await labels.evaluateAll(labels=>{
          const issues=[];
          for(const label of labels){
            if(label.scrollWidth>label.clientWidth){
              issues.push(label.innerText+' clips: '+label.scrollWidth+' > '+label.clientWidth);
            }
            const bounds=label.getBoundingClientRect();
            const stepper=label.closest('.defense-timeline,.mobile-stepper').getBoundingClientRect();
            if(bounds.left<stepper.left||bounds.right>stepper.right){
              issues.push(label.innerText+' extends past the stepper');
            }
            const walker=document.createTreeWalker(label,NodeFilter.SHOW_TEXT);
            while(walker.nextNode()){
              const text=walker.currentNode;
              for(const word of text.data.matchAll(/\S+/gu)){
                const range=new Range();
                range.setStart(text,word.index);
                range.setEnd(text,word.index+word[0].length);
                const lines=new Set([...range.getClientRects()].map(rect=>Math.round(rect.top)));
                if(lines.size>1)issues.push(word[0]+' splits');
              }
            }
          }
          return issues;
        });
        assert.deepEqual(issues,[]);
      };
      const cyrillic=new Map();
      const scanEnglish=async label=>{
        if(lang!=='en')return;
        const lines=await page.locator('#app').evaluate(root=>{
          const clone=root.cloneNode(true);
          clone.querySelectorAll('[data-client-quote]').forEach(el=>el.remove());
          document.body.append(clone);
          clone.style.cssText='position:fixed;left:-99999px;width:100%;pointer-events:none';
          try{return [...new Set(clone.innerText.split('\n').filter(line=>/\p{Script=Cyrillic}/u.test(line)))];}
          finally{clone.remove();}
        });
        if(lines.length)cyrillic.set(label,lines);
      };
      const pilotNumbers=async(expected,chips,label)=>{
        const values=await page.locator('.pilot-metric > p').allTextContents();
        assert.deepEqual(values,expected);
        const visibleChips=await page.locator('.pilot-metric .tag').allTextContents();
        assert.deepEqual(visibleChips,chips);
        console.log(lang,width,'pilot '+label+':',values.join(' · '));
        console.log(lang,width,'pilot chips '+label+':',visibleChips.join(' | '));
      };
      const deckShot = async (label, section) => {
        if(!evidence||(pilotOnly&&label!=='08-coordinator-pilot-dashboard'))return;
        await scanEnglish(label);
        await clearToasts(page);
        if(section)await section.evaluate(node=>{
          const header=document.querySelector('.app-header');
          window.scrollTo({top:window.scrollY+node.getBoundingClientRect().top-(header?.offsetHeight??0)-8,behavior:'instant'});
        });
        await widthCheck(label);
        await page.screenshot({path:path.join(output,label+(width===390?'-m':'')+'.png'),animations:'disabled'});
      };
      const capture = async (index,label) => {
        await widthCheck(label);
        await assertStepper();
        await scanEnglish(label);
        if (process.env.SB_LEGACY_SCREENSHOTS==='1' && width===1440 && lang!=='kk') await page.screenshot({path:path.join(output,`quick-${lang}-${index}-${label}.png`),animations:'disabled'});
      };
      const checkLocale = async (nodes, english, kazakh, russian) => {
        const expected={en:english,kk:kazakh,ru:russian}[lang];
        const text=await nodes.filter({hasText:expected}).first().innerText({timeout:5000});
        if(lang==='en')assert.doesNotMatch(text,/\p{Script=Cyrillic}/u);
        if(lang==='kk')assert.ok(!text.includes(russian),'Russian copy in Kazakh: '+russian);
      };
      const choose = async (role,id) => {
        await click('begin-demo',`[data-role="${role}"]`);
        await click('switch-account',`[data-uid="${id}"]`);
      };
      const navigate = async route => {
        if (await action('menu').isVisible()) await click('menu');
        await page.locator(`#sidebar [data-route="${route}"]`).click();
        await widthCheck(route);
        await scanEnglish(route);
      };
      const detail = id => click('open-order',`[data-oid="${id}"]`);
      const state = async (id,expected) => {
        await page.waitForFunction(([id,status])=>window.SBData.order(id).status===status,[id,expected]);
        console.log(lang,width,expected);
      };
      await page.goto(url+'?demo=reset&lang='+lang);
      assert.equal(await action('quick-demo').count(),0);
      for(const role of ['performer','business']){
        await click('begin-demo',`[data-role="${role}"]`);
        assert.ok(await action('switch-account').isVisible());
        assert.doesNotMatch(await page.locator('.modal').innerText(),/Illustrative demo profile|Вымышленный демо-профиль|Ойдан алынған демо-профиль/);
        await click('close-modal');
      }
      const iconsCentered=await page.locator('.role-entry-icon').evaluateAll(tiles=>tiles.every(tile=>{
        const box=tile.getBoundingClientRect();
        const icon=tile.querySelector('svg').getBoundingClientRect();
        return Math.abs((box.left+box.right)-(icon.left+icon.right))<1
          && Math.abs((box.top+box.bottom)-(icon.top+icon.bottom))<1;
      }));
      assert.equal(iconsCentered,true);
      const faq=page.locator('#faq-land summary').first();
      assert.ok(await faq.evaluate(el=>parseFloat(getComputedStyle(el).paddingInlineStart)>=16));
      await faq.click();
      assert.equal(await faq.locator('..').getAttribute('open'),'');
      await page.goto(url+'?demo=reset&qa=1&lang='+lang);
      await page.evaluate(()=>document.fonts.ready);
      const tiers=await page.locator('.landing-pricing .tier-card').evaluateAll(cards=>cards.map(card=>{
        const box=card.getBoundingClientRect(),price=card.querySelector('.tier-price').getBoundingClientRect();
        return {height:box.height,priceY:price.y,offset:price.y-box.y};
      }));
      console.log('PRICING',lang,width,JSON.stringify(tiers));
      assert.equal(tiers.length,3);
      assert.equal(new Set(tiers.map(t=>t.height)).size,1);
      assert.equal(new Set(tiers.map(t=>width===390?t.offset:t.priceY)).size,1);
      await capture('01','landing');
      assert.equal(new URL(page.url()).searchParams.has('demo'),false);
      assert.equal(new URL(page.url()).pathname,new URL(url).pathname);
      await deckShot('01-landing');
      await click('admin-entry');
      const toast=page.locator('#toast-root .toast').last();
      const coordinator={en:'SkillBridge Coordinator (demo)',ru:'Координатор SkillBridge (demo)',kk:'SkillBridge үйлестірушісі (demo)'}[lang];
      assert.ok((await toast.innerText()).includes(coordinator));
      if(lang==='en')assert.doesNotMatch(await toast.innerText(),/\p{Script=Cyrillic}/u);
      await scanEnglish('admin overview');
      await navigate('finance');
      const notStarted={en:'Not started',ru:'Не начато',kk:'Басталмады'}[lang];
      await pilotNumbers(['0 / 10','0 / 15','—','—','0 / 5','0 / 3'],Array(6).fill(notStarted),'reset');
      assert.equal(await action('save-json').isVisible(),false);
      await page.locator('.profile-menu > summary').click();
      assert.equal(await page.locator('.profile-menu [data-action="save-json"]').isVisible(),true);
      await page.locator('.profile-menu > summary').click();
      await logout();
      if(evidence&&!pilotOnly){
        await choose('business','b1');
        await navigate('catalog');
        await click('open-department','[data-department="excel"]');
        assert.equal(await page.locator('.catalog-results-head span').innerText(),'3 packages');
        await deckShot('02-catalog-tiers',width===390?page.locator('#content > .info').first():undefined);
        await logout();
      }
      if (lang==='en') {
        await click('begin-demo','[data-role="business"]');
        const picker=await page.locator('.modal').innerText();
        assert.match(picker,/1 employee/);
        for(const uid of ['b1','b2','b3'])assert.doesNotMatch(await action('switch-account','[data-uid="'+uid+'"]').innerText(),/Illustrative demo profile/);
        assert.doesNotMatch(picker,/\p{Script=Cyrillic}/u);
        await click('add-demo-user','[data-role="business"]');
        await scanEnglish('business profile form');
        await click('close-modal');
        await click('begin-demo','[data-role="performer"]');
        assert.match(await action('switch-account','[data-uid="s4"]').innerText(),/Age 21/);
        for(const uid of ['s2','s3'])assert.doesNotMatch(await action('switch-account','[data-uid="'+uid+'"]').innerText(),/Illustrative demo profile/);
        await click('close-modal');
      }
      await checkLocale(page.locator('#faq-land details p'),'everyone who meets the requirements can register','Талаптарға сай кез келген адам тіркеле алады','Зарегистрироваться может любой, кто соответствует требованиям');
      await click('quick-demo');
      await checkLocale(page.locator('.modal label'),'Confirmed within 2 hours','2 сағат ішінде расталады','Подтверждение в течение 2 часов');
      for (const name of ['goal','audience','deliverables']) assert.ok(await field(name).inputValue());
      for (const name of ['materialsReady','materialsRights','caseRules']) assert.equal(await field(name).isChecked(),true);
      await capture('02','standard-brief');
      await deckShot('03-order-brief');
      await widthCheck('form submit');
      await submit();
      const id = await action('open-pay').getAttribute('data-oid');
      if(width===390){
        const position=await page.evaluate(()=>['.order-status-section','.order-payment-section','.brief-disclosure'].map(selector=>document.querySelector(selector).getBoundingClientRect().top));
        assert.ok(position[0]<position[1]&&position[1]<position[2],'mobile status and payment precede the task brief');
      }
      const stepperLabels=page.locator('.step-label:visible,.mobile-stepper strong:visible');
      assert.equal(await stepperLabels.count(),width===390?1:9);
      if(width!==390){
        assert.ok((await stepperLabels.allTextContents()).includes({en:'Accept',ru:'Приёмка',kk:'Қабылдау'}[lang]));
      }
      await assertStepper();
      await checkLocale(page.locator('#content p'),'any failure triggers a full check','сәйкессіздік болса, толық кесте тексеріледі','при любом несоответствии проверяется вся таблица');
      assert.doesNotMatch(await page.locator('.order-status-section').innerText(),/20[ ,\u00a0\u202f]?000/);
      if(width>640){
        const guide=await page.locator('.guide-launcher').boundingBox();
        const card=await page.locator('.order-payment-section').boundingBox();
        assert.ok(guide && card && guide.x>=card.x+card.width,'guide stays in the gutter');
      }
      const orderTotal=await page.locator('#content .order-payment-breakdown').getAttribute('data-customer-total');
      await widthCheck('order');
      await click('open-pay');
      const checkoutTotal=await page.locator('.modal .order-payment-breakdown').getAttribute('data-customer-total');
      assert.equal(orderTotal,'15750');
      assert.equal(checkoutTotal,orderTotal);
      const payButton=await page.locator('.checkout-modal button[type=submit]').boundingBox();
      assert.ok(payButton&&payButton.y>=0&&payButton.y+payButton.height<=page.viewportSize().height,'sticky pay remains in the viewport');
      assert.equal(await field('checkout-consent').isChecked(),false);
      await click('show-policy','[data-policy="offer"]');
      await page.locator('#policy-dialog button').click();
      assert.equal(await page.locator('[data-payment-hint=invoice]').isVisible(),false);
      assert.equal(await page.locator('[data-payment-hint=card]').isVisible(),true);
      await widthCheck('checkout controls');
      await field('checkout-consent').check();
      await page.locator('.checkout-option:has(input[value=invoice])').click();
      assert.equal(await page.locator('[data-payment-hint=invoice]').isVisible(),true);
      assert.equal(await page.locator('[data-payment-hint=card]').isVisible(),false);
      assert.equal(await field('checkout-consent').isChecked(),true);
      await page.locator('.checkout-option:has(input[value=qr])').click();
      assert.equal(await page.locator('[data-payment-hint=invoice]').isVisible(),false);
      assert.equal(await field('checkout-consent').isChecked(),true);
      await page.locator('.modal').evaluate(body=>{body.scrollTop=0;});

      await capture('03','pilot-checkout');
      await deckShot('04-checkout-pilot');
      await widthCheck('form submit');
      await submit();
      await state(id,'paid_held');
      const amounts=await page.evaluate(id=>window.SBData.quote(window.SBData.order(id)),id);
      const money=['caseprice','pilotDiscount','serviceFee','clientTotal','commission','performerGross','performerNet'];
      assert.deepEqual(money.map(key=>amounts[key]),[20000,5000,750,15750,4000,16000,12672]);
      console.log(money.map(key=>key+' '+amounts[key]+' ₸').join(' | '));
      assert.equal(await page.evaluate(()=>window.SBData.promotion().remaining),9);
      await capture('04','payment-held');
      await deckShot('05-order-status-paid');
      await logout();
      await choose('performer','s2');
      await navigate('opportunities');
      await click('apply',`[data-oid="${id}"]`);
      await deckShot('06-performer-contract');
      await field('signed').check();
      await widthCheck('form submit');
      await submit();
      await state(id,'confirmed');
      const performerDetail=await page.locator('#content').innerText();
      const normalized=performerDetail.replace(/[\s,]/g,'');
      assert.match(normalized,/16000₸/);assert.match(normalized,/12672₸/);
      assert.doesNotMatch(normalized,/20000₸|15750₸|5000₸/);
      await capture('05','specialist-confirmed');
      if(width===390){
        const guide=page.locator('.mobile-guide-entry');
        assert.equal(await page.locator('#guide-launcher').isVisible(),false);
        const bounds=await guide.boundingBox();
        const primary=await action('start-work').boundingBox();
        assert.ok(bounds&&primary&&bounds.y+bounds.height<=primary.y,'mobile guide sits outside the action bar');
        await guide.click();
        await page.locator('#skillbridge-guide').waitFor();
        await page.locator('.guide-dismiss').click();
      }
      await click('start-work');
      await state(id,'in_progress');
      await click('open-submit');
      assert.match(await field('text').inputValue(),/DEMO/);
      assert.match(await field('changes').inputValue(),/DEMO/);
      await widthCheck('form submit');
      await submit();
      await state(id,'client_review');
      await logout();
      await choose('business','b1');
      await navigate('orders');
      await detail(id);
      await click('client-approve');
      await widthCheck('accept dialog');
      await click('confirm-action');
      await state(id,'completed');
      await click('open-review');
      assert.match(await field('review').inputValue(),/DEMO/);
      await deckShot('07-client-accept-review');
      await field('consent').check();
      await widthCheck('form submit');
      await submit();
      await capture('06','review-and-reorder');
      await click('repeat-case');
      assert.equal(await page.locator('[data-form=create-order]').count(),1);
      await click('close-modal');
      const workspace = async () => {
        const routes = await page.locator('#sidebar .nav-item[data-route]').evaluateAll(nodes=>nodes.map(node=>node.dataset.route).filter(route=>route!=='landing'));
        for (const route of routes) await navigate(route);
      };
      await workspace();
      await navigate('about');
      assert.match(await page.locator('.about-version').innerText(),/[0-9a-f]{7} · .+ \d{4}-\d{2}-\d{2}/u);
      await checkLocale(page.locator('#content p'),'interactive prototype built by the team','команда жасаған интерактивті прототип','интерактивный прототип, созданный командой');
      await checkLocale(page.locator('#content ol > li'),'simulated Halyk payment','Halyk төлемінің симуляциясы','имитация платежа Halyk');
      await checkLocale(page.locator('#content h3'),'Prototype extras beyond the slides','Слайдтардан тыс прототип мүмкіндіктері','Возможности прототипа сверх слайдов');
      await navigate('catalog');
      assert.match(await page.locator('#content').innerText(),/5 [^·]+ · 15 /u);
      for (const category of ['excel','information','content','prices','catalog']) {
        await click('open-department',`[data-department="${category}"]`);
        const exclusions=await page.locator('.catalog-task-card h4:last-of-type + ul').allTextContents();
        assert.equal(new Set(exclusions).size,3,category+' unique exclusions');
        const badges=await page.locator('.tier-card .tier-pill:not(h3)').allTextContents();
        const number={excel:'01',catalog:'02',content:'03'}[category];
        const badge={en:'Pilot case',kk:'Пилоттық кейс',ru:'Пилотный кейс'}[lang];
        assert.deepEqual(badges,number?[badge+' '+number]:[]);
        await widthCheck(category);
        await scanEnglish('catalog '+category);
      }
      await logout();
      await choose('performer','s2');
      await workspace();
      await navigate('profile');
      await checkLocale(page.locator('#content h4'),'Your standing','Сіздің мәртебеңіз','Ваш статус');
      await navigate('portfolio');
      assert.ok(await page.getByText({en:'Work samples · fictional',ru:'Примеры работ · вымышленные',kk:'Жұмыс үлгілері · ойдан алынған'}[lang],{exact:true}).isVisible());
      await navigate('profile');
      await checkLocale(page.locator('#content li'),'priority and short check','басымдығы және қысқа тексеріс','и короткая проверка');
      await logout();
      await click('admin-entry');
      await workspace();
      await navigate('finance');
      const early={en:'Early',ru:'Рано',kk:'Әлі ерте'}[lang]+' · n=1';
      const missed={en:'Missed',ru:'Не выполнено',kk:'Орындалмады'}[lang];
      await pilotNumbers(['1 / 10','1 / 15','100% / 80%','5 / 4','0 / 5','0 / 3'],[missed,missed,early,early,missed,missed],'after one completed Quick Demo');
      assert.equal(await page.locator('.pilot-metric .tag.neutral').count(),6);
      await deckShot('08-coordinator-pilot-dashboard',width===390?page.locator('.pilot-metrics').locator('..'):undefined);
      const tableViewport=page.locator('.finance-table-scroll');
      if(width===390){
        await tableViewport.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
        assert.ok(await tableViewport.evaluate(el=>el.scrollLeft>0),'finance table scrolls within its card');
        assert.equal(await tableViewport.locator('th[scope=row]').first().evaluate(el=>getComputedStyle(el).position),'sticky');
        await tableViewport.evaluate(el=>{el.scrollLeft=0;});
      }
      await deckShot('09-finance-unit-economics',tableViewport);
      const proposalNote=await page.locator('#content .caption').allTextContents();
      assert.ok(proposalNote.some(text=>/marked \* are proposed and pending|отмеченные \*, предложены|таңбасы бар көлемдер ұсынылды/u.test(text)));

      await navigate('admin-orders');
      await detail(id);
      assert.ok((await page.locator('.order-activity-section').innerText()).includes(coordinator));
      await scanEnglish('admin order timeline');
      await navigate('admin-orders');
      if(lang==='en'){
        const display=await page.locator('.order-row h4').allTextContents();
        assert.ok(!display.some(title=>title.startsWith('Update the shop price list')));
        assert.ok(display.includes('Prepare 20 product cards · DEMO (sample)'));
        for(const title of display)assert.doesNotMatch(title,/\p{Script=Cyrillic}/u);
        await detail('SB-1002');
        assert.ok(await page.locator('q[data-client-quote][lang=ru]').count()>0);
        await scanEnglish('sample order with attributed client quotes');
      }
      if(lang==='kk'){
        const display=await page.locator('.order-row h4').allTextContents();
        assert.ok(!display.some(title=>title.startsWith('Дүкен бағалар тізімін жаңарту')));
        assert.ok(display.includes('20 тауар карточкасын дайындау · DEMO (үлгі)'));
      }
      await logout();
      await click('quick-demo');
      await widthCheck('form submit');
      await submit();
      const invoiceId=await action('open-pay').getAttribute('data-oid');
      await widthCheck('order');
      await click('open-pay');
      await page.locator('.checkout-option:has(input[value=invoice])').click();
      await widthCheck('checkout controls');
      await field('checkout-consent').check();
      await widthCheck('form submit');
      await submit();
      await state(invoiceId,'paid_held');
      assert.match(await page.locator('#content').innerText(),new RegExp('DEMO-INV-'+invoiceId));
      await widthCheck('invoice order');
      if(lang==='en'){console.log('EN Cyrillic scan',JSON.stringify(Object.fromEntries(cyrillic)));assert.equal(cyrillic.size,0);}
      assert.deepEqual(nativeDialogs,[]);
      assert.deepEqual(errors,[]);
      console.log(lang,width,'Completed → review → reorder; zero native dialogs, console errors and viewport overflow; localized copy checked');
      if(width===390){console.log('TAP TARGETS',lang,JSON.stringify(Object.fromEntries(targets)));assert.equal(targets.size,0);}
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
