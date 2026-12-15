// Presentation mode: one prepared order shown in seven steps. Every step sets the role, the page and the
// state of the order by itself, so the presenter never switches accounts by hand. All data is DEMO.
(function(){
// Storage can be blocked by the browser; the tour then simply does not remember its step.
const memory={};const ssGet=k=>{try{return sessionStorage.getItem(k);}catch(error){return k in memory?memory[k]:null;}},ssSet=(k,v)=>{memory[k]=String(v);try{sessionStorage.setItem(k,v);}catch(error){}},ssDel=k=>{delete memory[k];try{sessionStorage.removeItem(k);}catch(error){}};
const KEY='sb-show-step',OID='sb-show-order',BACKUP='sb-show-backup',STORE='skillbridge_demo_v1',SNAP='skillbridge_demo_previous_snapshot_v1',ALIVE='sb-show-alive';
const lang=()=>window.SBStorage.state().settings.language;
const T=(ru,kz,en)=>({ru,kz,en})[lang()]||ru;
const api=()=>window.SBData,app=()=>window.SBApp;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CLIENT='b1',PERFORMER='s2',OTHER='s1',ADMIN='a1',PRICE=7500;
const HISTORY=['b2','b4'];
function settle(id){
 const status=()=>api().order(id).status;
 try{if(status()==='approved')api().split(ADMIN,id);if(status()==='split_done')api().schedulePayout(ADMIN,id);if(status()==='payout_pending')api().release(ADMIN,id);}catch(error){console.error(error);}
}
function past(client,performer,price,rating){
 const o=api().createOrder(client,{pilotSession:app().pilotSession(),serviceId:'excel',level:'S',
  title:T('Прайс-лист: очистка и формулы','Прайс-парақ: тазалау және формулалар','Price list: cleanup and formulas'),
  brief:T('Привести прайс-лист к одному формату и проверить формулы итогов.','Прайс-парақты бір форматқа келтіріп, қорытынды формулаларын тексеру.','Bring the price list to one format and check the total formulas.'),
  materialsReady:true,materialsRights:true,caseRules:true,structuredBrief:{sheets:'1'}});
 api().apply(performer,o.id,true,{price,days:2});api().choose(client,o.id,performer);api().pay(client,o.id,'card',true);
 api().submit(performer,o.id,{text:T('Прайс-лист приведён к одному формату, формулы проверены.','Прайс-парақ бір форматқа келтірілді, формулалар тексерілді.','The price list is in one format and the formulas are checked.'),link:'https://example.com/skillbridge-demo-result'});
 api().acceptDemoDelivery(client,o.id,api().criteriaFor(api().order(o.id)).ru.map(()=>true));settle(o.id);
 try{api().review(client,o.id,rating,T('Сделано по чек-листу и в срок.','Чек-лист бойынша және мерзімінде орындалды.','Done by the checklist and on time.'),true);}catch(error){console.error(error);}
}
const order=()=>{try{return api().order(ssGet(OID));}catch(error){return null;}};

// The order moves forward only: each stage is applied once, in the same way a user would do it.
const stages=['offers','paid','delivered','accepted','closed'];
function seed(){
 // The visitor's own demo data is kept aside and comes back when the tour ends.
 try{if(localStorage.getItem(BACKUP)===null)localStorage.setItem(BACKUP,localStorage.getItem(STORE)||'');}catch(error){}
 beat();
 // A reset keeps a "previous snapshot" for the visitor's undo; the tour must not replace it with tour data.
 let snapshot=null;try{snapshot=localStorage.getItem(SNAP);}catch(error){}
 app().reset();
 try{if(snapshot===null)localStorage.removeItem(SNAP);else localStorage.setItem(SNAP,snapshot);}catch(error){}
 const o=api().createOrder(CLIENT,{pilotSession:app().pilotSession(),serviceId:'excel',level:'S',
  title:T('Сводная таблица остатков по трём складам','Үш қойма бойынша қалдықтардың жиынтық кестесі','Stock summary table for three warehouses'),
  brief:T('Есть три выгрузки остатков из учётной системы. Нужна одна таблица: товар, остаток по каждому складу и общий итог.','Есеп жүйесінен үш қойманың қалдықтары жүктелген. Бір кесте керек: тауар, әр қойма бойынша қалдық және жалпы қорытынды.','We have three stock exports from the accounting system. We need one table: item, stock in each warehouse and the grand total.'),
  materialsReady:true,materialsRights:true,caseRules:true,structuredBrief:{sheets:'1'},
  briefDetails:{acceptance:T('Итог по каждому складу\nФайл XLSX, один лист','Әр қойма бойынша қорытынды\nXLSX файлы, бір парақ','A total for every warehouse\nXLSX file, one sheet')}});
 // Earlier accepted tasks, so the comparison of offers has a history to compare.
 past(HISTORY[0],PERFORMER,8000,5);past(HISTORY[1],PERFORMER,9000,5);past(HISTORY[0],OTHER,6500,4);
 api().apply(PERFORMER,o.id,true,{price:PRICE,days:2});
 api().apply(OTHER,o.id,true,{price:9000,days:1});
 // The prepared history is old news: performers start the tour without a pile of unread notifications.
 [PERFORMER,OTHER].forEach(uid=>{try{api().markAllRead(uid);}catch(error){}});
 ssSet(OID,o.id);
 return o.id;
}
function reach(stage){
 let o=order();if(!o){seed();o=order();}
 const want=stages.indexOf(stage),id=o.id,status=()=>api().order(id).status;
 const done={
  paid:()=>!['open_for_performers','accepted_by_performer','awaiting_payment','approval_pending'].includes(status()),
  delivered:()=>!!api().order(id).delivery,
  accepted:()=>!!api().order(id).acceptedAt||['approved','split_done','payout_pending','completed'].includes(status()),
  closed:()=>status()==='completed'
 };
 const step={
  paid:()=>{if(status()==='accepted_by_performer')api().choose(CLIENT,id,PERFORMER);if(status()==='awaiting_payment')api().pay(CLIENT,id,'card',true);},
  delivered:()=>api().submit(api().order(id).performerId||PERFORMER,id,{text:T('Таблица готова: три склада сведены на одном листе, итоги проверены по исходным выгрузкам.','Кесте дайын: үш қойма бір параққа жиналды, қорытындылар бастапқы деректермен тексерілді.','The table is ready: three warehouses on one sheet, totals checked against the source exports.'),link:'https://example.com/skillbridge-demo-result'}),
  accepted:()=>api().acceptDemoDelivery(CLIENT,id,api().criteriaFor(api().order(id)).ru.map(()=>true)),
  closed:()=>settle(id)
 };
 for(let i=1;i<=want;i++){const name=stages[i];if(!done[name]())step[name]();}
 return id;
}

// Notes for steps 3–6 follow the offer actually chosen, so the spoken numbers match the screen.
const chosenPrice=()=>{const o=order();if(o?.price)return o.price;return PRICE;};
const q=()=>window.SBModel.calculate(chosenPrice());
const fmt=n=>new Intl.NumberFormat(lang()==='en'?'en-US':'ru-RU').format(Math.round(n)).replace(/[ \u202f]/g,'\u00a0');
const who=()=>{const o=order();const id=o?.performerId||PERFORMER;return (window.SBI18n?.displayName?.(api().user(id))||'').split(' ')[0];};
const steps=()=>[
 {title:T('Одна цена и сумма на карту','Бір баға және картаға түсетін сома','One price and the amount on the card'),
  say:T('Клиент видит полную цену, исполнитель — сумму на карту.','Клиент толық бағаны, орындаушы картаға түсетін соманы көреді.','The client sees the full price; the performer sees the amount on the card.'),
  note:T('Малому бизнесу некогда искать исполнителя на мелкую цифровую задачу, а студенту нужен заработок и опыт. Клиент платит одну цену, сбор SkillBridge 19,05 % уже внутри. Из 15 000 ₸ исполнителю на карту 9 125 ₸; удержания по договору 3 018 ₸ видны заранее.','Шағын бизнеске ұсақ цифрлық тапсырмаға орындаушы іздеуге уақыт жоқ, ал студентке табыс пен тәжірибе керек. Клиент бір баға төлейді, SkillBridge алымы 19,05 % ішінде. 15 000 ₸-ден орындаушының картасына 9 125 ₸; шарт бойынша ұстап қалулар 3 018 ₸ алдын ала көрінеді.','Small businesses have no time to find someone for a small digital task, and students need income and experience. The client pays one price with the 19.05% SkillBridge fee inside. Out of 15,000 ₸ the performer gets 9,125 ₸ on the card; the 3,018 ₸ of contract withholdings are shown in advance.'),
  go:()=>{app().leave();app().navigate('landing');focusOn(innerWidth<=760?'[data-calc-out]':'#calc');}},
 {title:T('Клиент: что требует решения','Клиент: не шешім күтеді','Client: what needs a decision'),
  say:T('Бриф опубликован, пришли два отклика.','Бриф жарияланды, екі өтінім келді.','The brief is posted and two offers came in.'),
  note:T('Кабинет отвечает на один вопрос: что нужно от меня сейчас. Клиент описал задачу, помощник собрал бриф с чек-листом, пришли два отклика.','Кабинет бір сұраққа жауап береді: қазір менен не керек. Клиент тапсырманы сипаттады, көмекші чек-лист бар бриф жинады, екі өтінім келді.','The workspace answers one question: what is needed from me now. The client described the task, the assistant built a brief with a checklist, and two offers came in.'),
  go:()=>{reach('offers');app().choose(CLIENT,{route:'dashboard'});focusOn('[data-dash]');}},
 {title:T('Выбор исполнителя','Орындаушыны таңдау','Choosing a performer'),
  say:T('Сравните цену, срок и историю. Выберите отклик и оплатите (DEMO).','Баға, мерзім және тарих. Жолды таңдап, төлеңіз (DEMO).','Compare price, deadline and history. Pick an offer and pay (DEMO).'),
  pilot:T('<b>Так — на платформе:</b> резерв оплаты с 7-го месяца плана, не подтверждён. <b>В ручном пилоте</b> клиент платит исполнителю после приёмки, сбор SkillBridge — отдельным счётом.','<b>Бұл — платформада:</b> төлем резерві жоспардың 7-айынан, расталмаған. <b>Қолмен жүргізілетін пилотта</b> клиент орындаушыға қабылдаудан кейін төлейді, SkillBridge алымы — бөлек шотпен.','<b>This is the platform:</b> payment reserve from month 7 of the plan, not confirmed. <b>In the manual pilot</b> the client pays the performer after acceptance; the SkillBridge fee is invoiced separately.'),
  note:T(`Клиент сравнивает отклики: цена, срок, принятые задачи, оценка. Строка ${who()} за ${fmt(chosenPrice())} ₸ уже отмечена — нажмите «Выбрать», затем «Подтвердить DEMO-оплату». Это симуляция: сайт денег не принимает. На пилоте клиент платит исполнителю после приёмки, наш сбор — отдельным счётом.`,`Клиент өтінімдерді салыстырады: баға, мерзім, қабылданған тапсырмалар, рейтинг. ${who()} жолы (${fmt(chosenPrice())} ₸) белгіленген — «Таңдау», содан кейін «DEMO төлемді растау» басыңыз. Бұл симуляция: сайт ақша қабылдамайды. Пилотта клиент орындаушыға қабылдаудан кейін төлейді, біздің алым — бөлек шотпен.`,`The client compares offers: price, deadline, accepted tasks, rating. The row for ${who()} at ${fmt(chosenPrice())} ₸ is already selected: press Choose, then Confirm DEMO payment. It is a simulation; the site takes no money. In the pilot the client pays the performer after acceptance and our fee is invoiced separately.`),
  go:()=>{const id=reach('offers');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='accepted_by_performer'){app().open('assign',{oid:id});preselect();}}},
 {title:T('Исполнитель: сколько придёт на карту','Орындаушы: картаға қанша түседі','Performer: what reaches the card'),
  say:T('Исполнитель заранее видит, что удержат и сколько придёт.','Орындаушы не ұсталатынын және қанша түсетінін алдын ала көреді.','The performer sees in advance what is withheld and what arrives.'),
  note:T(`Исполнитель видит выплату до начала работы: из ${fmt(q().clientTotal)} ₸ на карту ${fmt(q().performerNet)} ₸; удержания по договору ГПХ — ${fmt(q().socialPayment)} ₸, сбор SkillBridge — ${fmt(q().commission)} ₸. С исполнителя комиссии нет.`,`Орындаушы өзіне төленетін соманы жұмыс басталғанға дейін көреді: ${fmt(q().clientTotal)} ₸-ден картаға ${fmt(q().performerNet)} ₸; азаматтық-құқықтық шарт бойынша ұстап қалулар — ${fmt(q().socialPayment)} ₸, SkillBridge алымы — ${fmt(q().commission)} ₸. Орындаушыдан комиссия алынбайды.`,`The performer sees the payout before starting: ${fmt(q().performerNet)} ₸ to the card out of ${fmt(q().clientTotal)} ₸; civil-contract withholdings ${fmt(q().socialPayment)} ₸, SkillBridge fee ${fmt(q().commission)} ₸. No commission from the performer.`),
  go:()=>{const id=reach('paid');app().setOrderTab(innerWidth<=760?'money':'task',id);app().choose(api().order(id).performerId||PERFORMER,{route:'order-detail',oid:id});focusOn('[data-receipt]');}},
 {title:T('Приёмка открывает выплату','Қабылдау төлемақыны ашады','Acceptance opens the payout'),
  say:T('Отметьте все пункты — выплата откроется.','Барлық тармақты белгілеңіз — төлемақы ашылады.','Tick every item and the payout opens.'),
  pilot:T('<b>Выплата из резерва — это платформа</b> (с 7-го месяца плана, не подтверждено). <b>В ручном пилоте</b> клиент платит исполнителю после приёмки, сбор SkillBridge — отдельным счётом.','<b>Резервтен төлеу — платформада</b> (жоспардың 7-айынан, расталмаған). <b>Қолмен жүргізілетін пилотта</b> клиент орындаушыға қабылдаудан кейін төлейді, SkillBridge алымы — бөлек шотпен.','<b>Payout from the reserve is the platform</b> (from month 7 of the plan, not confirmed). <b>In the manual pilot</b> the client pays the performer after acceptance; the SkillBridge fee is invoiced separately.'),
  note:T('Приёмка — по чек-листу из брифа. Пока не отмечены все пункты, кнопка «Принять» закрыта. Невыполненный пункт — одна бесплатная доработка; если и после неё не выполнено, решает администратор. Мы гарантируем процесс, а не вкус.','Қабылдау — брифтегі чек-лист бойынша. Барлық тармақ белгіленбейінше «Қабылдау» батырмасы жабық. Орындалмаған тармақ — бір тегін түзету; одан кейін де орындалмаса, әкімші шешеді. Біз талғамға емес, процеске кепілдік береміз.','Acceptance follows the checklist from the brief. Until every item is ticked, Accept stays closed. An unmet item gets one free revision; if it is still unmet, the admin decides. We guarantee the process, not taste.'),
  go:()=>{const id=reach('delivered');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='client_review')focusOn('[data-accept-form]','section');}},
 {title:T('Чек закрытого заказа','Жабылған тапсырыстың чегі','Receipt of the closed order'),
  say:T('Куда ушли деньги клиента. Всё — DEMO.','Клиент ақшасы қайда кетті. Бәрі — DEMO.','Where the client\'s money went. All of it is DEMO.'),
  note:T(`Чек закрытого заказа: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} сбор + ${fmt(q().socialPayment)} удержания + ${fmt(q().performerNet)} на карту. Договор и акт готовит SkillBridge, подписывает клиент.`,`Жабылған тапсырыс чегі: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} алым + ${fmt(q().socialPayment)} ұстап қалулар + ${fmt(q().performerNet)} картаға. Шарт пен актіні SkillBridge дайындайды, клиент қол қояды.`,`Receipt of the closed order: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} fee + ${fmt(q().socialPayment)} withholdings + ${fmt(q().performerNet)} to the card. SkillBridge prepares the contract and the act; the client signs.`),
  go:()=>{const id=reach('closed');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});focusOn(innerWidth<=1023?'[data-receipt]':'.ck-ticket');}},
 {title:T('Чего мы пока не знаем','Әзірге нені білмейміз','What we do not know yet'),
  say:T('Четыре открытых вопроса и что измерит пилот.','Төрт ашық сұрақ және пилот нені өлшейді.','Four open questions and what the pilot measures.'),
  note:T('Честно о недоказанном: оплаченных заказов пока нет. Заказ S за 7 500 ₸ оставляет платформе 890 ₸, за 5 000 ₸ — только 512 ₸. Порог клиента — 20 129 ₸, базовые допущения дают 9 738 ₸. Пилот: 10 клиентов, 15 заказов, 2 месяца; платформу строим, только если порог выполнен и пересчёт даёт NPV не ниже нуля.','Дәлелденбегені туралы адал: төленген тапсырыс әзірге жоқ. 7 500 ₸ S тапсырысы платформаға 890 ₸, 5 000 ₸ — тек 512 ₸ қалдырады. Клиент шегі — 20 129 ₸, базалық болжамдар 9 738 ₸ береді. Пилот: 10 клиент, 15 тапсырыс, 2 ай; платформаны шек орындалып, қайта есеп NPV-ді нөлден төмен көрсетпесе ғана саламыз.','Honest about what is unproven: no paid orders yet. An S order at 7,500 ₸ leaves the platform 890 ₸, at 5,000 ₸ only 512 ₸. The client threshold is 20,129 ₸; the base assumptions give 9,738 ₸. Pilot: 10 clients, 15 orders, 2 months; we build the platform only if the gate is met and a re-run gives NPV of at least zero.'),
  go:()=>{app().leave();app().navigate('about');focusOn('[data-open-questions]');}}
];
function preselect(){requestAnimationFrame(()=>{const radio=document.querySelector(`.modal input[name="performerId"][value="${PERFORMER}"]`);if(radio&&!document.querySelector('.modal input[name="performerId"]:checked')){radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}));}});}
// In the tour the two demo consent boxes of the payment dialog are ticked for the presenter; everything stays DEMO.
new MutationObserver(()=>{if(current()!==2)return;for(const name of ['representative','checkout-consent']){const box=document.querySelector(`.modal form[data-form="pay"] input[name="${name}"]`);if(box&&!box.checked&&!box.dataset.showTicked){box.checked=true;box.dataset.showTicked='1';box.dispatchEvent(new Event('change',{bubbles:true}));}}}).observe(document.documentElement,{childList:true,subtree:true});

