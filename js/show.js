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
 api().pay(client,o.id,'card',true);api().assign(ADMIN,o.id,performer);
 api().submit(performer,o.id,{text:T('Прайс-лист приведён к одному формату, формулы проверены.','Прайс-парақ бір форматқа келтірілді, формулалар тексерілді.','The price list is in one format and the formulas are checked.'),link:'https://example.com/skillbridge-demo/price'});
 api().qaDecision(ADMIN,o.id,true,'');
 api().acceptDemoDelivery(client,o.id,api().criteriaFor(api().order(o.id)).ru.map(()=>true));settle(o.id);
 try{api().review(client,o.id,rating,T('Сделано по чек-листу и в срок.','Чек-лист бойынша және мерзімінде орындалды.','Done by the checklist and on time.'),true);}catch(error){console.error(error);}
}
const order=()=>{try{return api().order(ssGet(OID));}catch(error){return null;}};

// The order moves forward only: each stage is applied once, in the same way a user would do it.
const stages=['created','paid','assigned','delivered','accepted','closed'];
function seed(){
 // The visitor's own demo data is kept aside and comes back when the tour ends.
 try{if(localStorage.getItem(BACKUP)===null)localStorage.setItem(BACKUP,localStorage.getItem(STORE)||'');}catch(error){}
 beat();
 // A reset keeps a "previous snapshot" for the visitor's undo; the tour must not replace it with tour data.
 let snapshot=null;try{snapshot=localStorage.getItem(SNAP);}catch(error){}
 app().reset();
 try{if(snapshot===null)localStorage.removeItem(SNAP);else localStorage.setItem(SNAP,snapshot);}catch(error){}
 // Earlier accepted tasks, so the admin's list of students has a history to compare.
 past(HISTORY[0],PERFORMER,PRICE,5);past(HISTORY[1],PERFORMER,PRICE,5);past(HISTORY[0],OTHER,PRICE,4);
 const o=api().createOrder(CLIENT,{pilotSession:app().pilotSession(),serviceId:'excel',level:'S',
  title:T('Сводная таблица остатков по трём складам','Үш қойма бойынша қалдықтардың жиынтық кестесі','Stock summary table for three warehouses'),
  brief:T('Есть три выгрузки остатков из учётной системы. Нужна одна таблица: товар, остаток по каждому складу и общий итог.','Есеп жүйесінен үш қойманың қалдықтары жүктелген. Бір кесте керек: тауар, әр қоймадағы қалдық және жалпы қорытынды.','There are three stock exports from the accounting system. We need one table: product, stock in each warehouse and the overall total.'),
  materialsReady:true,materialsRights:true,caseRules:true,structuredBrief:{sheets:'1'},
  briefDetails:{acceptance:T('Итог по каждому складу\nФайл XLSX, один лист','Әр қойма бойынша қорытынды\nXLSX файлы, бір парақ','A total for every warehouse\nXLSX file, one sheet')}});
 // The prepared history is old news: nobody starts the tour with a pile of unread notifications.
 [PERFORMER,OTHER,ADMIN].forEach(uid=>{try{api().markAllRead(uid);}catch(error){}});
 ssSet(OID,o.id);
 return o.id;
}
function reach(stage){
 let o=order();if(!o){seed();o=order();}
 const want=stages.indexOf(stage),id=o.id,status=()=>api().order(id).status;
 const done={
  paid:()=>!['awaiting_payment','approval_pending'].includes(status()),
  assigned:()=>!!api().order(id).performerId,
  delivered:()=>!!api().order(id).delivery&&status()!=='qa_review',
  accepted:()=>!!api().order(id).acceptedAt||['approved','split_done','payout_pending','completed'].includes(status()),
  closed:()=>status()==='completed'
 };
 const step={
  paid:()=>api().pay(CLIENT,id,'card',true),
  assigned:()=>api().assign(ADMIN,id,PERFORMER),
  delivered:()=>{if(!api().order(id).delivery)api().submit(api().order(id).performerId||PERFORMER,id,{text:T('Таблица готова: три склада сведены на одном листе, итоги проверены по исходным выгрузкам.','Кесте дайын: үш қойма бір парақта біріктірілді, қорытындылар бастапқы жүктемелермен тексерілді.','The table is ready: three warehouses on one sheet, totals checked against the source exports.'),link:'https://example.com/skillbridge-demo/stock'});if(status()==='qa_review')api().qaDecision(ADMIN,id,true,'');},
  accepted:()=>api().acceptDemoDelivery(CLIENT,id,api().criteriaFor(api().order(id)).ru.map(()=>true)),
  closed:()=>settle(id)
 };
 for(let i=1;i<=want;i++){const name=stages[i];if(!done[name]())step[name]();}
 return id;
}

