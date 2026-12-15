// Presentation mode: one prepared order shown in seven steps. Every step sets the role, the page and the
// state of the order by itself, so the presenter never switches accounts by hand. All data is DEMO.
(function(){
// Storage can be blocked by the browser; the tour then simply does not remember its step.
const memory={};const ssGet=k=>{try{return sessionStorage.getItem(k);}catch(error){return k in memory?memory[k]:null;}},ssSet=(k,v)=>{memory[k]=String(v);try{sessionStorage.setItem(k,v);}catch(error){}},ssDel=k=>{delete memory[k];try{sessionStorage.removeItem(k);}catch(error){}};
const KEY='sb-show-step',OID='sb-show-order',BACKUP='sb-show-backup',STORE='skillbridge_demo_v1';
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
 try{if(localStorage.getItem(BACKUP)===null)localStorage.setItem(BACKUP,localStorage.getItem(STORE)||'');localStorage.setItem(ALIVE,String(Date.now()));}catch(error){}
 app().reset();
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
const fmt=n=>new Intl.NumberFormat(lang()==='en'?'en-US':'ru-RU').format(Math.round(n)).replace(/\u00a0/g,' ');
const who=()=>{const o=order();const id=o?.performerId||PERFORMER;return (window.SBI18n?.displayName?.(api().user(id))||'').split(' ')[0];};
const steps=()=>[
 {title:T('Одна цена и сумма на карту','Бір баға және картаға түсетін сома','One price and the amount on the card'),
  say:T('Клиент видит полную цену, исполнитель — сумму на карту.','Клиент толық бағаны, орындаушы картаға түсетін соманы көреді.','The client sees the full price; the performer sees the amount on the card.'),
  note:T('Малому бизнесу некогда искать исполнителя на мелкую цифровую задачу, а студенту нужен заработок и опыт. Клиент платит одну цену, сбор SkillBridge 19,05 % уже внутри. Из 15 000 ₸ исполнителю на карту 9 125 ₸; удержания по договору 3 018 ₸ видны заранее.','Шағын бизнеске ұсақ цифрлық тапсырмаға орындаушы іздеуге уақыт жоқ, ал студентке табыс пен тәжірибе керек. Клиент бір баға төлейді, SkillBridge алымы 19,05 % ішінде. 15 000 ₸-ден орындаушының картасына 9 125 ₸; шарт бойынша ұстап қалулар 3 018 ₸ алдын ала көрінеді.','Small businesses have no time to find someone for a small digital task, and students need income and experience. The client pays one price with the 19.05% SkillBridge fee inside. Out of 15,000 ₸ the performer gets 9,125 ₸ on the card; the 3,018 ₸ of contract withholdings are shown in advance.'),
  go:()=>{app().leave();app().navigate('landing');focusOn('#calc');}},
 {title:T('Клиент: что требует решения','Клиент: не шешім күтеді','Client: what needs a decision'),
  say:T('Бриф опубликован, пришли два отклика.','Бриф жарияланды, екі өтінім келді.','The brief is posted and two offers came in.'),
  note:T('Кабинет отвечает на один вопрос: что нужно от меня сейчас. Клиент описал задачу, помощник собрал бриф с чек-листом, пришли два отклика.','Кабинет бір сұраққа жауап береді: қазір менен не керек. Клиент тапсырманы сипаттады, көмекші чек-лист бар бриф жинады, екі өтінім келді.','The workspace answers one question: what is needed from me now. The client described the task, the assistant built a brief with a checklist, and two offers came in.'),
  go:()=>{reach('offers');app().choose(CLIENT,{route:'dashboard'});focusOn('[data-dash]');}},
 {title:T('Выбор исполнителя','Орындаушыны таңдау','Choosing a performer'),
  say:T('Сравните цену, срок и историю. Выберите отклик и оплатите (DEMO).','Баға, мерзім және тарих. Жолды таңдап, төлеңіз (DEMO).','Compare price, deadline and history. Pick an offer and pay (DEMO).'),
  note:T(`Клиент сравнивает отклики: цена, срок, принятые задачи, оценка. Строка ${who()} за ${fmt(chosenPrice())} ₸ уже отмечена — нажмите «Выбрать», затем «Подтвердить DEMO-оплату». Это симуляция: сайт денег не принимает. На пилоте клиент платит исполнителю после приёмки, наш сбор — отдельным счётом.`,`Клиент өтінімдерді салыстырады: баға, мерзім, қабылданған тапсырмалар, баға. ${who()} жолы (${fmt(chosenPrice())} ₸) белгіленген — «Таңдау», содан кейін «DEMO төлемді растау» басыңыз. Бұл симуляция: сайт ақша қабылдамайды. Пилотта клиент орындаушыға қабылдаудан кейін төлейді, біздің алым — бөлек шотпен.`,`The client compares offers: price, deadline, accepted tasks, rating. The row for ${who()} at ${fmt(chosenPrice())} ₸ is already selected: press Choose, then Confirm DEMO payment. It is a simulation; the site takes no money. In the pilot the client pays the performer after acceptance and our fee is invoiced separately.`),
  go:()=>{const id=reach('offers');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='accepted_by_performer'){app().open('assign',{oid:id});preselect();}}},
 {title:T('Исполнитель: сколько придёт на карту','Орындаушы: картаға қанша түседі','Performer: what reaches the card'),
  say:T('Исполнитель заранее видит, что удержат и сколько придёт.','Орындаушы не ұсталатынын және қанша түсетінін алдын ала көреді.','The performer sees in advance what is withheld and what arrives.'),
  note:T(`Исполнитель видит выплату до начала работы: из ${fmt(q().clientTotal)} ₸ на карту ${fmt(q().performerNet)} ₸; удержания по договору ГПХ — ${fmt(q().socialPayment)} ₸, сбор SkillBridge — ${fmt(q().commission)} ₸. С исполнителя комиссии нет.`,`Орындаушы өзіне төленетін соманы жұмыс басталғанға дейін көреді: ${fmt(q().clientTotal)} ₸-ден картаға ${fmt(q().performerNet)} ₸; азаматтық-құқықтық шарт бойынша ұстап қалулар — ${fmt(q().socialPayment)} ₸, SkillBridge алымы — ${fmt(q().commission)} ₸. Орындаушыдан комиссия алынбайды.`,`The performer sees the payout before starting: ${fmt(q().performerNet)} ₸ to the card out of ${fmt(q().clientTotal)} ₸; civil-contract withholdings ${fmt(q().socialPayment)} ₸, SkillBridge fee ${fmt(q().commission)} ₸. No commission from the performer.`),
  go:()=>{const id=reach('paid');app().setOrderTab(innerWidth<=760?'money':'task',id);app().choose(api().order(id).performerId||PERFORMER,{route:'order-detail',oid:id});focusOn('[data-receipt]');}},
 {title:T('Приёмка открывает выплату','Қабылдау төлемақыны ашады','Acceptance opens the payout'),
  say:T('Отметьте все пункты — выплата откроется.','Барлық тармақты белгілеңіз — төлемақы ашылады.','Tick every item and the payout opens.'),
  note:T('Приёмка — по чек-листу из брифа. Пока не отмечены все пункты, кнопка «Принять» закрыта. Невыполненный пункт — одна бесплатная доработка; если и после неё не выполнено, решает администратор. Мы гарантируем процесс, а не вкус.','Қабылдау — брифтегі чек-лист бойынша. Барлық тармақ белгіленбейінше «Қабылдау» батырмасы жабық. Орындалмаған тармақ — бір тегін түзету; одан кейін де орындалмаса, әкімші шешеді. Біз талғамға емес, процеске кепілдік береміз.','Acceptance follows the checklist from the brief. Until every item is ticked, Accept stays closed. An unmet item gets one free revision; if it is still unmet, the admin decides. We guarantee the process, not taste.'),
  go:()=>{const id=reach('delivered');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='client_review')focusOn('[data-accept-form]');}},
 {title:T('Чек закрытого заказа','Жабылған тапсырыстың чегі','Receipt of the closed order'),
  say:T('Куда ушли деньги клиента. Всё — DEMO.','Клиент ақшасы қайда кетті. Бәрі — DEMO.','Where the client\'s money went. All of it is DEMO.'),
  note:T(`Чек закрытого заказа: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} сбор + ${fmt(q().socialPayment)} удержания + ${fmt(q().performerNet)} на карту. Договор и акт готовит SkillBridge, подписывает клиент.`,`Жабылған тапсырыс чегі: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} алым + ${fmt(q().socialPayment)} ұстап қалулар + ${fmt(q().performerNet)} картаға. Шарт пен актіні SkillBridge дайындайды, клиент қол қояды.`,`Receipt of the closed order: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} fee + ${fmt(q().socialPayment)} withholdings + ${fmt(q().performerNet)} to the card. SkillBridge prepares the contract and the act; the client signs.`),
  go:()=>{const id=reach('closed');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});focusOn(innerWidth<=1023?'[data-receipt]':'.ck-ticket');}},
 {title:T('Чего мы пока не знаем','Әзірге нені білмейміз','What we do not know yet'),
  say:T('Четыре открытых вопроса и что измерит пилот.','Төрт ашық сұрақ және пилот нені өлшейді.','Four open questions and what the pilot measures.'),
  note:T('Честно о недоказанном: оплаченных заказов пока нет. Заказ S за 7 500 ₸ оставляет платформе 890 ₸, за 5 000 ₸ — только 512 ₸. Порог клиента — 20 129 ₸, базовые допущения дают 9 738 ₸. Пилот: 10 клиентов, 15 заказов, 2 месяца; платформу строим, только если порог выполнен и пересчёт даёт NPV не ниже нуля.','Дәлелденбегені туралы адал: төленген тапсырыс әзірге жоқ. 7 500 ₸ S тапсырысы платформаға 890 ₸, 5 000 ₸ — тек 512 ₸ қалдырады. Клиент шегі — 20 129 ₸, базалық болжамдар 9 738 ₸ береді. Пилот: 10 клиент, 15 тапсырыс, 2 ай; платформаны шек орындалып, қайта есеп NPV-ді нөлден төмен көрсетпесе ғана саламыз.','Honest about what is unproven: no paid orders yet. An S order at 7,500 ₸ leaves the platform 890 ₸, at 5,000 ₸ only 512 ₸. The client threshold is 20,129 ₸; the base assumptions give 9,738 ₸. Pilot: 10 clients, 15 orders, 2 months; we build the platform only if the gate is met and a re-run gives NPV of at least zero.'),
  go:()=>{app().leave();app().navigate('about');focusOn('[data-open-questions]');}}
];
function preselect(){requestAnimationFrame(()=>{const radio=document.querySelector(`.modal input[name="performerId"][value="${PERFORMER}"]`);if(radio&&!document.querySelector('.modal input[name="performerId"]:checked')){radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}));}});}
// In the tour the two demo consent boxes of the payment dialog are ticked for the presenter; everything stays DEMO.
new MutationObserver(()=>{if(current()!==2)return;for(const name of ['representative','checkout-consent']){const box=document.querySelector(`.modal form[data-form="pay"] input[name="${name}"]`);if(box&&!box.checked&&!box.dataset.showTicked){box.checked=true;box.dataset.showTicked='1';box.dispatchEvent(new Event('change',{bubbles:true}));}}}).observe(document.documentElement,{childList:true,subtree:true});
function focusOn(selector){requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector(selector)?.scrollIntoView({block:'start'})));}