// The block a step talks about is scrolled to just under everything that stays on top of the page:
// the DEMO tape, the rail, the notes (when open) and the sticky top bar of the app.
function chromeBottom(){
 let bottom=0;
 for(const node of document.querySelectorAll('.ck-tape,#show-root .ck-rail,#show-root .ck-rail-notes:not([hidden]),.ck-top')){
  const style=getComputedStyle(node);if(style.display==='none')continue;
  if(style.position==='fixed')bottom=Math.max(bottom,node.getBoundingClientRect().bottom);
  else if(style.position==='sticky')bottom=Math.max(bottom,(parseFloat(style.top)||0)+node.offsetHeight);
 }
 return bottom;
}
// "context" widens the target to its section, so the section heading is in the frame too. Fonts and late parts of the
// page can still move the block for a moment, so the frame is corrected a few times unless the presenter has scrolled.
let framing=0,userScrolled=0;
for(const type of ['wheel','touchmove'])window.addEventListener(type,()=>{userScrolled=Date.now();},{passive:true});
window.addEventListener('keydown',event=>{if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key))userScrolled=Date.now();},true);
function focusOn(selector,context){
 const stage=current(),asked=++framing;
 const align=()=>{
  if(current()!==stage||asked!==framing||Date.now()-userScrolled<1500)return;
  let node=document.querySelector(selector);if(!node)return;
  if(context)node=node.closest(context)||node;
  const top=Math.max(0,Math.round(node.getBoundingClientRect().top+window.scrollY-chromeBottom()-16));
  if(Math.abs(top-window.scrollY)>2)window.scrollTo({top,behavior:'instant'});
 };
 requestAnimationFrame(()=>requestAnimationFrame(()=>{align();document.fonts?.ready.then(align);setTimeout(align,300);setTimeout(align,900);}));
}