// Notes follow the package price of the order, so the spoken numbers match the screen.
const chosenPrice=()=>{const o=order();if(o?.price)return o.price;return PRICE;};
const q=()=>window.SBModel.calculate(chosenPrice());
const fmt=n=>new Intl.NumberFormat(lang()==='en'?'en-US':'ru-RU').format(Math.round(n)).replace(/[ \u202f]/g,'\u00a0');
// Spoken numbers stay whole on any width: digit groups, «₸» and «%» are glued to their number with non-breaking spaces.
const whole=text=>String(text).replace(/(\d) (?=\d{3}(?!\d))/g,'$1\u00a0').replace(/(\d) (?=[₸%])/g,'$1\u00a0');
const who=()=>{const o=order();const id=o?.performerId||PERFORMER;return (window.SBI18n?.displayName?.(api().user(id))||'').split(' ')[0];};
const steps=()=>[
 {title:T('Одна цена пакета: 80 / 20','Бір пакет бағасы: 80 / 20','One package price: 80 / 20'),
  say:T('Клиент видит цену пакета, студент — свои 80%.','Клиент пакет бағасын, студент — өзінің 80% үлесін көреді.','The client sees the package price; the student sees their 80%.'),
  note:T(`Малому бизнесу некогда искать исполнителя на мелкую цифровую задачу, а студенту нужен заработок и опыт. Цена пакета фиксированная: S 7 500 ₸, M 12 500 ₸, L 35 000 ₸. Из 12 500 ₸ студент получает 10 000 ₸ (80%), SkillBridge — 2 500 ₸ (20%); сверху клиент ничего не платит.`,`Шағын бизнеске ұсақ цифрлық тапсырмаға орындаушы іздеуге уақыт жоқ, ал студентке табыс пен тәжірибе керек. Пакет бағасы тұрақты: S 7 500 ₸, M 12 500 ₸, L 35 000 ₸. 12 500 ₸-ден студент 10 000 ₸ (80%), SkillBridge 2 500 ₸ (20%) алады; клиент үстіне ештеңе төлемейді.`,`A small business has no time to find someone for a small digital task, and a student needs income and experience. The package price is fixed: S 7,500 ₸, M 12,500 ₸, L 35,000 ₸. Out of 12,500 ₸ the student receives 10,000 ₸ (80%) and SkillBridge 2,500 ₸ (20%); the client pays nothing on top.`),
  go:()=>{app().leave();app().navigate('landing');focusOn('#calc');}},
 {title:T('Клиент: бриф и оплата','Клиент: бриф және төлем','Client: brief and payment'),
  say:T('Бриф собран, цена пакета известна. Оплатите (DEMO).','Бриф жиналды, пакет бағасы белгілі. Төлеңіз (DEMO).','The brief is ready and the package price is known. Pay (DEMO).'),
  pilot:T('<b>Так — на платформе:</b> оплата картой через Freedom Pay удерживается до приёмки и делится 80 / 20; провайдер это пока не подтвердил.','<b>Бұл — платформада:</b> Freedom Pay арқылы картамен төлем қабылдағанға дейін ұсталып, 80 / 20 бөлінеді; провайдер мұны әзірге растаған жоқ.','<b>This is the platform:</b> the card payment through Freedom Pay is held until acceptance and split 80 / 20; the provider has not confirmed this yet.'),
  note:T(`Клиент описал задачу, помощник собрал бриф с чек-листом и показал пакет S — ${fmt(chosenPrice())} ₸. Исполнителя искать не нужно: клиент оплачивает пакет, деньги удерживаются до приёмки. Нажмите «Подтвердить DEMO-оплату» — это симуляция, сайт денег не принимает.`,`Клиент тапсырманы сипаттады, көмекші чек-лисі бар бриф жинап, S пакетін көрсетті — ${fmt(chosenPrice())} ₸. Орындаушы іздеудің қажеті жоқ: клиент пакетті төлейді, ақша қабылдағанға дейін ұсталады. «DEMO төлемді растау» батырмасын басыңыз — бұл симуляция, сайт ақша қабылдамайды.`,`The client described the task; the assistant built a brief with a checklist and showed package S at ${fmt(chosenPrice())} ₸. There is no performer to search for: the client pays for the package and the money is held until acceptance. Press "Confirm DEMO payment": it is simulated and the site takes no money.`),
  go:()=>{const id=reach('created');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='awaiting_payment')app().open('pay',{oid:id});}},
 {title:T('Платформа назначает студента','Платформа студентті тағайындайды','The platform assigns a student'),
  say:T('Администратор выбирает студента со сданным тестом категории.','Әкімші санат тестін тапсырған студентті таңдайды.','The admin picks a student who passed the category test.'),
  note:T(`Студента подбирает платформа по навыку: в списке — только сдавшие тест категории, с принятыми задачами, сроками и оценкой. ${who()} уже отмечен — нажмите «Назначить». С этого момента идёт срок пакета.`,`Студентті платформа дағды бойынша іріктейді: тізімде — тек санат тестін тапсырғандар, қабылданған тапсырмалары, мерзімдері мен бағасымен. ${who()} белгіленген — «Тағайындау» батырмасын басыңыз. Осы сәттен пакет мерзімі басталады.`,`The platform matches a student by skill: the list holds only students who passed the category test, with their accepted tasks, deadlines and rating. ${who()} is already selected: press "Assign". The package deadline runs from now.`),
  go:()=>{const id=reach('paid');app().setOrderTab('task',id);app().choose(ADMIN,{route:'order-detail',oid:id});if(!api().order(id).performerId){app().open('assign',{oid:id,pick:PERFORMER});}}},
 {title:T('Студент: сколько он получит','Студент: қанша алады','Student: what they receive'),
  say:T('Студент заранее видит свою выплату — 80% цены пакета.','Студент өз төлемін алдын ала көреді — пакет бағасының 80%.','The student sees the payout in advance: 80% of the package price.'),
  note:T(`Студент видит выплату до начала работы: из ${fmt(q().clientTotal)} ₸ он получит ${fmt(q().performerNet)} ₸ (80%), комиссия SkillBridge — ${fmt(q().commission)} ₸ (20%). Он работает как самозанятый: 4% соцплатежей удерживает платформа.`,`Студент өз төлемін жұмыс басталғанға дейін көреді: ${fmt(q().clientTotal)} ₸-ден ${fmt(q().performerNet)} ₸ алады (80%), SkillBridge комиссиясы — ${fmt(q().commission)} ₸ (20%). Ол өзін-өзі жұмыспен қамтыған ретінде жұмыс істейді: 4% әлеуметтік төлемді платформа ұстайды.`,`The student sees the payout before starting: out of ${fmt(q().clientTotal)} ₸ they receive ${fmt(q().performerNet)} ₸ (80%); the SkillBridge commission is ${fmt(q().commission)} ₸ (20%). They work as self-employed: the platform withholds the 4% social payments.`),
  go:()=>{const id=reach('assigned');app().setOrderTab(innerWidth<=760?'money':'task',id);app().choose(api().order(id).performerId||PERFORMER,{route:'order-detail',oid:id});focusOn(innerWidth<=760?'.order-tabs':'.order-payment-section');}},
 {title:T('Проверка командой и приёмка','Команда тексеруі және қабылдау','Team check and acceptance'),
  say:T('Команда проверила результат. Отметьте все пункты — выплата откроется.','Команда нәтижені тексерді. Барлық тармақты белгілеңіз — төлемақы ашылады.','The team checked the result. Tick every item and the payout opens.'),
  pilot:T('<b>Выплата после приёмки — это платформа:</b> деньги, удержанные через Freedom Pay, делятся 80 / 20 (провайдер это пока не подтвердил).','<b>Қабылдаудан кейінгі төлем — платформада:</b> Freedom Pay арқылы ұсталған ақша 80 / 20 бөлінеді (провайдер мұны әзірге растаған жоқ).','<b>The payout after acceptance is the platform:</b> the money held through Freedom Pay is split 80 / 20 (the provider has not confirmed this yet).'),
  note:T('Клиент принимает результат по чек-листу из брифа; первую задачу каждого нового студента проверяет команда, остальные — выборочно. Пока не отмечены все пункты, кнопка «Принять» закрыта. Невыполненный пункт — одна бесплатная доработка; сорванный срок или провал проверки — полный возврат.','Клиент нәтижені брифтегі чек-лист бойынша қабылдайды; әр жаңа студенттің бірінші тапсырмасын команда тексереді, қалғандарын — іріктеп. Барлық тармақ белгіленбейінше «Қабылдау» батырмасы жабық. Орындалмаған тармақ — бір тегін түзету; мерзім бұзылса не тексерістен өтпесе — толық қайтару.','The client accepts the result by the brief checklist; the team checks each new student’s first task and spot-checks the rest. Until every item is ticked the "Accept" button stays closed. An unmet item gets one free revision; a missed deadline or a failed check means a full refund.'),
  go:()=>{const id=reach('delivered');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='client_review')app().open('acceptance',{oid:id});}},
 {title:T('Чек закрытого заказа','Жабылған тапсырыстың чегі','Receipt of the closed order'),
  say:T('Куда ушли деньги клиента. Всё — DEMO.','Клиент ақшасы қайда кетті. Бәрі — DEMO.','Where the client\'s money went. All of it is DEMO.'),
  note:T(`Чек закрытого заказа: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} комиссия SkillBridge (20%) + ${fmt(q().performerNet)} студенту (80%). Клиент получает договор, акт и счёт от платформы.`,`Жабылған тапсырыс чегі: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} SkillBridge комиссиясы (20%) + ${fmt(q().performerNet)} студентке (80%). Клиент платформадан шарт, акт және шот алады.`,`Receipt of the closed order: ${fmt(q().clientTotal)} ₸ = ${fmt(q().commission)} SkillBridge commission (20%) + ${fmt(q().performerNet)} to the student (80%). The client receives a contract, an act and an invoice from the platform.`),
  go:()=>{const id=reach('closed');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(innerWidth<=640)focusOn('[data-order-receipt]');}},
 {title:T('Чего мы пока не знаем','Әзірге нені білмейміз','What we do not know yet'),
  say:T('Четыре открытых вопроса и что измерит пилот.','Төрт ашық сұрақ және пилот нені өлшейді.','Four open questions and what the pilot measures.'),
  note:T('Честно о недоказанном: оплаченных заказов пока нет. По модели команды средний заказ — 15 682 ₸, платформе с него остаётся 1 680 ₸; безубыточность — 433 заказа в месяц, окупаемость — 35-й месяц. Пилот: ≈55 бизнесов, ≈160 заказов, 2 месяца.','Дәлелденбегені туралы адал: төленген тапсырыс әзірге жоқ. Команда моделі бойынша орташа тапсырыс — 15 682 ₸, одан платформаға 1 680 ₸ қалады; шығынсыздық — айына 433 тапсырыс, өтелу — 35-ші ай. Пилот: ≈55 бизнес, ≈160 тапсырыс, 2 ай.','Honest about what is not proven: there are no paid orders yet. In the team model the average order is 15,682 ₸ and leaves the platform 1,680 ₸; break-even is 433 orders a month and payback comes in month 35. Pilot: ≈55 businesses, ≈160 orders, 2 months.'),
  go:()=>{app().leave();app().navigate('about');focusOn('[data-open-questions]');}}
];
// In the tour the two demo consent boxes of the payment dialog are ticked for the presenter; everything stays DEMO.
new MutationObserver(()=>{if(current()!==1)return;for(const name of ['representative','checkout-consent']){const box=document.querySelector(`.modal form[data-form="pay"] input[name="${name}"]`);if(box&&!box.checked&&!box.dataset.showTicked){box.checked=true;box.dataset.showTicked='1';box.dispatchEvent(new Event('change',{bubbles:true}));}}}).observe(document.documentElement,{childList:true,subtree:true});
function focusOn(selector){requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector(selector)?.scrollIntoView({block:'start'})));}

