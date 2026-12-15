// Language leftovers: key screens in Kazakh and English must not show Russian-only text, and no language may show
// "undefined", "NaN", "[object" or an English "1 … days" plural. Seed texts written by fictional clients are translated
// through js/seed-text.js, so they count too. Heuristic: on EN any Cyrillic is a leftover except language names;
// on KK a word from a list of common Russian-only words is a leftover (Kazakh shares the Cyrillic letters).
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');

// Visible text everywhere is allowed to contain these: language names in the switcher and fictional proper names.
const ALLOW=[/^Русский$/,/^Қазақша$/,/^ҚАЗ$/];
// Common Russian words that Kazakh does not use (Kazakh "не", "да", "в" as a label are left out on purpose).
const RU_ONLY=new Set('и на по для что это или от как все уже ещё если при так вы мы он она они его её их был была были будет нет где когда только также чтобы который которые после без через под над между пока можно нужно надо есть клиента исполнителя заказа задачи работы срок цена оплата выплата отклик отклики заказ задача исполнитель спасибо здравствуйте'.split(' '));
const words=s=>s.toLowerCase().match(/[\p{L}-]+/gu)||[];
const broken=s=>/\bundefined\b|\bNaN\b|\[object |\bnull\b/.test(s);
function problem(lang,s){
 if(ALLOW.some(rx=>rx.test(s)))return null;
 if(broken(s))return 'broken value';
 if(lang==='en'){
  if(/\p{Script=Cyrillic}/u.test(s))return 'Cyrillic on the English site';
  if(/\b1 (working days|days|items|orders|tasks|offers)\b/.test(s))return 'English plural';
 }
 if(lang==='kz'){
  const ru=words(s).filter(w=>RU_ONLY.has(w));
  if(ru.length)return 'Russian word on the Kazakh site: '+ru.join(', ');
 }
 return null;
}
async function texts(page){
 return page.evaluate(()=>{
  const out=new Set(),walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node;
  while((node=walker.nextNode())){
   const el=node.parentElement,t=node.nodeValue.replace(/\s+/g,' ').trim();
   if(!t||!el||['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName))continue;
   if(el.checkVisibility&&!el.checkVisibility({checkVisibilityCSS:true})&&!el.closest('details'))continue;
   out.add(t);
  }
  document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>{for(const a of ['placeholder','aria-label','title']){const v=el.getAttribute(a);if(v&&v.trim())out.add(v.trim());}});
  out.add(document.title);
  return [...out];
 });
}

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
 const failures=[];
 try{
  const base=process.env.SB_LOCAL_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  for(const lang of ['kk','en']){
   const page=await browser.newPage({viewport:{width:1280,height:900}});
   page.setDefaultTimeout(6000);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   let n=0;
   const go=async hash=>{await page.goto(base+(base.includes('?')?'&':'?')+'n='+(++n)+(hash?'#/'+hash:''));await page.waitForTimeout(250);await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));};
   const scan=async screen=>{for(const s of await texts(page)){const why=problem(lang==='kk'?'kz':'en',s);if(why)failures.push(`${lang} ${screen}: ${why}: «${s.slice(0,140)}»`);}};
   await page.goto(base+(base.includes('?')?'&':'?')+'demo=reset&lang='+lang);await page.waitForTimeout(400);
   await page.evaluate(()=>sessionStorage.removeItem('sb-current-user'));
   await go('');await scan('landing');
   for(const r of ['faq','about','rules']){await go(r);await scan(r);}
   const as=async(uid,routes)=>{await page.evaluate(id=>sessionStorage.setItem('sb-current-user',id),uid);for(const r of routes){await go(r);await scan(uid+'/'+r);}};
   await as('b1',['dashboard','catalog','orders','messages','notifications','customer-finance','profile']);
   await as('b3',['dashboard','orders']);
   await as('s2',['dashboard','opportunities','mytasks','portfolio','earnings','screening','profile']);
   await as('s6',['dashboard','screening']);
   await as('a1',['dashboard','admin-orders','admin-performers','admin-screening','disputes','finance','messages']);
   // Every seeded order as the admin: briefs, brief fields, results, revisions, disputes, chats.
   const ids=await page.evaluate(()=>SBStorage.state().orders.map(o=>o.id));
   assert.ok(ids.length>=30,'seed orders present');
   for(const id of ids){await go('orders/'+encodeURIComponent(id));await scan('a1/order/'+id);}
   // An order with a chosen performer as the client (the offers dialog and its plurals).
   await as('b1',[]);
   await page.goto(base+(base.includes('?')?'&':'?')+'show=1&lang='+lang+'&n='+(++n));await page.waitForTimeout(600);
   await page.keyboard.press('n');
   for(let step=1;step<=7;step++){await page.waitForTimeout(350);await scan('show/'+step);await page.keyboard.press('ArrowRight');}
   assert.deepEqual(errors,[],lang+' page errors');
   await page.close();
  }
 }finally{await browser.close();}
 const unique=[...new Set(failures)];
 if(unique.length){console.error(unique.slice(0,60).join('\n'));console.error(unique.length+' leftover strings');process.exit(1);}
 console.log('PASS: no Russian-only text on the Kazakh and English sites, no undefined/NaN, English plurals (landing, public pages, 5 accounts, every seed order, presentation).');
})().catch(error=>{console.error(error);process.exit(1);});