const NOTES='sb-show-notes';
// Notes are off unless the presenter turns them on (N), so a mirrored projector shows only the product.
const notesOpen=()=>ssGet(NOTES)==='1';
const notes=()=>{ssSet(NOTES,notesOpen()?'0':'1');bar();};
const current=()=>{const raw=ssGet(KEY);return raw===null?-1:Number(raw);};
// The notes sit in a band under the rail and push the page down by their height, so they never cover what is being read.
let notesSize=null;
function layout(){
 const rail=document.querySelector('#show-root .ck-rail'),band=document.querySelector('#show-root .ck-rail-notes'),root=document.documentElement.style;
 if(!rail){root.removeProperty('--rail-h');root.removeProperty('--notes-h');return;}
 root.setProperty('--rail-h',Math.ceil(rail.getBoundingClientRect().height)+'px');
 root.setProperty('--notes-h',(band&&!band.hidden?Math.ceil(band.getBoundingClientRect().height):0)+'px');
}
function bar(){
 let root=document.getElementById('show-root');
 const index=current(),list=index>=0?steps():[];
 if(index<0){root?.remove();document.body.classList.remove('is-show');delete document.body.dataset.showStage;notesSize?.disconnect();layout();return;}
 if(!root){root=document.createElement('div');root.id='show-root';document.body.append(root);}
 document.body.classList.add('is-show');
 const step=list[index];
 // data-show-stage (not data-show-step: that attribute marks the rail's step buttons) lets the CSS outline the step's block.
 document.body.dataset.showStage=String(index+1);
 const N=esc(T('Текст для ведущего (N)','Жүргізушіге мәтін (N)','Presenter notes (N)'));
 const count=`<b>${index+1}</b>/${list.length}`;
 const html=`<section class="show-bar ck-rail" role="region" aria-label="${esc(T('Режим показа','Көрсету режимі','Presentation mode'))}"><div class="ck-rail-in"><span class="show-count ck-rail-n">${count}</span><div class="show-text ck-rail-text" aria-live="polite"><strong><span class="ck-rail-n-inline" aria-hidden="true">${index+1}/${list.length} · </span>${esc(step.title)}</strong><span>${esc(step.say)}</span></div><div class="show-dots ck-rail-dots">${list.map((item,i)=>`<button type="button" data-show-step="${i}" class="${i<index?'is-done':i===index?'is-now':''}" title="${esc(item.title)}" aria-label="${esc((i+1)+'. '+item.title)}"${i===index?' aria-current="step"':''}></button>`).join('')}</div><div class="show-keys ck-rail-keys"><button type="button" class="show-notes-toggle" data-show="notes" aria-pressed="${notesOpen()}" aria-expanded="${notesOpen()}" aria-controls="show-note" title="${N}" aria-label="${N}">N</button><button type="button" data-show="prev" ${index===0?'disabled':''} aria-label="${esc(T('Назад','Артқа','Back'))}">←</button><button type="button" class="is-next" data-show="next">${index===list.length-1?esc(T('Завершить','Аяқтау','Finish')):`<span class="ck-rail-wide">${esc(T('Далее','Әрі қарай','Next'))} </span>→`}</button><button type="button" class="ck-rail-wide" data-show="restart" title="${esc(T('Начать заново','Қайта бастау','Start over'))}" aria-label="${esc(T('Начать заново','Қайта бастау','Start over'))}">↺</button><button type="button" data-show="exit" title="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}" aria-label="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}">✕</button></div></div>${step.pilot?`<p class="ck-rail-pilot">${step.pilot}</p>`:''}</section><aside class="show-note ck-rail-notes" id="show-note" aria-label="${N}" ${notesOpen()?'':'hidden'}><div class="ck-rail-notes-in"><b class="ck-rail-notes-h">${esc(T('Что сказать','Не айту керек','What to say'))} · ${index+1}/${list.length}</b><p>${esc(step.note||step.say)}</p><div class="ck-rail-notes-act"><button type="button" class="ck-link" data-show="restart">${esc(T('Начать заново','Қайта бастау','Start over'))}</button><button type="button" class="ck-rail-notes-x" data-show="notes" aria-label="${esc(T('Скрыть текст','Мәтінді жасыру','Hide notes'))}">✕</button></div></div></aside>`;
 // The same rail is not rebuilt, so a tap that lands while the page settles still hits a live button.
 if(root.dataset.html!==html){root.innerHTML=html;root.dataset.html=html;}
 layout();
 if(!notesSize&&'ResizeObserver' in window)notesSize=new ResizeObserver(layout);
 if(notesSize){notesSize.disconnect();for(const node of root.querySelectorAll('.ck-rail,.ck-rail-notes'))notesSize.observe(node);}
}
function clearToasts(){const box=document.getElementById('toast-root');if(box)box.replaceChildren();}
function goTo(index,fresh){
 const list=steps();
 if(index>=list.length){exit();return;}
 if(fresh)seed();
 ssSet(KEY,String(Math.max(0,index)));
 // A toast belongs to the step that raised it.
 clearToasts();
 try{list[Math.max(0,index)].go();}catch(error){console.error(error);seed();list[Math.max(0,index)].go();}
 landed=where();
 bar();
}
// Where the step left the app; a history move that ends there (a dialog closing) needs no rebuild.
let landed=null;
const where=()=>{try{return [app().uid(),app().route(),app().orderId()].join('|');}catch(error){return '';}};
// Going back rebuilds the order up to the earlier step, so every step always shows the state it describes.
const start=()=>{moved=0;goTo(0,true);};
// The second click of a double click on Next must not skip a step; any other move resets the guard.
let moved=0;
const next=event=>{if(event?.detail>1)return;const now=Date.now();if(now-moved<450)return;moved=now;goTo(current()+1,false);};
const prev=()=>{moved=0;const target=Math.max(0,current()-1);goTo(target,true);};
const jump=index=>{moved=0;goTo(index,true);};
// The visitor's own data comes back in place: no reload, so ending the tour works without a network too.
function giveBack(backup){
 const language=(()=>{try{return lang();}catch(error){return null;}})();
 try{if(backup)localStorage.setItem(STORE,backup);else localStorage.removeItem(STORE);}catch(error){}
 try{window.SBStorage.load();if(language&&window.SBStorage.state().settings.language!==language)api().changeLanguage(language);}catch(error){console.error(error);}
}
function exit(){
 ssDel(KEY);ssDel(OID);moved=0;
 let backup=null;try{backup=localStorage.getItem(BACKUP);localStorage.removeItem(BACKUP);localStorage.removeItem(ALIVE);}catch(error){}
 app().leave();
 if(backup!==null)giveBack(backup);
 clearToasts();bar();app().navigate('landing');window.scrollTo(0,0);requestAnimationFrame(()=>window.scrollTo(0,0));setTimeout(()=>window.scrollTo(0,0),120);
 document.querySelector('.ck-top a,.ck-top button')?.focus({preventScroll:true});
}