const NOTES='sb-show-notes';
const notesOpen=()=>ssGet(NOTES)==='1';
const notes=()=>{ssSet(NOTES,notesOpen()?'0':'1');bar();};
const current=()=>{const raw=ssGet(KEY);return raw===null?-1:Number(raw);};
// The bar measures itself; dialogs, the sticky action and the page padding stay above it (css/v2.css, --show-h).
let barSize=null;
function measure(){const node=document.querySelector('#show-root .show-bar');if(node)document.documentElement.style.setProperty('--show-h',Math.ceil(node.getBoundingClientRect().height+16)+'px');else document.documentElement.style.removeProperty('--show-h');}
function bar(){
 let root=document.getElementById('show-root');
 const index=current(),list=index>=0?steps():[];
 if(index<0){root?.remove();document.body.classList.remove('is-show');barSize?.disconnect();measure();return;}
 if(!root){root=document.createElement('div');root.id='show-root';document.body.append(root);}
 document.body.classList.add('is-show');
 const step=list[index];
 // The note box always exists (hidden while closed), so the toggle's aria-controls always points at an element.
 const html=`<section class="show-bar" role="region" aria-label="${esc(T('Режим показа','Көрсету режимі','Presentation mode'))}"><div class="show-count"><b>${index+1}</b><span>/ ${list.length}</span></div><div class="show-text" aria-live="polite"><strong>${esc(step.title)}</strong><span>${esc(step.say)}</span></div>${step.pilot?`<p class="show-pilot">${step.pilot}</p>`:''}<div class="show-note" id="show-note"${notesOpen()?'':' hidden'}><b>${esc(T('Что сказать','Не айту керек','What to say'))}</b><p>${esc(whole(step.note||step.say))}</p></div><div class="show-dots">${list.map((item,i)=>`<button type="button" data-show-step="${i}" class="${i<index?'is-done':i===index?'is-now':''}" title="${esc(item.title)}" aria-label="${esc((i+1)+'. '+item.title)}"${i===index?' aria-current="step"':''}></button>`).join('')}</div><div class="show-keys"><button type="button" data-show="prev" ${index===0?'disabled':''} aria-label="${esc(T('Назад','Артқа','Back'))}">←</button><button type="button" class="is-next" data-show="next">${index===list.length-1?esc(T('Завершить','Аяқтау','Finish')):esc(T('Далее','Әрі қарай','Next'))+' →'}</button><button type="button" class="show-notes-toggle" data-show="notes" aria-pressed="${notesOpen()}" aria-expanded="${notesOpen()}" aria-controls="show-note" title="${esc(T('Подсказка ведущему (N)','Жүргізушіге кеңес (N)','Presenter note (N)'))}">${esc(T('Текст','Мәтін','Notes'))}</button><button type="button" data-show="restart" title="${esc(T('Начать заново','Қайта бастау','Start over'))}" aria-label="${esc(T('Начать заново','Қайта бастау','Start over'))}">↺</button><button type="button" data-show="exit" title="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}" aria-label="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}">✕</button></div></section>`;
 // The same bar is not rebuilt, so a tap that lands while the page settles still hits a live button.
 if(root.dataset.html!==html){root.innerHTML=html;root.dataset.html=html;}
 measure();requestAnimationFrame(measure);
 if(!barSize&&'ResizeObserver' in window)barSize=new ResizeObserver(measure);
 if(barSize){barSize.disconnect();const node=root.querySelector('.show-bar');if(node)barSize.observe(node);}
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
 clearToasts();bar();app().navigate('landing');
 // The page lands at the top (no smooth scroll), with focus on the top bar.
 const top=()=>window.scrollTo({top:0,behavior:'instant'});top();requestAnimationFrame(top);setTimeout(top,120);
 document.querySelector('.topnav a,.topnav button')?.focus({preventScroll:true});
}

// When the presenter finishes a step by hand (pays, accepts), the tour moves on by itself.
function follow(tries=0){
 // A dialog can still be closing after its form was sent: look again a little later, a few times.
 const index=current(),o=order();if(index<0||!o)return;
 if(document.querySelector('.modal')){if(tries<6)setTimeout(()=>follow(tries+1),150);return;}
 // Team flow: paying on step 2 leads to the assignment (step 3); the assignment leads to the student's payout (step 4).
 const paid=!['awaiting_payment','approval_pending'].includes(o.status),assigned=!!o.performerId;
 const accepted=!!o.acceptedAt||['approved','split_done','payout_pending','completed'].includes(o.status);
 if(index===1&&paid)goTo(2,false);
 else if(index===2&&assigned)goTo(3,false);
 else if(index===4&&accepted)goTo(5,false);
}
document.addEventListener('click',()=>{if(current()>=0)setTimeout(()=>follow(4),60);});
document.addEventListener('submit',()=>{if(current()>=0)setTimeout(()=>follow(0),60);});
document.addEventListener('click',event=>{
 // Only the bar's own step buttons jump; nothing else on the page carries data-show-step.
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
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0));else boot();
})();
