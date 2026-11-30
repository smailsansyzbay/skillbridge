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
      page.on('dialog', dialog => dialog.accept());
      const action = (name, suffix='') => page.locator(`[data-action="${name}"]${suffix}`).first();
      const click = (name,suffix) => action(name,suffix).click();
      const field = name => page.locator(`.modal [name="${name}"]`);
      const submit = () => page.locator('.modal button[type=submit]').click();
      const widthCheck = async label => {
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,label+' overflow');
      };
      const capture = async (index,label) => {
        await widthCheck(label);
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
      await click('quick-demo');
      for (const name of ['goal','audience','deliverables']) assert.ok(await field(name).inputValue());
      for (const name of ['materialsReady','materialsRights','caseRules']) await field(name).check();
      await capture('02','standard-brief');
      await submit();
      const id = await action('open-pay').getAttribute('data-oid');
      await click('open-pay');
      assert.equal(await field('checkout-consent').isChecked(),false);
      await click('show-policy','[data-policy="offer"]');
      await page.locator('#policy-dialog button').click();
      await field('checkout-consent').check();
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
      await capture('05','specialist-confirmed');
      await click('start-work');
      await state(id,'in_progress');
      await click('open-submit');
      await field('text').fill('DEMO: Completed the fictional monthly Excel summary.');
      await submit();
      await state(id,'client_review');
      await click('logout');
      await choose('business','b1');
      await navigate('orders');
      await detail(id);
      await click('client-approve');
      await state(id,'completed');
      await click('open-review');
      await field('review').fill('DEMO: The fictional Excel result matches the brief.');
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
      await click('logout');
      await choose('performer','s2');
      await workspace();
      await click('logout');
      await click('admin-entry');
      await workspace();
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