const NOTES='sb-show-notes';
const notesOpen=()=>{try{return ssGet(NOTES)==='1';}catch(error){return false;}};
const notes=()=>{try{ssSet(NOTES,notesOpen()?'0':'1');}catch(error){}bar();};
const current=()=>{const raw=ssGet(KEY);return raw===null?-1:Number(raw);};
function bar(){
 let root=document.getElementById('show-root');
 const index=current(),list=index>=0?steps():[];
 if(index<0){root?.remove();document.body.classList.remove('is-show');delete document.body.dataset.showStep;return;}
 if(!root){root=document.createElement('div');root.id='show-root';document.body.append(root);}
 document.body.classList.add('is-show');
 const step=list[index];
 document.body.dataset.showStep=String(index+1);
 const N=esc(T('Текст для ведущего (N)','Жүргізушіге мәтін (N)','Presenter notes (N)'));
 root.innerHTML=`<section class="show-bar ck-rail" role="region" aria-label="${esc(T('Режим показа','Көрсету режимі','Presentation mode'))}"><div class="ck-rail-in"><span class="show-count ck-rail-n"><b>${index+1}</b>/${list.length}</span><div class="show-text ck-rail-text" aria-live="polite"><strong>${esc(step.title)}</strong><span>${esc(step.say)}</span></div><div class="show-dots ck-rail-dots">${list.map((item,i)=>`<button type="button" data-show-step="${i}" class="${i<index?'is-done':i===index?'is-now':''}" title="${esc(item.title)}" aria-label="${esc((i+1)+'. '+item.title)}"${i===index?' aria-current="step"':''}></button>`).join('')}</div><div class="show-keys ck-rail-keys"><button type="button" class="show-notes-toggle" data-show="notes" aria-pressed="${notesOpen()}" aria-controls="show-note" title="${N}" aria-label="${N}">N</button><button type="button" data-show="prev" ${index===0?'disabled':''} aria-label="${esc(T('Назад','Артқа','Back'))}">←</button><button type="button" class="is-next" data-show="next">${index===list.length-1?esc(T('Завершить','Аяқтау','Finish')):`<span class="ck-rail-wide">${esc(T('Далее','Әрі қарай','Next'))} </span>→`}</button><button type="button" class="ck-rail-wide" data-show="restart" title="${esc(T('Начать заново','Қайта бастау','Start over'))}" aria-label="${esc(T('Начать заново','Қайта бастау','Start over'))}">↺</button><button type="button" data-show="exit" title="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}" aria-label="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}">✕</button></div></div></section>${notesOpen()?`<aside class="show-note ck-rail-notes" id="show-note" aria-label="${N}"><header><b>${esc(T('Что сказать','Не айту керек','What to say'))} · ${index+1}/${list.length}</b><button type="button" data-show="notes" aria-label="${esc(T('Скрыть текст','Мәтінді жасыру','Hide notes'))}">✕</button></header><p>${esc(step.note||step.say)}</p><button type="button" class="ck-link" data-show="restart">${esc(T('Начать показ заново','Көрсетуді қайта бастау','Start the tour over'))}</button></aside>`:''}`;
}
function goTo(index,fresh){
 const list=steps();
 if(index>=list.length){exit();return;}
 if(fresh)seed();
 ssSet(KEY,String(Math.max(0,index)));
 try{list[Math.max(0,index)].go();}catch(error){console.error(error);seed();list[Math.max(0,index)].go();}
 bar();
}
// Going back rebuilds the order up to the earlier step, so every step always shows the state it describes.
const start=()=>goTo(0,true);
// A double click on Next must not skip a step.
let moved=0;
const next=()=>{const now=Date.now();if(now-moved<450)return;moved=now;goTo(current()+1,false);};
const prev=()=>{const target=Math.max(0,current()-1);goTo(target,true);};
function exit(){
 ssDel(KEY);ssDel(OID);
 let backup=null;try{backup=localStorage.getItem(BACKUP);localStorage.removeItem(BACKUP);localStorage.removeItem(ALIVE);}catch(error){}
 app().leave();
 if(backup!==null){try{if(backup)localStorage.setItem(STORE,backup);else localStorage.removeItem(STORE);}catch(error){}try{history.scrollRestoration='manual';ssSet('sb-show-ended','1');}catch(error){}history.replaceState(null,'',location.pathname+location.search);location.reload();return;}
 bar();app().navigate('landing');window.scrollTo(0,0);
}