// When the presenter finishes a step by hand (pays, accepts), the tour moves on by itself.
function follow(){
 const index=current(),o=order();if(index<0||!o||document.querySelector('.modal'))return;
 const paid=!['open_for_performers','accepted_by_performer','awaiting_payment','approval_pending'].includes(o.status);
 const accepted=!!o.acceptedAt||['approved','split_done','payout_pending','completed'].includes(o.status);
 if(index===2&&paid)goTo(3,false);
 else if(index===4&&accepted)goTo(5,false);
}
document.addEventListener('click',()=>{if(current()>=0)setTimeout(follow,60);});
document.addEventListener('submit',()=>{if(current()>=0)setTimeout(follow,60);});
document.addEventListener('click',event=>{
 // Only the rail's own step buttons jump; nothing else on the page carries data-show-step.
 const dot=event.target.closest?.('#show-root button[data-show-step]');
 if(dot){event.preventDefault();jump(Number(dot.dataset.showStep));return;}
 const control=event.target.closest?.('button[data-show],a[data-show]');
 if(!control)return;
 event.preventDefault();
 const action=control.dataset.show;
 if(action==='next')next(event);else ({start,prev,restart:start,exit,notes})[action]?.();
});
document.addEventListener('keydown',event=>{
 if(current()<0||event.altKey||event.ctrlKey||event.metaKey)return;
 if(event.target.closest?.('input:not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable]'))return;
 if(event.key==='ArrowRight'||event.key==='PageDown'){event.preventDefault();if(!event.repeat)next();}
 if(event.key==='ArrowLeft'||event.key==='PageUp'){event.preventDefault();if(!event.repeat)prev();}
 if(event.key==='n'||event.key==='N'||event.key==='т'||event.key==='Т'){event.preventDefault();notes();}
});
// A change of language rebuilds the step, so the prepared order is shown in the new language too.
const refresh=()=>{if(current()>=0)goTo(current(),true);else bar();};
window.addEventListener('popstate',()=>{if(current()<0)return;setTimeout(()=>{if(current()<0)return;if(where()!==landed){try{steps()[current()].go();landed=where();}catch(error){console.error(error);}}bar();},60);});

