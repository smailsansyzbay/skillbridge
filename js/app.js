/* SkillBridge Frontend Prototype — browser-only demo. All accounts and transactions are fictional. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const state={uid:null,route:'landing',landingCategory:'excel',catalogDepartment:null,orderId:null,restricted:null,mobile:false,filters:{query:'',status:'',category:''},modal:null,inbox:{threadId:null,query:'',filter:'all',mobileChat:false,drafts:{}}};
const d=()=>window.SBStorage.state();
function startPilotSession(reset=false){
 const fresh=crypto.randomUUID?.()||String(Date.now());
 try{
  const id=(!reset&&sessionStorage.getItem('sb-pilot-session'))||fresh;
  sessionStorage.setItem('sb-pilot-session',id);
  return id;
 }catch{return fresh;}
}
let pilotSession=startPilotSession();
function resetDemo(){
 window.SBStorage.reset();
 pilotSession=startPilotSession(true);
 state.uid=null;state.landingCategory='excel';
 savePersona();
}
function restartDemo(){
 resetDemo();
 const params=new URLSearchParams(location.search);
 params.delete('fresh');
 params.delete('demo');
 const root=/index\.html$/.test(location.pathname)?location.pathname:'/';
 history.replaceState(null,'',root+(params.size?'?'+params:''));
 navigation.index=navigation.latest=0;
 try{sessionStorage.removeItem('sb-route-latest');}catch{}
 navigate('landing');
}
const ui=()=>window.SBUI;
const str=(s)=>String(s??'');
const esc=(s)=>str(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isKz=()=>d().settings.language==='kz';
const config=window.SBModel.config;
const term=(ru,kz,en)=>window.SBI18n.text(ru,kz,en);
const money=n=>ui().money(n);
const getUser=()=>window.SBData.user(state.uid);
const getOrder=oid=>window.SBData.order(oid);
const service=sid=>window.SBData.service(sid);
const fmt=html=>html;
const formField=(name,label,value='',type='text',more='')=>`<div class="field"><label for="f-${esc(name)}">${esc(label)}</label><input id="f-${esc(name)}" name="${esc(name)}" type="${type}" value="${esc(value)}" ${more}></div>`;
const textarea=(name,label,value='',more='')=>`<div class="field span2"><label for="f-${esc(name)}">${esc(label)}</label><textarea id="f-${esc(name)}" name="${esc(name)}" rows="4" ${more}>${esc(value)}</textarea></div>`;
const button=(label='Сохранить')=>`<button class="btn btn-primary" type="submit">${esc(label)}</button>`;
const actions=(submitLabel)=>`<div class="span2 modal-footer"><button type="button" class="btn btn-line" data-action="close-modal">${term('Отмена','Болдырмау')}</button>${button(submitLabel)}</div>`;
const info=(txt)=>`<div class="info" style="margin:12px 0">${txt}</div>`;
const warn=(txt)=>`<div class="warn" style="margin:12px 0">${txt}</div>`;
let dismissToast;
function toast(msg,error=false){
 const root=$('#toast-root');
 if(!root)return;
 dismissToast?.();
 const el=document.createElement('div');
 el.className='toast'+(error?' error':'');
 el.setAttribute('role',error?'alert':'status');
 el.textContent=(error?'⚠  ':'✓  ')+msg;
 root.replaceChildren(el);
 function position(){
  root.style.marginBottom='';
  const box=el.getBoundingClientRect();
  let bottom=box.bottom;
  const scope=document.querySelector('.modal')||document;
  const buttons=[...scope.querySelectorAll('.btn-primary,.order-primary button')].map(button=>button.getBoundingClientRect()).filter(r=>r.width&&r.left<box.right&&r.right>box.left).sort((a,b)=>b.bottom-a.bottom);
  for(const r of buttons){
   if(r.top<bottom&&r.bottom>bottom-box.height)bottom=r.top-8;
  }
  root.style.marginBottom=Math.max(0,box.bottom-bottom)+'px';
 }
 const observer=new ResizeObserver(position);
 observer.observe(el);
 observer.observe($('#app'));
 document.addEventListener('scroll',position,true);
 window.addEventListener('resize',position);
 position();
 const timer=setTimeout(()=>dismissToast(),4000);
 dismissToast=()=>{
  clearTimeout(timer);
  observer.disconnect();
  document.removeEventListener('scroll',position,true);
  window.removeEventListener('resize',position);
  el.remove();
  root.style.marginBottom='';
  dismissToast=null;
 };
}
const sheetTypes=['assign','case-documents','test','test-result','specialist-profile','case-contract','pay','offer-sent'];
function announceSent(){requestAnimationFrame(()=>document.querySelector('.modal [data-offer-sent]')?.closest('.modal')?.querySelector('.ckf-foot .btn-primary')?.focus({preventScroll:true}));}
function modal(title,body,wide=false){return `<div class="modal-overlay" data-modal-backdrop="true"><section class="modal${wide?' wide':''}${sheetTypes.includes(state.modal?.type)?' is-sheet':''}${state.modal?.type==='pay'?' checkout-modal':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><div><h2>${esc(title)}</h2></div><button type="button" class="btn btn-line btn-icon" data-action="close-modal" aria-label="${term('Закрыть','Жабу')}">✕</button></div><div class="modal-body">${body}</div></section></div>`;}
const consentCopy={
 rules:custom=>term(`Принимаю правила заказа: бриф фиксируется при оплате, ${config.freeRevisions} бесплатная доработка по пункту чек-листа, автоприёмка через ${config.autoAcceptWorkingDays} рабочих дня. В материалах нет персональных данных, права на них у меня есть${custom?'; задачи нет в списке исключений':''}.`,`Тапсырыс ережелерін қабылдаймын: бриф төлем кезінде бекітіледі, чек-лист тармағы бойынша ${config.freeRevisions} тегін түзету, ${config.autoAcceptWorkingDays} жұмыс күнінен кейін автоқабылдау. Материалдарда жеке деректер жоқ, оларға құқығым бар${custom?'; тапсырма алып тастау тізімінде жоқ':''}.`,`I accept the order rules: the brief is fixed at payment, ${config.freeRevisions} free revision per checklist item, auto-acceptance after ${config.autoAcceptWorkingDays} working days. The materials contain no personal data and I hold the rights to them${custom?'; the task is not on the exclusion list':''}.`),
 docsLabel:()=>term('Принимаю документы и согласен на обработку данных заказа','Құжаттарды қабылдаймын және тапсырыс деректерін өңдеуге келісемін','I accept the documents and agree to the processing of the order data'),
 profileDocs:()=>term('Оферту, соглашение и политику данных вы приняли один раз, при создании профиля','Офертаны, келісімді және деректер саясатын профиль жасағанда бір рет қабылдадыңыз','You accepted the offer, the agreement and the data policy once, when you created your profile'),
 docsLinks:()=>['offer','agreement','privacy'].map(key=>`<button type="button" class="ckf-policy" data-action="show-policy" data-policy="${key}">${esc(ui().documentTitle(key))}</button>`).join(', ')
};
// The performer's receipt in the offer sheet: what the client pays, the fee, the withholdings (four lines, total, rounding note) and the amount to the card.
function offerReceipt(price){
 const q=window.SBModel.calculate(price),w=q.withholdings||{},cw=config.withholding;
 const line=(label,value,cl='',sign='')=>`<div class="ckf-ln ${cl}"><span>${label}</span><i aria-hidden="true"></i><b>${sign}${money(value)}</b></div>`;
 return `<section class="ckf-receipt" aria-label="${term('Расчёт выплаты','Төлемақы есебі','Payout calculation')}" aria-live="polite"><header><span>${term('Ваш чек','Сіздің чегіңіз','Your receipt')}</span><span class="ck-demo">DEMO</span></header>
 ${line(term('Клиент платит','Клиент төлейді','The client pays'),q.clientTotal,'is-total')}
 ${line(term('Сбор SkillBridge · 19,05 %','SkillBridge алымы · 19,05 %','SkillBridge fee · 19.05%'),q.commission,'','−')}
 ${line(term('Цена по договору ГПХ','Шарт бойынша баға','Contract price'),q.performerGross)}
 <details class="ckf-more"><summary>${term(`Удержания по ГПХ · ${ui().rate(cw.total)}: ${money(q.socialPayment)}`,`Шарт бойынша ұстап қалулар · ${ui().rate(cw.total)}: ${money(q.socialPayment)}`,`Withholdings · ${ui().rate(cw.total)}: ${money(q.socialPayment)}`)}</summary>
 ${line(term(`Пенсионный взнос · ${ui().rate(cw.pension)}`,`Зейнетақы жарнасы · ${ui().rate(cw.pension)}`,`Pension · ${ui().rate(cw.pension)}`),w.pension,'','−')}${line(term(`Медстрахование · ${ui().rate(cw.medical)}`,`Медициналық сақтандыру · ${ui().rate(cw.medical)}`,`Medical insurance · ${ui().rate(cw.medical)}`),w.medical,'','−')}${line(term('Соцотчисления · 4,5 %','Әлеуметтік аударымдар · 4,5 %','Social contributions · 4.5%'),w.social,'','−')}${line(term('Подоходный налог · 10 % от остатка','Жеке табыс салығы · қалдықтың 10 %','Income tax · 10% of the remainder'),w.incomeTax,'','−')}${line(term('Всего удержано','Барлығы ұсталды','Withheld in total'),q.socialPayment,'is-total','−')}
 <p class="ckf-note">${term('Четыре строки округлены по отдельности, поэтому их сумма может отличаться от итога на 1–2 ₸ в любую сторону. Ставки ещё сверяем с законом — расчёт примерный.','Төрт жол бөлек дөңгелектенеді, сондықтан олардың қосындысы қорытындыдан 1–2 ₸-ге кез келген жаққа өзгеше болуы мүмкін. Мөлшерлемелерді заңмен әлі салыстырып жатырмыз — есеп шамамен.','The four lines are rounded separately, so their sum can differ from the total by 1–2 ₸ either way. We are still checking the rates against the law; the calculation is approximate.')}</p></details>
 <div class="ckf-stub">${line(term('Вам на карту','Сіздің картаңызға','To your card'),q.performerNet,'is-net')}</div>
 <p class="ckf-note">${term('С исполнителя комиссии нет. На карту — после приёмки; в демо выплата — только запись.','Орындаушыдан комиссия алынбайды. Картаға — қабылдаудан кейін; демода төлемақы — тек жазба.','No commission from the performer. To your card after acceptance; in the demo the payout is only a record.')}</p></section>`;
}
// Consents asked once per order, at publish: the order rules (with materials) and the documents (data processing). Two boxes at most.
function publishConsents(checked=false,custom=false){
 return `<fieldset class="span2 ckf-consents" data-consents><legend class="sr-only">${term('Согласие','Келісім','Consent')}</legend><label class="ckf-check"><input type="checkbox" name="caseRules" required ${checked?'checked':''}><span>${esc(consentCopy.rules(custom))}</span></label><p class="hint">${esc(consentCopy.profileDocs())}: ${consentCopy.docsLinks()}</p></fieldset>`;
}
function getOrderScope(oid,key){return oid?getOrder(oid).structuredBrief?.[key]||'':'';}
function modalContent(){const m=state.modal;if(!m)return '';const uid=state.uid,u=getUser();let title='',body='',wide=false;
 switch(m.type){
 case 'account':{
  title=term('Демо: выберите вымышленный профиль — регистрации нет','Демо: ойдан шығарылған профильді таңдаңыз — тіркелу жоқ','Demo: pick a fictional profile — no sign-up');wide=true;
  const roles=m.role?[m.role]:['business','performer','admin'];
  const items=accounts=>accounts.map(user=>`<button type="button" class="select-account" data-action="switch-account" data-uid="${esc(user.id)}">${ui().avatar(user)}<span class="name"><strong>${esc(ui().displayName(user))}</strong><small>${esc([user.companyMembership?(user.companyMembership.role==='approver'?term('руководитель, согласует покупки','басшы, сатып алуды келіседі','manager, approves purchases'):term('сотрудник, готовит заказы','қызметкер, тапсырыс дайындайды','employee, prepares orders')):'',ui().loc(user.companyLabel)||user.company||ui().loc(user.field),ui().personaDetails(user),user.id==='a1'&&user.bio==='Демо-оператор платформы.'?term('Демо-оператор платформы.','Платформаның демо операторы.','Demo operator of the platform.'):ui().loc(user.bio)].filter(Boolean).join(' · '))}</small></span><span aria-hidden="true">→</span></button>`).join('');
  body=`<div class="demo-account-groups">${roles.map(role=>{
   const accounts=d().users.filter(user=>user.role===role);
   const support=accounts.filter(user=>['demo-employee','demo-approver','demo-dana-director'].includes(user.id));
   return `<section class="demo-account-group"><h3>${ui().t(role==='business'?'roleBusiness':role==='admin'?'roleAdmin':'rolePerformer')}</h3>${items(accounts.filter(user=>!support.includes(user)))}${support.length?`<details><summary>${term('Роли внутри компании','Компания ішіндегі рөлдер','Company roles')}</summary>${items(support)}</details>`:''}${role==='admin'?'':`<button type="button" class="btn btn-line demo-add-user" data-action="add-demo-user" data-role="${role}">${term('Добавить профиль','Профиль қосу','Add profile')}</button>`}</section>`;
  }).join('')}</div>`;break;
 }
 case 'new-demo-user':{
  const role=m.role==='business'?'business':'performer';
  title=role==='business'?term('Новый клиент','Жаңа клиент'):term('Новый исполнитель','Жаңа орындаушы');
  body=`<p class="hint">${term('Профиль вымышленный и хранится только в этом браузере.','Профиль ойдан шығарылған және тек осы браузерде сақталады.','The profile is fictional and stays in this browser only.')}</p><form data-form="new-demo-user" class="form-grid"><input type="hidden" name="role" value="${role}">
  ${formField('name',term('Имя','Аты'),'','text','required minlength="2" maxlength="70"')}
  ${role==='business'?formField('company',term('Название компании','Компания атауы'),'','text','required minlength="2" maxlength="120"'):formField('field',term('Направление работы (необязательно)','Жұмыс бағыты (міндетті емес)'),'','text','maxlength="100"')}
  ${role==='business'?`<label class="field"> ${term('Правовая форма','Құқықтық нысан','Legal form')}<select name="legalForm"><option value="ТОО">${term('ТОО','ЖШС','LLP')}</option><option value="ИП">${term('ИП','ЖК','Sole trader')}</option><option value="other">${term('Другая форма','Басқа нысан','Other legal form')}</option></select></label><label class="field">${term('Сотрудники','Қызметкерлер','Staff')}<select name="size"><option>1</option><option selected>2–50</option><option>50+</option></select></label><label class="check-row span2"><input name="b2b" type="checkbox" required>${term('Представляю компанию или ИП','Компания немесе ЖК атынан қатысамын','I represent a company or sole trader')}</label>`:`<label class="check-row span2"><input type="checkbox" name="adult" required>${term(`Мне ${config.minimumAge}+, у меня есть ноутбук и интернет`,`Маған ${config.minimumAge}+, ноутбук пен интернет бар`,`I am ${config.minimumAge}+ and have a laptop and internet`)}</label><label class="field">${term('Гражданство','Азаматтық','Citizenship')}<select name="citizenship"><option value="kz">${term('Гражданство Казахстана','Қазақстан азаматтығы','Kazakhstan citizen')}</option><option value="kandas">${term('Кандас','Қандас','Kandas')}</option><option value="other">${term('Другое','Басқа','Other')}</option></select></label><label class="field">${term('Город','Қала','Location')}<select name="city"><option value="city">${term('Алматы','Алматы','Almaty city')}</option><option value="other">${term('Другой город Казахстана','Қазақстанның басқа қаласы','Another city in Kazakhstan')}</option></select></label><label class="field">${term('Статус','Мәртебе','Status')}<select name="studentStatus"><option value="student">${term('Студент','Студент','Student')}</option><option value="other">${term('Другое','Басқа','Other')}</option></select></label>${formField('university',term('Вуз (для студентов)','ЖОО (студенттерге)','University (for students)') ,'','text','maxlength="120"')}`}
  <div class="check-row span2"><input type="checkbox" id="f-accept-docs" name="accept-docs" required><span><label for="f-accept-docs">${role==='business'?term('Принимаю документы платформы — один раз для всех заказов','Платформа құжаттарын қабылдаймын — барлық тапсырыс үшін бір рет','I accept the platform documents, once for all orders'):term('Принимаю документы и соглашение исполнителя: беру задачи по договору ГПХ с клиентом (в демо договор — образец). Спрашиваем один раз','Құжаттар мен орындаушы келісімін қабылдаймын: тапсырмаларды клиентпен азаматтық-құқықтық шарт бойынша аламын (демода шарт — үлгі). Бір рет сұраймыз','I accept the documents and the performer agreement: I take tasks under a civil-law contract with the client (a sample in the demo). Asked once')}</label>: ${(role==='business'?['offer','agreement','privacy']:['agreement','privacy','performer-agreement']).map(doc=>`<button type="button" class="ckf-policy" data-action="show-policy" data-policy="${doc}">${esc(ui().documentTitle(doc))}</button>`).join(', ')}</span></div>
  ${textarea('bio',term('О себе (необязательно)','Өзіңіз туралы (міндетті емес)'),'','maxlength="1000"')}
  ${actions(term('Создать и открыть профиль','Профиль жасап, кабинетке кіру'))}</form>`;break;
 }
 case 'specialist-profile':{
  const performer=window.SBData.user(m.uid);
  if(performer?.role!=='performer')break;
  title=performer.name;wide=true;body=ui().specialistProfile(performer.id);break;
 }

 case 'case-documents':{
  const o=getOrder(m.oid);
  if(!window.SBData.visible(o,uid))throw Error('Access denied.');
  title=term('Документы','Құжаттар','Documents');
  const entries=caseDocuments(o);
  const selected=entries.find(([key])=>key===m.key);
  if(selected){
   const [key,label]=selected;
   title=label;
   wide=true;
   const printable=['agreement','act','fee-act','withholding'].includes(key);
   body=(printable?orderDocument(o,key,label):documentSheet(caseDocument(o,key)))+`<div class="document-actions">${printable?ui().btn(term('Печать','Басып шығару','Print'),'print-order-document'):''}<button class="btn btn-line" data-action="case-documents" data-oid="${esc(o.id)}">${term('К документам','Құжаттарға','Back to documents')}</button></div>`;
  }else{
   body=`<div class="document-list">${entries.map(([key,label])=>`<button type="button" class="document-entry" data-action="view-case-document" data-oid="${esc(o.id)}" data-key="${esc(key)}"><span class="document-entry-icon">${ui().ico('book')}</span><strong>${esc(label)}</strong>${ui().ico('chevron')}</button>`).join('')||`<p>${term('Договор появится после выбора исполнителя, расчёт удержаний — после оплаты, акты — после приёмки.','Шарт орындаушы таңдалғаннан кейін, ұстап қалулар есебі төлемнен кейін, актілер қабылдаудан кейін пайда болады.','The contract appears after a performer is chosen, the withholding calculation after payment, and the acts of acceptance after acceptance.')}</p>`}</div>`;
  }
  break;
 }
 case 'service-info':{
  const srv=service(m.sid);if(!srv)return '';
  title=ui().loc(srv.title);wide=true;
  const department=window.SBCatalog.departments.find(item=>item.id===srv.department);
  body=`<div class="service-preview"><span class="tag neutral">${esc(ui().loc(department?.title))}</span><p class="service-preview-intro">${esc(ui().loc(srv.detail))}</p><h3>${term('Что вы получите','Не аласыз','What you will receive')}</h3><p>${esc(ui().loc(srv.deliverable))}</p><h3>${term('Как принимается работа','Жұмыс қалай қабылданады','How the work is reviewed')}</h3><ul class="check-list">${ui().loc(srv.criteria).map(item=>`<li>${ui().ico('check')}<span>${esc(item)}</span></li>`).join('')}</ul><div class="service-preview-footer"><strong>${ui().rangeLabel('M')}</strong><span>${ui().urgentNote()}</span></div><button class="btn btn-primary" data-action="start-order" data-sid="${esc(srv.id)}">${term('Составить заказ','Тапсырыс құрастыру','Prepare an order')} →</button></div>`;break;
 }
 case 'confirm-action':{
  title=m.label;
  body=`<p>${esc(m.question)}</p><div class="actions"><button type="button" class="btn btn-line" data-action="close-modal">${term('Отмена','Болдырмау','Cancel')}</button><button type="button" class="btn btn-primary" data-action="confirm-action">${esc(m.label)}</button></div>`;break;
 }
 case 'order':{
  const custom=m.custom??m.sid==='custom',srv=service(m.draftId||m.custom!==undefined?m.sid:custom?(d().services.find(item=>item.department===state.catalogDepartment)?.id||'catalog'):m.sid);if(!srv){return '';}
  const quick=m.quickDemo===true;
  const level=m.level||'M', tier=srv.levels[level];
  const example=srv.id==='excel'&&m.level==='M'&&!m.draftId&&!m.repeatId&&!m.brief;
  const sample={purpose:term('Сводка продаж за месяц','Айлық сату есебі','Monthly sales summary'),sheets:String(config.packages.excel.M.limits.sheets),sources:'1',input:'CSV',output:'XLSX',formulas:'SUM',cleaning:term('Удалить дубликаты','Қайталанған жолдарды жою','Remove duplicates'),charts:String(config.acceptance.exampleCharts),missing:term('Отметить пропуски','Бос жолдарды белгілеу','Flag blank entries'),deliverable:'XLSX'};
  title=m.repeatId?term('Новая задача · повтор','Жаңа тапсырма · қайталау','New task · repeat'):term('Новая задача · вручную','Жаңа тапсырма · қолмен','New task · manual');wide=true;
  const assisted=m.draftId&&window.SBData.drafts(uid).find(item=>item.id===m.draftId)?.assist;
  const assistBanner=assisted?`<div class="bb-handoff-banner" role="status"><span class="bb-handoff-icon">${ui().ico('spark')}</span><div><strong>${term('Бриф собран помощником по шаблону','Бриф көмекші арқылы үлгі бойынша құрастырылды','Brief drafted by the assistant from a template')}</strong><span>${term('Проверьте поля и отметьте условия. Цену в диапазоне предложит исполнитель. Заказ появится только после вашего подтверждения.','Өрістерді тексеріп, шарттарды белгілеңіз. Диапазон ішіндегі бағаны орындаушы ұсынады. Тапсырыс тек сіз растағаннан кейін жасалады.','Check the fields and tick the conditions. The performer offers a price within the range. The order is created only after you confirm.')}</span></div></div>`:'';
  const assistLink=!assisted&&!quick&&!m.repeatId?`<button type="button" class="bb-inline-link" data-bb-open data-bb-sid="${esc(custom?'':srv.id)}">${ui().ico('spark')}${term('Помощник по брифу · по шаблону','Бриф көмекшісі · үлгі бойынша','Brief assistant · template-based')}</button>`:'';
  body=`${assistBanner}<div class="info"><strong>${custom?term('Нестандартная задача','Стандартты емес тапсырма','Custom task'):esc(ui().loc(srv.title))}</strong> · ${custom?term('размер S, M или L предложит администратор','S, M немесе L өлшемін әкімші ұсынады','an admin will propose the size S, M or L'):`<span data-order-tier-price>${level} · ${ui().rangeLabel(level)}</span> · ${esc(ui().preliminary())}`}</div>
  <form data-form="create-order" class="form-grid"><input type="hidden" name="repeatId" value="${esc(m.repeatId||'')}"><div class="order-form-intro span2"><span class="tag neutral">${term('Бриф заказа','Тапсырыс брифі','Order brief')}</span><h3>${term('Что нужно сделать?','Не істеу керек?','What needs to be done?')}</h3>${assistLink}<p data-order-tier-description>${custom?term('Опишите задачу и ожидаемый результат. Выберите ближайшую категорию: размер предложит администратор, цену и срок — исполнители.','Тапсырма мен күтілетін нәтижені сипаттаңыз. Ең жақын санатты таңдаңыз: өлшемді әкімші, ал баға мен мерзімді орындаушылар ұсынады.','Describe the task and the expected result. Choose the closest category: an admin proposes the size, performers offer the price and the deadline.'):esc(ui().loc(tier.deliverable))}</p></div><input type="hidden" name="custom" value="${custom?'yes':'no'}">${custom?`<div class="field span2"><label>${term('Категория задачи','Қажетті дағды')}</label><select name="sid" aria-label="${term('Категория задачи','Тапсырма санаты','Task category')}">${d().services.map(s=>`<option value="${s.id}" ${s.id===srv.id?'selected':''}>${esc(ui().loc(s.title))}</option>`).join('')}</select><small class="hint">${term('Откликаться могут исполнители, прошедшие тест выбранной категории. Результат вы принимаете по чек-листу из брифа.','Орындаушыны таңдау үшін сол санаттың дағды тесті ескеріледі. Нәтиженің сол санаттағы қабылдау талаптарына сай екені тексеріледі.')}</small></div>`: `<input type="hidden" name="sid" value="${esc(srv.id)}">`}
  ${formField('title',term('Название заказа','Тапсырыс атауы','Order title'),custom?'':quick?term('Сводка продаж за месяц · DEMO','Айлық сату есебі · DEMO','Monthly sales summary · DEMO'):ui().loc(srv.title)+' — '+(m.level||'M'),'text','required minlength="5" maxlength="130"')}
  ${custom?`<p class="span2">${ui().urgentNote()}</p>`:`<fieldset class="span2 tier-choice"><legend>${term('Размер задачи','Тапсырма өлшемі','Task size')}</legend>${Object.entries(srv.levels).map(([level,details])=>`<div class="payment-option order-tier-option"><input id="order-tier-${level}" type="radio" name="level" value="${level}" ${level===(m.level||'M')?'checked':''} aria-describedby="order-tier-scope-${level}" required><div><label for="order-tier-${level}"><strong>${level} · ${ui().rangeLabel(level)}</strong></label><small id="order-tier-scope-${level}">${esc(ui().loc(details.deliverable))}</small></div></div>`).join('')}</fieldset>`}
  ${custom?`<div class="span2">${ui().exclusions()}</div>`:''}
  ${textarea('brief',term('Что нужно сделать','Не істеу керек','What needs to be done'),example?term('DEMO: подготовьте сводку продаж за месяц и три графика по вымышленной таблице.','DEMO: ойдан алынған кестеден айлық сату есебі мен үш диаграмма дайындаңыз.','DEMO: prepare a monthly sales summary and three charts from a fictional spreadsheet.'):m.repeatId?ui().content(getOrder(m.repeatId)?.brief||''):String(m.brief||''), 'required minlength="25" maxlength="3500" placeholder="'+esc(term('Что нужно получить и из каких исходных данных. Критерии приёмки — в отдельном поле ниже.','Не алу керек және қандай бастапқы деректерден. Қабылдау критерийлері — төмендегі бөлек өрісте.','What you need and from which source data. Acceptance criteria go in the separate field below.'))+'"')}
  ${(()=>{
   const field=([key,ru,kz,en,type])=>{
    const hidden=!custom&&window.SBBrief.limits[srv.id]?.[level]?.[key]===0;
    const constraints=type==='number'?`min="${key==='charts'?0:1}" step="1"`:'maxlength="500"';
    return `<div class="scope-field" data-scope-key="${key}" ${hidden?'hidden':''}>${formField('scope-'+key,term(ru,kz,en),example?sample[key]:getOrderScope(m.repeatId,key),type||'text',constraints+(window.SBBrief.required(srv.id,key)?' required':'')+(hidden?' disabled':''))}<small class="scope-error" role="alert"></small></div>`;
   };
   // Only what the size depends on stays in view; the rest of the parameters open on demand.
   const all=window.SBBrief.fields[srv.id],must=all.filter(([key])=>window.SBBrief.required(srv.id,key)),rest=all.filter(([key])=>!window.SBBrief.required(srv.id,key));
   const filled=rest.some(([key])=>example?sample[key]:getOrderScope(m.repeatId,key));
   return must.map(field).join('')+(rest.length?`<details class="form-more span2 scope-more"${filled?' open':''}><summary>${term('Параметры результата — необязательно','Нәтиже параметрлері — міндетті емес','Deliverable details — optional')}</summary><div class="form-grid">${rest.map(field).join('')}</div></details>`:'');
  })()}
  ${textarea('acceptance',term(`Ваши критерии приёмки — по одному на строку, до ${config.clientCriteria.max}`,`Қабылдау критерийлеріңіз — әр жолға біреуден, ${config.clientCriteria.max}-ға дейін`,`Your acceptance criteria — one per line, up to ${config.clientCriteria.max}`),'','maxlength="1500" rows="4" placeholder="'+esc(term('Например: 50 строк без дубликатов\nИтог по каждому месяцу\nФайл XLSX','Мысалы: қайталанбайтын 50 жол\nӘр ай бойынша қорытынды\nXLSX файлы','For example: 50 rows without duplicates\nA total for each month\nAn XLSX file'))+'"')}<p class="span2 caption criteria-note">${term('Каждая строка — пункт чек-листа. По нему вы примете работу.','Әр жол — чек-лист тармағы. Жұмысты сол бойынша қабылдайсыз.','Each line is a checklist item. You accept the work against it.')}</p>
  <details class="form-more span2"><summary>${term('Дополнительно: цель, формат, материалы, файл — необязательно','Қосымша: мақсат, пішім, материалдар, файл — міндетті емес','More: goal, format, materials, file — optional')}</summary><div class="form-grid">
  ${textarea('goal',term('Цель и контекст','Мақсат пен контекст','Goal and context'),example?term('Сверить месячные продажи','Айлық сатуды салыстыру','Reconcile monthly sales'):'','maxlength="1500" placeholder="'+esc(term('Какую задачу бизнеса это решает? Что изменится, когда работа будет готова?','Қандай бизнес мәселесін шешеміз? Жұмыстан кейін не өзгеруі керек?','What business problem does this solve? What should change once it is done?'))+'"')}
  ${formField('audience',term('Для кого делаем','Кімге арналған','Who is this for?'),example?term('Руководство кафе','Кафе басшылығы','Café management'):'','text','maxlength="1500" placeholder="'+esc(term('Аудитория, рынок, язык, регион','Аудитория, нарық, тіл, аймақ','Audience, market, language, region'))+'"')}
  ${formField('deliverables',term('Формат и объём результата','Нәтиженің форматы мен көлемі','Output format and scope'),example?term('Таблица XLSX и три графика','XLSX кестесі және үш диаграмма','XLSX workbook and three charts'):'','text','maxlength="1500" placeholder="'+esc(term(`Например: таблица XLSX на 1 лист, 30 карточек или сравнение по 5 поставщикам`,`Мысалы: 1 парақты XLSX кестесі, 30 карточка немесе 5 жеткізуші бойынша салыстыру`,`For example: a one-sheet XLSX table, 30 cards or a comparison of 5 suppliers`))+'"')}
  ${textarea('materials',term('Материалы и ориентиры','Материалдар мен мысалдар','Materials and references'),'','maxlength="1500" placeholder="'+esc(term(`Ссылки, примеры, исходные таблицы. Не передавайте пароли и персональные данные.`,`Сілтемелер, мысалдар, бастапқы кестелер. Құпиясөздер мен жеке деректерді бермеңіз.`,`Links, examples, source tables. Do not share passwords or personal data.`))+'"')}
  ${textarea('notes',term('Дополнительные условия','Қосымша шарттар'),'', 'maxlength="2000"')}
  <div class="field span2"><label>${term('Файл с исходными данными (необязательно, до 128 КБ для текстовых файлов)','Бастапқы файл (міндетті емес, мәтіндік файлдар үшін 128 КБ-қа дейін)')}</label><input type="file" name="source" aria-label="${term('Файл с исходными данными','Бастапқы деректер файлы','File with source data')}" accept=".txt,.csv,.md,.tsv"><small class="hint">${term(`В демо загружайте только вымышленные данные. У файлов Excel, PDF и изображений сохраняются только сведения о файле, не содержимое.`,`Демода тек ойдан шығарылған деректерді жүктеңіз. Екілік файлдар үшін тек метадеректер сақталады.`,`In the demo, upload fictional data only. For Excel, PDF and image files only the file details are kept, not the content.`)}</small></div>
  </div></details>
  ${publishConsents(quick,custom)}
  ${actions(term('Опубликовать','Жариялау','Publish'))}<button type="button" class="btn btn-line" data-action="save-draft">${term('Сохранить черновик','Нобайды сақтау','Save draft')}</button></form>`;break;
 }
 case 'pay':{
  // One sheet: the chosen offer (or the order already waiting for payment), the receipt, at most two consents, one button.
  const o=getOrder(m.oid);if(!o)return '';
  const offer=m.pick?window.SBData.offers(o.id).find(item=>item.performerId===m.pick):null;
  const picking=!!offer&&o.status==='accepted_by_performer'&&o.businessId===uid;
  if(!picking&&!(o.status==='awaiting_payment'&&window.SBData.canPay(o,uid)))return '';
  const performerId=picking?offer.performerId:o.performerId,price=picking?offer.price:o.price,days=picking?offer.days:o.targetWorkingDays;
  const approval=picking&&getUser()?.companyMembership?.role==='employee';
  const q=window.SBModel.calculate(price),w=config.withholding;
  title=approval?term('Выбор исполнителя','Орындаушыны таңдау','Choosing a performer'):term('Выбор и оплата · DEMO','Таңдау және төлем · DEMO','Choose and pay · DEMO');
  const line=(label,value,cl='',sign='')=>`<div class="ckf-ln ${cl}"><span>${label}</span><i aria-hidden="true"></i><b>${sign}${money(value)}</b></div>`;
  const receipt=`<section class="ckf-receipt" data-receipt-pay data-customer-total="${q.clientTotal}" aria-label="${term('Чек','Чек','Receipt')}"><header><span>${term('Чек заказа','Тапсырыс чегі','Order receipt')}</span><span class="ck-demo">DEMO</span></header>
   ${line(term('Клиент платит','Клиент төлейді','The client pays'),q.clientTotal,'is-total')}
   ${line(term('Сбор SkillBridge · 19,05 %','SkillBridge алымы · 19,05 %','SkillBridge fee · 19.05%'),q.commission,'','−')}
   ${line(term(`Удержания по ГПХ · ${ui().rate(w.total)}`,`Шарт бойынша ұстап қалулар · ${ui().rate(w.total)}`,`Withholdings · ${ui().rate(w.total)}`),q.socialPayment,'','−')}
   <div class="ckf-stub">${line(term('Исполнителю на карту','Орындаушының картасына','To the performer\'s card'),q.performerNet,'is-net')}</div>
   <p class="ckf-note">${term('DEMO: деньги не списываются. На пилоте клиент платит исполнителю после приёмки, сбор SkillBridge — отдельным счётом. Резерв оплаты — только на платформе, с 7-го месяца плана, не подтверждён.','DEMO: ақша алынбайды. Пилотта клиент орындаушыға қабылдаудан кейін төлейді, SkillBridge алымы — бөлек шотпен. Төлем резерві — тек платформада, жоспардың 7-айынан, расталмаған.','DEMO: no money is charged. In the pilot the client pays the performer after acceptance and the SkillBridge fee is invoiced separately. A payment reserve exists only on the platform, from month 7 of the plan, not confirmed.')}</p></section>`;
  const person=window.SBData.user(performerId);
  const who=`<div class="ckf-who"><p class="ckf-id ck-mono">${esc(ui().orderDisplayId(o.id))}</p><h3>${esc(ui().orderTitle(o))}</h3><p>${term('Исполнитель','Орындаушы','Performer')}: <strong>${esc(ui().displayName(person))}</strong> · ${term(`срок ${esc(ui().timing(days))} с оплаты`,`мерзімі төлемнен бастап ${esc(ui().timing(days))}`,`deadline ${esc(ui().timing(days))} from payment`)}</p></div>`;
  if(approval){body=`${who}${receipt}<form data-form="pay" class="ckf-form"><input type="hidden" name="oid" value="${esc(o.id)}"><input type="hidden" name="pick" value="${esc(performerId)}"><p class="ckf-lead">${term('Покупку согласует руководитель компании, оплату проводит он.','Сатып алуды компания басшысы келіседі, төлемді сол жүргізеді.','The company manager approves the purchase and pays.')}</p><div class="modal-footer ckf-foot"><button type="button" class="btn btn-line" data-action="close-modal">${term('Отмена','Болдырмау','Cancel')}</button><button class="btn btn-primary" type="submit">${term('Выбрать и отправить на согласование','Таңдап, келісуге жіберу','Choose and send for approval')}</button></div></form>`;break;}
  const docs=window.SBData.documentsAccepted(o);
  body=`${who}${receipt}<form data-form="pay" class="ckf-form"><input type="hidden" name="oid" value="${esc(o.id)}"><input type="hidden" name="pick" value="${picking?esc(performerId):''}">
  <fieldset class="ckf-methods"><legend>${term('Способ оплаты','Төлем тәсілі','Payment method')}</legend><label><input type="radio" name="provider" value="card" checked><span>${term('Карта · DEMO','Карта · DEMO','Card · DEMO')}</span></label><label><input type="radio" name="provider" value="invoice"><span>${term('Счёт · DEMO','Шот · DEMO','Invoice · DEMO')}</span></label></fieldset>
  <fieldset class="ckf-consents" data-consents><legend class="sr-only">${term('Согласия','Келісімдер','Consents')}</legend>
  <div class="ckf-check"><input id="checkout-representative" name="representative" type="checkbox" required><span><label for="checkout-representative">${term('Документы готовит SkillBridge: договор с исполнителем, акт и расчёт удержаний. Я подписываю их и сам подаю форму 200.00; налоговый агент — я. SkillBridge — мой представитель по документам.','Құжаттарды SkillBridge дайындайды: орындаушымен шарт, акт және ұстап қалулар есебі. Мен оларға қол қойып, 200.00 нысанын өзім тапсырамын; салық агенті — мен. SkillBridge — құжаттар бойынша өкілім.','SkillBridge prepares the documents: the contract with the performer, the act and the withholding calculation. I sign them and file form 200.00 myself; I am the tax agent. SkillBridge is my representative for the documents.')}</label> <details class="ckf-more"><summary>${term('Подробнее','Толығырақ','Details')}</summary><p>${term('Назначаю SkillBridge своим уполномоченным представителем: SkillBridge готовит договор с исполнителем, акт, расчёт удержаний и данные для формы 200.00. Я подтверждаю документы, подаю форму сам или через бухгалтера и остаюсь налоговым агентом. В демо это образец; в ручном пилоте документы SkillBridge готовит вручную.','SkillBridge-ті уәкілетті өкіл етіп тағайындаймын: платформа орындаушымен шартты, актіні, ұстап қалулар есебін және 200.00 нысанына арналған деректерді дайындайды. Мен құжаттарды растаймын, нысанды өзім немесе бухгалтер арқылы тапсырамын және салық агенті болып қаламын. Демода — үлгі; қолмен жүргізілетін пилотта құжаттарды SkillBridge қолмен дайындайды.','I appoint SkillBridge as my authorised representative: SkillBridge prepares the contract with the performer, the act, the withholding calculation and the data for form 200.00. I confirm the documents, file the form myself or through my accountant, and remain the tax agent. In the demo this is a sample; in the manual pilot SkillBridge prepares the documents by hand.')}</p></details></span></div>
  </fieldset>
  <details class="ckf-more ckf-brief"><summary>${term('Бриф и чек-лист, которые фиксируются при оплате','Төлем кезінде бекітілетін бриф пен чек-лист','The brief and checklist fixed at payment')}</summary><p>${ui().clientCopy(o.brief)}</p><ol>${ui().loc(window.SBData.criteriaFor(o)).map(item=>'<li>'+esc(item)+'</li>').join('')}</ol></details>
  <div class="modal-footer ckf-foot"><button type="button" class="btn btn-line" data-action="close-modal">${term('Отмена','Болдырмау','Cancel')}</button><button class="btn btn-primary ckf-pay" type="submit">${term('Подтвердить DEMO-оплату','DEMO төлемді растау','Confirm DEMO payment')} · ${money(q.clientTotal)}</button></div></form>`;break;
 }
 case 'reject-decision':{
  title=term('Укажите причину решения','Шешім себебін көрсетіңіз','Explain the decision');
  body=`<form data-form="reject-decision"><input type="hidden" name="kind" value="${esc(m.kind)}"><input type="hidden" name="target" value="${esc(m.target)}">${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1200"')}${actions(term('Сохранить решение','Шешімді сақтау','Save decision'))}</form>`;break;
 }
 case 'dispute-response':{
  title=term('Ответить на спор','Дауға жауап беру','Respond to dispute');
  body=`<form data-form="dispute-response"><input type="hidden" name="oid" value="${esc(m.oid)}">${textarea('reason',term('Опишите свою позицию','Өз ұстанымыңызды жазыңыз','Explain your response'),'','required minlength="14" maxlength="1500"')}${actions(term('Сохранить ответ','Жауапты сақтау','Save response'))}</form>`;break;
 }
 case 'scope-decision':{
  title=term('Рассмотреть изменение объёма','Көлем өзгерісін қарау','Review scope change');
  body=`<form data-form="scope-decision"><input type="hidden" name="oid" value="${esc(m.oid)}"><input type="hidden" name="index" value="${esc(m.index)}"><label class="field">${term('Решение','Шешім','Decision')}<select name="decision"><option value="new_case">${term('Предложить отдельный заказ','Бөлек тапсырыс ұсыну','Recommend a separate order')}</option><option value="declined">${term('Отклонить запрос','Сұрауды қабылдамау','Decline request')}</option></select></label>${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1200"')}${actions(term('Сохранить решение','Шешімді сақтау','Save decision'))}</form>`;break;
 }
 case 'clarify':{
  title=term('Запросить уточнение','Нақтылау сұрау','Request clarification');
  body=`<form data-form="clarify"><input type="hidden" name="oid" value="${esc(m.oid)}">${textarea('questions',term('Вопросы: по одному на строку','Сұрақтар: әр жолға бір сұрақ','Questions, one per line'),'','required maxlength="4000"')}${actions(term('Отправить вопросы','Сұрақтарды жіберу','Send questions'))}</form>`;break;
 }
 case 'clarify-answer':{
  const o=getOrder(m.oid);if(o.businessId!==uid||o.status!=='clarification_pending')return '';
  title=term('Ответить и обновить бриф','Жауап беріп, брифті жаңарту','Answer and update the brief');
  body=`<form data-form="clarify-answer" class="form-grid"><input type="hidden" name="oid" value="${esc(m.oid)}">${o.clarifications.at(-1).questions.map((question,index)=>textarea('answer-'+index,question,'','required maxlength="1000"')).join('')}${formField('title',term('Название','Атауы','Title'),o.title,'text','required maxlength="130"')}${textarea('brief',term('Обновлённый бриф','Жаңартылған бриф','Updated brief'),o.brief,'required maxlength="3500"')}${textarea('deliverables',term('Формат результата','Нәтиже пішімі','Deliverable format'),o.briefDetails?.deliverables||'','maxlength="1500"')}${o.structuredBrief?window.SBBrief.fields[o.serviceId].map(([key,ru,kz,en,type])=>formField('scope-'+key,term(ru,kz,en),o.structuredBrief[key]||'',type||'text','required maxlength="500"')).join(''):''}${actions(term('Отправить бриф на проверку','Брифті тексеруге жіберу','Resubmit brief'))}</form>`;break;
 }
 case 'brief-decision':{
  title=term('Проверить объём брифа','Бриф көлемін тексеру','Review brief scope');
  body=`<form data-form="brief-decision"><input type="hidden" name="oid" value="${esc(m.oid)}"><label class="field">${term('Решение','Шешім','Decision')}<select name="decision"><option value="yes">${term('Подтвердить','Растау','Approve')}</option><option value="no">${term('Отклонить','Қабылдамау','Decline')}</option></select></label>${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1200"')}${actions(term('Сохранить решение','Шешімді сақтау','Save decision'))}</form>`;break;
 }
 case 'coordinator-quote':{
  const o=getOrder(m.oid);title=term('Размер задачи','Тапсырма өлшемі','Task size');
  body=`<p>${term('Помощник предлагает размер, спорные случаи решает администратор. Цену и срок предложат исполнители в откликах.','Көмекші өлшемді ұсынады, даулы жағдайды әкімші шешеді. Баға мен мерзімді орындаушылар өтінімдерінде ұсынады.','The assistant suggests the size and the admin settles unclear cases. Performers offer the price and the deadline.')}</p><form data-form="coordinator-quote" class="form-grid"><input type="hidden" name="oid" value="${esc(o.id)}"><label>${term('Размер','Өлшем','Size')}<select name="level">${config.levels.map(level=>`<option value="${level}" ${level===o.level?'selected':''}>${level} · ${ui().rangeLabel(level)}</option>`).join('')}</select></label>${actions(term('Предложить размер','Өлшемді ұсыну','Propose the size'))}</form>`;break;
 }
 case 'case-contract':{
  const o=getOrder(m.oid);title=term('Ваш отклик','Өтініміңіз','Your offer');
  const agreed=window.SBData.performerAgreement(uid),price=service(o.serviceId).levels[o.level].price,client=window.SBData.user(o.businessId);
  const agreement=agreed?`<div class="ckf-agreed" data-agreement-accepted><input type="hidden" name="signed" value="on"><p>${term(`Соглашение исполнителя принято ${esc(ui().date(agreed.at))}: отклик отправляется по нему — договор ГПХ с клиентом, расчёт удержаний готовит SkillBridge.`,`Орындаушы келісімі ${esc(ui().date(agreed.at))} қабылданған: өтінім соған сай жіберіледі — клиентпен азаматтық-құқықтық шарт, ұстап қалулар есебін SkillBridge дайындайды.`,`Performer agreement accepted ${esc(ui().date(agreed.at))}: the offer is sent under it — a civil-law contract with the client; SkillBridge prepares the withholding calculation.`)}</p><details class="ckf-more"><summary>${term('Условия','Шарттар','Terms')}</summary>${contractClauses(o)}</details></div>`
   :`<fieldset class="ckf-consents" data-consents><legend class="sr-only">${term('Соглашение исполнителя','Орындаушы келісімі','Performer agreement')}</legend><div class="ckf-check"><input id="f-signed" type="checkbox" name="signed" required><span><label for="f-signed">${term('Принимаю соглашение исполнителя: беру задачи по договору ГПХ с клиентом, расчёт удержаний готовит SkillBridge. Спрашиваем один раз — дальше отклики отправляются по нему.','Орындаушы келісімін қабылдаймын: тапсырмаларды клиентпен азаматтық-құқықтық шарт бойынша аламын, ұстап қалулар есебін SkillBridge дайындайды. Бір рет сұраймыз — кейінгі өтінімдер соған сай жіберіледі.','I accept the performer agreement: I take tasks under a civil-law contract with the client; SkillBridge prepares the withholding calculation. Asked once; later offers are sent under it.')}</label> <details class="ckf-more"><summary>${term('Условия','Шарттар','Terms')}</summary>${contractClauses(o)}</details></span></div></fieldset>`;
  body=`<p class="ckf-tag"><span class="ck-demo">DEMO</span> ${term('не юридический документ','заңдық құжат емес','not a legal document')}</p><div class="ckf-who"><p class="ckf-id ck-mono">${esc(ui().orderDisplayId(o.id))}</p><h3>${esc(ui().orderTitle(o))}</h3><p>${esc(ui().companyName(client)||ui().displayName(client)||'')} · ${esc(ui().loc(service(o.serviceId)?.title))} · ${o.level} · ${term('цена клиента','клиент бағасы','client price')} ${ui().rangeLabel(o.level)}</p></div><details class="ckf-more ckf-brief"><summary>${term('Бриф','Бриф','Brief')}</summary><p>${ui().clientCopy(o.brief)}</p></details>
  <form data-form="case-contract" class="ckf-form"><input type="hidden" name="oid" value="${esc(o.id)}"><div class="ckf-pair">${formField('offerPrice',term('Цена для клиента, ₸','Клиентке баға, ₸','Price for the client, ₸'),String(price),'number',`min="${Math.max(config.minOrderPrice,config.ranges[o.level][0])}" max="${config.ranges[o.level][1]}" step="1" required inputmode="numeric" data-offer-price`)}${formField('offerDays',term('Срок, рабочих дней с оплаты','Мерзім, төлемнен бастап жұмыс күндері','Deadline, working days after payment'),String(config.deadlineGuide[o.level][1]),'number',`min="1" max="${config.offerDaysMax[o.level||'M']}" step="1" required inputmode="numeric"`)}</div><p class="ckf-hint">${esc(ui().deadlineGuide(o.level))}</p><div data-offer-net>${offerReceipt(price)}</div>${agreement}<div class="modal-footer ckf-foot"><button type="button" class="btn btn-line" data-action="close-modal">${term('Отмена','Болдырмау','Cancel')}</button><button class="btn btn-primary" type="submit">${term('Отправить отклик','Өтінім жіберу','Send the offer')}</button></div></form>`;break;
 }
 case 'offer-sent':{
  const o=getOrder(m.oid),offer=window.SBData.offers(o.id).find(item=>item.performerId===uid);if(!offer)return '';
  const client=window.SBData.user(o.businessId),net=window.SBModel.calculate(offer.price).performerNet;
  title=term('Отклик отправлен','Өтінім жіберілді','Offer sent');
  body=`<div class="ckf-done" role="status" data-offer-sent><span class="ckf-tick" aria-hidden="true">${ui().ico('check')}</span><div><p class="ckf-id ck-mono">${esc(ui().orderDisplayId(o.id))}</p><h3>${term(`${esc(ui().companyName(client)||ui().displayName(client)||'Клиент')} видит ваш отклик`,`${esc(ui().companyName(client)||ui().displayName(client)||'Клиент')} өтініміңізді көреді`,`${esc(ui().companyName(client)||ui().displayName(client)||'The client')} sees your offer`)}</h3><p>${term(`Цена ${money(offer.price)}, срок ${esc(ui().timing(offer.days))} с оплаты. Вам на карту при этой цене — ${money(net)} после приёмки (DEMO).`,`Баға ${money(offer.price)}, мерзімі төлемнен бастап ${esc(ui().timing(offer.days))}. Осы бағада картаңызға — қабылдаудан кейін ${money(net)} (DEMO).`,`Price ${money(offer.price)}, deadline ${esc(ui().timing(offer.days))} from payment. To your card at this price: ${money(net)} after acceptance (DEMO).`)}</p><p>${(()=>{const until=window.SBData.stepWindow(o)?.until;return until?term(`Клиент выбирает исполнителя до ${esc(ui().date(until))}. Мы сообщим о решении.`,`Клиент орындаушыны ${esc(ui().kzUntil(ui().date(until)))} таңдайды. Шешім туралы хабарлаймыз.`,`The client chooses a performer by ${esc(ui().date(until))}. We will let you know.`):term('Клиент выбирает исполнителя. Мы сообщим о решении.','Клиент орындаушыны таңдайды. Шешім туралы хабарлаймыз.','The client is choosing a performer. We will let you know.');})()}</p><p>${term('Отклик лежит в «Мои задачи» → «Отклики».','Өтінім «Менің тапсырмаларым» → «Өтінімдер» бөлімінде.','The offer is in “My tasks” → “Offers”.')}</p></div></div>${(()=>{const next=ui().nextDemoActor(o);return next&&next.role==='business'?`<aside class="info demo-handoff" data-offer-handoff><strong><span class="ck-demo">DEMO</span> ${term('Дальше ход клиента','Енді кезек — клиентте','Next step: the client')}</strong><span>${esc(ui().displayName(next))}</span><button type="button" class="btn btn-line btn-sm" data-action="continue-as" data-oid="${esc(o.id)}" data-uid="${esc(next.id)}">${term('Продолжить как клиент','Клиент ретінде жалғастыру','Continue as client')}</button></aside>`:'';})()}<div class="modal-footer ckf-foot"><button type="button" class="btn btn-line" data-action="navigate" data-route="opportunities">${term('Найти ещё задачи','Тағы тапсырма табу','Find more tasks')}</button><button type="button" class="btn btn-primary" data-action="navigate" data-route="mytasks" data-seg="offers">${term('Мои задачи','Менің тапсырмаларым','My tasks')}</button></div>`;break;
 }
 case 'test':{
  const srv=service(m.sid);if(!srv)return '';
  const questions=window.SBTestBank[m.sid];title=term('Тест категории','Санат тесті','Category test');wide=true;
  if(!Array.isArray(questions)||!questions.length){body=`<p class="warn">${term('Тест не загрузился. Обновите страницу и попробуйте снова.','Тест жүктелмеді. Бетті жаңартып, қайта көріңіз.','The test did not load. Refresh the page and try again.')}</p>`;break;}
  body=`<div class="assessment-intro"><span class="tag neutral">${esc(ui().loc(window.SBCatalog.departments.find(item=>item.id===srv.skillGroup)?.title||srv.title))}</span><h3>${term('Как бы вы поступили в работе?','Жұмыста қалай әрекет етер едіңіз?','How would you handle the work?')}</h3><p>${term(...(window.SBAssessments?.introText(questions.length)??['Шесть ситуаций из работы. Нужно пять верных ответов; объяснения — после отправки.','Жұмыстан алты жағдай. Бес дұрыс жауап керек; түсіндірмелер — жібергеннен кейін.','Six work situations. Five correct answers pass; explanations follow.']))}</p></div><form data-form="skill-test" class="assessment-form"><input type="hidden" name="sid" value="${esc(m.sid)}"><div class="assessment-progress"><span id="assessment-progress-label" aria-live="polite">${term('Отвечено','Жауап берілді','Answered')}: 0 / ${questions.length}</span><progress id="assessment-progress" value="0" max="${questions.length}" aria-labelledby="assessment-progress-label"></progress></div>
  ${questions.map((question,i)=>`<fieldset class="assessment-question"><legend><span>${i+1} / ${questions.length}</span> ${esc(ui().loc(question.q))}</legend><p class="assessment-scenario">${esc(ui().loc(question.scenario))}</p><div class="assessment-options">${question.a.map((answer,j)=>[answer,j]).sort((x,y)=>((x[1]*7+i*3+m.sid.length)%5)-((y[1]*7+i*3+m.sid.length)%5)).map(([answer,j])=>`<label><input type="radio" name="q${i}" value="${j}" required><span>${esc(ui().loc(answer))}</span></label>`).join('')}</div></fieldset>`).join('')}${textarea('practical',term('Практика: опишите решение первой ситуации своими словами','Практика: бірінші жағдайдың шешімін өз сөзіңізбен жазыңыз','Practical task: explain your solution to the first scenario in your own words'),'','required minlength="20" maxlength="1500"')}${actions(term('Проверить ответы','Жауаптарды тексеру','Review my answers'))}</form>`;break;
 }
 case 'test-result':{
  const questions=window.SBTestBank[m.sid],result=m.result;title=term('Результат проверки','Тексеру нәтижесі','Assessment result');wide=true;
  body=`<div class="assessment-result ${result.passed?'passed':'retry'}"><span class="assessment-score">${result.score} / ${result.total}</span><div><h3>${result.passed?term('Хорошая работа!','Жарайсыз!','Well done!'):term('Есть что разобрать','Талқылайтын тұстар бар','Let’s review a few points')}</h3><p>${result.passed?term('Тест пройден. Категория откроется, когда администратор примет ваш практический ответ.','Тесттен өттіңіз. Қолжетімділік үшін әкімші практикалық жауапты растауы керек.','You passed. The category opens once the admin accepts your practical answer.'):term(...(window.SBAssessments?.retryText(result.total)??['Нужно три верных ответа. Прочитайте пояснения и попробуйте ещё раз.','Өту үшін үш дұрыс жауап қажет. Түсіндірмелерді оқып, қайта байқап көріңіз.','You need three correct answers. Read the explanations and try again.']))}</p></div></div>${ui().qaContactCard()}${result.passed&&!m.noReview?`<aside class="info demo-handoff" data-test-handoff><strong><span class="ck-demo">DEMO</span> ${term('Дальше ход администратора','Енді кезек — әкімшіде','Next step: the admin')}</strong><span>${term('Он проверит практический ответ — обычно до 1 рабочего дня. После этого откроются задачи размера S.','Ол практикалық жауапты тексереді — әдетте 1 жұмыс күніне дейін. Содан кейін S өлшемді тапсырмалар ашылады.','They check the practical answer, usually within 1 working day. Then size S tasks open.')}</span><button type="button" class="btn btn-line btn-sm" data-action="handoff-admin">${term('Продолжить как администратор','Әкімші ретінде жалғастыру','Continue as admin')}</button></aside>`:''}${result.passed?'':`<p class="info" data-test-retry>${term(`Какие ответы неверны — отмечено ниже; верные варианты не показываем, чтобы тест оставался честным. Следующая попытка — ${ui().dueDate(result.retryAt||window.SBData.testRetryAt(uid,m.sid))}, вопросы будут другие.`,`Қай жауаптар қате екені төменде белгіленген; дұрыс нұсқаларды тест адал болуы үшін көрсетпейміз. Келесі әрекет — ${ui().dueDate(result.retryAt||window.SBData.testRetryAt(uid,m.sid))}, сұрақтар басқа болады.`,`The wrong answers are marked below; we do not show the right options so the test stays fair. Next attempt: ${ui().dueDate(result.retryAt||window.SBData.testRetryAt(uid,m.sid))}, with different questions.`)}</p>`}<div class="assessment-review">${questions.map((question,i)=>{const ok=m.answers[i]===question.correct;return `<details><summary><span class="tag ${ok?'':'danger'}">${ok?'✓':'✕'} ${i+1}</span> ${esc(ui().loc(question.q))}${ok?'':` <span class="sr-only">${term('неверно','қате','wrong')}</span>`}</summary><div><p><strong>${term('Ваш ответ','Сіздің жауабыңыз','Your answer')}</strong><br>${esc(ui().loc(question.a[m.answers[i]]))}</p>${result.passed&&!ok?`<p><strong>${term('Рекомендуемый подход','Ұсынылатын тәсіл','Recommended approach')}</strong><br>${esc(ui().loc(question.a[question.correct]))}</p>`:''}${result.passed||ok?`<p class="assessment-explanation">${esc(ui().loc(question.explanation))}</p>`:`<p class="assessment-explanation">${term('Ответ неверный. Перечитайте ситуацию: что именно просит клиент и что можно проверить цифрой.','Жауап қате. Жағдайды қайта оқыңыз: клиент нақты не сұрайды және нені санмен тексеруге болады.','This answer is wrong. Reread the situation: what exactly the client asks and what can be checked with a number.')}</p>`}</div></details>`;}).join('')}</div><div class="modal-footer">${result.passed?`<button type="button" class="btn btn-primary" data-action="navigate" data-route="opportunities">${term('Дальше: задачи, которые откроются','Әрі қарай: ашылатын тапсырмалар','Next: the tasks that will open')}</button>`:`<button type="button" class="btn btn-primary" data-action="navigate" data-route="screening">${term('К тестам категорий','Санат тесттеріне','Back to category tests')}</button>`}</div>`;break;
 }
 case 'qa-contact':{
  title=term('Связь с администратором · DEMO','Әкімшімен байланыс · DEMO','Contact the admin · DEMO');const recent=d().activityLog.find(entry=>entry.type==='demo_qa_call'&&entry.actorId===uid);
  body=`<div class="qa-chat-preview"><div class="qa-chat-person"><span>${ui().ico('user')}</span><div><strong>${term('Администратор SkillBridge','SkillBridge әкімшісі','SkillBridge admin')}</strong><small>${term('Макет диалога WhatsApp','WhatsApp диалогының макеті','WhatsApp conversation mockup')}</small></div></div><p>${term('Здравствуйте! На созвоне разберём ваш тест, обсудим рабочий подход и ответим на вопросы о заданиях. Подготовьте пример работы и вопросы, которые хотите обсудить.','Сәлеметсіз бе! Қоңырауда тестіңізді талқылап, жұмыс тәсілі мен тапсырмаларға қатысты сұрақтарға жауап береміз. Жұмыс мысалы мен сұрақтарыңызды дайындаңыз.','Hello! On the call we can review your assessment, discuss your approach and answer questions about tasks. Prepare a work sample and any questions you want to cover.')}</p></div><p class="hint">${term('Это демо: WhatsApp не откроется, сообщение никуда не уйдёт, настоящий созвон не назначится.','Бұл демонстрация. WhatsApp ашылмайды, менеджерге хабар жіберілмейді, нақты қоңырау белгіленбейді.','This is a demo: WhatsApp will not open, no message is sent and no real call is booked.')}</p>${recent?`<div class="info">${term('Последняя демо-заявка сохранена','Соңғы демо өтінім сақталды','Latest demo request saved')} · ${ui().date(recent.createdAt)}</div>`:''}<form data-form="qa-call" class="form-grid"><input type="hidden" name="requestId" value="${esc(m.requestId)}"><div class="field span2"><label for="qa-slot">${term('Когда удобнее созвониться?','Қай уақытта қоңырау ыңғайлы?','When would a call suit you?')}</label><select id="qa-slot" name="slot"><option value="morning">${term('Утром','Таңертең','Morning')}</option><option value="afternoon">${term('Днём','Күндіз','Afternoon')}</option><option value="evening">${term('Вечером','Кешке','Evening')}</option></select></div>${textarea('note',term('Что хотите обсудить?','Нені талқылағыңыз келеді?','What would you like to discuss?'),'','maxlength="500"')}${actions(term('Сохранить демо-заявку на созвон','Қоңырауға демо өтінімді сақтау','Save demo call request'))}</form>`;break;
 }
 case 'qa-call-saved':{
  title=term('Демо-заявка сохранена','Демо өтінім сақталды','Demo request saved');
  body=`<div class="qa-saved"><span>${ui().ico('check')}</span><h3>${term('Можно готовиться к разговору','Әңгімеге дайындалуға болады','Time to get ready for the call')}</h3><p>${term('В демо на этом всё. Дальше вы бы договорились с администратором о времени и вместе обсудили результаты.','Демо сценарийдегі келесі қадам — әкімшімен нақты уақытты келісіп, нәтижелерді бірге талқылау.','That is where the demo stops. Next, you would agree a time with the admin and go through your results together.')}</p><p class="hint">${term('Предпочтение сохранено только в этом браузере. Никому не отправлено.','Қалауыңыз тек осы браузерде сақталды. Ешкімге жіберілген жоқ.','Your preference is saved in this browser only. Nothing has been sent.')}</p><a href="#/screening" class="btn btn-primary" data-action="navigate" data-route="screening">${ui().t('screening')}</a></div>`;break;
 }
 case 'assign':{
  const o=getOrder(m.oid);title=term('Сравните отклики и выберите исполнителя','Өтінімдерді салыстырып, орындаушыны таңдаңыз','Compare the offers and choose a performer');wide=true;
  const sort=['price','days','rating'].includes(m.sort)?m.sort:'time';
  const list=[...window.SBData.offers(o.id)].reverse().map(offer=>{const person=window.SBData.user(offer.performerId);return {offer,person,record:person&&window.SBData.categoryRecord(person.id,o.serviceId),standing:person&&window.SBData.performerStanding(person.id)};}).filter(({person})=>person?.role==='performer'&&person.available&&window.SBData.qualification(person.id,o.serviceId));
  if(sort!=='time')list.sort((a,b)=>sort==='days'?a.offer.days-b.offer.days||a.offer.price-b.offer.price:sort==='rating'?(b.record.rating??0)-(a.record.rating??0)||a.offer.price-b.offer.price:a.offer.price-b.offer.price||a.offer.days-b.offer.days);
  const percent=value=>value===null?'—':Math.round(value*100)+'%';
  const columns=[term('Цена для вас','Сіз үшін баға','Price for you'),term('Срок с оплаты','Төлемнен бастап мерзім','Working days from payment'),term('Уровень','Деңгей','Level'),term('Принято в категории','Санатта қабылданғаны','Accepted in category'),term('В срок','Мерзімінде','On time'),term('Без доработки','Түзетусіз','No revision'),term('Оценка в этой категории','Осы санаттағы рейтинг','Rating in this category')];
  const describe=({offer,person,record,standing})=>{
   const limit=window.SBData.repeatLimitReached(o.businessId,person.id,o.serviceId),busy=!window.SBData.canTake(person.id,o.id);
   const cells=[money(offer.price),term(`${offer.days} раб. дн.`,`${offer.days} жұм. күні`,offer.days===1?'1 working day':`${offer.days} working days`),String(window.SBData.accessLevel(person.id,o.serviceId)),String(record.accepted.length),percent(record.onTime),percent(record.firstPass),record.rating===null?'—':'★ '+new Intl.NumberFormat(ui().numericLocale(),{minimumFractionDigits:1,maximumFractionDigits:1}).format(record.rating)];
   return `<label class="checkout-option offer-option offer-compare-row"><input type="radio" name="performerId" value="${esc(person.id)}" required ${limit||busy?'disabled':''} ${m.pick===person.id&&!limit&&!busy?'checked':''} data-offer-choice data-name="${esc(person.name)}" data-price="${esc(ui().money(offer.price))}" data-days="${esc(String(offer.days))}"><span class="offer-main"><strong>${esc(person.name)}</strong><small>${term('Тест этой категории пройден','Осы санаттың тесті тапсырылған','Passed the test of this category')}${limit?' · '+esc(window.SBMessages.render('repeatLimit')):busy?' · '+term('сейчас занят: лимит активных задач','қазір бос емес: белсенді тапсырмалар шегі','busy now: active-task limit'):''}</small>${record.recentMarks?`<small class="offer-mark" data-offer-mark>${term(`за ${config.failureMarkDays} дней: срыв срока или отказ — ${record.recentMarks}`,`${config.failureMarkDays} күнде: мерзімді бұзу немесе бас тарту — ${record.recentMarks}`,`in ${config.failureMarkDays} days: missed deadline or refusal — ${record.recentMarks}`)}</small>`:''}</span>${cells.map((value,index)=>`<span class="offer-cell${index<2?' is-key':''}" data-label="${esc(columns[index])}">${esc(value)}</span>`).join('')}</label>`;
  };
  const sorter=(key,label)=>`<button type="button" class="btn btn-sm ${sort===key?'btn-dark':'btn-line'}" data-action="sort-offers" data-oid="${esc(o.id)}" data-sort="${key}" aria-pressed="${sort===key}">${label}</button>`;
  body=`<div class="info">${esc(ui().orderDisplayId(o.id))} · ${esc(ui().loc(service(o.serviceId)?.title))} · ${o.level} · ${ui().rangeLabel(o.level)}</div>
 ${list.length?`<div class="offer-sort"><span>${term('Сортировка','Сұрыптау','Sort by')}:</span>${sorter('time',term('по времени отклика','өтінім уақыты бойынша','time of offer'))}${sorter('price',term('по цене','баға бойынша','price'))}${sorter('days',term('по сроку','мерзім бойынша','deadline'))}${sorter('rating',term('по рейтингу','рейтинг бойынша','rating'))}</div><form data-form="assign"><input type="hidden" name="oid" value="${esc(o.id)}"><fieldset class="checkout-methods offer-list offer-compare"><legend>${term('Отклики с ценой и сроком','Бағасы мен мерзімі көрсетілген өтінімдер','Offers with price and deadline')}</legend><div class="offer-compare-head" aria-hidden="true"><span>${term('Исполнитель','Орындаушы','Performer')}</span>${columns.map(label=>`<span>${label}</span>`).join('')}</div>${list.map(describe).join('')}</fieldset><p class="caption">${term('Показатели — по принятым задачам в этой категории. Цена полная, сбор внутри. Исполнителя выбираете вы.','Көрсеткіштер — осы санатта қабылданған тапсырмалар бойынша. Баға толық, алым ішінде. Орындаушыны өзіңіз таңдайсыз.','Figures count accepted tasks in this category. The price is full, fee inside. You choose the performer.')}</p><p class="offer-pick" data-offer-pick aria-live="polite">${term('Выберите отклик — здесь появятся сумма и срок.','Өтінімді таңдаңыз — сома мен мерзім осында шығады.','Choose an offer: the total and the deadline appear here.')}</p>${actions(term('Выбрать','Таңдау','Choose')).replace('type="submit"','type="submit" disabled')}</form>`:warn(term('Откликов пока нет.','Әзірге өтінім жоқ.','No offers yet.'))}`;break;
 }
 case 'acceptance':{
  const o=getOrder(m.oid),criteria=ui().loc(window.SBData.criteriaFor(o)),canRevise=window.SBData.customerRevisions(o)<config.freeRevisions,own=index=>o.keyCriteria?.[index]?.client?` <em class="own-criterion">${term('ваш критерий','сіздің критерийіңіз','your criterion')}</em>`:'';
  title=term('Приёмка по чек-листу','Чек-лист бойынша қабылдау','Acceptance by checklist');wide=true;
  // The checklist opens the payout: the amounts are the order's own split, the same as on the order page.
  const quote=window.SBData.chargeQuote(o),sum=value=>ui().money(value),n=criteria.length;
  const lockedNote=term(`Отметьте все пункты (${n}) — и выплата откроется. DEMO: деньги не переводятся.`,`Барлық тармақ (${n}) белгіленгенде төлемақы ашылады. DEMO: ақша қозғалмайды.`,`Tick all ${n} items and the payout opens. DEMO: no money moves.`);
  const openNote=term(`Все пункты выполнены. После «Принять результат»: ${sum(quote.performerNet)} — исполнителю, ${sum(quote.socialPayment)} — удержания в бюджет, ${sum(quote.commission)} — сбор SkillBridge. DEMO: симуляция.`,`Барлық тармақ орындалды. «Нәтижені қабылдау» батырмасынан кейін: ${sum(quote.performerNet)} — орындаушыға, ${sum(quote.socialPayment)} — бюджетке ұстап қалулар, ${sum(quote.commission)} — SkillBridge алымы. DEMO: симуляция.`,`All items are met. After "Accept result": ${sum(quote.performerNet)} to the performer, ${sum(quote.socialPayment)} withholdings to the budget, ${sum(quote.commission)} SkillBridge fee. DEMO: simulated.`);
  body=`<div class="info">${esc(ui().orderDisplayId(o.id))} · ${esc(ui().orderTitle(o))}</div><p>${term('Отметьте выполненные пункты. Невыполненный оставьте без отметки.','Орындалған тармақтарды белгілеңіз. Орындалмағанын белгісіз қалдырыңыз.','Tick the items that are met. Leave an unmet item unticked.')}</p><form data-form="acceptance"><input type="hidden" name="oid" value="${esc(o.id)}"><fieldset class="accept-list"><legend>${term('Чек-лист из брифа','Брифтегі чек-лист','Checklist from the brief')}</legend>${criteria.map((item,index)=>`<label class="accept-item"><input type="checkbox" name="check${index}" data-accept-check><span class="accept-number">${index+1}</span><span>${esc(item)}${own(index)}</span></label>`).join('')}</fieldset><div class="accept-payout" data-accept-payout data-state="locked" data-note-locked="${esc(lockedNote)}" data-note-open="${esc(openNote)}"><div class="accept-payout-bar" style="--n:${criteria.length}" aria-hidden="true">${criteria.map(()=>'<i></i>').join('')}</div><div class="accept-payout-row"><span class="accept-payout-count accept-summary" data-accept-summary aria-live="polite">${term(`Отмечено 0 из ${criteria.length}`,`${criteria.length} тармақтың 0-і белгіленді`,`0 of ${criteria.length} ticked`)}</span><span class="accept-payout-arrow" aria-hidden="true">→</span><span class="accept-payout-sum"><b>${ui().money(quote.performerNet)}</b> ${term('исполнителю на карту','орындаушының картасына','to the performer\'s card')}</span></div><p class="accept-payout-note" data-accept-note>${esc(lockedNote)}</p></div><p class="caption">${canRevise?term(`Если пункт не выполнен — бесплатная доработка по тому же брифу (${config.freeRevisions}). Новые требования — это уже новый заказ.`,`Орындалмаған тармақ: бриф аясында тегін түзету (${config.freeRevisions}). Жаңа талаптар — жаңа тапсырыс.`,`If an item is not met, you get a free revision within the brief (${config.freeRevisions}). New requirements are a new order.`):term('Бесплатная доработка уже использована. Если пункт не выполнен, откройте спор — решит администратор.','Тегін түзету қолданылған: орындалмаған тармақ бойынша дау ашылады, шешімді әкімші қабылдайды.','The free revision is used. If an item is not met, open a dispute and the admin decides.')}</p><div class="span2 modal-footer"><button type="button" class="btn btn-line" data-action="close-modal">${term('Отмена','Болдырмау','Cancel')}</button><button class="btn btn-line" type="submit" name="decision" value="problem" data-accept-problem>${canRevise?term('Запросить доработку','Тармақ орындалмады — түзетуге','Request a revision'):term('Открыть спор','Тармақ орындалмады — дау ашу','Open a dispute')}</button><button class="btn btn-primary" type="submit" name="decision" value="accept" data-accept-submit disabled>${term('Принять результат','Нәтижені қабылдау','Accept result')}</button></div></form>`;break;
 }
 case 'level-assignment':{
  const srv=service(m.sid),progress=window.SBData.levelProgress(uid,m.sid);if(!srv||!progress.next)return '';
  const size=window.SBData.assignmentSize(progress.next),tier=srv.levels[size];
  title=term(`Задание на уровень ${progress.next}`,`${progress.next}-деңгей тапсырмасы`,`Level ${progress.next} assignment`);wide=true;
  body=`<div class="info">${esc(ui().loc(srv.title))} · ${term(`откроет задачи размера ${size}`,`${size} өлшемді тапсырмаларды ашады`,`opens tasks of size ${size}`)}</div><h3>${term('Что нужно сделать','Не істеу керек','What to do')}</h3><p>${esc(ui().loc(tier.deliverable))}</p><h4>${term('Чек-лист, по которому проверит администратор','Әкімші тексеретін чек-лист','The checklist the admin will check against')}</h4><ul class="check-list">${ui().loc(tier.criteria).map(item=>'<li>'+ui().ico('check')+'<span>'+esc(item)+'</span></li>').join('')}</ul><p class="warn">${term('Демо: исходные данные вымышленные, файл не загружается. В пилоте задания для каждой категории готовит команда. Опишите, как вы выполнили бы работу и что получилось бы в результате.','Демо: бастапқы деректер ойдан алынған, файл жүктелмейді. Пилотта әр санаттың тапсырмаларын команда дайындайды. Жұмысты қалай орындайтыныңызды және нәтижесінде не шығатынын сипаттаңыз.','Demo: the source data are fictional and no file is uploaded. In the pilot the team prepares the assignments for each category. Describe how you would do the work and what the result would be.')}</p><form data-form="level-assignment"><input type="hidden" name="sid" value="${esc(m.sid)}">${textarea('answer',term('Ваше решение','Сіздің шешіміңіз','Your solution'),'','required minlength="40" maxlength="3000"')}${formField('link',term('Ссылка на результат (необязательно)','Нәтижеге сілтеме (міндетті емес)','Link to the result (optional)'),'','url','placeholder="https://"')}${actions(term('Отправить на проверку','Тексеруге жіберу','Send for review'))}</form>`;break;
 }
 case 'level-review':{
  const item=window.SBData.levelAssignments().find(entry=>entry.id===m.assignment);if(!item)return '';
  const srv=service(item.serviceId),criteria=ui().loc(srv.levels[item.size].criteria);
  title=term('Проверка задания на уровень','Деңгей тапсырмасын тексеру','Review of the level assignment');wide=true;
  body=`<div class="info">${esc(ui().displayName(window.SBData.user(item.userId)))} · ${esc(ui().loc(srv.title))} · ${term(`уровень ${item.level}, размер ${item.size}`,`${item.level}-деңгей, ${item.size} өлшемі`,`level ${item.level}, size ${item.size}`)}</div><p style="white-space:pre-wrap">${ui().clientCopy(item.answer)}</p><form data-form="level-review"><input type="hidden" name="assignment" value="${esc(item.id)}"><fieldset class="accept-list"><legend>${term('Чек-лист размера','Өлшем чек-листі','Checklist of the size')} ${item.size}</legend>${criteria.map((text,index)=>`<label class="accept-item"><input type="checkbox" name="check${index}"><span class="accept-number">${index+1}</span><span>${esc(text)}</span></label>`).join('')}</fieldset>${textarea('reason',term('Комментарий исполнителю (обязателен при отказе)','Орындаушыға түсініктеме (бас тартқанда міндетті)','Comment for the performer (required when declining)'),'','maxlength="1200"')}<div class="span2 modal-footer"><button type="button" class="btn btn-line" data-action="close-modal">${term('Отмена','Болдырмау','Cancel')}</button><button class="btn btn-line" type="submit" name="decision" value="decline">${term('Не принять','Қабылдамау','Decline')}</button><button class="btn btn-primary" type="submit" name="decision" value="approve">${term(`Открыть уровень ${item.level}`,`${item.level}-деңгейді ашу`,`Open level ${item.level}`)}</button></div></form>`;break;
 }
 case 'refuse':{
  const o=getOrder(m.oid);title=term('Отказаться от задачи','Тапсырмадан бас тарту','Refuse the task');
  body=`${warn(term('Клиент выберет возврат или новую публикацию. Отказ после оплаты остаётся в вашей истории на ${config.failureMarkDays} дней.'.replace('${config.failureMarkDays}',config.failureMarkDays),'Клиент қайтаруды немесе басқа орындаушыны таңдайды. Төлемнен кейінгі бас тарту тарихыңызда ${config.failureMarkDays} күн сақталады.'.replace('${config.failureMarkDays}',config.failureMarkDays),'The client will choose a refund or another performer. A refusal after payment stays in your history for ${config.failureMarkDays} days.'.replace('${config.failureMarkDays}',config.failureMarkDays)))}<form data-form="refuse"><input type="hidden" name="oid" value="${esc(o.id)}">${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1200"')}${actions(term('Отказаться от задачи','Тапсырмадан бас тарту','Refuse the task'))}</form>`;break;
 }
 case 'extension':{
  const o=getOrder(m.oid);title=term('Попросить больше времени','Көбірек уақыт сұрау','Ask for more time');
  body=`<div class="info">${term('Текущий срок','Қазіргі мерзім','Current deadline')}: ${esc(ui().date(o.deadline))}</div><p class="caption">${term(`Один раз за заказ, не больше ${config.extensionMaxDays} рабочих дней. Решает клиент; при отказе действует прежний срок.`,`Тапсырысқа бір рет, ${config.extensionMaxDays} жұмыс күнінен артық емес. Клиент шешеді; бас тартса, бұрынғы мерзім күшінде қалады.`,`Once per order, up to ${config.extensionMaxDays} working days. The client decides; if refused, the previous deadline stays.`)}</p><form data-form="extension" class="form-grid"><input type="hidden" name="oid" value="${esc(o.id)}">${formField('days',term('Дополнительные рабочие дни','Қосымша жұмыс күндері','Additional working days'),'1','number',`required min="1" max="${config.extensionMaxDays}"`)}${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1200"')}${actions(term('Отправить клиенту','Клиентке жіберу','Send to client'))}</form>`;break;
 }
 case 'submit':{
  const o=getOrder(m.oid);title=term('Сдать результат','Нәтижені тапсыру','Deliver the result');wide=true;
  body=`<div class="info">${esc(ui().orderDisplayId(o.id))} · ${esc(ui().orderTitle(o))}</div><form data-form="submit-work"><input type="hidden" name="oid" value="${esc(o.id)}">${(o.deliveryVersion||0)<1?'':textarea('changes',term('Что изменилось','Не өзгерді','Change summary'),o.quickDemo?term('DEMO: данные очищены, добавлены 3 диаграммы.','DEMO: деректер тазартылды, 3 диаграмма қосылды.','DEMO: cleaned data, 3 charts added.'):'','maxlength="1000"')}${textarea('text',term('Описание и результаты','Сипаттама және нәтиже'),o.quickDemo?term('DEMO: месячная сводка продаж с формулами SUM и 3 диаграммами.','DEMO: SUM формулалары және 3 диаграммасы бар айлық сату есебі.','DEMO delivery: monthly sales summary with SUM formulas and 3 charts.'):'','required minlength="12" maxlength="16000" placeholder="'+esc(term('Укажите выполненные действия и результат, используйте только демонстрационные данные.','Жасалған әрекеттер мен нәтижені жазыңыз.'))+'"')}
 ${formField('result-link',term('Ссылка на результат','Нәтиже сілтемесі','Result link'),'','url','maxlength="2048" aria-describedby="result-link-hint"')}<p class="hint span2" id="result-link-hint">${term('Нужна ссылка или файл — одно из двух обязательно.','Сілтеме немесе файл керек — екеуінің бірі міндетті.','A link or a file is required, one of the two.')}</p>
 ${o.quickDemo?`<p class="info">${term('Для тестового сценария приложен образец CSV.','Сынақ сценарийіне CSV үлгісі тіркелді.','A sample CSV is attached for this test scenario.')}</p>`:''}<div class="field span2"><label for="result-file">${term('Демо-вложение','Демо тіркеме','Demo attachment')}</label><input id="result-file" name="file" type="file" accept=".txt,.csv,.md,.tsv,.xlsx,.xls,.pdf,.docx,.pptx,.png,.jpg,.jpeg" aria-describedby="result-file-hint"><small class="hint" id="result-file-hint">${term('Файлы TXT, CSV, TSV и MD до 128 КБ можно скачать. У Excel, PDF, Word, PowerPoint и изображений сохраняются только сведения о файле — чтобы результат можно было скачать, добавьте ссылку.','128 КБ-қа дейінгі TXT, CSV, TSV және MD файлдарын жүктеп алуға болады. Excel, PDF, Word, PowerPoint және суреттер үшін файл туралы ақпарат қана сақталады. Жүктеп алу үшін сілтеме қосыңыз.','TXT, CSV, TSV and MD files up to 128 KB can be downloaded. For Excel, PDF, Word, PowerPoint and images only the file details are kept, so add a link to make the result downloadable.')}</small></div>${actions(term('Сдать на приёмку','Қабылдауға тапсыру','Submit for acceptance'))}</form>`;break;
 }
 case 'revision':{
  const criteria=ui().loc(window.SBData.criteriaFor(getOrder(m.oid)));
  const fields=`<label class="field">${term('Критерий приёмки','Қабылдау критерийі','Acceptance criterion')}<select name="criterion" required>${criteria.map((item,index)=>'<option value="'+index+'"'+(Number(m.criterion)===index?' selected':'')+'>'+(index+1)+'. '+esc(item)+'</option>').join('')}</select></label><input type="hidden" name="classification" value="in_scope"><p class="caption span2">${term('Доработка — только по пунктам чек-листа из брифа. Новое требование — это новый заказ.','Түзету — тек брифтегі чек-лист тармақтары бойынша. Жаңа талап жаңа тапсырыс ретінде рәсімделеді.','A revision covers checklist items of the brief only. A new requirement is a new order.')}</p>${textarea('expected',term('Что должно быть в результате','Нәтижеде не болуы керек','What the result should contain'),'','required minlength="8" maxlength="1200"')}<label class="field">${term('Демо-вложение','Демо тіркеме','Demo attachment')}<input name="evidence" type="file" accept=".txt,.csv,.pdf"></label>`;
  const o=getOrder(m.oid);title=term('Доработка по пункту чек-листа','Чек-лист тармағы бойынша түзету','Revision on a checklist item');body=`<p class="muted">${term(`По тому же брифу — ${config.freeRevisions} бесплатная доработка.`,`Бриф аясында ${config.freeRevisions} түзету кіреді.`,`${config.freeRevisions} revision within the brief is free.`)}</p><form data-form="revision"><input type="hidden" name="oid" value="${esc(o.id)}">${fields}${textarea('reason',term('Какой пункт задания не выполнен?','Қандай талап орындалмады?','Which item of the task is not met?'),m.prefill||'','required minlength="12" maxlength="1200"')}${actions(term('Отправить на доработку','Түзетуге жіберу'))}</form>`;break;
 }
 case 'dispute':{
  // T-15: a dispute continues the checklist item of the revision request; there are no free-form reasons.
  const o=getOrder(m.oid),named=Number.isInteger(o.customerRevision?.criterion)?o.customerRevision.criterion:m.criterion;
  title=term('Открыть спор по пункту чек-листа','Чек-лист тармағы бойынша дау ашу','Open a dispute on a checklist item');
  body=`${warn(term('Спор по пункту чек-листа решает администратор за ${config.disputeDecisionWorkingDays} рабочих дня: выплата исполнителю или возврат вам. В демо — симуляция.'.replace('${config.disputeDecisionWorkingDays}',config.disputeDecisionWorkingDays),'Чек-лист тармағы бойынша дауды әкімші ${config.disputeDecisionWorkingDays} жұмыс күнінде шешеді: орындаушыға төлемақы немесе сізге қайтару. Демода — симуляция.'.replace('${config.disputeDecisionWorkingDays}',config.disputeDecisionWorkingDays),'The admin settles a dispute on a checklist item in ${config.disputeDecisionWorkingDays} working days: payout to the performer or a refund to you. Simulated in the demo.'.replace('${config.disputeDecisionWorkingDays}',config.disputeDecisionWorkingDays)))}<form data-form="dispute"><input type="hidden" name="oid" value="${esc(o.id)}"><input type="hidden" name="kind" value="scope">${Number.isInteger(named)?`<input type="hidden" name="criterion" value="${named}"><p class="info" data-dispute-item>${term('Пункт чек-листа','Чек-лист тармағы','Checklist item')} ${named+1}: ${esc(ui().loc(window.SBData.criteriaFor(o))[named])}</p>`:''}${textarea('reason',term('Что именно не выполнено после доработки','Түзетуден кейін нақты не орындалмады','What exactly is still not met after the revision'),'','required minlength="14" maxlength="1500"')}${actions(term('Открыть спор','Дау ашу','Open the dispute'))}</form>`;break;
 }
 case 'resolve':{
  const o=getOrder(m.oid);title=term('Решить спор','Дауды шешу','Resolve the dispute');
  const outcomes=[
   ['revision',term('Бесплатная доработка по тому же брифу','Бриф аясындағы тегін түзету','Free revision within the brief'),o.performerId&&window.SBData.customerRevisions(o)<config.freeRevisions],
   ['refund',term('Пункт чек-листа не выполнен и после доработки — полный возврат клиенту · DEMO','Чек-лист тармағы түзетуден кейін де орындалмады — клиентке толық қайтару · DEMO','The checklist item is still not met after the revision — full refund to the client · DEMO'),o.demoPayment],
   ['accept',term('Работа соответствует чек-листу — выплата исполнителю','Жұмыс чек-листке сай — орындаушыға төлемақы','Work meets the checklist — pay the performer'),o.delivery?.customerVisible]
  ];
  const crit=Number.isInteger(o.dispute?.criterion)?ui().loc(window.SBData.criteriaFor(o))[o.dispute.criterion]:'';const ask=o.customerRevision;
  const evidence=`<dl class="dispute-evidence">${crit?`<div><dt>${term('Пункт чек-листа','Чек-лист тармағы','Checklist item')}</dt><dd>${esc((o.dispute.criterion+1)+'. '+crit)}</dd></div>`:''}${ask?`<div><dt>${term('Клиент просил доработать','Клиент түзетуді сұрады','The client asked for a revision')}</dt><dd>${ui().clientCopy(ask.reason)}${ask.expected?`<br><small>${term('Ожидал','Күткені','Expected')}: ${ui().clientCopy(ask.expected)}</small>`:''}</dd></div>`:''}<div><dt>${term('Почему спор','Дау себебі','Why the dispute')}</dt><dd>${ui().clientCopy(o.dispute?.reason||'')}</dd></div>${o.delivery?`<div><dt>${term('Последний сданный результат','Соңғы тапсырылған нәтиже','Latest delivered result')} ${o.delivery.version?' · '+term('версия','нұсқа','version')+' '+o.delivery.version:''}</dt><dd>${ui().clientCopy(o.delivery.text||'')}${o.delivery.link?` <a href="${esc(o.delivery.link)}" target="_blank" rel="noopener">${term('открыть','ашу','open')}</a>`:''}</dd></div>`:''}${o.dispute?.response?`<div><dt>${term('Ответ исполнителя','Орындаушының жауабы','Performer response')}</dt><dd>${ui().clientCopy(o.dispute.response.text)}</dd></div>`:''}${ui().materialsInfo(o,{compact:true})?`<div><dt>${term('Материалы клиента','Клиент материалдары','Client\'s materials')}</dt><dd>${ui().materialsInfo(o,{compact:true})}</dd></div>`:''}</dl>`;
  body=`${evidence}<details class="rule-more"><summary>${term('Правила возврата и доработки','Қайтару және түзету ережелері','Refund and revision rules')}</summary><p>${ui().refundPolicy()}</p>${ui().failureRules()}</details><form data-form="resolve"><input type="hidden" name="oid" value="${esc(o.id)}"><fieldset class="resolve-options"><legend>${term('Решение администратора по чек-листу','Әкімшінің чек-лист бойынша шешімі','Admin decision against the checklist')}</legend>${outcomes.filter(([, ,allowed])=>allowed).map(([key,label],index)=>`<label class="resolve-option"><input type="radio" name="resolution" value="${key}" required><span>${esc(label)}</span></label>`).join('')}</fieldset>${textarea('reason',term('Обоснование решения','Шешімнің негіздемесі','Reason for decision'),'','maxlength="1200"')}${actions(term('Применить решение','Шешімді сақтау','Save decision'))}</form>`;break;
 }
 case 'review':{
  const o=getOrder(m.oid),performer=window.SBData.user(o.performerId);
  title=term('Оставить отзыв','Пікір қалдыру','Leave a review');
  wide=true;
  const rating=term('Как вы оцениваете результат?','Нәтижені қалай бағалайсыз?','How would you rate the result?');
  const text=o.quickDemo?term('DEMO: сводка и диаграммы соответствуют брифу.','DEMO: есеп пен диаграммалар брифке сай.','DEMO: the summary and charts match the brief.'):'';
  body=`<form class="review-form" data-form="review"><input type="hidden" name="oid" value="${esc(o.id)}">
   <div class="review-order"><span aria-hidden="true">${ui().ico('check')}</span><div><strong>${esc(ui().orderTitle(o))}</strong>${performer?`<p>${esc(window.SBI18n.displayName(performer))}</p>`:''}</div></div>
   <fieldset class="review-rating"><legend>${rating}</legend><div class="review-rating-grid">${[1,2,3,4,5].map(i=>`<label><input type="radio" name="rating" value="${i}" aria-label="${i} / 5" required><span aria-hidden="true">★ <strong>${i}</strong></span></label>`).join('')}</div></fieldset>
   <div class="field"><label for="review-text">${term('Отзыв о результате','Нәтиже туралы пікір','Review the result')}</label><textarea id="review-text" name="review" rows="5" required minlength="8" maxlength="1000" aria-describedby="review-hint">${esc(text)}</textarea><small id="review-hint" class="hint">${term('Что получилось хорошо? Что можно улучшить?','Не жақсы шықты? Нені жақсартуға болады?','What worked well? What could be improved?')}</small></div>
   <label class="check-row"><input type="checkbox" name="consent"> ${term('Разрешить показ отзыва в демо-портфолио','Пікірді демо-портфолиода көрсетуге рұқсат беремін','Allow this review to appear in the demo portfolio')}</label>
   ${actions(term('Отправить отзыв','Пікір жіберу','Submit review'))}
  </form>`;
  break;
 }
 default:return '';
 }
 return modal(title,body,wide);
}
function scrollInbox(){const feed=$('#inbox-chat-feed');if(feed)feed.scrollTop=feed.scrollHeight;}
function restoreDraftForm(){
 const form=$('[data-form="create-order"]');
 const draft=window.SBData.drafts(state.uid).find(item=>item.id===state.modal?.draftId);
 if(!form||!draft)return;
 for(const field of form.elements){
  if(field.type==='checkbox')field.checked=Object.hasOwn(draft.values,field.name);
  else if(field.type==='radio')field.checked=field.value===draft.values[field.name];
  else if(Object.hasOwn(draft.values,field.name))field.value=draft.values[field.name];
 }
 if(draft.file?.name){const hint=document.createElement('p');hint.className='hint';hint.textContent=term('Демо-файл в черновике','Нобайдағы демо файл','Demo file in draft')+' · '+draft.file.name;form.elements.source.after(hint);}
}
function persistDraft(form,file){
 const fields=Object.fromEntries([...new FormData(form)].filter(([,value])=>typeof value==='string'));
 const draft=window.SBData.saveDraft(state.uid,state.modal.draftId,fields.sid,fields,fields.custom==='yes',file);
 state.modal.draftId=draft.id;
 state.modal.sid=draft.serviceId;
 state.modal.custom=draft.custom;
 return draft;
}
function show(){const root=$('#app');if(!root)return;try{paint(root);}catch(error){console.error(error);root.innerHTML='<div class="boot boot-error" role="alert"><p>SkillBridge · DEMO</p><p>'+esc(term('Сохранённые демо-данные не удалось открыть.','Сақталған демо деректерді ашу мүмкін болмады.','The saved demo data could not be opened.'))+'</p><a class="btn btn-primary" href="?demo=reset">'+esc(term('Сбросить демо-данные','Демо деректерді қалпына келтіру','Reset the demo data'))+'</a></div>';}}
function paint(root){if(!state.modal&&!state.mobile)queueMicrotask(overlayClosed);document.documentElement.lang=({ru:'ru',kz:'kk',en:'en'})[d().settings.language];let markup='';if(state.route==='not-found'){markup=ui().notFound();}else if(state.restricted){const {role}=state.restricted;markup=ui().shell(ui().restrictedRoute(role,demoActor(role)));}else if(!state.uid&&['faq','about','rules'].includes(state.route)){markup=ui().publicPage(state.route);}else if(state.route==='landing'||!state.uid){markup=ui().landing();}else{markup=ui().shell(ui().renderContent());}root.innerHTML=ui().tape()+markup+(state.modal?modalContent():'');state.justStamped=null;root.querySelectorAll('form[data-form]').forEach(form=>{form.noValidate=true;});{const meta=document.querySelector('meta[name="description"]');if(meta)meta.setAttribute('content',term('SkillBridge — демо-прототип: небольшие цифровые задачи для компаний Алматы, размеры S, M и L, приёмка по чек-листу. Оплаты и документы — симуляция.','SkillBridge — демо-прототип: Алматы компанияларына арналған шағын цифрлық тапсырмалар, S, M және L өлшемдері, чек-лист бойынша қабылдау. Төлемдер мен құжаттар — симуляция.','SkillBridge — demo prototype: small digital tasks for Almaty companies in sizes S, M and L, accepted by checklist. Payments and documents are simulated.'));const skip=document.querySelector('.skip-link');if(skip)skip.textContent=term('К содержанию','Мазмұнға өту','Skip to content');const pill=root.querySelector('a.header-demo');if(pill)pill.setAttribute('aria-label',term('Демо-прототип: без оплат и документов','Демо-прототип: төлем мен құжат жоқ','Demo prototype: no payments or documents'));}restoreDraftForm();showBrandImages(root);if(state.modal?.type==='order'){const form=root.querySelector('[data-form="create-order"]');if(form)refreshOrderTier(form);}document.body.classList.toggle('modal-active',!!state.modal);document.body.classList.toggle('workspace-active',state.route!=='landing'&&!!state.uid);if(state.route==='messages')requestAnimationFrame(scrollInbox);{const heading=state.route==='landing'||!state.uid&&!['faq','about','rules'].includes(state.route)?'':(root.querySelector('.page-top h1, .app-header .header-title, main h1')?.textContent||'').trim();document.title=(heading?heading+' · ':'')+term('SkillBridge — демо-прототип','SkillBridge — демо-прототип','SkillBridge — demo prototype');}if(!state.modal)paintedModal=null;if(state.modal){const focus=(state.modal.type==='test'?root.querySelector('.modal .assessment-question input[type=radio]'):null)||root.querySelector('.modal :is(input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea)')||root.querySelector('.modal :is(button,input:not([type=hidden]))');if(focus)focus.focus({preventScroll:true});if(paintedModal!==state.modal.type){const box=root.querySelector('.modal');if(box)box.scrollTop=0;}paintedModal=state.modal.type;}else if(returnFocus){let target=null;try{target=document.querySelector(returnFocus);}catch{}returnFocus=null;if(target)target.focus({preventScroll:true});else{const h1=document.querySelector('#content h1');if(h1){h1.setAttribute('tabindex','-1');h1.focus({preventScroll:true});}}}}
const navigation={index:0,latest:0,restoring:false};
try{navigation.latest=Number(sessionStorage.getItem('sb-route-latest'))||0;}catch{}
const routes=new Set('rules landing dashboard catalog customer-finance orders messages notifications profile order-detail faq about opportunities mytasks screening portfolio earnings admin-orders admin-performers admin-screening disputes finance data'.split(' '));
function readRoute(){
 const source=location.hash.startsWith('#/')?location.hash.slice(2):location.pathname.replace(/^\/+|\/+$/g,'');
 if(!source||(!location.hash&&/index\.html$/.test(source)))return {route:'landing'};
 try{
  const [segment,id,...extra]=source.split('/').map(decodeURIComponent);
  const name=segment==='overview'?'dashboard':segment;
  if(extra.length)return {route:'not-found'};
  if(name==='orders'&&id)return {route:d().orders.some(o=>o.id===id)?'order-detail':'not-found',orderId:id};
  if(name==='catalog'&&id)return window.SBCatalog.departments.some(item=>item.id===id)?{route:'catalog',department:id}:{route:'not-found'};
  if(id||!routes.has(name)||name==='order-detail')return {route:'not-found'};
  return {route:name};
 }catch{return {route:'not-found'};}
}
function savePersona(){
 try{
  if(state.uid)sessionStorage.setItem('sb-current-user',state.uid);
  else sessionStorage.removeItem('sb-current-user');
 }catch{}
}
function rememberNavigation(){
 if(navigation.restoring)return;
 const next={uid:state.uid,route:state.route,department:state.route==='catalog'?state.catalogDepartment:null,orderId:state.route==='order-detail'?state.orderId:null};
 const current=history.state?.skillbridgeRoute;
 savePersona();
 if(current&&JSON.stringify(current)===JSON.stringify(next))return;
 const url=next.route==='not-found'||state.resumeRoute?location.href:next.route==='catalog'&&next.department?'#/catalog/'+encodeURIComponent(next.department):ui().routeHref(next.route,next.orderId);
 const entry={skillbridgeRoute:next,pilotSession,index:current?navigation.index+1:navigation.index};
 if(current){navigation.latest=navigation.index=entry.index;history.pushState(entry,'',url);try{sessionStorage.setItem('sb-route-latest',String(navigation.latest));}catch{}}
 else history.replaceState(entry,'',url);
}
// Phones: an open dialog or menu owns one history entry, so the back gesture closes it instead of leaving the page.
let skipNextPop=false;
const phone=()=>window.matchMedia?.('(max-width:760px)').matches;
function overlayOpened(){if(!phone()||history.state?.sbOverlay)return;try{history.pushState({...(history.state||{}),sbOverlay:true},'',location.href);}catch(error){}}
function overlayClosed(){if(!state.modal&&!state.mobile&&history.state?.sbOverlay&&!navigation.restoring){skipNextPop=true;history.back();}}
function restoreNavigation(event){
 if(skipNextPop){skipNextPop=false;return;}
 if((state.modal||state.mobile)&&!event?.state?.sbOverlay){state.modal=null;state.mobile=false;render(true);return;}
 const saved=event?.state;
 navigation.index=saved?.index??0;
 navigation.latest=Math.max(navigation.latest,navigation.index);
 const entry=readRoute();
 if(saved?.skillbridgeRoute&&saved.pilotSession)state.uid=saved.pilotSession===pilotSession&&window.SBData.user(saved.skillbridgeRoute.uid)?saved.skillbridgeRoute.uid:null;
 state.resumeRoute=null;state.modal=null;state.restricted=null;state.mobile=false;state.inbox.mobileChat=false;
 navigation.restoring=true;
 try{
  if(entry.route==='not-found'){state.route='not-found';render();return;}
  navigate(entry.route,entry.orderId,entry.department);
 }finally{navigation.restoring=false;savePersona();}
}
let lastPaintKey='';
function render(keepScroll=false){let scroll=window.scrollY;rememberNavigation();show();
 // the enter animation plays only on a real change of page, never on an update in place
 const key=state.route+'|'+(state.orderId||'')+'|'+(state.uid||''),main=document.querySelector('#content');
 if(main&&key!==lastPaintKey&&!state.modal){main.classList.add('is-entering');setTimeout(()=>main.classList.remove('is-entering'),420);}
 lastPaintKey=key;
 if(!keepScroll)window.scrollTo(0,0);else window.scrollTo(0,scroll);}
const roleRoutes={business:['rules','dashboard','catalog','customer-finance','orders','messages','notifications','profile','order-detail','faq','about'],performer:['rules','dashboard','opportunities','mytasks','screening','portfolio','earnings','messages','notifications','profile','order-detail','faq','about'],admin:['rules','dashboard','admin-orders','admin-performers','admin-screening','disputes','finance','messages','notifications','profile','order-detail','faq','about','data']};
const demoActor=role=>{
 const actors=d().users.filter(user=>user.role===role&&user.demo);
 return actors.find(user=>!user.companyMembership)||actors[0];
};
function navigate(route,oid=null,department=null){state.restricted=null;if(route==='catalog')state.catalogDepartment=department;state.modal=null;if(route==='landing'){state.resumeRoute=null;state.route='landing';state.orderId=null;state.mobile=false;render();return;}
 if(!getUser()&&['faq','about','rules'].includes(route)){state.route=route;state.resumeRoute=null;render();return;}
 if(!getUser()){state.resumeRoute={route,oid,department};state.modal={type:'account'};state.route='landing';render();return;}
 const role=getUser().role;
 const requiredRole=Object.keys(roleRoutes).find(candidate=>roleRoutes[candidate].includes(route));
 if(!roleRoutes[role].includes(route)&&requiredRole){
  state.restricted={role:requiredRole,route,oid,department};
 }
 state.route=route;state.orderId=oid||state.orderId;state.mobile=false;state.filters={query:'',status:'',category:''};if(route==='messages'){const available=d().orders.filter(o=>window.SBData.visible(o,state.uid)).sort((a,b)=>new Date(b.updatedAt||b.createdAt)-new Date(a.updatedAt||a.createdAt));if(!available.some(o=>o.id===state.inbox.threadId))state.inbox.threadId=available[0]?.id||null;if(state.inbox.threadId)window.SBData.markThreadRead(state.uid,state.inbox.threadId);}render();}
function choose(uid,target=state.resumeRoute){state.resumeRoute=null;state.restricted=null;const u=window.SBData.user(uid);if(!u){toast('Account not found.',true);return;}state.uid=uid;state.modal=null;state.route='dashboard';state.orderId=null;state.filters={query:'',status:'',category:''};state.inbox={threadId:null,query:'',filter:'all',mobileChat:false,drafts:{}};state.mobile=false;savePersona();if(target)navigate(target.route,target.oid,target.department);else render();if(!window.SBShow?.active())toast(ui().loginNotice(u));}
function chooseAccount(uid){
 const order=state.modal?.order;
 if(order?.builder&&window.SBData.user(uid)?.role==='business'){
  choose(uid,{route:'dashboard'});
  window.SBBriefAssistant?.open({text:order.text,sid:order.sid,level:order.level,autostart:String(order.text||'').trim().length>=15});
  return;
 }
 if(order&&window.SBData.user(uid)?.role==='business'){
  choose(uid,{route:'catalog',department:order.sid});
  open('order',order);
  return;
 }
 choose(uid);focusMain();
}
// After a change of account the keyboard focus moves to the page heading, not to the top of the document.
function focusMain(){requestAnimationFrame(()=>{const head=document.querySelector('#content h1');if(head){head.setAttribute('tabindex','-1');head.focus({preventScroll:true});}});}
let returnFocus=null,pendingFocus=null;let paintedModal=null;
function open(type,meta={}){if(!state.modal){pendingFocus=focusSelector(document.activeElement);overlayOpened();}state.modal={type,...meta};render(true);}
function focusSelector(el){
 if(!el||!el.matches?.('[data-action]'))return null;
 const part=name=>el.dataset[name]?`[data-${name}="${CSS.escape(el.dataset[name])}"]`:'';
 return `[data-action="${CSS.escape(el.dataset.action)}"]${part('oid')}${part('route')}${part('uid')}`;
}
function dirty(){
 const form=document.querySelector('.modal form[data-form]');
 if(!form)return false;
 return [...form.querySelectorAll('textarea,input[type=text],input[type=number],input[type=url]')].some(field=>field.value.trim()!==(field.defaultValue||'').trim());
}
function close(){paintedModal=null;state.modal=null;returnFocus=pendingFocus;pendingFocus=null;render(true);}
// Closing by the cross, the backdrop or Escape: typed text is not dropped without a question.
function dismiss(){
 if(state.modal&&dirty()&&!window.confirm(term('Закрыть окно? Введённый текст не сохранится.','Терезені жабу керек пе? Енгізілген мәтін сақталмайды.','Close the dialog? The text you entered will not be saved.')))return;
 close();
}
function tryAction(fn,success){try{let x=fn();if(success)toast(success);render(true);return x;}catch(e){toast(e.message||term('Операция не выполнена.','Әрекет орындалмады.'),true);}}
const success=msg=>toast(msg||term('Сохранено.','Сақталды.','Saved.'));
const confirmAction=(question,fn,label=term('Подтвердить','Растау','Confirm'),done='')=>open('confirm-action',{question,fn,label,done});
// P7/P14 — printable demo documents use the case quote.
function caseDocuments(o){
 const role=getUser()?.role,ready=['approved','split_done','payout_pending','completed'].includes(o.status);
 const entries=[];
 if(o.performerId&&role!=='business')entries.push(['contract',ui().documentTitle('performer-agreement')]);

 if(role!=='performer'&&o.performerId){
  entries.push(['agreement',term('Договор ГПХ: клиент — исполнитель','Азаматтық-құқықтық шарт: клиент — орындаушы','Civil-law contract: client — performer')]);
  if(o.demoPayment&&o.status!=='refunded')entries.push(['withholding',term('Расчёт удержаний и данные для формы 200.00','Ұстап қалулар есебі және 200.00 нысанының деректері','Withholding calculation and data for form 200.00')]);
  if(ready||o.acceptedAt)entries.push(['act',term('Акт: клиент — исполнитель','Акт: клиент — орындаушы','Act of acceptance: client — performer')],['fee-act',term('Акт SkillBridge на сервисный сбор','SkillBridge сервистік алым актісі','SkillBridge act of acceptance for the service fee')]);
 }
 if(ready&&role!=='business')entries.push(['payout',term('Расчёт выплаты','Төлемақы есебі','Payout calculation')]);

 return entries;
}
function documentWarning(){return term('DEMO — это не юридический документ','DEMO — заңдық құжат емес','DEMO — not a legal document');}
function documentMetadata(items){
 return `<dl class="document-meta">${items.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value||'—')}</dd></div>`).join('')}</dl>`;
}
function documentSheet(content){
 return `<article class="document-sheet"><div class="document-sheet-head"><img src="./assets/favicon.svg" width="32" height="32" alt=""><strong>SkillBridge</strong><span class="document-badge">DEMO</span></div>${content}<footer class="document-note">${documentWarning().replace(/^DEMO — /,'')}</footer></article>`;
}
function contractClauses(o){
 return `<p>${ui().performerTerms()}</p><p>${term(`Бриф фиксируется при оплате. Включена ${config.freeRevisions} бесплатная доработка. Автоприёмка через ${config.autoAcceptWorkingDays} рабочих дня.`,`Бриф төлем кезінде бекітіледі. ${config.freeRevisions} тегін түзету кіреді. ${config.autoAcceptWorkingDays} жұмыс күнінен кейін автокабылдау.`,`The brief locks at payment. Includes ${config.freeRevisions} free revision. Auto-acceptance after ${config.autoAcceptWorkingDays} working days.`)}</p><p>${term('NDA: материалы конфиденциальны. Передача файлов в публичные ИИ-сервисы требует согласия.','NDA: материалдар құпия. Файлды ашық ЖИ қызметіне жүктеу үшін рұқсат керек.','NDA: materials are confidential. Client files require consent before upload to public AI services.')}</p>${o.performerSignedAt?`<p>${term('Заказ принят','Тапсырыс қабылданды','Order accepted')} · ${esc(ui().date(o.performerSignedAt))}</p>`:''}`;
}
// F-01, F-08: the contract and the act are between the client and the performer; SkillBridge prepares them
// and issues a separate act for its own fee. Samples only: the demo site collects no IINs, signatures or bank details.
function orderDocument(o,key,title){
 const watermark=term('DEMO — образец, а не документ','DEMO — үлгі, құжат болып саналмайды','DEMO — a sample, not a document');
 const q=window.SBData.quote(o),w=q.withholdings||{};
 const customer=window.SBData.user(o.businessId),performer=window.SBData.user(o.performerId);
 const client=customer?.company||ui().loc(customer?.companyLabel),person=performer?window.SBI18n.displayName(performer):null;
 const day=value=>value?window.SBI18n.calendarDate(new Date(value),{timeZone:d().settings.timezone}):null;
 const common=[
  [term('Клиент (налоговый агент)','Клиент (салық агенті)','Client (tax agent)'),client],
  [term('Исполнитель (физическое лицо)','Орындаушы (жеке тұлға)','Performer (individual)'),person],
  [term('Номер заказа','Тапсырыс нөмірі','Order number'),o.id],
  [ui().t('service'),ui().loc(service(o.serviceId)?.title)+' · '+o.level]
 ];
 const facts={
  agreement:[...common,
   [term('Цена исполнителя по договору','Шарт бойынша орындаушы бағасы','Performer price under the contract'),money(q.performerGross)],
   [term('Срок','Мерзім','Deadline'),o.deadline?ui().date(o.deadline):null],
   [term('Приёмка','Қабылдау','Acceptance'),term(`по чек-листу из брифа, ${config.autoAcceptWorkingDays} рабочих дня; ${config.freeRevisions} бесплатная доработка`,`брифтегі чек-лист бойынша, ${config.autoAcceptWorkingDays} жұмыс күні; ${config.freeRevisions} тегін түзету`,`by the brief checklist, ${config.autoAcceptWorkingDays} working days; ${config.freeRevisions} free revision`)],
   [term('Конфиденциальность','Құпиялылық','Confidentiality'),term('пункт о конфиденциальности включён','құпиялылық тармағы енгізілген','confidentiality clause included')],
   [term('Договор подготовил','Шартты дайындаған','Prepared by'),term('SkillBridge — посредник, уполномоченный представитель клиента','SkillBridge — делдал, клиенттің уәкілетті өкілі','SkillBridge — intermediary, the client\'s authorised representative')]],
  act:[...common,
   [term('Сумма по акту (цена исполнителя)','Акт бойынша сома (орындаушы бағасы)','Act amount (performer price)'),money(q.performerGross)],
   [term('Дата приёмки','Қабылдау күні','Acceptance date'),day(o.acceptedAt||o.updatedAt)]],
  'fee-act':[
   [term('Исполнитель услуги','Қызмет көрсетуші','Service provider'),term('SkillBridge (посредник)','SkillBridge (делдал)','SkillBridge (intermediary)')],
   [term('Клиент','Клиент','Client'),client],
   [term('Номер заказа','Тапсырыс нөмірі','Order number'),o.id],
   [term('Услуга','Қызмет','Service'),term('Сервисный сбор платформы — внутри цены заказа','Платформаның сервистік алымы — тапсырыс бағасының ішінде','Platform service fee — inside the order price')],
   [term('Сумма сбора','Алым сомасы','Fee amount'),money(q.commission)],
   [term('Полная цена заказа','Тапсырыстың толық бағасы','Full order price'),money(q.clientTotal)],
   [term('Дата','Күні','Date'),day(o.acceptedAt||o.updatedAt)]],
  withholding:[...common,
   [term('Начислено по договору','Шарт бойынша есептелген','Accrued under the contract'),money(q.performerGross)],
   [term('Пенсионный взнос (ОПВ)','Зейнетақы жарнасы (МЗЖ)','Pension contribution'),money(w.pension)],
   [term('Медстрахование (ВОСМС)','Медициналық сақтандыру (МӘМС жарнасы)','Medical insurance'),money(w.medical)],
   [term('Соцотчисления (СО)','Әлеуметтік аударымдар (ӘА)','Social contributions'),money(w.social)],
   [term('Подоходный налог (ИПН)','Жеке табыс салығы (ЖТС)','Income tax'),money(w.incomeTax)],
   [term('Всего удержано','Барлық ұсталғаны','Total withheld'),money(q.socialPayment)+' · '+term('строки округлены по отдельности: их сумма может отличаться на 1–2 ₸ в любую сторону','жолдар бөлек дөңгелектелген: қосындысы 1–2 ₸-ге кез келген жаққа өзгеше болуы мүмкін','lines rounded separately: their sum can differ by 1–2 ₸ either way')],
   [term('К выплате исполнителю','Орындаушыға төленетін сома','Payable to the performer'),money(q.performerNet)],
   [term('Форма 200.00','200.00 нысаны','Form 200.00'),term('данные подготовлены; клиент подтверждает и подаёт сам или через бухгалтера','деректер дайындалды; клиент растап, өзі немесе бухгалтер арқылы тапсырады','data prepared; the client confirms and files personally or through an accountant')],
   [term('Ставки','Мөлшерлемелер','Rates'),term('уточняются по тексту закона','заң мәтіні бойынша нақтылануда','to be verified against the law')]]
 }[key];
 const note=term('Образец. ИИН, подписи и банковские реквизиты на демо-сайте не собираются. В ручном пилоте такие документы SkillBridge готовит вручную, на платформе — в сервисе.','Үлгі. Демо-сайтта ЖСН, қолдар мен банк деректемелері жиналмайды. Қолмен жүргізілетін пилотта мұндай құжаттарды SkillBridge қолмен дайындайды, платформада — сервисте.','A sample. The demo site collects no IINs, signatures or bank details. In the manual pilot SkillBridge prepares these documents by hand; on the platform, in the service.');
 return `<article class="document-sheet printable-order-document"><p class="document-watermark">${esc(watermark)}</p><h3>${esc(title)}</h3>${documentMetadata(facts)}<p class="caption">${esc(note)}</p></article>`;
}
function caseDocument(o,key){
 const q=window.SBData.quote(o), gross=term('До удержания','Ұсталымға дейін','Gross');
 const payout=[[gross,q.performerGross],[ui().socialLabel(),q.socialPayment],[ui().cardLabel(),q.performerNet]];
 const rows={
  contract:payout,
  payout
 }[key];
 const facts=rows.map(([name,amount])=>`<tr><th scope="row">${esc(name)}</th><td>${money(amount)}</td></tr>`).join('');
 const extra=key==='contract'?contractClauses(o):'';
 const business=window.SBData.user(o.businessId);
 const performer=window.SBData.user(o.performerId);
 const tier=service(o.serviceId)?.levels?.[o.level||'M'];
 const metadata=documentMetadata([
  [ui().t('client'),ui().loc(business?.companyLabel)||business?.company],
  ...(performer?[[ui().t('performer'),window.SBI18n.displayName(performer)]]:[]),
  [ui().t('deadline'),ui().date(o.deadline)]
 ]);
 return `<h3 class="document-order">${esc(ui().orderTitle(o))}</h3>${metadata}
  <div class="document-table-wrap"><table class="document-table document-amounts"><thead><tr><th scope="col">${term('Позиция','Атауы','Item')}</th><th scope="col">${term('Сумма','Сома','Amount')}</th></tr></thead><tbody>${facts}</tbody></table></div>
  <section class="document-details"><h4>${ui().t('brief')}</h4><p>${ui().clientCopy(o.brief)}</p>${tier&&!o.custom?'<p>'+esc(ui().loc(tier.deliverable))+'</p>':''}${extra}</section>`;
}

function certificate(oid){
 const o=getOrder(oid);
 if(o.status!=='completed'||o.performerId!==state.uid)throw Error(term('Сертификат доступен после завершения своего задания.','Сертификат өз тапсырмаңыз аяқталғаннан кейін қолжетімді.'));
 const person=getUser(),title=ui().loc(service(o.serviceId)?.title)||'',date=new Intl.DateTimeFormat(window.SBI18n.locale()).format(new Date(o.updatedAt));
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850" viewBox="0 0 1200 850">
 <defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#eef3e6"/></linearGradient></defs>
 <rect width="1200" height="850" fill="url(#paper)"/><path d="M0 0h1200v32H0z" fill="#183d35"/>
 <circle cx="1150" cy="80" r="200" fill="#dce9cd" opacity=".55"/><circle cx="0" cy="850" r="230" fill="#e6def1" opacity=".55"/>
 <rect x="34" y="48" width="1132" height="766" rx="8" fill="none" stroke="#b6c5a5"/>
 <g transform="translate(76 82)"><rect width="68" height="68" rx="21" fill="#183d35"/><path d="M16 43V28a8 8 0 0 1 16 0v15m4-18v15a8 8 0 0 0 16 0V25" fill="none" stroke="#baff73" stroke-width="6" stroke-linecap="round"/><path d="m28 34 6-6 6 6-6 6z" fill="#fff"/></g>
 <g font-family="Arial,sans-serif" fill="#183d35"><text x="164" y="115" font-size="30" font-weight="bold">SkillBridge</text><text x="164" y="141" font-size="13" letter-spacing="2">SKILLS · WORK · OPPORTUNITY</text>
 <text x="600" y="240" text-anchor="middle" font-size="51" font-family="Georgia,serif" letter-spacing="5">${term('СЕРТИФИКАТ','СЕРТИФИКАТ')}</text>
 <text x="600" y="279" text-anchor="middle" font-size="16" letter-spacing="2">${term('О ВЫПОЛНЕНИИ ДЕМО-ЗАДАНИЯ','ДЕМО ТАПСЫРМАНЫ ОРЫНДАУ ТУРАЛЫ')}</text>
 <path d="M485 307h230" stroke="#a7b68e"/>
 <text x="600" y="358" text-anchor="middle" font-size="18" fill="#677467">${term('Выдан исполнителю','Орындаушыға берілді')}</text>
 <foreignObject x="100" y="380" width="1000" height="100"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Georgia,serif;font-size:42px;text-align:center;color:#183d35;overflow-wrap:anywhere;line-height:1.1">${esc(person.name)}</div></foreignObject>
 <text x="600" y="509" text-anchor="middle" font-size="18">${term('за задачу, принятую клиентом по чек-листу','клиент чек-лист бойынша қабылдаған тапсырма үшін','for a task accepted by the client against the checklist')}</text>
 <text x="600" y="550" text-anchor="middle" font-size="26" font-weight="bold">${esc(title)}</text>
 <text x="90" y="669" font-size="14" fill="#677467">${term('Дата завершения','Аяқталған күні')}</text><text x="90" y="698" font-size="22">${esc(date)}</text>
 <text x="90" y="745" font-size="13">ID · ${esc(o.id)}</text>
 <path d="M490 695h240" stroke="#879978"/><text x="610" y="724" text-anchor="middle" font-size="15">SkillBridge · DEMO</text>
 <g transform="translate(1000 679) rotate(-12)"><circle r="81" fill="#e5edda" stroke="#3d7059" stroke-width="3"/><circle r="71" fill="none" stroke="#3d7059" stroke-dasharray="2 4"/><text y="-27" text-anchor="middle" font-size="14" letter-spacing="2">SKILLBRIDGE</text><path d="m-22 0 15 15 30-32" fill="none" stroke="#3d7059" stroke-width="5" stroke-linecap="round"/><text y="43" text-anchor="middle" font-size="12" letter-spacing="2">DEMO</text></g>
 <text x="600" y="790" text-anchor="middle" font-size="12" fill="#677467">${term('Демонстрационный сертификат · Декоративная печать · Без официальной аккредитации','Демонстрациялық сертификат · Сәндік мөр · Ресми аккредитациясыз')}</text></g></svg>`;
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'})),link=document.createElement('a');
 link.href=url;link.download=`SkillBridge-Certificate-${o.id}.svg`;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 toast(term('Сертификат сохранён.','Сертификат сақталды.'));
}
async function prepareFile(file){if(!file)return null;if(file.size>5_000_000)throw Error(term('Файл больше 5 MB; выберите меньший демо-файл.','Файл 5 MB-тен үлкен.'));const v={name:file.name,size:file.size,type:file.type||'application/octet-stream',demo:true};if(file.size<=131072&&(/\.(txt|md|csv|tsv|json)$/i.test(file.name)||file.type.startsWith('text/'))){v.content=await file.text();}return v;}
async function submitForm(form,submitter){const fd=new FormData(form,submitter), type=form.dataset.form;const val=k=>str(fd.get(k)||'').trim();const uid=state.uid;
 try{
 switch(type){
 case 'new-demo-user':{
  const role=val('role'),name=val('name'),company=val('company');
  if(!['business','performer'].includes(role)||name.length<2||name.length>70)throw Error(term('Введите имя длиной 2–70 символов.','Есім 2–70 таңбадан тұруы керек.'));
  if(role==='business'&&(company.length<2||company.length>120))throw Error(term('Введите название компании (2–120 символов).','Компания атауын енгізіңіз (2–120 таңба).'));
  const documents=role==='business'?['offer','agreement','privacy']:['agreement','privacy','performer-agreement'];
  if(!fd.has('accept-docs'))throw Error(term('Подтвердите все документы.','Барлық құжатты растаңыз.','Accept all required documents.'));
  if(role==='business'&&!fd.has('b2b'))throw Error(term('Только компании и ИП.','Тек компаниялар мен ЖК.','Businesses and sole traders only.'));
  if(role==='performer'){
   if(!fd.has('adult'))throw Error(term('Нужны возраст 18+, ноутбук и интернет.','18 жас, ноутбук және интернет қажет.','You must be 18+ and have a laptop and internet.'));
   if(!['kz','kandas'].includes(val('citizenship')))throw Error(term('Для других статусов нужно проверять разрешение на работу.','Басқа мәртебелерге жұмыс рұқсатын тексеру қажет.','Other statuses require a work-permit review.'));
   if(val('studentStatus')==='student'&&!val('university'))throw Error(term('Укажите вуз.','ЖОО атауын көрсетіңіз.','Enter your university.'));
  }
  const user={id:window.SBData.id('user'),role,name,...(role==='performer'?{selfEmployed:true}:{}),acceptances:documents.map(doc=>({doc,version:1,at:new Date().toISOString()})),legalForm:val('legalForm'),size:val('size'),citizenship:val('citizenship'),city:val('city'),studentStatus:val('studentStatus'),university:val('university'),company:role==='business'?company:'',field:val('field').slice(0,100),bio:val('bio').slice(0,1000),skills:[],available:true,demo:true};
  d().users.push(user);
  if(!window.SBStorage.save()){d().users.pop();throw Error(term('Не удалось сохранить профиль в браузере.','Профильді браузерде сақтау мүмкін болмады.'));}
  chooseAccount(user.id);return;
 }
 case 'create-order':{
  const modal=state.modal;
  if(!checkScope(form))return;
  // Personal data is refused by the data layer too; here the field itself is shown, even inside a folded section.
  for(const field of form.querySelectorAll('input[type="text"],input:not([type]),textarea')){
   const text=field.value.trim();
   if(!text||/^\d{1,6}$/.test(text)||!window.SBBriefEngine?.privacy?.(text))continue;
   form.querySelectorAll('.field-error').forEach(node=>node.remove());
   field.setAttribute('aria-invalid','true');field.closest('details')?.setAttribute('open','');
   const note=document.createElement('small');note.className='field-error';note.setAttribute('role','alert');
   note.textContent=term('Здесь телефон, почта, ИИН или пароль. Уберите: бриф видят все исполнители.','Мұнда телефон, пошта, ЖСН немесе құпиясөз бар. Алып тастаңыз: брифті барлық орындаушы көреді.','This holds a phone number, e-mail, IIN or password. Remove it: every performer can read the brief.');
   (field.closest('.field,label')||field).insertAdjacentElement(field.closest('.field,label')?'beforeend':'afterend',note);
   field.focus({preventScroll:true});field.scrollIntoView({block:'center'});
   return;
  }
  const file=await prepareFile(fd.get('source') instanceof File&&fd.get('source').size?fd.get('source'):null)||window.SBData.drafts(uid).find(item=>item.id===modal?.draftId)?.file;
  const o=window.SBData.createOrder(uid,{pilotSession,quickDemo:modal?.quickDemo,draftId:modal?.draftId,serviceId:val('sid'),repeatId:val('repeatId'),preferredPerformer:state.modal?.preferredPerformer,custom:val('custom')==='yes',level:val('level')||'M',materialsReady:fd.has('caseRules'),materialsRights:fd.has('caseRules'),caseRules:fd.has('caseRules'),documentsAccepted:true,scopeAccepted:val('custom')==='yes'&&fd.has('caseRules'),title:val('title'),brief:val('brief'),briefDetails:Object.fromEntries(['goal','audience','deliverables','materials','acceptance'].map(key=>[key,val(key)])),structuredBrief:Object.fromEntries([...fd.entries()].filter(([key])=>key.startsWith('scope-')).map(([key,value])=>[key.slice(6),value])),notes:val('notes'),inputFile:file});state.modal=null;state.orderId=o.id;state.route='order-detail';render();success(term('Заказ создан. Что дальше — видно на странице заказа.','Тапсырыс жасалды. Келесі қадам карточкада көрсетілген.','Order created. Check the order for the next step.'));return;
 }
 case 'pay':{
  let o=getOrder(val('oid'));const pick=val('pick');
  if(pick&&o.status==='accepted_by_performer'){
   if(getUser()?.companyMembership?.role==='employee'){window.SBData.choose(uid,o.id,pick);state.modal=null;render(true);success(term('Исполнитель выбран. Теперь покупку согласует руководитель.','Орындаушы таңдалды. Енді сатып алуды басшы келіседі.','Performer chosen. The purchase now goes to your manager for approval.'));return;}
   if(!fd.has('representative'))throw Error(window.SBMessages.render('acceptTerms'));
   o=window.SBData.choose(uid,o.id,pick);
   if(!(o.status==='awaiting_payment'&&window.SBData.canPay(o,uid))){state.modal=null;render(true);success(doneText('assign'));return;}
  }
  if(!fd.has('representative'))throw Error(window.SBMessages.render('acceptTerms'));
  o=window.SBData.pay(uid,o.id,val('provider'),fd.has('representative'));
  state.modal=null;returnFocus=null;pendingFocus=null;state.route='order-detail';state.orderId=o.id;render();window.scrollTo?.({top:0});
  success(term(`DEMO-оплата подтверждена: ${ui().money(o.price)}. Работа началась, срок — до ${ui().date(o.deadline)}.`,`DEMO төлем расталды: ${ui().money(o.price)}. Жұмыс басталды, мерзімі — ${ui().kzUntil(ui().date(o.deadline))}.`,`DEMO payment confirmed: ${ui().money(o.price)}. Work has started; the deadline is ${ui().date(o.deadline)}.`));
  return;
 }
 case 'reject-decision':
  window.SBData.reviewPractical(uid,val('target'),false,val('reason'));
  break;
 case 'dispute-response':window.SBData.respondToDispute(uid,val('oid'),val('reason'));break;
 case 'scope-decision':window.SBData.decideScope(uid,val('oid'),Number(val('index')),val('decision'),val('reason'));break;
 case 'clarify':window.SBData.askClarification(uid,val('oid'),val('questions').split(/\r?\n/));break;
 case 'clarify-answer':{
  const o=getOrder(val('oid')),scope=[...fd.entries()].filter(([key])=>key.startsWith('scope-')).map(([key,value])=>[key.slice(6),value]);
  window.SBData.answerClarification(uid,o.id,o.clarifications.at(-1).questions.map((_,index)=>val('answer-'+index)),{title:val('title'),brief:val('brief'),deliverables:val('deliverables'),structured:scope.length?Object.fromEntries(scope):undefined});break;
 }
 case 'brief-decision':window.SBData.reviewBrief(uid,val('oid'),val('decision')==='yes',val('reason'));break;
 case 'coordinator-quote':window.SBData.sendQuote(uid,val('oid'),val('level'));break;
 case 'case-contract':{const o=window.SBData.acceptDemoContract(uid,val('oid'),fd.has('signed'),{price:Number(val('offerPrice')),days:Number(val('offerDays'))});if(!window.SBData.performerAgreement(uid))window.SBData.acceptPerformerAgreement(uid);if(o.quickDemo){navigate('order-detail',o.id);return;}state.modal={type:'offer-sent',oid:o.id};render(true);announceSent();return;}
 case 'skill-test':{
  const sid=val('sid'),qs=window.SBTestBank[sid];const answers=qs.map((q,i)=>fd.has('q'+i)?Number(fd.get('q'+i)):-1);const r=window.SBData.test(uid,sid,answers,val('practical'));open('test-result',{sid,result:r,answers});return;
 }
 case 'qa-call':window.SBData.requestQaCall(uid,{slot:val('slot'),note:val('note'),requestId:val('requestId')});open('qa-call-saved');return;
 case 'assign':{const o=getOrder(val('oid'));if(!window.SBData.offers(o.id).some(item=>item.performerId===val('performerId')))throw Error(window.SBMessages.render('matchingUnavailable'));state.modal=null;open('pay',{oid:o.id,pick:val('performerId')});return;}
 case 'submit-work':{
  const upload=fd.get('file');
  let file=null;
  if(upload instanceof File&&upload.size){
   const kind=window.SBData.deliveryFileKind(upload.name);
   if(!kind||kind==='text'&&upload.size>131072)throw Error(term('Выберите поддерживаемый файл. Лимит для текста — 128 КБ.','Қолдау көрсетілетін файлды таңдаңыз. Мәтіндік файл шегі — 128 КБ.','Choose a supported file. The text file limit is 128 KB.'));
   file=kind==='text'?await prepareFile(upload):{name:upload.name,size:upload.size,type:upload.type||'application/octet-stream'};
  }
  if(!file&&!val('result-link')&&getOrder(val('oid')).quickDemo){
  const content='Month,Sales\nJanuary,120000\nFebruary,145000\nMarch,151000';
  file={name:'demo-sales-summary.csv',type:'text/csv',size:content.length,content};
 }window.SBData.submitDemoDelivery(uid,val('oid'),{text:val('text'),changeSummary:val('changes'),file,link:val('result-link')},term('DEMO: проверка администратором смоделирована.','DEMO: әкімші тексерісі модельденді.','DEMO: admin review simulated.'));break;}
 case 'revision':window.SBData.revision(uid,val('oid'),val('reason'),{criterion:Number(val('criterion')),classification:val('classification'),expected:val('expected'),file:await prepareFile(fd.get('evidence')?.size?fd.get('evidence'):null)});break;
 case 'dispute':window.SBData.dispute(uid,val('oid'),val('reason'),val('kind'),fd.has('criterion')?Number(val('criterion')):undefined);break;
 case 'acceptance':{
  const o=getOrder(val('oid')),total=window.SBData.criteriaFor(o).ru.length,checks=Array.from({length:total},(_,index)=>fd.has('check'+index));
  if(val('decision')==='problem'){
   const first=checks.indexOf(false);
   if(first<0)throw Error(term('Все пункты отмечены как выполненные. Снимите отметку с пункта, который не выполнен.','Барлық тармақ орындалды деп белгіленген. Орындалмаған тармақтан белгіні алыңыз.','Every item is ticked as met. Untick the item that is not met.'));
   open(window.SBData.customerRevisions(o)<config.freeRevisions?'revision':'dispute',{oid:o.id,criterion:first,prefill:uncheckedText(o,checks)});return;
  }
  window.SBData.acceptDemoDelivery(uid,o.id,checks);state.justStamped=o.id;state.acceptTicks=null;break;
 }
 case 'level-assignment':window.SBData.submitLevelAssignment(uid,val('sid'),val('answer'),val('link'));break;
 case 'level-review':{
  const item=window.SBData.levelAssignments().find(entry=>entry.id===val('assignment')),total=item?service(item.serviceId).levels[item.size].criteria.ru.length:0;
  window.SBData.reviewLevelAssignment(uid,val('assignment'),val('decision')==='approve',Array.from({length:total},(_,index)=>fd.has('check'+index)),val('reason'));break;
 }
 case 'refuse':window.SBData.refuse(uid,val('oid'),val('reason'));break;
 case 'extension':window.SBData.requestExtension(uid,val('oid'),Number(val('days')),val('reason'));break;
 case 'pilot-contacts':window.SBData.setPilotContacts(uid,val('contacts'));break;
 case 'resolve':window.SBData.resolve(uid,val('oid'),val('resolution'),val('reason'));break;
 case 'review':window.SBData.review(uid,val('oid'),val('rating'),val('review'),fd.has('consent'));break;
 case 'message':{
  // IIN, card number or password: refused with a note under the field, the text stays for editing.
  const sensitive=window.SBData.chatSensitive?.(val('text'));
  if(sensitive){const input=form.querySelector('[name="text"]');form.querySelector('.chat-error')?.remove();const note=document.createElement('p');note.className='chat-error field-error';note.id='chat-error-'+String(form.dataset.oid).replace(/[^\w-]/g,'');note.setAttribute('role','alert');note.textContent=window.SBMessages.render('chatPersonalData');form.append(note);input?.setAttribute('aria-invalid','true');input?.setAttribute('aria-describedby',note.id);input?.focus();return;}
  window.SBData.message(uid,form.dataset.oid,val('text'));delete state.inbox.drafts[form.dataset.oid];form.reset();render(true);const box=$('#chat-box');if(box)box.scrollTop=box.scrollHeight;scrollInbox();if(state.route==='messages')$('#inbox-message-input')?.focus({preventScroll:true});toast(term('Сообщение отправлено и сохранено.','Хабарлама жіберілді және сақталды.'));return;
 }
 case 'filter':state.filters={query:val('query'),status:val('status'),category:val('category'),sort:val('sort'),queue:val('queue')};render(true);return;
 case 'profile':window.SBData.updateProfile(uid,{name:val('name'),bio:val('bio'),available:fd.has('available'),company:val('company'),field:val('field')});break;
 default:throw Error('Unknown form: '+type);
 }
 state.modal=null;returnFocus=pendingFocus;pendingFocus=null;render(true);
 // The button that opened the dialog is often gone after the step: focus moves to the next step instead of the page top.
 requestAnimationFrame(()=>{const active=document.activeElement;if(active&&active!==document.body)return;const next=[...document.querySelectorAll('.order-move .btn,.order-primary .btn')].find(el=>el.offsetParent);if(next)next.focus({preventScroll:true});else focusMain();});
 let said=doneText(type);
 if(type==='assign'){try{if(window.SBData.order(val('oid')).status==='approval_pending')said=term('Исполнитель выбран. Теперь покупку согласует руководитель.','Орындаушы таңдалды. Енді сатып алуды басшы келіседі.','Performer chosen. The purchase now goes to your manager for approval.');}catch{}}
 success(said);
 // After acceptance the stamp lands on the receipt: bring it into view on phones and tablets.
 if(type==='acceptance'&&matchMedia('(max-width:1023px)').matches)requestAnimationFrame(()=>document.querySelector('[data-receipt]')?.scrollIntoView({block:'center'}));
 }catch(e){toast(e.message||term('Не удалось сохранить форму.','Пішінді сақтау мүмкін болмады.','The form could not be saved.'),true);}
}
// In-page acceptance: the unticked items prefill the free revision; "all per checklist" ticks every item visibly.
function uncheckedText(o,checks){
 const items=ui().loc(window.SBData.criteriaFor(o)),open=items.map((text,index)=>[index,text]).filter(([index])=>!checks[index]);
 if(!open.length)return '';
 return term('Не выполнено по чек-листу:','Чек-лист бойынша орындалмады:','Not met on the checklist:')+'\n'+open.map(([index,text])=>`${index+1}. ${text}`).join('\n');
}
function updateAcceptance(form){
 const boxes=[...form.querySelectorAll('[data-accept-check]')],done=boxes.filter(box=>box.checked).length,left=boxes.length-done;
 // ticks survive a re-render (a dialog opening over the page, a background refresh)
 const oid=form.querySelector('[name="oid"]')?.value;if(oid&&form.matches('[data-accept-form]'))state.acceptTicks={oid,checks:boxes.map(box=>box.checked)};
 const go=document.querySelector(`[data-accept-submit][form="${form.id}"]`)||form.querySelector('[data-accept-submit]');
 const problem=document.querySelector('[data-accept-action] [data-accept-problem]')||form.querySelector('[data-accept-problem]');
 const summary=form.querySelector('[data-accept-summary]');
 if(summary)summary.textContent=term(`Отмечено ${done} из ${boxes.length}`,`${boxes.length} тармақтың ${done}-і белгіленді`,`${done} of ${boxes.length} ticked`)+(left?'':' · '+term('можно принимать','қабылдауға болады','ready to accept'));
 form.closest('.ck-accept-block')?.querySelector('[data-action="tick-all"]')?.toggleAttribute('hidden',left===0);
 if(go){go.disabled=left>0;let labels=[];try{labels=JSON.parse(go.dataset.labels||'[]');}catch{}const label=go.querySelector('[data-accept-label]');if(label&&labels.length)label.textContent=labels[left]??labels.at(-1);go.classList.toggle('ck-btn-go',!left);go.classList.toggle('btn-line',!!left);const demo=go.querySelector('[data-accept-demo]');if(demo)demo.hidden=!!left;}
 if(problem)problem.disabled=!left;
 const rc=document.querySelector('.ck-receipt[data-receipt]');
 if(rc){rc.dataset.state=left?'locked':'ready';[...rc.querySelectorAll('.ck-perf>i')].forEach((seg,index)=>seg.classList.toggle('is-on',index<done));}
 // legacy dialog panel
 const panel=form.querySelector('[data-accept-payout]');
 if(panel){const open=!left;panel.dataset.state=open?'open':'locked';[...panel.querySelectorAll('.accept-payout-bar>i')].forEach((seg,index)=>seg.classList.toggle('is-on',index<done));const note=panel.querySelector('[data-accept-note]');if(note)note.textContent=open?panel.dataset.noteOpen:panel.dataset.noteLocked;}
}
function tickAll(){
 const form=document.querySelector('[data-accept-form]');if(!form)return;
 const boxes=[...form.querySelectorAll('[data-accept-check]')].filter(box=>!box.checked),step=matchMedia('(prefers-reduced-motion: reduce)').matches?0:120;
 boxes.forEach((box,index)=>setTimeout(()=>{box.checked=true;box.dispatchEvent(new Event('change',{bubbles:true}));if(index===boxes.length-1)document.querySelector(`[data-accept-submit][form="${form.id}"]`)?.focus({preventScroll:true});},index*step));
}
// What exactly happened, instead of a generic "Saved".
function doneText(type){
 return ({
  apply:term('Отклик отправлен: клиент увидит вашу цену и срок.','Өтінім жіберілді: клиент бағаңыз бен мерзіміңізді көреді.','Offer sent: the client sees your price and deadline.'),
  assign:term('Исполнитель выбран. Оплатите заказ — работа начнётся сразу.','Орындаушы таңдалды. Тапсырысты төлеңіз — жұмыс бірден басталады.','Performer chosen. Pay for the order and work starts at once.'),
  pay:term('Оплата проведена · DEMO. Работа началась, срок идёт.','Төлем жүргізілді · DEMO. Жұмыс басталды, мерзім жүріп жатыр.','Payment recorded · DEMO. Work has started and the deadline is running.'),
  'submit-work':term('Результат сдан на приёмку по чек-листу.','Нәтиже чек-лист бойынша қабылдауға тапсырылды.','Result delivered for checklist acceptance.'),
  acceptance:term('Результат принят по чек-листу.','Нәтиже чек-лист бойынша қабылданды.','Result accepted by the checklist.'),
  revision:term('Запрос на доработку отправлен исполнителю.','Түзету сұрауы орындаушыға жіберілді.','Revision request sent to the performer.'),
  dispute:term('Спор открыт: администратор решит по пункту чек-листа за 2 рабочих дня.','Дау ашылды: әкімші чек-лист тармағы бойынша 2 жұмыс күнінде шешеді.','Dispute opened: the admin decides on the checklist item within 2 working days.'),
  resolve:term('Решение по спору записано, стороны получили уведомление.','Дау бойынша шешім жазылды, тараптар хабарлама алды.','The dispute decision is recorded and both sides are notified.'),
  refuse:term('Вы отказались от задачи: клиент выберет возврат или передачу задачи другому исполнителю.','Тапсырмадан бас тарттыңыз: клиент қайтаруды немесе басқа орындаушыны таңдайды.','You refused the task: the client will choose a refund or another performer.'),
  extension:term('Просьба о продлении отправлена клиенту.','Мерзімді ұзарту өтініші клиентке жіберілді.','Extension request sent to the client.'),
  review:term('Отзыв сохранён и виден в паспорте исполнителя.','Пікір сақталды және орындаушы паспортында көрінеді.','Review saved and shown in the performer passport.'),
  'level-assignment':term('Задание отправлено администратору на проверку.','Тапсырма әкімшіге тексеруге жіберілді.','Assignment sent to the admin for review.'),
  'level-review':term('Решение по заданию записано.','Тапсырма бойынша шешім жазылды.','The assignment decision is recorded.')
 })[type];
}
// Inline validation in the language of the interface instead of the browser's bubble.
function invalidText(field){
 const v=field.validity;
 if(v.valueMissing)return field.type==='checkbox'?term('Отметьте, чтобы продолжить.','Жалғастыру үшін белгілеңіз.','Tick this to continue.'):field.type==='radio'?term('Выберите вариант.','Нұсқаны таңдаңыз.','Choose an option.'):term('Заполните это поле.','Бұл өрісті толтырыңыз.','Fill in this field.');
 if(v.tooShort)return term(`Минимум ${field.minLength} символов, сейчас ${field.value.length}.`,`Кемінде ${field.minLength} таңба, қазір ${field.value.length}.`,`At least ${field.minLength} characters, now ${field.value.length}.`);
 if(v.tooLong)return term(`Не больше ${field.maxLength} символов.`,`${field.maxLength} таңбадан артық емес.`,`No more than ${field.maxLength} characters.`);
 if(v.rangeUnderflow)return term(`Не меньше ${field.min}.`,`${field.min}-ден кем емес.`,`No less than ${field.min}.`);
 if(v.rangeOverflow)return term(`Не больше ${field.max}.`,`${field.max}-ден артық емес.`,`No more than ${field.max}.`);
 if(v.stepMismatch)return term('Введите целое число.','Бүтін сан енгізіңіз.','Enter a whole number.');
 return term('Проверьте значение этого поля.','Бұл өрістің мәнін тексеріңіз.','Check the value of this field.');
}
function validate(form){
 form.querySelectorAll('.field-error').forEach(node=>node.remove());
 form.querySelectorAll('[aria-invalid]').forEach(node=>node.removeAttribute('aria-invalid'));
 const bad=[...form.elements].filter(field=>field.willValidate&&!field.checkValidity());
 if(!bad.length)return true;
 const seen=new Set();
 for(const field of bad){
  if(field.type==='radio'){if(seen.has(field.name))continue;seen.add(field.name);}
  field.setAttribute('aria-invalid','true');
  const fold=field.closest('details');if(fold)fold.open=true;
  const note=document.createElement('small');note.className='field-error';note.setAttribute('role','alert');note.textContent=invalidText(field);
  (field.closest('.check-row,.field,label,fieldset')||field).insertAdjacentElement(field.closest('.check-row,.field,label,fieldset')?'beforeend':'afterend',note);
 }
 const first=bad[0];first.closest('details')?.setAttribute('open','');
 first.focus({preventScroll:true});first.scrollIntoView({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 return false;
}
// An error note goes away as soon as its field becomes valid.
for(const type of ['input','change'])document.addEventListener(type,event=>{const field=event.target;if(!field?.matches?.('[aria-invalid="true"]')||!field.checkValidity?.())return;field.removeAttribute('aria-invalid');const holder=field.closest('.check-row,.field,label,fieldset,.checkout-consent,.checkout-methods');holder?.querySelectorAll('.field-error').forEach(node=>node.remove());if(field.type==='radio')field.closest('fieldset')?.querySelectorAll('[aria-invalid]').forEach(node=>node.removeAttribute('aria-invalid'));});
// The full test bank (125 KB) is loaded only when a performer opens a test.
// It is also fetched once the browser is idle, so the first test opens without a pause.
window.addEventListener('load',()=>{const later=window.requestIdleCallback||(fn=>setTimeout(fn,2000));later(()=>loadTestBank(),{timeout:4000});});
let testBankLoading=null;
function loadTestBank(){
 if(window.SBTestBankFull)return Promise.resolve();
 return testBankLoading??=new Promise(resolve=>{const tag=document.createElement('script');tag.src='js/assessments.js?v='+encodeURIComponent(window.SBVersion?.revision||'');tag.onload=()=>{window.SBTestBankFull=true;resolve();};tag.onerror=()=>{testBankLoading=null;resolve();};document.head.append(tag);});
}
async function clicked(el){const action=el.dataset.action,oid=el.dataset.oid,sid=el.dataset.sid,target=el.dataset.target;
 try{
 switch(action){
 case 'history-back':if(navigation.index>0)history.back();break;
 case 'history-forward':if(navigation.index<navigation.latest)history.forward();break;
 case 'navigate':navigate(el.dataset.route||'dashboard');if(el.dataset.seg){state.filters={...state.filters,status:el.dataset.seg};render(true);}break;
 case 'open-order':navigate('order-detail',oid);break;
 case 'order-tab':state.orderTab={oid:state.orderId,tab:el.dataset.tab};render(true);document.querySelector('.order-tabs')?.scrollIntoView({block:window.matchMedia('(max-width:760px)').matches?'start':'nearest'});document.querySelector(`.order-tab[data-tab="${el.dataset.tab}"]`)?.focus({preventScroll:true});if(el.dataset.tab==='chat'){const box=document.getElementById('chat-box');if(box)box.scrollTop=box.scrollHeight;}break;
 case 'inbox-thread':state.inbox.threadId=oid;state.inbox.filter='all';state.inbox.mobileChat=true;window.SBData.markThreadRead(state.uid,oid);render(true);scrollInbox();if(window.matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>$('.inbox-layout')?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));break;
 case 'inbox-back':state.inbox.mobileChat=false;render(true);break;
 case 'inbox-filter':state.inbox.filter=el.dataset.filter==='unread'?'unread':'all';state.inbox.mobileChat=false;render(true);break;
 case 'scroll-to':{if(state.route!=='landing'){navigate('landing');}requestAnimationFrame(()=>{const t=document.getElementById(target);if(t)t.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});});break;}
 case 'menu':state.mobile=!state.mobile;if(state.mobile)overlayOpened();render(true);break;
 case 'language':if(!['ru','kz','en'].includes(el.dataset.language))break;{
  // A dialog with typed text survives the change of language: the fields are filled again by name.
  const form=document.querySelector('.modal form'),kept=form?[...form.elements].filter(field=>field.name&&!['hidden','file','submit','button'].includes(field.type)).map(field=>[field.name,field.type,field.type==='checkbox'||field.type==='radio'?field.checked:field.value,field.value]):[];
  const chat=document.querySelector('form[data-form="message"] [name="text"]')?.value||'';
  window.SBData.changeLanguage(el.dataset.language);render(true);window.SBShow?.refresh();
  if(chat){const box=document.querySelector('form[data-form="message"] [name="text"]');if(box&&!box.value)box.value=chat;}
  const again=document.querySelector('.modal form');
  if(again)kept.forEach(([name,type,value,raw])=>{const list=[...again.elements].filter(field=>field.name===name&&field.type===type);const field=type==='radio'?list.find(item=>item.value===raw):list[0];if(!field)return;if(type==='checkbox'||type==='radio'){if(field.checked!==value){field.checked=value;field.dispatchEvent(new Event('change',{bubbles:true}));}}else if(field.value!==value){field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));}});
  break;}
 case 'account-picker':open('account');break;
 // DEMO handoff from a performer whose practical answer waits for the admin: open the admin's queue.
 case 'handoff-admin':{const admin=d().users.find(user=>user.role==='admin');if(admin)choose(admin.id,{route:'admin-performers'});break;}
 case 'admin-entry':{
  const admin=d().users.find(user=>user.role==='admin');
  if(!admin){toast(term('В данных нет администратора.','Деректерде әкімші жоқ.'),true);break;}
  choose(admin.id);break;
 }
 case 'add-demo-user':open('new-demo-user',{role:el.dataset.role,order:state.modal?.order});break;
 case 'open-department':navigate('catalog',null,el.dataset.department);break;
 case 'service-info':open('service-info',{sid});break;


 case 'begin-demo':open('account',{role:el.dataset.role});break;
 case 'logout':state.uid=null;savePersona();navigate('landing');break;
 case 'switch-account':chooseAccount(el.dataset.uid);break;
 case 'landing-category':{
  if(!config.packages[sid])break;
  const scroll=el.parentElement.scrollLeft;
  state.landingCategory=sid;render(true);
  const button=$(`[data-action="landing-category"][data-sid="${sid}"]`);
  button.parentElement.scrollLeft=scroll;
  button.focus({preventScroll:true});
  break;
 }
 case 'landing-order':open('account',{role:'business',order:{builder:true,sid,level:el.dataset.level}});break;
 case 'continue-as-route':{
  const target=state.restricted;
  const actor=target&&demoActor(target.role);
  if(actor)choose(actor.id,target);
  break;
 }
 case 'continue-as':{
  const o=getOrder(oid),candidate=ui().nextDemoActor(o);
  if(candidate&&candidate.id===el.dataset.uid)choose(candidate.id,{route:'order-detail',oid});
  break;
 }
 case 'save-draft':{const form=$('[data-form="create-order"]');if(form){persistDraft(form);close();navigate('orders');}break;}
 case 'resume-draft':{const draft=window.SBData.drafts(state.uid).find(item=>item.id===el.dataset.draft);if(draft)open('order',{sid:draft.serviceId,custom:draft.custom,draftId:draft.id,repeatId:draft.values.repeatId});break;}
 case 'duplicate-draft':tryAction(()=>window.SBData.duplicateDraft(state.uid,el.dataset.draft));break;
 case 'delete-draft':confirmAction(term('Удалить этот черновик?','Бұл нобайды жою керек пе?','Delete this draft?'),()=>window.SBData.deleteDraft(state.uid,el.dataset.draft));break;
 case 'quick-demo':choose('b1');navigate('catalog',null,'excel');open('order',{sid:'excel',level:'M',quickDemo:true});break;
 case 'start-order':if(getUser()?.role!=='business'){open('account',{role:'business',order:sid==='custom'?undefined:{builder:true,sid,level:el.dataset.level}});return;}if(sid==='custom'||!window.SBBriefAssistant){open('order',{sid,level:el.dataset.level});break;}if(state.modal)close();window.SBBriefAssistant.open({sid,level:el.dataset.level});break;
 case 'apply':open('case-contract',{oid});break;
 case 'decline-case':tryAction(()=>window.SBData.decline(state.uid,oid));navigate('opportunities');break;
 case 'practical-decision':if(el.dataset.accept==='yes')tryAction(()=>window.SBData.reviewPractical(state.uid,el.dataset.test,true));else open('reject-decision',{kind:'practical',target:el.dataset.test});break;
 case 'dispute-response':open('dispute-response',{oid});break;
 case 'decide-scope':open('scope-decision',{oid,index:el.dataset.index});break;
 case 'clarify':open('clarify',{oid});break;
 case 'clarify-answer':open('clarify-answer',{oid});break;
 case 'review-brief':open('brief-decision',{oid});break;
 case 'deadline-decision':tryAction(()=>window.SBData.answerDeadline(state.uid,oid,el.dataset.accept==='yes'));break;
 case 'specialist-profile':open('specialist-profile',{uid:el.dataset.user});break;
 case 'preferred-order':if(getUser()?.role==='business')open('order',{sid,preferredPerformer:el.dataset.user});break;
 case 'repeat-case':{const previous=getOrder(oid);if(previous.businessId===state.uid&&previous.status==='completed')open('order',{sid:previous.custom?'custom':previous.serviceId,level:previous.level||'M',repeatId:oid});break;}
 case 'show-policy':{const existing=document.querySelector('#policy-dialog');existing?.remove();const dialog=document.createElement('dialog');dialog.id='policy-dialog';dialog.className='surface policy-document';dialog.innerHTML='<h2>'+esc(ui().documentTitle(el.dataset.policy))+'</h2>'+ui().policyText(el.dataset.policy)+'<form method="dialog"><button class="btn btn-primary">'+ui().t('close')+'</button></form>';dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();break;}
 case 'case-documents':open('case-documents',{oid});break;
 case 'print-order-document':if(document.querySelector('.printable-order-document'))window.print();break;
 case 'view-case-document':open('case-documents',{oid,key:el.dataset.key});break;
 case 'send-quote':open('coordinator-quote',{oid});break;
 case 'corporate-decision':if(el.dataset.accept==='yes'){const ok=tryAction(()=>window.SBData.decideApproval(state.uid,oid,true));if(ok&&window.SBData.canPay(getOrder(oid),state.uid))open('pay',{oid});}else confirmAction(term('Отклонить покупку? Заказ будет закрыт, исполнители получат уведомление.','Сатып алудан бас тарту керек пе? Тапсырыс жабылады, орындаушылар хабарлама алады.','Decline the purchase? The order will be closed and the performers will be notified.'),()=>window.SBData.decideApproval(state.uid,oid,false),undefined,term('Покупка отклонена, заказ закрыт.','Сатып алу қабылданбады, тапсырыс жабылды.','The purchase is declined and the order is closed.'));break;
 case 'quote-decision':tryAction(()=>window.SBData.answerQuote(state.uid,oid,el.dataset.accept==='yes'));break;
 // Close an order in two clicks: one button, one confirmation with the four amounts; split, schedule and payout run together.
 case 'split-case':case 'settle-order':{const o=getOrder(oid);if(!o)break;const q=window.SBData.quote(o);
  confirmAction(term(`Провести расчёт и выплату · DEMO? Клиент заплатил ${money(q.clientTotal)}: сбор SkillBridge ${money(q.commission)}, удержания ${money(q.socialPayment)} — в бюджет, исполнителю на карту ${money(q.performerNet)}. Реальные деньги не переводятся.`,`Есеп айырысу мен төлемақыны жүргізу керек пе · DEMO? Клиент ${money(q.clientTotal)} төледі: SkillBridge алымы ${money(q.commission)}, ұстап қалулар ${money(q.socialPayment)} — бюджетке, орындаушының картасына ${money(q.performerNet)}. Нақты ақша аударылмайды.`,`Record the settlement and payout · DEMO? The client paid ${money(q.clientTotal)}: SkillBridge fee ${money(q.commission)}, ${money(q.socialPayment)} withheld to the budget, ${money(q.performerNet)} to the performer's card. No real money moves.`),
   ()=>{const id=oid;if(getOrder(id).status==='approved')window.SBData.split(state.uid,id);if(getOrder(id).status==='split_done')window.SBData.schedulePayout(state.uid,id);if(getOrder(id).status==='payout_pending')window.SBData.release(state.uid,id);},
   term('Провести · DEMO','Жүргізу · DEMO','Record · DEMO'),term('Расчёт и выплата записаны · DEMO','Есеп айырысу мен төлемақы жазылды · DEMO','Settlement and payout recorded · DEMO'));break;}
 case 'schedule-payout':tryAction(()=>window.SBData.schedulePayout(state.uid,oid));break;
 case 'advance-demo':{const waiting=window.SBStorage.state().orders.filter(o=>o.status==='client_review').length;window.SBData.processDue(Date.parse(window.SBData.workingDeadline(config.autoAcceptWorkingDays)),{windows:false});render();const left=window.SBStorage.state().orders.filter(o=>o.status==='client_review').length;toast(waiting-left>0?term(`Автоприёмка: принято заказов — ${waiting-left}. Сроки работы эта кнопка не сдвигает.`,`Автоматты қабылдау: қабылданған тапсырыс — ${waiting-left}. Жұмыс мерзімдері бұл батырмамен жылжымайды.`,`Auto-acceptance: ${waiting-left} orders accepted. This button does not move work deadlines.`):term('Заказов на приёмке нет: принимать нечего.','Қабылдауда тапсырыс жоқ.','No orders in review: nothing to accept.'));break;}
 case 'open-pay':open('pay',{oid});break;
 case 'qa-contact':open('qa-contact',{requestId:window.SBData.id('qa-request')});break;
 case 'open-test':{const wait=window.SBData.testRetryAt?.(state.uid,sid);if(wait){toast(term(`Следующая попытка теста — ${ui().dueDate(wait)}.`,`Тесттің келесі әрекеті — ${ui().dueDate(wait)}.`,`The next test attempt: ${ui().dueDate(wait)}.`),true);break;}await loadTestBank();open('test',{sid});break;}
 case 'open-assign':if(el.dataset.pick&&getOrder(oid)?.status==='accepted_by_performer'){open('pay',{oid,pick:el.dataset.pick});break;}open('assign',{oid,pick:el.dataset.pick||''});requestAnimationFrame(()=>document.querySelector('.modal [data-offer-choice]:checked')?.dispatchEvent(new Event('change',{bubbles:true})));break;
 case 'open-submit':open('submit',{oid});break;
 case 'open-revision':{const form=document.querySelector('[data-accept-form]');if(form&&form.querySelector('[name="oid"]')?.value===oid){const checks=[...form.querySelectorAll('[data-accept-check]')].map(box=>box.checked);const first=checks.indexOf(false);open('revision',{oid,criterion:first<0?0:first,prefill:uncheckedText(getOrder(oid),checks)});}else open('revision',{oid});break;}
 case 'open-dispute':open('dispute',{oid});break;
 case 'open-resolve':open('resolve',{oid});break;
 case 'open-review':open('review',{oid});break;
 case 'confirm-action':{
  const fn=state.modal?.fn,done=state.modal?.done;
  if(fn){state.modal=null;tryAction(fn,done||term('Готово','Дайын','Done'));}
  break;
 }
 case 'close-modal':close();break;
 case 'deadline-republish':confirmAction(term('Передать задачу другому исполнителю? Деньги из резерва вернутся вам (в демо — симуляция), а оплатите вы снова после выбора нового исполнителя.','Тапсырманы басқа орындаушыға беру керек пе? Резерв сізге қайтарылады (демода — симуляция), төлем — жаңа орындаушы таңдалғаннан кейін.','Pass the task to another performer? The reserved money returns to you (simulated in the demo), and you pay again once you choose a new performer.'),()=>window.SBData.deadlineChoice(state.uid,oid,'republish'),undefined,term('Задача снова в ленте, первой в списке · DEMO','Тапсырма басқа орындаушыларға берілді · DEMO','The task is back in the feed, at the top · DEMO'));break;
 case 'deadline-refund':confirmAction(term('Вернуть всю сумму и закрыть заказ? В демо — симуляция.','Соманы толық қайтарып, тапсырысты жабу керек пе? Демода — симуляция.','Refund the full amount and close the order? Simulated in the demo.'),()=>window.SBData.deadlineChoice(state.uid,oid,'refund'),undefined,term('Деньги возвращены клиенту · DEMO','Ақша клиентке қайтарылды · DEMO','The money is refunded to the client · DEMO'));break;
 case 'cancel-order':confirmAction(term('Отменить неоплаченный DEMO заказ?','Төленбеген DEMO тапсырысын тоқтату керек пе?'),()=>window.SBData.cancel(state.uid,oid),undefined,term('Заказ отменён.','Тапсырыс тоқтатылды.','The order is cancelled.'));break;
 case 'start-work':tryAction(()=>window.SBData.start(state.uid,oid),term('Работа начата.','Жұмыс басталды.'));break;
 case 'client-approve':{const box=document.querySelector('[data-accept-form] [data-accept-check]');if(box){box.closest('section')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});box.focus({preventScroll:true});}else open('acceptance',{oid});break;}
 case 'tick-all':tickAll();break;
 case 'sort-offers':open('assign',{oid,sort:el.dataset.sort});break;
 case 'withdraw-offer':confirmAction(term('Отозвать отклик? Клиент увидит, что вы больше не участвуете.','Өтінімді қайтарып алу керек пе? Клиент сіздің қатыспайтыныңызды көреді.','Withdraw the offer? The client will see that you no longer take part.'),()=>window.SBData.withdrawOffer(state.uid,oid),term('Отозвать отклик','Өтінімді қайтарып алу','Withdraw the offer'),term('Отклик отозван.','Өтінім қайтарып алынды.','The offer is withdrawn.'));break;
 case 'open-refuse':open('refuse',{oid});break;
 case 'open-extension':open('extension',{oid});break;
 
 case 'extend-offers':tryAction(()=>window.SBData.extendOffers(state.uid,oid),term('Окно откликов продлено.','Өтінімдер терезесі ұзартылды.','The offer window is extended.'));break;
 case 'open-level-assignment':open('level-assignment',{sid});break;
 case 'open-level-review':open('level-review',{assignment:el.dataset.assignment});break;
 case 'rule-step':state.ruleStep=Number(el.dataset.step)||0;state.focusRule='';render(true);break;
 case 'open-rule':state.focusRule=el.dataset.rule||'';state.ruleStep=0;navigate('rules');requestAnimationFrame(()=>document.getElementById('rule-'+state.focusRule)?.scrollIntoView({block:'center'}));break;
 case 'release':confirmAction(term('Зафиксировать DEMO выплату? Реальные деньги не переводятся.','Демо төлемін сақтау керек пе?'),()=>window.SBData.release(state.uid,oid),undefined,term('Выплата записана · DEMO','Төлемақы жазылды · DEMO','Payout recorded · DEMO'));break;
 case 'read-all':tryAction(()=>window.SBData.markAllRead(state.uid));break;
 case 'open-notification':window.SBData.markRead(state.uid,el.dataset.nid);if(el.dataset.tab)state.orderTab={oid,tab:el.dataset.tab};navigate('order-detail',oid);break;
 case 'withdraw-consent':confirmAction(term('Отозвать согласие на публикацию отзыва? Отзыв исчезнет из профиля исполнителя.','Пікірді жариялауға келісімді қайтарып алу керек пе? Пікір орындаушы профилінен жойылады.','Withdraw the consent to publish the review? The review will disappear from the performer\'s profile.'),()=>window.SBData.withdrawConsent(state.uid,oid));break;
 case 'read-notification':tryAction(()=>window.SBData.markRead(state.uid,el.dataset.nid));break;
 case 'export':window.SBStorage.download();toast(term('JSON экспортирован.','JSON экспортталды.'));break;
 case 'save-json':{const result=await window.SBStorage.saveFile();if(result==='file')toast(term('JSON сохранён в выбранный файл.','JSON файлға сақталды.'));if(result==='download')toast(term('JSON скачан (прямое сохранение не поддерживается).','JSON жүктелді.'));break;}
 case 'import':$('#json-import').click();break;
 case 'backup':window.SBStorage.backup();toast(term('Локальный снимок сохранен.','Демо көшірмесі сақталды.'));break;
 case 'restore':confirmAction(term('Восстановить предыдущий снимок? Текущие изменения заменятся.','Алдыңғы көшірмені қалпына келтіру керек пе?'),()=>{window.SBStorage.restore();if(!window.SBData.user(state.uid))state.uid=null;});break;
 case 'reset-defense':confirmAction(term('Восстановить исходные демо-данные?','Бастапқы демо деректерді қалпына келтіру керек пе?','Restore the original demo data?'),restartDemo);break;
 case 'reset':confirmAction(term('Сбросить ВСЕ изменения и восстановить исходные DEMO данные?','Барлық өзгерістерді жойып, бастапқы демо деректерді қалпына келтіру керек пе?'),()=>{resetDemo();state.filters={query:'',status:'',category:''};state.modal=null;});break;
 case 'clear-filter':state.filters={query:'',status:'',category:''};render(true);break;
 case 'download-cert':certificate(oid);break;
 default:toast(term('Это действие пока не поддерживается.','Бұл әрекет әзірге қолжетімсіз.'),true);
 }
 }catch(e){toast(e.message||String(e),true);}
}
const SBApp={acceptTicks:oid=>state.acceptTicks?.oid===oid?state.acceptTicks.checks:null,stampLanding:()=>state.justStamped||null,orderTab:()=>state.orderTab&&state.orderTab.oid===state.orderId&&['task','chat','money','history'].includes(state.orderTab.tab)?state.orderTab.tab:'task',setOrderTab:(tab,oid)=>{state.orderTab={oid:oid||state.orderId,tab};},focusRule:()=>state.focusRule||'',ruleStep:()=>state.ruleStep||0,landingCategory:()=>state.landingCategory,quickDemoEnabled:()=>new URLSearchParams(location.search).get('qa')==='1',catalogDepartment:()=>state.catalogDepartment,canGoBack:()=>navigation.index>0,canGoForward:()=>navigation.index<navigation.latest,saveFailed:()=>toast(term('Не удалось сохранить изменения в этом браузере: хранилище заполнено или недоступно.','Өзгерістерді осы браузерде сақтау мүмкін болмады: қойма толы немесе қолжетімсіз.','The changes could not be saved in this browser: storage is full or unavailable.'),true),uid:()=>state.uid,route:()=>state.route,orderId:()=>state.orderId,mobileOpen:()=>state.mobile,filters:()=>state.filters,inboxState:()=>state.inbox,render,navigate,choose,open,close,reset:resetDemo,leave:()=>{state.uid=null;state.modal=null;try{sessionStorage.removeItem('sb-current-user');}catch(error){}savePersona();}};
SBApp.pilotSession=()=>pilotSession;
SBApp.toast=toast;
SBApp.consentCopy=consentCopy;
window.SBApp=SBApp;
function refreshOrderTier(form){
 const srv=service(form.elements.sid.value),level=form.elements.level?.value;
 if(!level||!srv.levels[level])return;
 const tier=srv.levels[level],limit=window.SBBrief.limits[srv.id][level];
 const price=state.modal?.type==='order'&&document.querySelector('[data-order-tier-price]');
 if(price)price.textContent=level+' · '+ui().rangeLabel(level);
 form.querySelector('[data-order-tier-description]').textContent=ui().loc(tier.deliverable);
 for(const section of form.querySelectorAll('[data-scope-key]')){
  const field=section.querySelector('input');
  section.hidden=field.disabled=limit[section.dataset.scopeKey]===0;
  field.removeAttribute('aria-invalid');
  section.querySelector('.scope-error').textContent='';
 }
}
function checkScope(form){
 const fields=[...form.querySelectorAll('[data-scope-key]')];
 for(const section of fields){
  section.querySelector('input').removeAttribute('aria-invalid');
  section.querySelector('.scope-error').textContent='';
 }
 const values=Object.fromEntries(fields.filter(section=>!section.hidden).map(section=>[section.dataset.scopeKey,section.querySelector('input').value]));
 const level=form.elements.level?.value||'M';
 const validation=window.SBBrief.validate(form.elements.sid.value,level,form.elements.custom.value==='yes',values);
 if(!validation.exceeds)return true;
 const bad=new Map(validation.exceeds);
 let first;
 for(const section of fields){
  if(!bad.has(section.dataset.scopeKey))continue;
  const field=section.querySelector('input'),message=section.querySelector('.scope-error'),max=bad.get(section.dataset.scopeKey);
  message.id=field.id+'-error';
  message.textContent=term(`${level}: максимум ${max}`,`${level}: ең көбі ${max}`,`${level}: up to ${max}`);
  field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',message.id);
  if(!first)first=section.hidden?form.querySelector('[name="level"]:checked'):field;
 }
 first?.focus({preventScroll:true});first?.scrollIntoView({block:'center'});return false;
}
function showBrandImages(root){
 for(const badge of root.querySelectorAll('.payment-brand-badge')){
  const image=badge.querySelector('img');
  image.addEventListener('load',()=>{badge.hidden=false;},{once:true});
  if(image.complete&&image.naturalWidth)badge.hidden=false;
 }
}
function initialize(){
 // A presentation in another tab keeps the visitor's data aside; this tab keeps showing its own until the presentation ends.
 let showNoticeShown=false;
 window.addEventListener('storage',event=>{
  if(event.key!=='skillbridge_demo_v1'||!event.newValue||window.SBShow?.active())return;
  let otherTabShow=false;try{otherTabShow=localStorage.getItem('sb-show-backup')!==null;}catch(error){}
  if(otherTabShow){if(!showNoticeShown){showNoticeShown=true;toast(term('В другой вкладке идёт презентация. Здесь пока остаются ваши данные — лучше не менять их до её окончания.','Басқа бетте презентация жүріп жатыр. Мұнда әзірге өз деректеріңіз тұр — ол аяқталғанша оларды өзгертпеген дұрыс.','A presentation is running in another tab. Your own data stays here — better not change it until the presentation ends.'));}return;}
  showNoticeShown=false;
  if(window.SBStorage.sync()&&!state.modal)render(true);
 });
 document.addEventListener('change',event=>{
  const radio=event.target;
  if(!radio.matches('[data-form="pay"] input[name="provider"]'))return;
  const invoice=radio.value==='invoice';
  radio.form.querySelector('[data-payment-hint="invoice"]').hidden=!invoice;
  radio.form.querySelector('[data-payment-hint="card"]').hidden=invoice;
 });

 document.addEventListener('input',event=>{
  const form=event.target.closest('[data-form="create-order"]');
  if(form&&event.target.type!=='file'&&state.modal?.type==='order'){
   if(event.target.name==='level')refreshOrderTier(form);
   const scope=event.target.closest('[data-scope-key]');
   if(scope){event.target.removeAttribute('aria-invalid');scope.querySelector('.scope-error').textContent='';}
   if(event.target.name==='level'&&!state.modal.quickDemo&&form.elements.title.value===form.elements.title.defaultValue){
    const title=form.elements.title;
    title.value=ui().loc(service(form.elements.sid.value).title)+' — '+event.target.value;
    title.defaultValue=title.value;
   }
   try{persistDraft(form);if(event.target.name==='sid')render(true);}catch(error){toast(error.message,true);}
  }
 });
 document.addEventListener('change',async event=>{
  const field=event.target,form=field.closest('[data-form="create-order"]');
  if(!form||field.type!=='file'||!field.files?.length)return;
  try{const modal=state.modal;persistDraft(form);const file=await prepareFile(field.files[0]);if(state.modal===modal)persistDraft(form,file);}catch(error){toast(error.message,true);}
 });window.addEventListener('popstate',restoreNavigation);window.SBStorage.load();
 const params=new URLSearchParams(location.search);
 const requested={ru:'ru',kk:'kz',en:'en'}[params.get('lang')];
 if(requested)window.SBData.changeLanguage(requested);
 const reset=params.get('fresh')==='1'||params.get('demo')==='reset';
 if(reset)restartDemo();
 window.SBData.processDue();
 setInterval(()=>{const changed=window.SBData.processDue();if(changed&&!state.modal&&document.activeElement?.closest('form')===null)render(true);},60000);
 if(!reset){
  try{state.uid=window.SBData.user(sessionStorage.getItem('sb-current-user'))?.id||null;}catch{}
  const route=readRoute();
  if(route.route==='landing')state.route='landing';
  else restoreNavigation({state:history.state});
 }
 render();if(window.SBStorage.consumeUpgrade())toast(term('Демо-данные обновлены до текущей версии сайта.','Демо деректер сайттың ағымдағы нұсқасына жаңартылды.','The demo data was updated to the current version of the site.'));
 document.addEventListener('click',e=>{const act=e.target.closest('[data-action]');if(act){if(act.matches('a[href]')&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return;e.preventDefault();clicked(act);return;}if(e.target.matches('[data-modal-backdrop]'))dismiss();});
 document.addEventListener('submit',e=>{const form=e.target.closest('form[data-form]');if(!form)return;e.preventDefault();if(validate(form))submitForm(form,e.submitter);});
 document.addEventListener('input',e=>{const field=e.target;if(field.getAttribute?.('aria-invalid')&&field.checkValidity()){field.removeAttribute('aria-invalid');field.closest('.check-row,.field,label,fieldset')?.querySelector('.field-error')?.remove();}});
 const importer=$('#json-import');importer?.addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>3_000_000)throw Error('JSON слишком большой (максимум 3 MB).');window.SBStorage.importData(await f.text());state.modal=null;state.filters={query:'',status:'',category:''};if(!window.SBData.user(state.uid))state.uid=null;render();toast(term('JSON успешно импортирован.','JSON сәтті импортталды.'));}catch(err){toast(err.message,true);}finally{importer.value='';}});
 document.addEventListener('change',e=>{
  if(!e.target.matches('form[data-form="register"] select[name="role"]'))return;
  const company=e.target.form.querySelector('[data-register-company]');
  const isBusiness=e.target.value==='business';
  company.hidden=!isBusiness;
  const field=company.querySelector('input');
  field.disabled=!isBusiness;
  field.required=isBusiness;
 });
  document.addEventListener('click',e=>{
   const preset=e.target.closest?.('[data-calc-preset]'),range=document.querySelector('[data-calc-price]');
   if(!preset||!range)return;
   range.value=preset.dataset.calcPreset;range.dispatchEvent(new Event('input',{bubbles:true}));
  });
  document.addEventListener('change',e=>{
   if(!e.target.matches?.('[data-offer-choice]'))return;
   const line=e.target.form?.querySelector('[data-offer-pick]');if(!line)return;
   const {name,price,days}=e.target.dataset,strong=text=>{const b=document.createElement('b');b.textContent=text;return b;};
   line.replaceChildren(strong(name),' · ',strong(price),' '+term('всего, сбор внутри','барлығы, алым ішінде','in total, fee inside')+' · ',strong(term(`${days} раб. дн.`,`${days} жұм. күні`,Number(days)===1?'1 working day':`${days} working days`)),' '+term('с момента оплаты','төлем сәтінен бастап','from payment'));
   line.classList.add('is-picked');
   const go=e.target.form.querySelector('[type="submit"]');if(go)go.disabled=false;
  });
  document.addEventListener('change',e=>{
   if(!e.target.matches?.('[data-accept-check]'))return;
   updateAcceptance(e.target.form);
  });
  document.addEventListener('input',e=>{
   if(e.target.matches?.('form[data-form="create-order"] textarea[name="acceptance"]')){
    const check=window.SBBrief.checkCriteria(e.target.value);let hint=e.target.parentElement.querySelector('[data-lint]');
    if(!hint){hint=document.createElement('p');hint.dataset.lint='';hint.className='lint-hint';hint.setAttribute('aria-live','polite');e.target.parentElement.append(hint);}
    const many=check.lines.length>config.clientCriteria.max;
    hint.hidden=!check.lines.length;
    hint.classList.toggle('is-warn',check.blocked.length>0||many);
    hint.textContent=check.blocked.length?term(`Так не проверить: «${check.blocked.join('», «')}». Замените слово-оценку числом, форматом или фактом — например, «50 строк без дубликатов, файл XLSX».`,`Бұлай тексеру мүмкін емес: «${check.blocked.join('», «')}». Бағалау сөзін санмен, пішіммен немесе дерекпен ауыстырыңыз — мысалы, «қайталанбайтын 50 жол, XLSX файлы».`,`This cannot be checked: "${check.blocked.join('", "')}". Replace the vague word with a number, a format or a fact, for example "50 rows without duplicates, an XLSX file".`):many?term(`Не больше ${config.clientCriteria.max} критериев.`,`${config.clientCriteria.max} критерийден артық емес.`,`No more than ${config.clientCriteria.max} criteria.`):term(`Пунктов в чек-лист: ${check.lines.length}.`,`Чек-листке тармақ: ${check.lines.length}.`,`Checklist items: ${check.lines.length}.`);
   }
  if(e.target.matches?.('[data-calc-price]')){
   const price=Number(e.target.value),box=document.querySelector('[data-calc-out]'),value=document.querySelector('[data-calc-value]');
   if(box){box.classList.add('is-live');ui().calcUpdate(box,price);}
   if(value)value.textContent=ui().money(price);
   document.querySelectorAll('[data-calc-preset]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.calcPreset)===price)));
  }
  if(e.target.matches?.('[data-offer-price]')){
   const box=document.querySelector('[data-offer-net]'),price=Number(e.target.value),o=getOrder(state.modal?.oid);
   const [min,max]=o?window.SBModel.range(o.level||'M'):[0,0];
   if(box&&o&&Number.isFinite(price)&&price>=min&&price<=max){const open=box.querySelector('details')?.open;box.innerHTML=offerReceipt(price);if(open)box.querySelector('details').open=true;}
   else if(box&&o)box.innerHTML=`<p class="caption">${esc(term(`Расчёт появится, когда цена будет в диапазоне ${ui().rangeLabel(o.level)}.`,`Есеп баға ${ui().rangeLabel(o.level)} аралығында болғанда шығады.`,`The calculation appears once the price is within ${ui().rangeLabel(o.level)}.`))}</p>`;
  }
  if(e.target.matches('.assessment-form input[type="radio"]')){
   const form=e.target.form,count=form.querySelectorAll('input[type="radio"]:checked').length,total=window.SBTestBank[form.querySelector('[name="sid"]').value].length;
   $('#assessment-progress').value=count;
   $('#assessment-progress-label').textContent=term('Отвечено','Жауап берілді','Answered')+': '+count+' / '+total;
  }

  if(e.target.matches('[data-inbox-composer]')){const oid=e.target.closest('form')?.dataset.oid;if(oid)state.inbox.drafts[oid]=e.target.value;const count=$('#inbox-char-count');if(count)count.textContent=e.target.value.length+' / 1500';e.target.style.height='auto';e.target.style.height=Math.min(170,Math.max(68,e.target.scrollHeight))+'px';}
  // Search re-renders once typing pauses, not on every keystroke.
  if(e.target.matches('[data-inbox-search]')){state.inbox.query=e.target.value;clearTimeout(window.__sbInboxT);window.__sbInboxT=setTimeout(()=>{const field=$('[data-inbox-search]');const cursor=field?.selectionStart??state.inbox.query.length;state.inbox.mobileChat=false;render(true);const next=$('[data-inbox-search]');if(next){next.focus({preventScroll:true});try{next.setSelectionRange(cursor,cursor);}catch(err){}}},250);}
 });
 // Phones: the profile menu is a bottom sheet; it owns one history entry so the back gesture closes it.
 document.addEventListener('toggle',e=>{const menu=e.target;if(!menu?.matches?.('.profile-menu'))return;if(menu.open&&!state.mobile&&phone()){state.mobile=true;overlayOpened();}else if(!menu.open&&state.mobile){state.mobile=false;overlayClosed();}},true);
document.addEventListener('keydown',e=>{
  if(document.querySelector('#policy-dialog[open]'))return;
  if(e.key==='Escape'&&state.modal)dismiss();
  if(e.key==='Tab'&&state.modal){
   const stops=[...document.querySelectorAll('.modal :is(button,a[href],input,select,textarea,summary,[tabindex])')].filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length);
   const first=stops[0],last=stops.at(-1);
   if(first&&(e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last||!document.activeElement.closest('.modal'))){
    e.preventDefault();(e.shiftKey?last:first).focus();
   }
  }
  if(e.key==='Escape'&&!state.modal){const menu=document.querySelector('details.profile-menu[open],details.language-picker[open]');if(menu){menu.open=false;menu.querySelector('summary')?.focus();}}
  // J and K move between checklist items; Space ticks the focused one.
  if((e.key==='j'||e.key==='k')&&e.target.matches?.('[data-accept-form] [data-accept-check]')){const boxes=[...document.querySelectorAll('[data-accept-form] [data-accept-check]')],at=boxes.indexOf(e.target),next=boxes[at+(e.key==='j'?1:-1)];if(next){e.preventDefault();next.focus();}}
  if(e.target.matches('[data-inbox-composer]')&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(e.target.value.trim())e.target.form?.requestSubmit();}
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize);else initialize();
})();