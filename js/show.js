// Presentation mode: one prepared order shown in seven steps. Every step sets the role, the page and the
// state of the order by itself, so the presenter never switches accounts by hand. All data is DEMO.
(function(){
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
const order=()=>{try{return api().order(sessionStorage.getItem(OID));}catch(error){return null;}};

// The order moves forward only: each stage is applied once, in the same way a user would do it.
const stages=['offers','paid','delivered','accepted','closed'];
function seed(){
 // The visitor's own demo data is kept aside and comes back when the tour ends.
 try{if(localStorage.getItem(BACKUP)===null)localStorage.setItem(BACKUP,localStorage.getItem(STORE)||'');}catch(error){}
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
 sessionStorage.setItem(OID,o.id);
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

const steps=()=>[
 {title:T('Одна цена и сумма на карту','Бір баға және картаға түсетін сома','One price and the amount on the card'),
  say:T('Клиент видит полную цену, исполнитель — сумму на карту.','Клиент толық бағаны, орындаушы картаға түсетін соманы көреді.','The client sees the full price; the performer sees the amount on the card.'),
  note:T('SkillBridge — биржа небольших цифровых задач для компаний Алматы. Клиент платит одну цену, от 5 000 ₸; сбор SkillBridge 19,05 % уже внутри. Исполнитель заранее видит сумму на карту: из 15 000 ₸ — 9 125 ₸.','SkillBridge — Алматы компанияларына арналған шағын цифрлық тапсырмалар биржасы. Клиент бір баға төлейді, 5 000 ₸-ден; SkillBridge алымы 19,05 % ішінде. Орындаушы картаға түсетін соманы алдын ала көреді: 15 000 ₸-ден — 9 125 ₸.','SkillBridge is an exchange for small digital tasks for Almaty companies. The client pays one price, from 5,000 ₸, with our 19.05% fee inside. The performer sees the amount on the card in advance: 9,125 ₸ out of 15,000 ₸.'),
  go:()=>{app().leave();app().navigate('landing');window.scrollTo(0,0);}},
 {title:T('Клиент: что требует решения','Клиент: не шешім күтеді','Client: what needs a decision'),
  say:T('Бриф опубликован, пришли два отклика.','Бриф жарияланды, екі өтінім келді.','The brief is posted and two offers came in.'),
  note:T('Кабинет отвечает на один вопрос: что нужно от меня сейчас. Клиент описал задачу, помощник собрал бриф с чек-листом, пришли два отклика.','Кабинет бір сұраққа жауап береді: қазір менен не керек. Клиент тапсырманы сипаттады, көмекші чек-лист бар бриф жинады, екі өтінім келді.','The workspace answers one question: what is needed from me now. The client described the task, the assistant built a brief with a checklist, and two offers came in.'),
  go:()=>{reach('offers');app().choose(CLIENT,{route:'dashboard'});}},
 {title:T('Выбор исполнителя','Орындаушыны таңдау','Choosing a performer'),
  say:T('Сравните цену, срок и историю. Выберите отклик и оплатите (DEMO).','Баға, мерзім және тарих. Жолды таңдап, төлеңіз (DEMO).','Compare price, deadline and history. Pick an offer and pay (DEMO).'),
  note:T('Клиент сравнивает отклики: цена, срок, принятые задачи, оценка. Выбираем первый и подтверждаем оплату — это симуляция, сайт денег не принимает. На пилоте клиент платит исполнителю после приёмки, наш сбор — отдельным счётом.','Клиент өтінімдерді салыстырады: баға, мерзім, қабылданған тапсырмалар, баға. Біріншісін таңдап, төлемді растаймыз — бұл симуляция, сайт ақша қабылдамайды. Пилотта клиент орындаушыға қабылдаудан кейін төлейді, біздің алым — бөлек шотпен.','The client compares offers: price, deadline, accepted tasks, rating. We pick the first and confirm payment; this is a simulation, the site takes no money. In the pilot the client pays the performer after acceptance and our fee is invoiced separately.'),
  go:()=>{const id=reach('offers');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='accepted_by_performer')app().open('assign',{oid:id});}},
 {title:T('Исполнитель: сколько придёт на карту','Орындаушы: картаға қанша түседі','Performer: what reaches the card'),
  say:T('Исполнитель заранее видит, что удержат и сколько придёт.','Орындаушы не ұсталатынын және қанша түсетінін алдын ала көреді.','The performer sees in advance what is withheld and what arrives.'),
  note:T('Исполнитель видит выплату до начала работы: из 7 500 ₸ на карту 4 563 ₸; удержания по договору ГПХ — 1 508 ₸, сбор SkillBridge — 1 429 ₸. С исполнителя комиссии нет.','Орындаушы төлемді жұмыс басталғанға дейін көреді: 7 500 ₸-ден картаға 4 563 ₸; азаматтық-құқықтық шарт бойынша ұстаулар — 1 508 ₸, SkillBridge алымы — 1 429 ₸. Орындаушыдан комиссия алынбайды.','The performer sees the payout before starting: 4,563 ₸ to the card out of 7,500 ₸; civil-contract withholdings 1,508 ₸, SkillBridge fee 1,429 ₸. No commission from the performer.'),
  go:()=>{const id=reach('paid');app().setOrderTab(innerWidth<=760?'money':'task',id);app().choose(api().order(id).performerId||PERFORMER,{route:'order-detail',oid:id});focusOn(innerWidth<=760?'.order-tabs':'.order-payment-section');}},
 {title:T('Приёмка открывает выплату','Қабылдау төлемді ашады','Acceptance opens the payout'),
  say:T('Отметьте все пункты — выплата откроется.','Барлық тармақты белгілеңіз — төлем ашылады.','Tick every item and the payout opens.'),
  note:T('Приёмка — по чек-листу из брифа. Пока не отмечены все пункты, кнопка «Принять» закрыта; невыполненный пункт ведёт к бесплатной доработке. Мы гарантируем процесс, а не вкус.','Қабылдау — брифтегі чек-лист бойынша. Барлық тармақ белгіленбейінше «Қабылдау» батырмасы жабық; орындалмаған тармақ тегін түзетуге апарады. Біз талғамға емес, процеске кепілдік береміз.','Acceptance follows the checklist from the brief. Until every item is ticked, Accept stays closed; an unmet item leads to a free revision. We guarantee the process, not taste.'),
  go:()=>{const id=reach('delivered');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='client_review')app().open('acceptance',{oid:id});}},
 {title:T('Чек закрытого заказа','Жабылған тапсырыстың чегі','Receipt of the closed order'),
  say:T('Куда ушли деньги клиента. Всё — DEMO.','Клиент ақшасы қайда кетті. Бәрі — DEMO.','Where the client\'s money went. All of it is DEMO.'),
  note:T('Чек закрытого заказа: 7 500 ₸ = 1 429 сбор + 1 508 удержания + 4 563 на карту. Договор и акт готовит SkillBridge, подписывает клиент.','Жабылған тапсырыс чегі: 7 500 ₸ = 1 429 алым + 1 508 ұстаулар + 4 563 картаға. Шарт пен актіні SkillBridge дайындайды, клиент қол қояды.','Receipt of the closed order: 7,500 ₸ = 1,429 fee + 1,508 withholdings + 4,563 to the card. SkillBridge prepares the contract and the act; the client signs.'),
  go:()=>{const id=reach('closed');app().setOrderTab('task',id);app().choose(CLIENT,{route:'order-detail',oid:id});if(innerWidth<=640)focusOn('[data-order-receipt]');}},
 {title:T('Чего мы пока не знаем','Әзірге нені білмейміз','What we do not know yet'),
  say:T('Четыре открытых вопроса и что измерит пилот.','Төрт ашық сұрақ және пилот нені өлшейді.','Four open questions and what the pilot measures.'),
  note:T('Честно о недоказанном: оплаченных заказов пока 0; заказ за 5 000 ₸ оставляет платформе 512 ₸, а не 890 ₸; порог клиента — 20 129 ₸ при базовых 9 738 ₸. Пилот: 10 клиентов, 15 заказов, 2 месяца.','Дәлелденбегені туралы адал: төленген тапсырыс әзірге 0; 5 000 ₸ тапсырыс платформаға 890 ₸ емес, 512 ₸ қалдырады; клиент шегі — 20 129 ₸, базалық 9 738 ₸. Пилот: 10 клиент, 15 тапсырыс, 2 ай.','Honest about what is unproven: 0 paid orders so far; a 5,000 ₸ order leaves 512 ₸, not 890 ₸; the client threshold is 20,129 ₸ against 9,738 ₸ in the base case. Pilot: 10 clients, 15 orders, 2 months.'),
  go:()=>{app().leave();app().navigate('about');focusOn('[data-open-questions]');}}
];
function focusOn(selector){requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector(selector)?.scrollIntoView({block:'start'})));}

