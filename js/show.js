// Presentation mode: one prepared order shown in seven steps. Every step sets the role, the page and the
// state of the order by itself, so the presenter never switches accounts by hand. All data is DEMO.
(function(){
const KEY='sb-show-step',OID='sb-show-order';
const lang=()=>window.SBStorage.state().settings.language;
const T=(ru,kz,en)=>({ru,kz,en})[lang()]||ru;
const api=()=>window.SBData,app=()=>window.SBApp;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CLIENT='b1',PERFORMER='s2',OTHER='s1',ADMIN='a1',PRICE=7500;
const order=()=>{try{return api().order(sessionStorage.getItem(OID));}catch(error){return null;}};

// The order moves forward only: each stage is applied once, in the same way a user would do it.
const stages=['offers','paid','delivered','accepted','closed'];
function seed(){
 app().reset();
 const o=api().createOrder(CLIENT,{pilotSession:app().pilotSession(),serviceId:'excel',level:'S',
  title:T('Сводная таблица остатков по трём складам','Үш қойма бойынша қалдықтардың жиынтық кестесі','Stock summary table for three warehouses'),
  brief:T('Есть три выгрузки остатков из учётной системы. Нужна одна таблица: товар, остаток по каждому складу и общий итог.','Есеп жүйесінен үш қойманың қалдықтары жүктелген. Бір кесте керек: тауар, әр қойма бойынша қалдық және жалпы қорытынды.','We have three stock exports from the accounting system. We need one table: item, stock in each warehouse and the grand total.'),
  materialsReady:true,materialsRights:true,caseRules:true,structuredBrief:{sheets:'1'},
  briefDetails:{acceptance:T('Итог по каждому складу\nФайл XLSX, один лист','Әр қойма бойынша қорытынды\nXLSX файлы, бір парақ','A total for every warehouse\nXLSX file, one sheet')}});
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
  closed:()=>['payout_pending','completed'].includes(status())
 };
 const step={
  paid:()=>{if(status()==='accepted_by_performer')api().choose(CLIENT,id,PERFORMER);if(status()==='awaiting_payment')api().pay(CLIENT,id,'card',true);},
  delivered:()=>api().submit(PERFORMER,id,{text:T('Таблица готова: три склада сведены на одном листе, итоги проверены по исходным выгрузкам.','Кесте дайын: үш қойма бір параққа жиналды, қорытындылар бастапқы деректермен тексерілді.','The table is ready: three warehouses on one sheet, totals checked against the source exports.'),link:'https://example.com/skillbridge-demo-result'}),
  accepted:()=>api().acceptDemoDelivery(CLIENT,id,api().criteriaFor(api().order(id)).ru.map(()=>true)),
  closed:()=>{if(status()==='approved')api().split(ADMIN,id);if(status()==='split_done')api().schedulePayout(ADMIN,id);}
 };
 for(let i=1;i<=want;i++){const name=stages[i];if(!done[name]())step[name]();}
 return id;
}

const steps=()=>[
 {title:T('Одна цена и сумма на карту','Бір баға және картаға түсетін сома','One price and the amount on the card'),
  say:T('Клиент видит полную цену, исполнитель — сумму на карту ещё до отклика.','Клиент толық бағаны, орындаушы картаға түсетін соманы өтінімге дейін көреді.','The client sees the full price; the performer sees the amount on the card before offering.'),
  go:()=>{app().leave();app().navigate('landing');focusOn('#calc');}},
 {title:T('Клиент: что требует решения','Клиент: не шешім күтеді','Client: what needs a decision'),
  say:T('Бриф с чек-листом опубликован, пришли два отклика. Кабинет начинается с того, что ждёт клиента.','Чек-листі бар бриф жарияланды, екі өтінім келді. Кабинет клиентті не күтетінінен басталады.','The brief with its checklist is posted and two offers came in. The dashboard starts with what waits for the client.'),
  go:()=>{reach('offers');app().choose(CLIENT,{route:'dashboard'});}},
 {title:T('Выбор исполнителя','Орындаушыны таңдау','Choosing a performer'),
  say:T('Отклики сравниваются по цене, сроку и истории. Выберите строку — оплата DEMO запускает срок.','Өтінімдер баға, мерзім және тарих бойынша салыстырылады. Жолды таңдаңыз — DEMO төлем мерзімді бастайды.','Offers are compared by price, deadline and history. Pick a row: the DEMO payment starts the deadline.'),
  go:()=>{const id=reach('offers');app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='accepted_by_performer')app().open('assign',{oid:id});}},
 {title:T('Исполнитель: сколько придёт на карту','Орындаушы: картаға қанша түседі','Performer: what reaches the card'),
  say:T('Студентка видит заказ, чек-лист и свою выплату после удержаний.','Студент тапсырысты, чек-листті және ұстап қалулардан кейінгі төлемін көреді.','The student sees the order, the checklist and her payout after withholdings.'),
  go:()=>{const id=reach('paid');app().choose(PERFORMER,{route:'order-detail',oid:id});}},
 {title:T('Приёмка открывает выплату','Қабылдау төлемді ашады','Acceptance opens the payout'),
  say:T('Отметьте пункты чек-листа: когда отмечены все, открывается выплата.','Чек-лист тармақтарын белгілеңіз: бәрі белгіленгенде төлем ашылады.','Tick the checklist items: when all are ticked, the payout opens.'),
  go:()=>{const id=reach('delivered');app().choose(CLIENT,{route:'order-detail',oid:id});if(api().order(id).status==='client_review')app().open('acceptance',{oid:id});}},
 {title:T('Чек закрытого заказа','Жабылған тапсырыстың чегі','Receipt of the closed order'),
  say:T('Куда ушли деньги клиента: сбор, удержания, исполнителю на карту. Всё — DEMO.','Клиент ақшасы қайда кетті: алым, ұстап қалулар, орындаушы картасына. Бәрі — DEMO.','Where the client\'s money went: fee, withholdings, the performer\'s card. All of it is DEMO.'),
  go:()=>{const id=reach('closed');app().choose(CLIENT,{route:'order-detail',oid:id});}},
 {title:T('Чего мы пока не знаем','Әзірге нені білмейміз','What we do not know yet'),
  say:T('Четыре открытых вопроса модели и то, что измерит пилот.','Модельдің төрт ашық сұрағы және пилот нені өлшейтіні.','Four open questions of the model and what the pilot will measure.'),
  go:()=>{app().leave();app().navigate('about');focusOn('[data-open-questions]');}}
];
function focusOn(selector){requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector(selector)?.scrollIntoView({block:'start'})));}