// When the presenter finishes a step by hand (pays, accepts), the tour moves on by itself.
function follow(){
 const index=current(),o=order();if(index<0||!o||document.querySelector('.modal'))return;
 const paid=!['open_for_performers','accepted_by_performer','awaiting_payment','approval_pending'].includes(o.status);
 const accepted=!!o.acceptedAt||['approved','split_done','payout_pending','completed'].includes(o.status);
 if(index===2&&paid)goTo(3,false);
 else if(index===4&&accepted)goTo(5,false);
}
document.addEventListener('click',()=>setTimeout(follow,60));
document.addEventListener('submit',()=>setTimeout(follow,60));
document.addEventListener('click',event=>{
 const jump=event.target.closest?.('button[data-show-step],a[data-show-step]');
 if(jump){event.preventDefault();goTo(Number(jump.dataset.showStep),true);return;}
 const control=event.target.closest?.('[data-show]');
 if(!control)return;
 event.preventDefault();
 ({start,next,prev,restart:start,exit,notes})[control.dataset.show]?.();
});
document.addEventListener('keydown',event=>{
 if(current()<0||event.altKey||event.ctrlKey||event.metaKey)return;
 if(event.target.closest?.('input:not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable]'))return;
 if(event.key==='ArrowRight'||event.key==='PageDown'){event.preventDefault();next();}
 if(event.key==='ArrowLeft'||event.key==='PageUp'){event.preventDefault();prev();}
 if(event.key==='n'||event.key==='N'||event.key==='т'||event.key==='Т'){event.preventDefault();notes();}
});
// A change of language rebuilds the step, so the prepared order is shown in the new language too.
const refresh=()=>{if(current()>=0)goTo(current(),true);else bar();};
window.addEventListener('popstate',()=>{if(current()<0)return;setTimeout(()=>{try{steps()[current()].go();}catch(error){console.error(error);}bar();},60);});
// A tour in this tab says it is alive, so another tab of the site does not hand the visitor's data back in the middle of it.
const ALIVE='sb-show-alive';
setInterval(()=>{if(current()>=0){try{localStorage.setItem(ALIVE,String(Date.now()));}catch(error){}}},2000);
window.addEventListener('pagehide',()=>{if(current()>=0){try{localStorage.removeItem(ALIVE);}catch(error){}}});
window.SBShow={start,next,prev,exit,active:()=>current()>=0,refresh};
window.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
 try{if(ssGet('sb-show-ended')){ssDel('sb-show-ended');window.scrollTo(0,0);}}catch(error){}
 if(new URLSearchParams(location.search).get('show')==='1'){const params=new URLSearchParams(location.search);params.delete('show');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);start();}
 else if(current()>=0){try{steps()[current()].go();}catch(error){console.error(error);}bar();}
 else{try{const kept=localStorage.getItem(BACKUP);const alive=Number(localStorage.getItem(ALIVE)||0);if(kept!==null&&Date.now()-alive>8000){localStorage.removeItem(BACKUP);if(kept)localStorage.setItem(STORE,kept);else localStorage.removeItem(STORE);location.reload();return;}}catch(error){}bar();}
},0));
})();