const NOTES='sb-show-notes';
const notesOpen=()=>{try{return sessionStorage.getItem(NOTES)==='1';}catch(error){return false;}};
const notes=()=>{try{sessionStorage.setItem(NOTES,notesOpen()?'0':'1');}catch(error){}bar();};
const current=()=>{const raw=sessionStorage.getItem(KEY);return raw===null?-1:Number(raw);};
function bar(){
 let root=document.getElementById('show-root');
 const index=current(),list=index>=0?steps():[];
 if(index<0){root?.remove();document.body.classList.remove('is-show');return;}
 if(!root){root=document.createElement('div');root.id='show-root';document.body.append(root);}
 document.body.classList.add('is-show');
 requestAnimationFrame(()=>{const bar=document.querySelector('.show-bar');if(bar)document.documentElement.style.setProperty('--show-h',Math.ceil(bar.getBoundingClientRect().height+16)+'px');});
 const step=list[index];
 root.innerHTML=`<section class="show-bar" role="region" aria-label="${esc(T('Режим показа','Көрсету режимі','Presentation mode'))}"><div class="show-count"><b>${index+1}</b><span>/ ${list.length}</span></div><div class="show-text" aria-live="polite"><strong>${esc(step.title)}</strong><span>${esc(step.say)}</span></div>${notesOpen()?`<div class="show-note" id="show-note"><b>${esc(T('Что сказать','Не айту керек','What to say'))}</b><p>${esc(step.note||step.say)}</p></div>`:''}<div class="show-dots">${list.map((item,i)=>`<button type="button" data-show-step="${i}" class="${i<index?'is-done':i===index?'is-now':''}" title="${esc(item.title)}" aria-label="${esc((i+1)+'. '+item.title)}"${i===index?' aria-current="step"':''}></button>`).join('')}</div><div class="show-keys"><button type="button" data-show="prev" ${index===0?'disabled':''} aria-label="${esc(T('Назад','Артқа','Back'))}">←</button><button type="button" class="is-next" data-show="next">${index===list.length-1?esc(T('Завершить','Аяқтау','Finish')):esc(T('Далее','Әрі қарай','Next'))+' →'}</button><button type="button" class="show-notes-toggle" data-show="notes" aria-pressed="${notesOpen()}" aria-controls="show-note" title="${esc(T('Подсказка ведущему (N)','Жүргізушіге кеңес (N)','Presenter note (N)'))}">${esc(T('Текст','Мәтін','Notes'))}</button><button type="button" data-show="restart" title="${esc(T('Начать заново','Қайта бастау','Start over'))}" aria-label="${esc(T('Начать заново','Қайта бастау','Start over'))}">↺</button><button type="button" data-show="exit" title="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}" aria-label="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}">✕</button></div></section>`;
}
function goTo(index,fresh){
 const list=steps();
 if(index>=list.length){exit();return;}
 if(fresh)seed();
 sessionStorage.setItem(KEY,String(Math.max(0,index)));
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
 sessionStorage.removeItem(KEY);sessionStorage.removeItem(OID);
 let backup=null;try{backup=localStorage.getItem(BACKUP);localStorage.removeItem(BACKUP);}catch(error){}
 app().leave();
 if(backup!==null){try{if(backup)localStorage.setItem(STORE,backup);else localStorage.removeItem(STORE);}catch(error){}history.replaceState(null,'',location.pathname+location.search);location.reload();return;}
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
 const jump=event.target.closest?.('[data-show-step]');
 if(jump){event.preventDefault();goTo(Number(jump.dataset.showStep),true);return;}
 const control=event.target.closest?.('[data-show]');
 if(!control)return;
 event.preventDefault();
 ({start,next,prev,restart:start,exit,notes})[control.dataset.show]?.();
});
document.addEventListener('keydown',event=>{
 if(current()<0||event.altKey||event.ctrlKey||event.metaKey)return;
 if(event.target.closest?.('input,textarea,select,[contenteditable]'))return;
 if(event.key==='ArrowRight'||event.key==='PageDown'){event.preventDefault();next();}
 if(event.key==='ArrowLeft'||event.key==='PageUp'){event.preventDefault();prev();}
 if(event.key==='n'||event.key==='N'||event.key==='т'||event.key==='Т'){event.preventDefault();notes();}
});
// A change of language rebuilds the step, so the prepared order is shown in the new language too.
const refresh=()=>{if(current()>=0)goTo(current(),true);else bar();};
window.SBShow={start,next,prev,exit,active:()=>current()>=0,refresh};
window.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
 if(new URLSearchParams(location.search).get('show')==='1'){const params=new URLSearchParams(location.search);params.delete('show');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);start();}
 else if(current()>=0){try{steps()[current()].go();}catch(error){console.error(error);}bar();}
 else{try{const kept=localStorage.getItem(BACKUP);if(kept!==null){localStorage.removeItem(BACKUP);if(kept)localStorage.setItem(STORE,kept);else localStorage.removeItem(STORE);location.reload();return;}}catch(error){}bar();}
},0));
})();