const current=()=>{const raw=sessionStorage.getItem(KEY);return raw===null?-1:Number(raw);};
function bar(){
 let root=document.getElementById('show-root');
 const index=current(),list=index>=0?steps():[];
 if(index<0){root?.remove();document.body.classList.remove('is-show');return;}
 if(!root){root=document.createElement('div');root.id='show-root';document.body.append(root);}
 document.body.classList.add('is-show');
 const step=list[index];
 root.innerHTML=`<section class="show-bar" role="region" aria-label="${esc(T('Режим показа','Көрсету режимі','Presentation mode'))}"><div class="show-count"><b>${index+1}</b><span>/ ${list.length}</span></div><div class="show-text" aria-live="polite"><strong>${esc(step.title)}</strong><span>${esc(step.say)}</span></div><div class="show-dots" aria-hidden="true">${list.map((_,i)=>`<i class="${i<index?'is-done':i===index?'is-now':''}"></i>`).join('')}</div><div class="show-keys"><button type="button" data-show="prev" ${index===0?'disabled':''} aria-label="${esc(T('Назад','Артқа','Back'))}">←</button><button type="button" class="is-next" data-show="next">${index===list.length-1?esc(T('Завершить','Аяқтау','Finish')):esc(T('Далее','Әрі қарай','Next'))+' →'}</button><button type="button" data-show="restart" title="${esc(T('Начать заново','Қайта бастау','Start over'))}" aria-label="${esc(T('Начать заново','Қайта бастау','Start over'))}">↺</button><button type="button" data-show="exit" title="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}" aria-label="${esc(T('Выйти из показа','Көрсетуден шығу','Leave the presentation'))}">✕</button></div></section>`;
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
const next=()=>goTo(current()+1,false);
const prev=()=>{const target=Math.max(0,current()-1);goTo(target,true);};
function exit(){sessionStorage.removeItem(KEY);bar();app().leave();app().navigate('landing');}

document.addEventListener('click',event=>{
 const control=event.target.closest?.('[data-show]');
 if(!control)return;
 event.preventDefault();
 ({start,next,prev,restart:start,exit})[control.dataset.show]?.();
});
document.addEventListener('keydown',event=>{
 if(current()<0||event.altKey||event.ctrlKey||event.metaKey)return;
 if(event.target.closest?.('input,textarea,select,[contenteditable]'))return;
 if(event.key==='ArrowRight'||event.key==='PageDown'){event.preventDefault();next();}
 if(event.key==='ArrowLeft'||event.key==='PageUp'){event.preventDefault();prev();}
});
window.SBShow={start,next,prev,exit,active:()=>current()>=0,refresh:bar};
window.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
 if(new URLSearchParams(location.search).get('show')==='1'){const params=new URLSearchParams(location.search);params.delete('show');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);start();}
 else bar();
},0));
})();