/* A tour keeps the visitor's data aside (sb-show-backup) and runs on the demo store. Another tab of the site must not hand
   the visitor's data back in the middle of it. The tour tab says it is alive in three ways:
   - a heartbeat in localStorage every 2 s while visible, with a "hidden" mark as soon as the tab goes to the background
     (browsers slow down timers there, so a hidden tour counts as alive for up to 12 hours);
   - an answer on a BroadcastChannel when another tab asks;
   - the mark is removed when the tab is closed (pagehide), so the next tab gives the data back at once. */
const channel=(()=>{try{return 'BroadcastChannel' in window?new BroadcastChannel('sb-show'):null;}catch(error){return null;}})();
channel?.addEventListener('message',event=>{if(event.data==='ping'&&current()>=0)channel.postMessage('alive');});
function beat(){try{localStorage.setItem(ALIVE,JSON.stringify({at:Date.now(),hidden:document.visibilityState==='hidden'}));}catch(error){}}
setInterval(()=>{if(current()>=0)beat();},2000);
document.addEventListener('visibilitychange',()=>{if(current()>=0)beat();});
document.addEventListener('freeze',()=>{if(current()>=0)beat();});
window.addEventListener('pagehide',()=>{if(current()>=0){try{localStorage.removeItem(ALIVE);}catch(error){}}});
window.addEventListener('pageshow',event=>{if(event.persisted&&current()>=0)beat();});
const VISIBLE_WINDOW=30e3,HIDDEN_WINDOW=12*3600e3;
function heard(){
 if(!channel)return Promise.resolve(false);
 return new Promise(resolve=>{const done=answer=>{clearTimeout(timer);channel.removeEventListener('message',onMessage);resolve(answer);};const onMessage=event=>{if(event.data==='alive')done(true);};const timer=setTimeout(()=>done(false),700);channel.addEventListener('message',onMessage);channel.postMessage('ping');});
}
async function tourElsewhere(){
 let mark=null;try{const raw=localStorage.getItem(ALIVE);mark=raw===null?null:/^\d+$/.test(raw)?{at:Number(raw),hidden:false}:JSON.parse(raw);}catch(error){mark=null;}
 if(mark&&Number.isFinite(mark.at)){
  const age=Date.now()-mark.at;
  if(age<(mark.hidden?HIDDEN_WINDOW:VISIBLE_WINDOW))return true;
 }
 return heard();
}
async function giveBackIfOrphaned(){
 let kept=null;try{kept=localStorage.getItem(BACKUP);}catch(error){}
 if(kept===null)return;
 if(await tourElsewhere())return;
 // Read again: the tour may have ended in its tab while this one was asking.
 try{kept=localStorage.getItem(BACKUP);if(kept===null)return;localStorage.removeItem(BACKUP);localStorage.removeItem(ALIVE);}catch(error){return;}
 if(current()>=0)return;
 giveBack(kept);
 try{app().render(true);}catch(error){console.error(error);}
}

window.SBShow={start,next,prev,exit,active:()=>current()>=0,refresh};
// show.js arrives after the app has started: js/loader.js loads it only when a tour is wanted.
function boot(){
 try{if(ssGet('sb-show-ended')){ssDel('sb-show-ended');window.scrollTo(0,0);}}catch(error){}
 const params=new URLSearchParams(location.search);
 if(params.get('show')==='1'){params.delete('show');history.replaceState(history.state,'',location.pathname+(params.size?'?'+params:'')+location.hash);start();}
 else if(current()>=0){beat();try{steps()[current()].go();landed=where();}catch(error){console.error(error);}bar();}
 else{bar();giveBackIfOrphaned();}
}
// It runs after the app has started (the loader waits for that), so it can boot at once.
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0));else boot();
})();
