// Run with Playwright Core available. PW_MODULE and CHROME_PATH override local installations.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PW_MODULE || 'playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH, headless: true});
  const output = path.join(__dirname, '../docs/screenshots');
  fs.mkdirSync(output, {recursive: true});
  try {
    for (const lang of ['en', 'ru', 'kk']) for (const width of [1440, 390]) {
      const page = await browser.newPage({viewport: {width, height: width===390?844:900}, reducedMotion: 'reduce'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', message => {if (message.type()==='error') errors.push(message.text());});
      const nativeDialogs=[];
      page.on('dialog', async dialog => {nativeDialogs.push(dialog.type()+': '+dialog.message());await dialog.dismiss();});
      const action = (name, suffix='') => page.locator(`[data-action="${name}"]${suffix}`).first();
      const click = (name,suffix) => action(name,suffix).click();
      const field = name => page.locator(`.modal [name="${name}"]`);
      const submit = () => page.locator('.modal button[type=submit]').click();
      const targets=new Map();
      const widthCheck = async label => {
        if(width===390){
          const controls=await page.locator('button:visible,a.btn:visible,[role=button]:visible,.chip:visible').all();
          for(const control of controls){
            const box=await control.boundingBox();
            if(!box)continue;
            const key=await control.evaluate(el=>el.dataset.action||el.getAttribute('aria-label')||el.textContent.trim().slice(0,38)||el.tagName);
            if(box.width<43.95||box.height<43.95)targets.set(key,`${box.width.toFixed(1)}×${box.height.toFixed(1)}`);
          }
        }
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,label+' overflow');
      };
      const assertStepper = async () => {
        const issues=await page.locator('.step-label:visible,.mobile-stepper strong:visible').evaluateAll(labels=>{
          const issues=[];
          for(const label of labels){
            const width=label.clientWidth;
            if(width&&label.scrollWidth>width+1)issues.push(label.innerText+' clips');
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
      const capture = async (index,label) => {
        await widthCheck(label);
        await assertStepper();
        if (width===1440 && lang!=='kk') await page.screenshot({path:path.join(output,`quick-${lang}-${index}-${label}.png`),animations:'disabled'});
      };
      const choose = async (role,id) => {
        await click('begin-demo',`[data-role="${role}"]`);
        await click('switch-account',`[data-uid="${id}"]`);
      };
      const navigate = async route => {
        if (await action('menu').isVisible()) await click('menu');
        await page.locator(`#sidebar [data-route="${route}"]`).click();
        await widthCheck(route);
      };
      const detail = id => click('open-order',`[data-oid="${id}"]`);
      const state = async (id,expected) => {
        await page.waitForFunction(([id,status])=>window.SBData.order(id).status===status,[id,expected]);
        console.log(lang,width,expected);
      };
      const url=pathToFileURL(path.join(__dirname,'../index.html')).href;
      await page.goto(url+'?demo=reset&lang='+lang);
      await capture('01','landing');
      if (lang==='en') {
        await click('begin-demo','[data-role="business"]');
        const picker=await page.locator('.modal').innerText();
        assert.match(picker,/1 employee/);
        assert.doesNotMatch(picker,/\p{Script=Cyrillic}/u);
        await click('close-modal');
        await click('begin-demo','[data-role="performer"]');
        assert.match(await action('switch-account','[data-uid="s4"]').innerText(),/Age 21/);
        await click('close-modal');
      }
      await click('quick-demo');
      for (const name of ['goal','audience','deliverables']) assert.ok(await field(name).inputValue());
      for (const name of ['materialsReady','materialsRights','caseRules']) assert.equal(await field(name).isChecked(),true);
      await capture('02','standard-brief');
      await submit();
      const id = await action('open-pay').getAttribute('data-oid');
      if(width===390){
        const position=await page.evaluate(()=>['.order-status-section','.order-payment-section','.brief-disclosure'].map(selector=>document.querySelector(selector).getBoundingClientRect().top));
        assert.ok(position[0]<position[1]&&position[1]<position[2],'mobile status and payment precede the task brief');
      }
      await assertStepper();
      const orderTotal=await page.locator('#content .order-payment-breakdown').getAttribute('data-customer-total');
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
      await submit();
      await state(id,'paid_held');
      const amounts=await page.evaluate(id=>window.SBData.quote(window.SBData.order(id)),id);
      const money=['caseprice','pilotDiscount','serviceFee','clientTotal','commission','performerGross','performerNet'];
      assert.deepEqual(money.map(key=>amounts[key]),[20000,5000,750,15750,4000,16000,12672]);
      console.log(money.map(key=>key+' '+amounts[key]+' ₸').join(' | '));
      assert.equal(await page.evaluate(()=>window.SBData.promotion().remaining),9);
      await capture('04','payment-held');
      await click('logout');
      await choose('performer','s2');
      await navigate('opportunities');
      await click('apply',`[data-oid="${id}"]`);
      await field('signed').check();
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
      await submit();
      await state(id,'client_review');
      await click('logout');
      await choose('business','b1');
      await navigate('orders');
      await detail(id);
      await click('client-approve');
      await widthCheck('accept dialog');
      await click('confirm-action');
      await state(id,'completed');
      await click('open-review');
      assert.match(await field('review').inputValue(),/DEMO/);
      await field('consent').check();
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
      await navigate('catalog');
      assert.match(await page.locator('#content').innerText(),/5 [^·]+ · 15 /u);
      for (const category of ['excel','information','content','prices','catalog']) {
        await click('open-department',`[data-department="${category}"]`);
        const exclusions=await page.locator('.catalog-task-card h4:last-of-type + ul').allTextContents();
        assert.equal(new Set(exclusions).size,3,category+' unique exclusions');
        await widthCheck(category);
      }
      await click('logout');
      await choose('performer','s2');
      await workspace();
      await click('logout');
      await click('admin-entry');
      await workspace();
      await navigate('admin-orders');
      if(lang==='en'){
        const display=await page.locator('.order-row h4').allTextContents();
        assert.ok(display.includes('Update the shop price list'));
        assert.ok(display.includes('Prepare 20 product cards · DEMO'));
        for(const title of display)assert.doesNotMatch(title,/\p{Script=Cyrillic}/u);
      }
      if(lang==='kk'){
        const display=await page.locator('.order-row h4').allTextContents();
        assert.ok(display.includes('Дүкен бағалар тізімін жаңарту'));
        assert.ok(display.includes('20 тауар карточкасын дайындау · DEMO'));
      }
      await click('logout');
      await click('quick-demo');
      await submit();
      const invoiceId=await action('open-pay').getAttribute('data-oid');
      await click('open-pay');
      await page.locator('.checkout-option:has(input[value=invoice])').click();
      await field('checkout-consent').check();
      await submit();
      await state(invoiceId,'paid_held');
      assert.match(await page.locator('#content').innerText(),new RegExp('DEMO-INV-'+invoiceId));
      await widthCheck('invoice order');
      assert.deepEqual(nativeDialogs,[]);
      assert.deepEqual(errors,[]);
      console.log(lang,width,'zero native dialogs and console errors');
      if(width===390){console.log('TAP TARGETS',lang,JSON.stringify(Object.fromEntries(targets)));assert.equal(targets.size,0);}
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
