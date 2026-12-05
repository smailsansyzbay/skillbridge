/* SkillBridge Frontend Prototype — browser-only demo. All accounts and transactions are fictional. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const state={uid:null,route:'landing',catalogDepartment:null,orderId:null,mobile:false,filters:{query:'',status:'',category:''},modal:null,inbox:{threadId:null,query:'',filter:'all',mobileChat:false,drafts:{}}};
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
function resetDemo(){window.SBStorage.reset();pilotSession=startPilotSession(true);}
const ui=()=>window.SBUI;
const str=(s)=>String(s??'');
const esc=(s)=>str(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isKz=()=>d().settings.language==='kz';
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
 el.setAttribute('role','status');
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
function modal(title,body,wide=false){return `<div class="modal-overlay" data-modal-backdrop="true"><section class="modal${wide?' wide':''}${state.modal?.type==='pay'?' checkout-modal':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><div><span class="eyebrow">SKILLBRIDGE</span><h2>${state.modal?.type==='pay'?ui().freedomBrand():''}${esc(title)}</h2></div><button type="button" class="btn btn-line btn-icon" data-action="close-modal" aria-label="${term('Закрыть','Жабу')}">✕</button></div><div class="modal-body">${body}</div></section></div>`;}
function getOrderScope(oid,key){return oid?getOrder(oid).structuredBrief?.[key]||'':'';}
function modalContent(){const m=state.modal;if(!m)return '';const uid=state.uid,u=getUser();let title='',body='',wide=false;
 switch(m.type){
 case 'account':{
  title=term('Выберите профиль','Профильді таңдаңыз','Choose a profile');wide=true;
  const roles=m.role?[m.role]:['business','performer','admin'];
  const items=accounts=>accounts.map(user=>`<button type="button" class="select-account" data-action="switch-account" data-uid="${esc(user.id)}"><span class="avatar">${esc(ui().displayName(user).slice(0,2))}</span><span class="name"><strong>${esc(ui().displayName(user))}</strong><small>${esc([ui().loc(user.companyLabel)||user.company||ui().loc(user.field),ui().personaDetails(user),ui().loc(user.bio)].filter(Boolean).join(' · '))}</small></span><span aria-hidden="true">→</span></button>`).join('');
  body=`<div class="demo-account-groups">${roles.map(role=>{
   const accounts=d().users.filter(user=>user.role===role);
   const support=accounts.filter(user=>['demo-employee','demo-approver','demo-dana-director'].includes(user.id));
   return `<section class="demo-account-group"><h3>${ui().t(role==='business'?'roleBusiness':role==='admin'?'roleAdmin':'rolePerformer')}</h3>${items(accounts.filter(user=>!support.includes(user)))}${support.length?`<details><summary>${term('Роли внутри компании','Компания ішіндегі рөлдер','Company roles')}</summary>${items(support)}</details>`:''}${role==='admin'?'':`<button type="button" class="btn btn-line demo-add-user" data-action="add-demo-user" data-role="${role}">${term('Добавить профиль','Профиль қосу','Add profile')}</button>`}</section>`;
  }).join('')}</div>`;break;
 }
 case 'new-demo-user':{
  const role=m.role==='business'?'business':'performer';
  title=role==='business'?term('Новый заказчик','Жаңа тапсырыс беруші'):term('Новый исполнитель','Жаңа орындаушы');
  body=`<p class="hint">${term('Профиль сохранится в этом браузере и в экспортируемом JSON.','Профиль осы браузерде және экспортталған JSON файлында сақталады.','Your profile is saved in this browser and in the exported JSON file.')}</p><form data-form="new-demo-user" class="form-grid"><input type="hidden" name="role" value="${role}">
  ${formField('name',term('Имя','Аты'),'','text','required minlength="2" maxlength="70"')}
  ${role==='business'?formField('company',term('Название компании','Компания атауы'),'','text','required minlength="2" maxlength="120"'):formField('field',term('Направление работы (необязательно)','Жұмыс бағыты (міндетті емес)'),'','text','maxlength="100"')}
  ${role==='business'?`<label class="field"> ${term('Правовая форма','Құқықтық нысан','Legal form')}<select name="legalForm"><option value="ТОО">${term('ТОО','ЖШС','LLP')}</option><option value="ИП">${term('ИП','ЖК','Sole trader')}</option><option value="other">${term('Другая форма','Басқа нысан','Other legal form')}</option></select></label><label class="field">${term('Сотрудники','Қызметкерлер','Staff')}<select name="size"><option>1</option><option selected>2–50</option><option>50+</option></select></label><label class="check-row span2"><input name="b2b" type="checkbox" required>${term('Представляю компанию или ИП','Компания немесе ЖК атынан қатысамын','I represent a company or sole trader')}</label>`:`<label class="check-row span2"><input type="checkbox" name="adult" required>18+</label><label class="field">${term('Гражданство','Азаматтық','Citizenship')}<select name="citizenship"><option value="kz">${term('Гражданство Казахстана','Қазақстан азаматтығы','Kazakhstan citizen')}</option><option value="kandas">${term('Кандас','Қандас','Kandas')}</option><option value="other">${term('Другое','Басқа','Other')}</option></select></label><label class="field">${term('Город','Қала','Location')}<select name="city"><option value="city">${term('Алматы','Алматы','Almaty city')}</option><option value="region">${term('Алматинская область','Алматы облысы','Almaty region')}</option><option value="other">${term('Другое','Басқа','Other')}</option></select></label><label class="check-row span2"><input type="checkbox" name="equipment" required>${term('У меня есть ноутбук и интернет','Ноутбук пен интернет бар','I have a laptop and internet')}</label><label class="field">${term('Статус','Мәртебе','Status')}<select name="studentStatus"><option value="student">${term('Студент вуза Алматы','Алматы ЖОО студенті','Almaty university student')}</option><option value="other">${term('Другое','Басқа','Other')}</option></select></label>${formField('university',term('Вуз (для студентов)','ЖОО (студенттерге)','University (for students)') ,'','text','maxlength="120"')}`}
  ${(role==='business'?['offer','agreement','privacy']:['agreement','nda','privacy','performer-rules','civil-contract']).map(doc=>`<label class="check-row span2"><input type="checkbox" name="accept-${doc}" required><button type="button" class="btn btn-ghost" data-action="show-policy" data-policy="${doc}">${ui().documentTitle(doc)}</button></label>`).join('')}
  ${textarea('bio',term('О себе (необязательно)','Өзіңіз туралы (міндетті емес)'),'','maxlength="1000"')}
  ${actions(term('Создать и открыть профиль','Профильді жасап ашу'))}</form>`;break;
 }
 case 'specialist-profile':{
  const specialist=window.SBData.user(m.uid);
  if(specialist?.role!=='performer')break;
  title=specialist.name;wide=true;body=ui().specialistProfile(specialist.id);break;
 }
 case 'monthly-withholding':{
  title=term('Месячная справка об удержаниях','Айлық ұсталым анықтамасы','Monthly withholding statement');
  wide=true;
  body=documentSheet(monthlyWithholding(m.month,uid));
  break;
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
   body=documentSheet(caseDocument(o,key))+`<div class="document-actions"><button class="btn btn-line" data-action="case-documents" data-oid="${esc(o.id)}">${term('К документам','Құжаттарға','Back to documents')}</button></div>`;
  }else{
   body=`<div class="document-list">${entries.map(([key,label])=>`<button type="button" class="document-entry" data-action="view-case-document" data-oid="${esc(o.id)}" data-key="${esc(key)}"><span class="document-entry-icon">${ui().ico('book')}</span><strong>${esc(label)}</strong>${ui().ico('chevron')}</button>`).join('')||`<p>${term('Документы появятся после обработки заказа.','Құжаттар тапсырыс өңделгеннен кейін қолжетімді болады.','Documents will be available after the order is processed.')}</p>`}</div>`;
  }
  break;
 }
 case 'service-info':{
  const srv=service(m.sid);if(!srv)return '';
  title=ui().loc(srv.title);wide=true;
  const department=window.SBCatalog.departments.find(item=>item.id===srv.department);
  body=`<div class="service-preview"><span class="tag neutral">${esc(ui().loc(department?.title))}</span><p class="service-preview-intro">${esc(ui().loc(srv.detail))}</p><h3>${term('Что вы получите','Не аласыз','What you will receive')}</h3><p>${esc(ui().loc(srv.deliverable))}</p><h3>${term('Как принимается работа','Жұмыс қалай қабылданады','How the work is reviewed')}</h3><ul class="check-list">${ui().loc(srv.criteria).map(item=>`<li>${ui().ico('check')}<span>${esc(item)}</span></li>`).join('')}</ul><div class="service-preview-footer"><strong>${money(srv.price)}</strong><span>${term('Mini / Standard / Plus · 3 рабочих дня · Express 24 ч','Mini / Standard / Plus · 3 жұмыс күні · Express 24 сағ','Mini / Standard / Plus · 3 working days · Express 24 h')}</span></div><button class="btn btn-primary" data-action="start-order" data-sid="${esc(srv.id)}">${term('Составить заказ','Тапсырыс құрастыру','Prepare an order')} →</button></div>`;break;
 }
 case 'confirm-action':{
  title=m.label;
  body=`<p>${esc(m.question)}</p><div class="actions"><button type="button" class="btn btn-line" data-action="close-modal">${term('Отмена','Болдырмау','Cancel')}</button><button type="button" class="btn btn-primary" data-action="confirm-action">${esc(m.label)}</button></div>`;break;
 }
 case 'order':{
  const custom=m.custom??m.sid==='custom',srv=service(m.draftId||m.custom!==undefined?m.sid:custom?(d().services.find(item=>item.department===state.catalogDepartment)?.id||'catalog'):m.sid);if(!srv){return '';}
  const quick=m.quickDemo===true;
  const level=m.level||'Standard', tier=srv.levels[level];
  const example=srv.id==='excel'&&m.level==='Standard'&&!m.draftId&&!m.repeatId;
  const sample={purpose:term('Сводка продаж за месяц','Айлық сату есебі','Monthly sales summary'),rows:'500',sources:'1',input:'CSV',output:'XLSX',formulas:'SUM',cleaning:term('Удалить дубликаты','Қайталанған жолдарды жою','Remove duplicates'),charts:'3',missing:term('Отметить пропуски','Бос жолдарды белгілеу','Flag blank entries'),deliverable:'XLSX'};
  title=term('Новое микро-задание','Жаңа шағын тапсырма');wide=true;
  body=`<div class="info"><strong>${custom?term('Свой заказ','Жеке тапсырыс'):esc(ui().loc(srv.title))}</strong> · ${custom?term('Оценка координатора за 24 часа','Үйлестіруші бағасы 24 сағатта','Coordinator quote within 24 hours'):`<span data-order-tier-price>${level} · ${money(tier.price)}</span> · ${term('срок 3 рабочих дня','мерзім 3 жұмыс күні','3 working days')}`}</div>
  <form data-form="create-order" class="form-grid"><input type="hidden" name="repeatId" value="${esc(m.repeatId||'')}"><div class="order-form-intro span2"><span class="tag neutral">${term('Бриф заказа','Тапсырыс брифі','Order brief')}</span><h3>${term('Расскажите, какой результат вам нужен','Қандай нәтиже қажет екенін айтыңыз','Tell us what a good result looks like')}</h3><p data-order-tier-description>${custom?term('Определите задачу, бюджет и срок. Выберите услугу, которая ближе всего к нужной компетенции.','Тапсырма, бюджет пен мерзімді белгілеңіз. Қажетті дағдыға жақын қызметті таңдаңыз.','Set the task, budget and timeline. Choose the closest competency category.'):esc(ui().loc(tier.deliverable))}</p></div><input type="hidden" name="custom" value="${custom?'yes':'no'}">${custom?`<div class="field span2"><label>${term('Необходимая компетенция','Қажетті дағды')}</label><select name="sid">${d().services.map(s=>`<option value="${s.id}" ${s.id===srv.id?'selected':''}>${esc(ui().loc(s.title))}</option>`).join('')}</select><small class="hint">${term('Исполнитель подбирается по тесту выбранной категории. Результат проверяется по её критериям QA.','Орындаушы таңдалған санат тесті бойынша іріктеледі. Нәтиже сол санаттың QA талаптарымен тексеріледі.')}</small></div>`: `<input type="hidden" name="sid" value="${esc(srv.id)}">`}
  ${formField('title',term('Название задания','Тапсырма атауы'),custom?'':quick?term('Сводка продаж за месяц · DEMO','Айлық сату есебі · DEMO','Monthly sales summary · DEMO'):ui().loc(srv.title)+' — '+(m.level||'Standard'),'text','required minlength="5" maxlength="130"')}
  ${custom?`<p class="span2">${term('Мы назовём фиксированную цену в течение 24 часов — от 12 500 ₸ + 5%.','24 сағат ішінде тұрақты баға айтамыз — 12 500 ₸ + 5%-дан.','We will quote a fixed price within 24 hours, from ₸12,500 + 5%.')}</p>`:`<fieldset class="span2"><legend>${term('Уровень кейса','Кейс деңгейі','Case level')}</legend>${Object.entries(srv.levels).map(([level,details])=>`<label class="payment-option"><input type="radio" name="level" value="${level}" ${level===(m.level||'Standard')?'checked':''} required><span><strong>${level} · ${money(window.SBData.quote({serviceId:srv.id,level}).base)} + 5%</strong><small>${esc(ui().loc(details.deliverable))}</small></span></label>`).join('')}</fieldset>`}
  ${custom?`<div class="span2">${ui().exclusions()}<label class="check-row"><input type="checkbox" name="scopeAccepted" required>${term('Моя задача не из этого списка','Менің тапсырмам бұл тізімде жоқ','My task is outside this list')}</label></div>`:''}
  <label class="span2 check-row"><input type="checkbox" name="express">Express — ${term('24 часа','24 сағат','24 hours')}, +30% · ${esc(ui().expressCapacityNote())}</label>
  <label class="span2 check-row"><input type="checkbox" name="materialsReady" required ${quick?'checked':''}>${term('Демо-материалы готовы либо для выполнения они не нужны','Демо материалдар дайын немесе жұмысты орындау үшін қажет емес','Demo materials are ready or unnecessary for this case')}</label>
  <label class="span2 check-row"><input type="checkbox" name="materialsRights" required ${quick?'checked':''}>${term('Подтверждаю права на материалы','Материалдарға құқығым бар','I confirm my rights to the materials')}</label>
  <label class="span2 check-row"><input type="checkbox" name="caseRules" required ${quick?'checked':''}>${term('Принимаю правила кейса: фиксированный бриф, одна доработка, автоприёмка через 3 рабочих дня','Кейс ережелерін қабылдаймын: бекітілген бриф, бір түзету, 3 жұмыс күнінен кейін автокабылдау','I accept the case rules: fixed brief, one revision and auto-acceptance after three working days')}</label>
  ${textarea('brief',term('Подробное техническое задание','Техникалық тапсырманың толық сипаттамасы'),example?term('DEMO: подготовьте сводку продаж за месяц и три графика по вымышленной таблице.','DEMO: ойдан алынған кестеден айлық сату есебі мен үш диаграмма дайындаңыз.','DEMO: prepare a monthly sales summary and three charts from a fictional spreadsheet.'):'', 'required minlength="25" maxlength="3500" placeholder="'+esc(term('Что нужно получить? Укажите исходные данные, состав результата и критерии приемки.','Не алу керек? Бастапқы ақпарат, нәтиже және қабылдау шарттары.'))+'"')}
  <div class="brief-section-heading span2"><h3>${term('Детали, которые помогут исполнителю','Орындаушыға көмектесетін мәліметтер','Details that help your specialist')}</h3><p>${term('Заполните то, что уже знаете. Остальное можно уточнить в чате заказа.','Білетін мәліметтерді толтырыңыз. Қалғанын тапсырыс чатында нақтылауға болады.','Share what you already know. Clarify the rest in the order conversation.')}</p></div>
  <h3 class="span2">${term('Параметры результата','Нәтиже параметрлері','Deliverable details')}</h3>
    ${window.SBBrief.fields[srv.id].map(([key,ru,kz,en,type])=>{
   const hidden=!custom&&window.SBBrief.limits[srv.id]?.[level]?.[key]===0;
   const constraints=type==='number'?`min="${key==='charts'?0:1}" step="1"`:'maxlength="500"';
   return `<div class="scope-field" data-scope-key="${key}" ${hidden?'hidden':''}>${formField('scope-'+key,term(ru,kz,en),example?sample[key]:getOrderScope(m.repeatId,key),type||'text',constraints+(window.SBBrief.required(srv.id,key)?' required':'')+(hidden?' disabled':''))}<small class="scope-error" role="alert"></small></div>`;
  }).join('')}
  ${textarea('goal',term('Цель и контекст','Мақсат пен контекст','Goal and context'),example?term('Сверить месячные продажи','Айлық сатуды салыстыру','Reconcile monthly sales'):'','maxlength="1500" placeholder="'+esc(term('Какую задачу бизнеса решаем? Что должно измениться после выполнения?','Қандай бизнес мәселесін шешеміз? Жұмыстан кейін не өзгеруі керек?','What business problem are we solving? What should change?'))+'"')}
  ${formField('audience',term('Для кого делаем','Кімге арналған','Who is this for?'),example?term('Руководство кафе','Кафе басшылығы','Café management'):'','text','maxlength="1500" placeholder="'+esc(term('Аудитория, рынок, язык, регион','Аудитория, нарық, тіл, аймақ','Audience, market, language, region'))+'"')}
  ${formField('deliverables',term('Формат и объём результата','Нәтиженің форматы мен көлемі','Output format and scope'),example?term('Таблица XLSX и три графика','XLSX кестесі және үш диаграмма','XLSX workbook and three charts'):'','text','maxlength="1500" placeholder="'+esc(term('Например, 10 слайдов, таблица XLSX или 5 текстов','Мысалы, 10 слайд, XLSX кестесі немесе 5 мәтін','For example, 10 slides, an XLSX spreadsheet or 5 texts'))+'"')}
  ${textarea('materials',term('Материалы и ориентиры','Материалдар мен мысалдар','Materials and references'),'','maxlength="1500" placeholder="'+esc(term('Ссылки, примеры, брендбук, исходные данные. Не передавайте пароли.','Сілтемелер, мысалдар, бренд нұсқаулығы, бастапқы деректер. Құпиясөз жібермеңіз.','Links, examples, brand guidelines and source data. Do not share passwords.'))+'"')}
  ${textarea('acceptance',term('Критерии готовности','Дайындық өлшемдері','What does done look like?'),'','maxlength="1500" placeholder="'+esc(term('Что обязательно должно быть в результате? Как вы будете его проверять?','Нәтижеде не міндетті болуы керек? Оны қалай тексересіз?','What must be included? How will you check the result?'))+'"')}
  ${textarea('notes',term('Дополнительные условия','Қосымша шарттар'),'', 'maxlength="2000"')}
  <div class="field span2"><label>${term('Файл с исходными данными (необязательно, до 128 KB для текстовых файлов)','Бастапқы файл (міндетті емес)')}</label><input type="file" name="source" accept=".txt,.csv,.md,.tsv"><small class="hint">${term('Только синтетические данные. Для бинарных файлов сохраняются только метаданные.','Тек демо деректер. Кейбір файлдардың тек атауы сақталады.')}</small></div>
  ${actions(term('Создать заказ','Тапсырыс жасау'))}<button type="button" class="btn btn-line" data-action="save-draft">${term('Сохранить черновик','Нобайды сақтау','Save draft')}</button></form>`;break;
 }
 case 'pay':{
  const o=getOrder(m.oid);if(!window.SBData.canPay(o,uid))return '';
  const q=window.SBData.chargeQuote(o);
  title=term('Симуляция оплаты · Freedom Pay · DEMO','Төлем симуляциясы · Freedom Pay · DEMO','Simulated checkout · Freedom Pay · DEMO');
  body=`<p>${esc(ui().orderTitle(o))}</p>${ui().orderPaymentBreakdown(o,true)}<details class="checkout-brief"><summary>${term('Проверить бриф и критерии','Бриф пен критерийлерді тексеру','Review brief and criteria')}</summary>${ui().briefDetails(o,true)}<p>${ui().clientCopy(o.brief,window.SBData.isSample(o))}</p><h3>${ui().t('requirements')}</h3><ul>${ui().loc(window.SBData.criteriaFor(o)).map(item=>'<li>'+esc(item)+'</li>').join('')}</ul></details><p>${o.express?term('Срок: 24 часа после демо-оплаты','Мерзім: демо төлемнен кейін 24 сағат','Deadline: 24 hours after demo payment'):term('Срок в рабочих днях после демо-оплаты','Демо төлемнен кейінгі жұмыс күндері','Working days after demo payment')+' · '+esc(o.targetWorkingDays)}</p><form data-form="pay"><input type="hidden" name="oid" value="${esc(o.id)}"><fieldset class="checkout-methods"><legend>${term('Способ оплаты','Төлем тәсілі','Payment method')}</legend><label class="checkout-option"><input type="radio" name="provider" value="qr" checked><span>Freedom QR · DEMO</span></label><label class="checkout-option"><input type="radio" name="provider" value="card"><span>Freedom Card · DEMO</span></label><label class="checkout-option"><input type="radio" name="provider" value="invoice"><span>${term('Счёт / банковский перевод','Шот / банк аударымы','Invoice / bank transfer')}</span></label><small data-payment-hint="card">${term('Выберите способ, чтобы продолжить.','Жалғастыру үшін тәсілді таңдаңыз.','Select a method to continue.')}</small><small data-payment-hint="invoice" hidden>${term('Будет создан образец счёта.','Шот үлгісі жасалады.','A sample invoice will be created.')}</small></fieldset><div class="checkout-consent"><input id="checkout-consent" name="checkout-consent" type="checkbox" required><div><label for="checkout-consent">${term('Принимаю условия','Шарттарды қабылдаймын','I accept the terms')}</label>: ${['offer','agreement','nda','privacy'].map(key=>`<button type="button" class="checkout-policy" data-action="show-policy" data-policy="${key}">${esc(ui().documentTitle(key))}</button>`).join(', ')}</div></div>${q.pilotDiscount?`<p class="info">${term('Платформа покрывает скидку. Исполнитель получает полную выплату.','Жеңілдікті платформа өтейді. Орындаушы толық төлем алады.','SkillBridge covers the discount. The specialist receives the full payout.')}</p>`:''}${actions(term('Подтвердить оплату','Төлемді растау','Confirm payment'))}</form>`;break;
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
  body=`<form data-form="scope-decision"><input type="hidden" name="oid" value="${esc(m.oid)}"><input type="hidden" name="index" value="${esc(m.index)}"><label class="field">${term('Решение','Шешім','Decision')}<select name="decision"><option value="new_case">${term('Предложить отдельный кейс','Бөлек кейс ұсыну','Recommend a separate case')}</option><option value="declined">${term('Отклонить запрос','Сұрауды қабылдамау','Decline request')}</option></select></label>${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1200"')}${actions(term('Сохранить решение','Шешімді сақтау','Save decision'))}</form>`;break;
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
 case 'deadline-extension':{
  title=term('Предложить новый срок','Жаңа мерзімді ұсыну','Propose deadline extension');
  body=`<form data-form="deadline-extension"><input type="hidden" name="oid" value="${esc(m.oid)}">${formField('days',term('Дополнительные рабочие дни','Қосымша жұмыс күндері','Additional working days'),'1','number','required min="1" max="30"')}${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1200"')}${actions(term('Отправить заказчику','Тапсырыс берушіге жіберу','Send to customer'))}</form>`;break;
 }
 case 'request-replacement':{
  title=term('Запросить замену','Ауыстыруды сұрау','Request replacement');
  body=`<form data-form="request-replacement"><input type="hidden" name="oid" value="${esc(m.oid)}">${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1200"')}${actions(term('Отправить координатору','Үйлестірушіге жіберу','Send to coordinator'))}</form>`;break;
 }
 case 'replacement':{
  title=term('Заменить исполнителя','Орындаушыны ауыстыру','Replace specialist');body=`<form data-form="replacement"><input type="hidden" name="oid" value="${esc(m.oid)}">${textarea('reason',term('Причина','Себебі','Reason'),'','required minlength="12" maxlength="1500"')}${actions(term('Подтвердить','Растау','Confirm'))}</form>`;break;
 }
 case 'coordinator-quote':{
  const o=getOrder(m.oid);title=term('Оценка кейса','Кейсті бағалау','Case quote');
  body=`<form data-form="coordinator-quote" class="form-grid"><input type="hidden" name="oid" value="${esc(o.id)}">${formField('price',term('Фиксированная цена','Тұрақты баға','Fixed price'),'12500','number','min="12500" step="1" required')}${formField('days',term('Рабочие дни','Жұмыс күндері','Working days'),'3','number','min="1" max="365" required')}<label>${term('Уровень','Деңгей','Level')}<select name="level"><option>Mini</option><option selected>Standard</option><option>Plus</option></select></label>${actions(term('Отправить оценку','Бағаны жіберу','Send quote'))}</form>`;break;
 }
 case 'case-contract':{
  const o=getOrder(m.oid);title=term('Договор ГПХ · DEMO','Азаматтық шарт · DEMO','Civil contract · DEMO');
  body=`<p class="warn">${term('ДЕМО — не является юридическим документом','ДЕМО — заңдық құжат емес','DEMO — not a legal document')}</p><h3>${esc(ui().orderTitle(o))}</h3><p>${ui().clientCopy(o.brief,window.SBData.isSample(o))}</p><p>${ui().performerPayout(window.SBData.quote(o))} · ${ui().date(o.deadline)}</p>${ui().withholdingDetails(o)}<details class="contract-preview" open><summary>${term('Текст договора','Шарт мәтіні','Read the contract')}</summary><div>${contractClauses(o)}</div></details><form data-form="case-contract"><input type="hidden" name="oid" value="${esc(o.id)}"><label class="check-row"><input type="checkbox" name="signed" required>${term('Я подписываю договор ГПХ с заказчиком','Тапсырыс берушімен шартқа қол қоямын','I sign the civil contract with the customer')}</label>${actions(term('Принять кейс и подписать договор','Кейсті қабылдап, шартқа қол қою','Accept case and sign contract'))}</form>`;break;
 }
 case 'test':{
  const srv=service(m.sid);if(!srv)return '';
  const questions=window.SBTestBank[m.sid];title=term('Проверка навыков','Дағдыларды тексеру','Skills assessment');wide=true;
  body=`<div class="assessment-intro"><span class="tag neutral">${esc(ui().loc(window.SBCatalog.departments.find(item=>item.id===srv.skillGroup)?.title||srv.title))}</span><h3>${term('Как бы вы поступили в работе?','Жұмыста қалай әрекет етер едіңіз?','How would you handle the work?')}</h3><p>${term('Прочитайте ситуацию и выберите самый обоснованный вариант. Четыре практических задания, для прохождения нужны три верных ответа. После отправки вы увидите объяснения.','Жағдайды оқып, ең негізді нұсқаны таңдаңыз. Төрт практикалық тапсырманың үшеуіне дұрыс жауап беру қажет. Жібергеннен кейін түсіндірмелер ашылады.','Read each scenario and choose the most well-founded approach. There are four practical questions; three correct answers are required to pass. Explanations appear after submission.')}</p></div><form data-form="skill-test" class="assessment-form"><input type="hidden" name="sid" value="${esc(m.sid)}"><div class="assessment-progress"><span id="assessment-progress-label" aria-live="polite">0 / ${questions.length} ${term('ответов','жауап','answered')}</span><progress id="assessment-progress" value="0" max="${questions.length}" aria-labelledby="assessment-progress-label"></progress></div>
  ${questions.map((question,i)=>`<fieldset class="assessment-question"><legend><span>${i+1} / ${questions.length}</span> ${esc(ui().loc(question.q))}</legend><p class="assessment-scenario">${esc(ui().loc(question.scenario))}</p><div class="assessment-options">${question.a.map((answer,j)=>`<label><input type="radio" name="q${i}" value="${j}" required><span>${esc(ui().loc(answer))}</span></label>`).join('')}</div></fieldset>`).join('')}${textarea('practical',term('Практика: опишите решение первой ситуации своими словами','Практика: бірінші жағдайдың шешімін өз сөзіңізбен жазыңыз','Practical task: explain your solution to the first scenario in your own words'),'','required minlength="20" maxlength="1500"')}${actions(term('Проверить ответы','Жауаптарды тексеру','Review my answers'))}</form>`;break;
 }
 case 'test-result':{
  const questions=window.SBTestBank[m.sid],result=m.result;title=term('Результат проверки','Тексеру нәтижесі','Assessment result');wide=true;
  body=`<div class="assessment-result ${result.passed?'passed':'retry'}"><span class="assessment-score">${result.score} / ${result.total}</span><div><h3>${result.passed?term('Хорошая работа!','Жарайсыз!','Well done!'):term('Есть что разобрать','Талқылайтын тұстар бар','Let’s review a few points')}</h3><p>${result.passed?term('Тест пройден. Для доступа координатор должен подтвердить практический ответ.','Тесттен өттіңіз. Қолжетімділік үшін үйлестіруші практикалық жауапты растауы керек.','You passed. The coordinator must approve your practical answer before you can apply.'):term('Для прохождения нужны три верных ответа. Прочитайте пояснения и попробуйте ещё раз.','Өту үшін үш дұрыс жауап қажет. Түсіндірмелерді оқып, қайта байқап көріңіз.','Three correct answers are required. Read the explanations and try again.')}</p></div></div>${ui().qaContactCard()}<div class="assessment-review">${questions.map((question,i)=>`<details><summary><span class="tag ${m.answers[i]===question.correct?'':'danger'}">${m.answers[i]===question.correct?'✓':'↻'} ${i+1}</span> ${esc(ui().loc(question.q))}</summary><div><p><strong>${term('Ваш ответ','Сіздің жауабыңыз','Your answer')}</strong><br>${esc(ui().loc(question.a[m.answers[i]]))}</p>${m.answers[i]!==question.correct?`<p><strong>${term('Рекомендуемый подход','Ұсынылатын тәсіл','Recommended approach')}</strong><br>${esc(ui().loc(question.a[question.correct]))}</p>`:''}<p class="assessment-explanation">${esc(ui().loc(question.explanation))}</p></div></details>`).join('')}</div><div class="modal-footer">${result.passed?`<a href="#/opportunities" class="btn btn-primary" data-action="navigate" data-route="opportunities">${ui().t('opportunities')}</a>`:`<button class="btn btn-primary" data-action="open-test" data-sid="${esc(m.sid)}">${ui().t('retryTest')}</button>`}</div>`;break;
 }
 case 'qa-contact':{
  title='WhatsApp · QA';const recent=d().activityLog.find(entry=>entry.type==='demo_qa_call'&&entry.actorId===uid);
  body=`<div class="qa-chat-preview"><div class="qa-chat-person"><span>${ui().ico('user')}</span><div><strong>${term('QA-менеджер SkillBridge','SkillBridge QA-менеджері','SkillBridge QA manager')}</strong><small>${term('Макет диалога WhatsApp','WhatsApp диалогының макеті','WhatsApp conversation mockup')}</small></div></div><p>${term('Здравствуйте! На созвоне разберём ваш тест, обсудим рабочий подход и ответим на вопросы о заданиях. Подготовьте пример работы и вопросы, которые хотите обсудить.','Сәлеметсіз бе! Қоңырауда тестіңізді талқылап, жұмыс тәсілі мен тапсырмаларға қатысты сұрақтарға жауап береміз. Жұмыс мысалы мен сұрақтарыңызды дайындаңыз.','Hello! On the call we can review your assessment, discuss your approach and answer questions about tasks. Prepare a work sample and any questions you want to cover.')}</p></div><p class="hint">${term('Это демонстрация. WhatsApp не открывается, сообщение менеджеру не отправляется, реальный созвон не планируется.','Бұл демонстрация. WhatsApp ашылмайды, менеджерге хабар жіберілмейді, нақты қоңырау белгіленбейді.','This is a simulation. WhatsApp will not open, no message is sent and no real call is booked.')}</p>${recent?`<div class="info">${term('Последняя демо-заявка сохранена','Соңғы демо өтінім сақталды','Latest demo request saved')} · ${ui().date(recent.createdAt)}</div>`:''}<form data-form="qa-call" class="form-grid"><input type="hidden" name="requestId" value="${esc(m.requestId)}"><div class="field span2"><label for="qa-slot">${term('Когда удобнее созвониться?','Қай уақытта қоңырау ыңғайлы?','When would a call suit you?')}</label><select id="qa-slot" name="slot"><option value="morning">${term('Утром','Таңертең','Morning')}</option><option value="afternoon">${term('Днём','Күндіз','Afternoon')}</option><option value="evening">${term('Вечером','Кешке','Evening')}</option></select></div>${textarea('note',term('Что хотите обсудить?','Нені талқылағыңыз келеді?','What would you like to discuss?'),'','maxlength="500"')}${actions(term('Сохранить демо-заявку на созвон','Қоңырауға демо өтінімді сақтау','Save demo call request'))}</form>`;break;
 }
 case 'qa-call-saved':{
  title=term('Демо-заявка сохранена','Демо өтінім сақталды','Demo request saved');
  body=`<div class="qa-saved"><span>${ui().ico('check')}</span><h3>${term('Можно готовиться к разговору','Әңгімеге дайындалуға болады','You’re ready to prepare')}</h3><p>${term('В демонстрационном сценарии следующий шаг — согласовать с QA-менеджером точное время и вместе обсудить результаты.','Демо сценарийдегі келесі қадам — QA-менеджермен нақты уақытты келісіп, нәтижелерді бірге талқылау.','In this demo flow, the next step would be to agree a time with the QA manager and discuss your results together.')}</p><p class="hint">${term('Предпочтение сохранено только в этом браузере. Никому не отправлено.','Қалауыңыз тек осы браузерде сақталды. Ешкімге жіберілген жоқ.','Your preference is saved in this browser only. Nothing has been sent.')}</p><a href="#/screening" class="btn btn-primary" data-action="navigate" data-route="screening">${ui().t('screening')}</a></div>`;break;
 }
 case 'assign':{
  const o=getOrder(m.oid);title=term('Подтвердить исполнителя','Орындаушыны растау');
  const performers=d().users.filter(x=>d().applications.some(a=>a.orderId===o.id&&a.performerId===x.id)&&x.role==='performer'&&x.available&&window.SBData.qualification(x.id,o.serviceId));
  body=`<div class="info">${esc(o.id)} · ${esc(ui().loc(service(o.serviceId)?.title))}</div>
 ${performers.length?`<form data-form="assign"><input type="hidden" name="oid" value="${esc(o.id)}"><div class="field"><label>${term('Квалифицированный исполнитель','Білікті орындаушы')}</label><select name="performerId" required>${performers.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}${x.field?' · '+esc(ui().loc(x.field)):''}</option>`).join('')}</select></div>${actions(term('Подтвердить','Растау'))}</form>`:warn(term('Нет доступных исполнителей с пройденным тестом по этой услуге.','Тесттен өткен қолжетімді орындаушы жоқ.'))}`;break;
 }
 case 'submit':{
  const o=getOrder(m.oid);title=term('Отправить результат работы','Нәтижені жіберу');wide=true;
  body=`<div class="info">${esc(o.id)} · ${esc(ui().orderTitle(o))}</div><form data-form="submit-work"><input type="hidden" name="oid" value="${esc(o.id)}">${textarea('changes',term('Что изменилось','Не өзгерді','Change summary'),o.quickDemo?term('DEMO: данные очищены, добавлены 3 диаграммы.','DEMO: деректер тазартылды, 3 диаграмма қосылды.','DEMO: cleaned data, 3 charts added.'):'','maxlength="1000"')}${textarea('text',term('Описание и результаты','Сипаттама және нәтиже'),o.quickDemo?term('DEMO: месячная сводка продаж с формулами SUM и 3 диаграммами.','DEMO: SUM формулалары және 3 диаграммасы бар айлық сату есебі.','DEMO delivery: monthly sales summary with SUM formulas and 3 charts.'):'','required minlength="12" maxlength="16000" placeholder="'+esc(term('Укажите выполненные действия и результат, используйте только демонстрационные данные.','Жасалған әрекеттер мен нәтижені жазыңыз.'))+'"')}
 ${formField('result-link',term('Ссылка на результат','Нәтиже сілтемесі','Result link'),'','url','maxlength="2048"')}
 ${o.quickDemo?`<p class="info">${term('Для тестового сценария приложен образец CSV.','Сынақ сценарийіне CSV үлгісі тіркелді.','A sample CSV is attached for this test scenario.')}</p>`:''}<div class="field span2"><label>${term('Демо-вложение','Демо тіркеме')}</label><input name="file" type="file" accept=".txt,.csv,.md,.tsv,.xlsx,.xls,.pdf,.docx,.pptx,.png,.jpg,.jpeg" aria-describedby="result-file-hint"><small class="hint" id="result-file-hint">${term('TXT, CSV, TSV и MD до 128 КБ доступны для скачивания. Для Excel, PDF, Word, PowerPoint и изображений сохраняются только сведения о файле. Для скачивания укажите ссылку.','128 КБ-қа дейінгі TXT, CSV, TSV және MD файлдарын жүктеп алуға болады. Excel, PDF, Word, PowerPoint және суреттер үшін файл туралы ақпарат қана сақталады. Жүктеп алу үшін сілтеме қосыңыз.','TXT, CSV, TSV and MD up to 128 KB can be downloaded. Excel, PDF, Word, PowerPoint and images retain file details only. Add a link for downloads.')}</small></div>${actions(term('Отправить на QA','QA тексеруге жіберу'))}</form>`;break;
 }
 case 'qa':{
  const o=getOrder(m.oid),srv=service(o.serviceId);title=term('Проверка качества QA','Сапаны тексеру QA');wide=true;
  body=`<div class="info"><strong>${esc(o.id)}</strong> · ${esc(ui().orderTitle(o))}</div><div class="surface" style="margin-top:15px"><h3>${term('Результат исполнителя','Орындаушының нәтижесі')}</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(o.delivery?.text||'')}</p>${ui().deliveryAttachment(o.delivery?.file)}${ui().resultLink(o.delivery)}</div>
 ${ui().briefDetails(o)}<p class="info">${window.SBData.reviewChecklist(o).type==='short'?term('Короткая проверка (~10 минут)','Қысқа тексеру (~10 минут)','Short check (~10 minutes)'):term('Полная проверка','Толық тексеру','Full check')}</p><form data-form="qa"><input type="hidden" name="oid" value="${esc(o.id)}"><p><strong>${term('Проверка требований','Талаптарды тексеру')}</strong></p>${(ui().loc(window.SBData.reviewChecklist(o).criteria)).map((v,i)=>`<label class="check-row"><input type="checkbox" name="check${i}" value="yes"> ${esc(v)}</label>`).join('')}
 <div class="field" style="margin-top:15px"><label>${term('Решение','Шешім')}</label><select name="verdict"><option value="pass">${term('Одобрить и отправить клиенту','Қабылдап клиентке жіберу')}</option><option value="reject">${term('Вернуть на исправление','Түзетуге қайтару')}</option></select></div><div class="field" style="margin-top:14px"><label>${term('Комментарий QA','QA пікірі')}</label><textarea name="notes" rows="3" maxlength="1200" placeholder="${term('Комментарий QA','QA пікірі','QA comment')}"></textarea></div>${actions(term('Сохранить решение QA','QA шешімін сақтау'))}</form>`;break;
 }
 case 'revision':{
  const criteria=ui().loc(window.SBData.criteriaFor(getOrder(m.oid)));
  const fields=`<label class="field">${term('Критерий приёмки','Қабылдау критерийі','Acceptance criterion')}<select name="criterion" required>${criteria.map((item,index)=>'<option value="'+index+'">'+esc(item)+'</option>').join('')}</select></label><label class="field">${term('Тип запроса','Сұрау түрі','Request type')}<select name="classification"><option value="in_scope">${term('В рамках брифа','Бриф аясында','In scope')}</option><option value="new_requirement">${term('Новое требование','Жаңа талап','New requirement')}</option><option value="unclear">${term('Нужно уточнение координатора','Үйлестіруші нақтылауы қажет','Coordinator clarification')}</option></select></label>${textarea('expected',term('Ожидаемое исправление','Күтілетін түзету','Expected correction'),'','required minlength="8" maxlength="1200"')}<label class="field">${term('Демо-вложение','Демо тіркеме','Demo attachment')}<input name="evidence" type="file" accept=".txt,.csv,.pdf"></label>`;
  const o=getOrder(m.oid);title=term('Запросить исправление','Түзету сұрау');body=`<p class="muted">${term('Одна доработка в рамках исходного технического задания.','Бастапқы ТЗ аясында бір түзету.')}</p><form data-form="revision"><input type="hidden" name="oid" value="${esc(o.id)}">${fields}${textarea('reason',term('Какой пункт задания не выполнен?','Қандай талап орындалмады?'),'','required minlength="12" maxlength="1200"')}${actions(term('Отправить на доработку','Түзетуге жіберу'))}</form>`;break;
 }
 case 'dispute':{
  const kinds=[term('Пропущен срок','Мерзім өткізіліп алынды','Missed deadline'),term('Нет результата','Нәтиже жоқ','Missing deliverable'),term('Неверный формат','Қате пішім','Incorrect format'),term('Неполный результат','Толық емес нәтиже','Incomplete result'),term('Несоответствие брифу','Брифке сәйкес емес','Does not match the brief'),term('Исполнитель недоступен','Орындаушы қолжетімсіз','Specialist unavailable'),term('Другая причина','Басқа себеп','Other documented reason')];
  const kindField=`<label class="field">${term('Причина спора','Дау себебі','Dispute reason')}<select name="kind">${window.SBData.disputeReasons.map((kind,index)=>'<option value="'+kind+'">'+esc(kinds[index])+'</option>').join('')}</select></label>`;
  const o=getOrder(m.oid);title=term('Открыть спор','Дау ашу');body=`${warn(term('Спор рассматривает только демонстрационный оператор. Это не юридический арбитраж.','Бұл тек демо дауды қарау, құқықтық арбитраж емес.'))}<form data-form="dispute"><input type="hidden" name="oid" value="${esc(o.id)}">${kindField}${textarea('reason',term('Опишите проблему','Мәселені сипаттаңыз'),'','required minlength="14" maxlength="1500"')}${actions(term('Открыть спор','Дау ашу'))}</form>`;break;
 }
 case 'resolve':{
  const o=getOrder(m.oid);title=term('Разрешить спор','Дауды шешу');body=`<p>${ui().refundPolicy()}</p><div class="warn">${esc(o.dispute?.reason)}</div><form data-form="resolve"><input type="hidden" name="oid" value="${esc(o.id)}"><div class="field"><label>${term('Решение оператора','Оператор шешімі')}</label><select name="resolution"><option value="accept">${term('Работа соответствует брифу — принять','Жұмыс брифке сай — қабылдау','Work meets the brief — accept')}</option><option value="refund">${term('Мы не справились — полный возврат (DEMO)','Жұмысты орындай алмадық — толық қайтарым (DEMO)','We could not deliver — full refund (DEMO)')}</option>${o.performerId&&(o.internalCorrectionCount||0)<d().settings.maxInternalCorrections?`<option value="correction">${term('Назначить внутреннее исправление','Ішкі түзету тағайындау','Request internal correction')}</option>`:''}${window.SBData.customerRevisions(o)<d().settings.maxRevisions?`<option value="revision">${term('Разрешить исправление','Түзетуге рұқсат беру')}</option>`:''}</select></div>${textarea('reason',term('Причина полного возврата','Толық қайтару себебі','Reason for full refund'),'','maxlength="1500"')}<label class="check-row"><input type="checkbox" name="platformFailure">${term('Полный возврат из-за сбоя исполнения со стороны платформы','Платформа тапсырманы орындай алмағандықтан толық қайтарым','Full refund due to platform delivery failure')}</label>${actions(term('Применить решение','Шешімді сақтау'))}</form>`;break;
 }
 case 'review':{
  const o=getOrder(m.oid),specialist=window.SBData.user(o.performerId);
  title=term('Оставить отзыв','Пікір қалдыру','Leave a review');
  wide=true;
  const rating=term('Как вы оцениваете результат?','Нәтижені қалай бағалайсыз?','How would you rate the result?');
  const text=o.quickDemo?term('DEMO: сводка и диаграммы соответствуют брифу.','DEMO: есеп пен диаграммалар брифке сай.','DEMO: the summary and charts match the brief.'):'';
  body=`<form class="review-form" data-form="review"><input type="hidden" name="oid" value="${esc(o.id)}">
   <div class="review-order"><span aria-hidden="true">${ui().ico('check')}</span><div><strong>${esc(ui().orderTitle(o))}</strong>${specialist?`<p>${esc(window.SBI18n.displayName(specialist))}</p>`:''}</div></div>
   <fieldset class="review-rating"><legend>${rating}</legend><div class="review-rating-grid">${[1,2,3,4,5].map(i=>`<label><input type="radio" name="rating" value="${i}" aria-label="${i} / 5" ${i===5?'checked':''}><span aria-hidden="true">★ <strong>${i}</strong></span></label>`).join('')}</div></fieldset>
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
function show(){const root=$('#app');if(!root)return;document.documentElement.lang=({ru:'ru',kz:'kk',en:'en'})[d().settings.language];document.title=term('SkillBridge — интерактивный прототип (DEMO)','SkillBridge — интерактивті прототип (DEMO)','SkillBridge — interactive prototype (DEMO)');let markup='';if(state.route==='not-found'){markup=ui().notFound();}else if(!state.uid&&['faq','about'].includes(state.route)){markup=ui().publicPage(state.route);}else if(state.route==='landing'||!state.uid){markup=ui().landing();}else{markup=ui().shell(ui().renderContent());}root.innerHTML=markup+(state.modal?modalContent():'');restoreDraftForm();showBrandImages(root);if(state.modal?.type==='order'){const form=root.querySelector('[data-form="create-order"]');if(form)refreshOrderTier(form);}document.body.classList.toggle('modal-active',!!state.modal);document.body.classList.toggle('workspace-active',state.route!=='landing'&&!!state.uid);if(state.route==='messages')requestAnimationFrame(scrollInbox);if(state.modal){const focus=root.querySelector('.modal :is(button, input:not([type=hidden]), select,textarea)');if(focus)focus.focus({preventScroll:true});}}
const navigation={index:0,latest:0,restoring:false};
try{navigation.latest=Number(sessionStorage.getItem('sb-route-latest'))||0;}catch{}
const routes=new Set('landing dashboard catalog customer-finance orders messages notifications profile order-detail faq about opportunities mytasks screening portfolio earnings admin-orders admin-performers admin-screening qa disputes finance data'.split(' '));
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
 const entry={skillbridgeRoute:next,index:current?navigation.index+1:navigation.index};
 if(current){navigation.latest=navigation.index=entry.index;history.pushState(entry,'',url);try{sessionStorage.setItem('sb-route-latest',String(navigation.latest));}catch{}}
 else history.replaceState(entry,'',url);
}
function restoreNavigation(event){
 const saved=event?.state;
 navigation.index=saved?.index??0;
 navigation.latest=Math.max(navigation.latest,navigation.index);
 const entry=readRoute();
 if(saved?.skillbridgeRoute)state.uid=window.SBData.user(saved.skillbridgeRoute.uid)?saved.skillbridgeRoute.uid:null;
 state.resumeRoute=null;state.modal=null;state.mobile=false;state.inbox.mobileChat=false;
 navigation.restoring=true;
 try{
  if(entry.route==='not-found'){state.route='not-found';render();return;}
  navigate(entry.route,entry.orderId,entry.department);
 }finally{navigation.restoring=false;savePersona();}
}
function render(keepScroll=false){let scroll=window.scrollY;rememberNavigation();show();if(!keepScroll)window.scrollTo(0,0);else window.scrollTo(0,scroll);}
function navigate(route,oid=null,department=null){if(route==='catalog')state.catalogDepartment=department;state.modal=null;if(route==='landing'){state.resumeRoute=null;state.route='landing';state.orderId=null;state.mobile=false;render();return;}
 if(!getUser()&&['faq','about'].includes(route)){state.route=route;state.resumeRoute=null;render();return;}
 if(!getUser()){state.resumeRoute={route,oid,department};state.modal={type:'account'};state.route='landing';render();return;}
 const role=getUser().role;
 const allowed={business:['dashboard','catalog','customer-finance','orders','messages','notifications','profile','order-detail','faq','about'],performer:['dashboard','opportunities','mytasks','screening','portfolio','earnings','messages','notifications','profile','order-detail','faq','about'],admin:['dashboard','admin-orders','admin-performers','admin-screening','qa','disputes','finance','messages','notifications','profile','order-detail','faq','about','data']};
 if(!allowed[role].includes(route)){
  if(route==='orders'&&role!=='business')return navigate(role==='admin'?'admin-orders':'mytasks');
  if(route==='finance'||route==='customer-finance')return navigate(role==='admin'?'finance':role==='business'?'customer-finance':'earnings');
  if(navigation.restoring){state.route='not-found';render();return;}
  toast(term('Этот раздел не доступен выбранной роли.','Бұл бөлім осы рөлге қолжетімсіз.'),true);return;}
 state.route=route;state.orderId=oid||state.orderId;state.mobile=false;state.filters={query:'',status:'',category:''};if(route==='messages'){const available=d().orders.filter(o=>window.SBData.visible(o,state.uid)).sort((a,b)=>new Date(b.updatedAt||b.createdAt)-new Date(a.updatedAt||a.createdAt));if(!available.some(o=>o.id===state.inbox.threadId))state.inbox.threadId=available[0]?.id||null;if(state.inbox.threadId)window.SBData.markThreadRead(state.uid,state.inbox.threadId);}render();}
function choose(uid,target=state.resumeRoute){state.resumeRoute=null;const u=window.SBData.user(uid);if(!u){toast('Account not found.',true);return;}state.uid=uid;state.modal=null;state.route='dashboard';state.orderId=null;state.filters={query:'',status:'',category:''};state.inbox={threadId:null,query:'',filter:'all',mobileChat:false,drafts:{}};state.mobile=false;savePersona();if(target)navigate(target.route,target.oid,target.department);else render();toast(ui().loginNotice(u));}
function open(type,meta={}){state.modal={type,...meta};render(true);}
function close(){state.modal=null;render(true);}
function tryAction(fn,success){try{let x=fn();if(success)toast(success);render(true);return x;}catch(e){toast(e.message||term('Операция не выполнена.','Әрекет орындалмады.'),true);}}
const success=msg=>toast(msg||term('Сохранено.','Сақталды.','Saved.'));
const confirmAction=(question,fn,label=term('Подтвердить','Растау','Confirm'))=>open('confirm-action',{question,fn,label});
// P7/P14 — printable demo documents use the case quote.
function caseDocuments(o){
 const role=getUser()?.role,ready=['approved','split_done','payout_pending','completed'].includes(o.status);
 const entries=[];
 if(o.performerId)entries.push(['contract',ui().documentTitle('civil-contract')]);
 if(ready)entries.push(['act',term('Акт выполненных работ','Орындалған жұмыс актісі','Acceptance act')]);
 if(o.demoPayment&&role!=='performer')entries.push(['invoice',term('Счёт и акт SkillBridge','SkillBridge шоты мен актісі','SkillBridge invoice and act')]);
 if(ready&&role!=='business')entries.push(['payout',term('Расчёт выплаты','Төлем есебі','Payout calculation')]);
 if(ready&&role!=='performer')entries.push(['withholding',term('Справка об удержаниях по кейсу','Кейс бойынша ұсталымдар','Case withholding statement')]);
 return entries;
}
function documentWarning(){return term('DEMO — не является юридическим документом','DEMO — заңдық құжат емес','DEMO — not a legal document');}
function monthlyWithholding(month,uid){
 if(getUser()?.role!=='business'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error(term('Выберите месяц.','Айды таңдаңыз.','Select a month.'));
 const entries=d().orders.filter(o=>!window.SBData.isSample(o)&&o.businessId===uid&&o.paidOutAt?.slice(0,7)===month);
 const columns=['performerGross','ipn','opv','vosms','so'],totals=columns.map(()=>0);
 const labels=[term('До удержаний','Ұсталымға дейін','Gross'),...['ipn','opv','vosms','so'].map(ui().taxLabel)];
 const rows=entries.map(o=>{const q=window.SBData.quote(o);return `<tr><th scope="row">${esc(window.SBI18n.displayName(window.SBData.user(o.performerId)))}</th>${columns.map((key,index)=>{totals[index]+=q[key];return '<td>'+money(q[key])+'</td>';}).join('')}</tr>`;}).join('');
 const period=new Intl.DateTimeFormat(window.SBI18n.locale(),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'));
 const metadata=documentMetadata([
  [term('Период','Кезең','Period'),period],
  [ui().t('company'),ui().loc(getUser()?.companyLabel)||getUser()?.company],
  [term('БИН','БСН','BIN'),'000000000000']
 ]);
 const empty=term('За этот месяц удержаний нет.','Бұл айда ұсталымдар жоқ.','No withholding recorded for this month.');
 return `${metadata}<div class="document-table-wrap" tabindex="0" role="region" aria-label="${term('Таблица удержаний','Ұсталымдар кестесі','Withholding table')}"><table class="document-table"><thead><tr><th scope="col">${ui().t('performer')}</th>${labels.map(label=>'<th scope="col">'+esc(label)+'</th>').join('')}</tr></thead><tbody>${rows||`<tr><td class="document-empty" colspan="6">${empty}</td></tr>`}</tbody><tfoot><tr><th scope="row">${ui().t('total')}</th>${totals.map(amount=>'<td>'+money(amount)+'</td>').join('')}</tr></tfoot></table></div><p class="document-legend">${ui().taxLegend()}</p>`;
}
function documentMetadata(items){
 return `<dl class="document-meta">${items.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value||'—')}</dd></div>`).join('')}</dl>`;
}
function documentSheet(content){
 return `<article class="document-sheet"><div class="document-sheet-head"><img src="./assets/favicon.svg" width="32" height="32" alt=""><strong>SkillBridge</strong><span class="document-badge">DEMO</span></div>${content}<footer class="document-note">${documentWarning().replace(/^DEMO — /,'')}</footer></article>`;
}
function contractClauses(o){
 return `<p>${term('Одна доработка в пределах брифа. Автоприёмка через 3 рабочих дня.','Бриф шегінде бір түзету. 3 жұмыс күнінде автоқабылдау.','One revision within the brief. Automatic acceptance after three working days.')}</p><p>${term('NDA: материалы конфиденциальны. Используйте ИИ как инструмент и проверяйте результат; передача файлов в публичные ИИ-сервисы требует согласия.','NDA: материалдар құпия. ЖИ нәтижесін тексеріңіз; файлдарды ашық ЖИ қызметіне тек рұқсатпен жүктеңіз.','NDA: materials are confidential. Verify AI output; customer files require consent before upload to public AI services.')}</p><p>${term('Налоги и взносы удерживает налоговый агент — Заказчик; расчёт, уплату и сдачу отчётности (ф. 200.00) от имени Заказчика выполняет SkillBridge как представитель (НК РК, ст. 38–40).','Салықтар мен жарналарды салық агенті — Тапсырыс беруші ұстайды; SkillBridge оның өкілі ретінде есептеуді, төлемді және есепті (200.00 н.) тапсырады (ҚР СК, 38–40-баптар).','The customer is the withholding agent; SkillBridge calculates, pays and files form 200.00 as the customer’s representative (Kazakhstan Tax Code, Articles 38–40).')}</p><p>${term('Подпись заказчика (DEMO)','Тапсырыс беруші қолы (DEMO)','Customer signature (DEMO)')} · ${esc(ui().date(o.customerSignedAt))}<br>${term('Подпись исполнителя (DEMO)','Орындаушы қолы (DEMO)','Specialist signature (DEMO)')} · ${esc(ui().date(o.performerSignedAt))}</p>`;
}
function caseDocument(o,key){
 const q=window.SBData.quote(o),taxes=[[ui().taxLabel('opv'),q.opv],[ui().taxLabel('vosms'),q.vosms],[ui().taxLabel('ipn'),q.ipn]];
 const rows={
  contract:[[term('Цена договора до удержаний','Ұсталымға дейінгі шарт бағасы','Contract gross amount'),q.performerGross]],
  act:[[term('Стоимость работ до удержаний','Ұсталымға дейінгі жұмыс құны','Accepted work, gross'),q.performerGross]],
  invoice:[[term('Сбор +5%','Алым +5%','Service fee +5%'),q.serviceFee],[term('Пилотная скидка','Пилоттық жеңілдік','Pilot discount'),-q.pilotDiscount]],
  payout:[[term('До удержаний','Ұсталымға дейін','Gross'),q.performerGross],...taxes,[term('На карту','Картаға','On card'),q.performerNet],[term('Комиссия','Комиссия','Commission'),q.commission]],
  withholding:[...taxes,[ui().taxLabel('so'),q.so]]
 }[key];
 const facts=rows.map(([name,amount])=>`<tr><th scope="row">${esc(name)}</th><td>${money(amount)}</td></tr>`).join('');
 const extra=key==='contract'?contractClauses(o):key==='invoice'?(o.demoInvoice?'<p>'+esc(o.demoInvoice)+'</p>':'')+'<p>'+term('ЭСФ выписывается через ИС ЭСФ (в продакшене)','ЭШФ ЭШФ АЖ арқылы жазылады (өндірісте)','Electronic invoices are issued through the national system in production')+'</p>':'';
 const business=window.SBData.user(o.businessId);
 const specialist=window.SBData.user(o.performerId);
 const tier=service(o.serviceId)?.levels?.[o.level||'Standard'];
 const metadata=documentMetadata([
  [ui().t('client'),ui().loc(business?.companyLabel)||business?.company],
  ...(specialist?[[ui().t('performer'),window.SBI18n.displayName(specialist)]]:[]),
  [ui().t('deadline'),ui().date(o.deadline)]
 ]);
 return `<h3 class="document-order">${esc(ui().orderTitle(o))}</h3>${metadata}
  <div class="document-table-wrap"><table class="document-table document-amounts"><thead><tr><th scope="col">${term('Позиция','Атауы','Item')}</th><th scope="col">${term('Сумма','Сома','Amount')}</th></tr></thead><tbody>${facts}</tbody></table></div>
  <section class="document-details"><h4>${ui().t('brief')}</h4><p>${ui().clientCopy(o.brief,window.SBData.isSample(o))}</p>${tier?'<p>'+esc(ui().loc(tier.deliverable))+'</p>':''}${extra}</section>`;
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
 <text x="600" y="509" text-anchor="middle" font-size="18">${term('за выполнение задания и прохождение контроля качества','тапсырманы орындап, сапа тексеруінен өткені үшін')}</text>
 <text x="600" y="550" text-anchor="middle" font-size="26" font-weight="bold">${esc(title)}</text>
 <text x="90" y="669" font-size="14" fill="#677467">${term('Дата завершения','Аяқталған күні')}</text><text x="90" y="698" font-size="22">${esc(date)}</text>
 <text x="90" y="745" font-size="13">ID · ${esc(o.id)}</text>
 <path d="M490 695h240" stroke="#879978"/><text x="610" y="724" text-anchor="middle" font-size="15">SkillBridge · QA</text>
 <g transform="translate(1000 679) rotate(-12)"><circle r="81" fill="#e5edda" stroke="#3d7059" stroke-width="3"/><circle r="71" fill="none" stroke="#3d7059" stroke-dasharray="2 4"/><text y="-27" text-anchor="middle" font-size="14" letter-spacing="2">SKILLBRIDGE</text><path d="m-22 0 15 15 30-32" fill="none" stroke="#3d7059" stroke-width="5" stroke-linecap="round"/><text y="43" text-anchor="middle" font-size="12" letter-spacing="2">DEMO · QA</text></g>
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
  const documents=role==='business'?['offer','agreement','privacy']:['agreement','nda','privacy','performer-rules','civil-contract'];
  if(!documents.every(doc=>fd.has('accept-'+doc)))throw Error(term('Подтвердите все документы.','Барлық құжатты растаңыз.','Accept all required documents.'));
  if(role==='business'&&!fd.has('b2b'))throw Error(term('Только компании и ИП.','Тек компаниялар мен ЖК.','Businesses and sole traders only.'));
  if(role==='performer'){
   if(!fd.has('adult')||!fd.has('equipment'))throw Error(term('Нужны возраст 18+, ноутбук и интернет.','18 жас, ноутбук және интернет қажет.','You must be 18+ and have a laptop and internet.'));
   if(!['kz','kandas'].includes(val('citizenship')))throw Error(term('Для других статусов необходимо проверить разрешение на работу.','Басқа мәртебелерге жұмыс рұқсатын тексеру қажет.','Other statuses require a work-permit review.'));
   if(!['city','region'].includes(val('city')))throw Error(term('Сейчас работаем только в Алматы и области.','Қазір тек Алматы мен облысында жұмыс істейміз.','Currently available in Almaty city and region only.'));
   if(val('studentStatus')==='student'&&!val('university'))throw Error(term('Укажите вуз.','ЖОО атауын көрсетіңіз.','Enter your university.'));
  }
  const user={id:window.SBData.id('user'),role,name,acceptances:documents.map(doc=>({doc,version:1,at:new Date().toISOString()})),legalForm:val('legalForm'),size:val('size'),citizenship:val('citizenship'),city:val('city'),studentStatus:val('studentStatus'),university:val('university'),company:role==='business'?company:'',field:val('field').slice(0,100),bio:val('bio').slice(0,1000),skills:[],available:true,demo:true};
  d().users.push(user);
  if(!window.SBStorage.save()){d().users.pop();throw Error(term('Не удалось сохранить профиль в браузере.','Профиль браузерде сақталмады.'));}
  choose(user.id);return;
 }
 case 'create-order':{
  const modal=state.modal;
  if(!checkScope(form))return;
  const file=await prepareFile(fd.get('source') instanceof File&&fd.get('source').size?fd.get('source'):null)||window.SBData.drafts(uid).find(item=>item.id===modal?.draftId)?.file;
  const o=window.SBData.createOrder(uid,{pilotSession,quickDemo:modal?.quickDemo,draftId:modal?.draftId,serviceId:val('sid'),repeatId:val('repeatId'),preferredPerformer:state.modal?.preferredPerformer,custom:val('custom')==='yes',level:val('level')||'Standard',express:fd.has('express'),materialsReady:fd.has('materialsReady'),materialsRights:fd.has('materialsRights'),caseRules:fd.has('caseRules'),scopeAccepted:fd.has('scopeAccepted'),title:val('title'),brief:val('brief'),briefDetails:Object.fromEntries(['goal','audience','deliverables','materials','acceptance'].map(key=>[key,val(key)])),structuredBrief:Object.fromEntries([...fd.entries()].filter(([key])=>key.startsWith('scope-')).map(([key,value])=>[key.slice(6),value])),notes:val('notes'),inputFile:file});state.modal=null;state.orderId=o.id;state.route='order-detail';render();success(term('Заказ создан. Следующий шаг указан в карточке.','Тапсырыс жасалды. Келесі қадам карточкада көрсетілген.','Order created. Check the order for the next step.'));return;
 }
 case 'pay':if(!fd.has('checkout-consent'))throw Error(window.SBMessages.render('acceptTerms'));window.SBData.pay(uid,val('oid'),val('provider'));break;
 case 'reject-decision':
  if(val('kind')==='express')window.SBData.answerExpress(uid,val('target'),false,val('reason'));
  else window.SBData.reviewPractical(uid,val('target'),false,val('reason'));
  break;
 case 'dispute-response':window.SBData.respondToDispute(uid,val('oid'),val('reason'));break;
 case 'scope-decision':window.SBData.decideScope(uid,val('oid'),Number(val('index')),val('decision'),val('reason'));break;
 case 'clarify':window.SBData.askClarification(uid,val('oid'),val('questions').split(/\r?\n/));break;
 case 'clarify-answer':{
  const o=getOrder(val('oid')),scope=[...fd.entries()].filter(([key])=>key.startsWith('scope-')).map(([key,value])=>[key.slice(6),value]);
  window.SBData.answerClarification(uid,o.id,o.clarifications.at(-1).questions.map((_,index)=>val('answer-'+index)),{title:val('title'),brief:val('brief'),deliverables:val('deliverables'),structured:scope.length?Object.fromEntries(scope):undefined});break;
 }
 case 'brief-decision':window.SBData.reviewBrief(uid,val('oid'),val('decision')==='yes',val('reason'));break;
 case 'deadline-extension':window.SBData.proposeDeadline(uid,val('oid'),Number(val('days')),val('reason'));break;
 case 'request-replacement':window.SBData.requestReplacement(uid,val('oid'),val('reason'));break;
 case 'replacement':window.SBData.replacePerformer(uid,val('oid'),val('reason'));break;
 case 'monthly-withholding':open('monthly-withholding',{month:val('month')});return;
 case 'coordinator-quote':window.SBData.sendQuote(uid,val('oid'),Number(val('price')),val('level'),Number(val('days')));break;
 case 'case-contract':{const o=window.SBData.acceptDemoContract(uid,val('oid'),fd.has('signed'));if(o.quickDemo&&o.status==='confirmed'){navigate('order-detail',o.id);return;}break;}
 case 'skill-test':{
  const sid=val('sid'),qs=window.SBTestBank[sid];const answers=qs.map((q,i)=>fd.has('q'+i)?Number(fd.get('q'+i)):-1);const r=window.SBData.test(uid,sid,answers,val('practical'));open('test-result',{sid,result:r,answers});return;
 }
 case 'qa-call':window.SBData.requestQaCall(uid,{slot:val('slot'),note:val('note'),requestId:val('requestId')});open('qa-call-saved');return;
 case 'assign':window.SBData.assign(uid,val('oid'),val('performerId'));break;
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
 }window.SBData.submitDemoDelivery(uid,val('oid'),{text:val('text'),changeSummary:val('changes'),file,link:val('result-link')},term('DEMO: проверка координатором смоделирована.','DEMO: үйлестіруші тексерісі модельденді.','DEMO: coordinator review simulated.'));break;}
 case 'qa':{const count=window.SBData.reviewChecklist(getOrder(val('oid'))).criteria.ru.length;let passed=val('verdict')==='pass',checks=Array.from({length:count},(_,i)=>fd.has('check'+i));window.SBData.qa(uid,val('oid'),passed,val('notes'),checks);break;}
 case 'revision':window.SBData.revision(uid,val('oid'),val('reason'),{criterion:Number(val('criterion')),classification:val('classification'),expected:val('expected'),file:await prepareFile(fd.get('evidence')?.size?fd.get('evidence'):null)});break;
 case 'dispute':window.SBData.dispute(uid,val('oid'),val('reason'),val('kind'));break;
 case 'resolve':window.SBData.resolve(uid,val('oid'),val('resolution'),val('reason'),fd.has('platformFailure'));break;
 case 'review':window.SBData.review(uid,val('oid'),val('rating'),val('review'),fd.has('consent'));break;
 case 'message':{
  window.SBData.message(uid,form.dataset.oid,val('text'));delete state.inbox.drafts[form.dataset.oid];form.reset();render(true);const box=$('#chat-box');if(box)box.scrollTop=box.scrollHeight;scrollInbox();if(state.route==='messages')$('#inbox-message-input')?.focus({preventScroll:true});toast(term('Сообщение отправлено и сохранено.','Хабарлама жіберілді және сақталды.'));return;
 }
 case 'filter':state.filters={query:val('query'),status:val('status'),category:val('category'),sort:val('sort'),queue:val('queue')};render(true);return;
 case 'profile':window.SBData.updateProfile(uid,{name:val('name'),bio:val('bio'),available:fd.has('available'),company:val('company'),field:val('field')});break;
 default:throw Error('Unknown form: '+type);
 }
 state.modal=null;render(true);success();
 }catch(e){toast(e.message||'Form error',true);}
}
async function clicked(el){const action=el.dataset.action,oid=el.dataset.oid,sid=el.dataset.sid,target=el.dataset.target;
 try{
 switch(action){
 case 'history-back':if(navigation.index>0)history.back();break;
 case 'history-forward':if(navigation.index<navigation.latest)history.forward();break;
 case 'navigate':navigate(el.dataset.route||'dashboard');break;
 case 'open-order':navigate('order-detail',oid);break;
 case 'inbox-thread':state.inbox.threadId=oid;state.inbox.filter='all';state.inbox.mobileChat=true;window.SBData.markThreadRead(state.uid,oid);render(true);scrollInbox();if(window.matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>$('.inbox-layout')?.scrollIntoView({behavior:'smooth',block:'start'}));break;
 case 'inbox-back':state.inbox.mobileChat=false;render(true);break;
 case 'inbox-filter':state.inbox.filter=el.dataset.filter==='unread'?'unread':'all';state.inbox.mobileChat=false;render(true);break;
 case 'scroll-to':{if(state.route!=='landing'){navigate('landing');}requestAnimationFrame(()=>{const t=document.getElementById(target);if(t)t.scrollIntoView({behavior:'smooth',block:'start'});});break;}
 case 'menu':state.mobile=!state.mobile;render(true);break;
 case 'language':if(!['ru','kz','en'].includes(el.dataset.language))break;window.SBData.changeLanguage(el.dataset.language);render(true);toast(term('Язык переключен.','Тіл ауыстырылды.'));break;
 case 'account-picker':open('account');break;
 case 'admin-entry':{
  const admin=d().users.find(user=>user.role==='admin');
  if(!admin){toast(term('В данных нет администратора.','Деректерде әкімші жоқ.'),true);break;}
  choose(admin.id);break;
 }
 case 'add-demo-user':open('new-demo-user',{role:el.dataset.role});break;
 case 'open-department':navigate('catalog',null,el.dataset.department);break;
 case 'service-info':open('service-info',{sid});break;


 case 'begin-demo':open('account',{role:el.dataset.role});break;
 case 'logout':state.uid=null;sessionStorage.removeItem('sb-current-user');navigate('landing');break;
 case 'switch-account':choose(el.dataset.uid);break;
 case 'continue-as':{
  const o=getOrder(oid),candidate=ui().nextDemoActor(o);
  if(candidate&&candidate.id===el.dataset.uid)choose(candidate.id,{route:'order-detail',oid});
  break;
 }
 case 'save-draft':{const form=$('[data-form="create-order"]');if(form){persistDraft(form);close();navigate('orders');}break;}
 case 'resume-draft':{const draft=window.SBData.drafts(state.uid).find(item=>item.id===el.dataset.draft);if(draft)open('order',{sid:draft.serviceId,custom:draft.custom,draftId:draft.id,repeatId:draft.values.repeatId});break;}
 case 'duplicate-draft':tryAction(()=>window.SBData.duplicateDraft(state.uid,el.dataset.draft));break;
 case 'delete-draft':confirmAction(term('Удалить этот черновик?','Бұл нобайды жою керек пе?','Delete this draft?'),()=>window.SBData.deleteDraft(state.uid,el.dataset.draft));break;
 case 'quick-demo':choose('b1');navigate('catalog',null,'excel');open('order',{sid:'excel',level:'Standard',quickDemo:true});break;
 case 'start-order':if(getUser()?.role!=='business'){open('account',{role:'business'});return;}open('order',{sid,level:el.dataset.level});break;
 case 'apply':open('case-contract',{oid});break;
 case 'practical-decision':if(el.dataset.accept==='yes')tryAction(()=>window.SBData.reviewPractical(state.uid,el.dataset.test,true));else open('reject-decision',{kind:'practical',target:el.dataset.test});break;
 case 'dispute-response':open('dispute-response',{oid});break;
 case 'decide-scope':open('scope-decision',{oid,index:el.dataset.index});break;
 case 'clarify':open('clarify',{oid});break;
 case 'clarify-answer':open('clarify-answer',{oid});break;
 case 'review-brief':open('brief-decision',{oid});break;
 case 'propose-deadline':open('deadline-extension',{oid});break;
 case 'deadline-decision':tryAction(()=>window.SBData.answerDeadline(state.uid,oid,el.dataset.accept==='yes'));break;
 case 'request-replacement':open('request-replacement',{oid});break;
 case 'replace-performer':open('replacement',{oid});break;
 case 'specialist-profile':open('specialist-profile',{uid:el.dataset.user});break;
 case 'preferred-order':if(getUser()?.role==='business')open('order',{sid,preferredPerformer:el.dataset.user});break;
 case 'repeat-case':{const previous=getOrder(oid);if(previous.businessId===state.uid&&previous.status==='completed')open('order',{sid:previous.custom?'custom':previous.serviceId,repeatId:oid});break;}
 case 'show-policy':{const existing=document.querySelector('#policy-dialog');existing?.remove();const dialog=document.createElement('dialog');dialog.id='policy-dialog';dialog.className='surface policy-document';dialog.innerHTML='<span class="eyebrow">SKILLBRIDGE</span><h2>'+esc(ui().documentTitle(el.dataset.policy))+'</h2>'+ui().policyText(el.dataset.policy)+'<form method="dialog"><button class="btn btn-primary">'+ui().t('close')+'</button></form>';dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();break;}
 case 'case-documents':open('case-documents',{oid});break;
 case 'view-case-document':open('case-documents',{oid,key:el.dataset.key});break;
 case 'send-quote':open('coordinator-quote',{oid});break;
 case 'corporate-decision':tryAction(()=>window.SBData.decideApproval(state.uid,oid,el.dataset.accept==='yes'));break;
 case 'quote-decision':tryAction(()=>window.SBData.answerQuote(state.uid,oid,el.dataset.accept==='yes'));break;
 case 'express-decision':if(el.dataset.accept==='yes')tryAction(()=>window.SBData.answerExpress(state.uid,oid,true));else open('reject-decision',{kind:'express',target:oid});break;
 case 'publish-case':tryAction(()=>window.SBData.openPaid(state.uid,oid));break;
 case 'split-case':tryAction(()=>window.SBData.split(state.uid,oid));break;
 case 'schedule-payout':tryAction(()=>window.SBData.schedulePayout(state.uid,oid));break;
 case 'advance-demo':window.SBData.processDue(Date.parse(window.SBData.workingDeadline(3)));render();break;
 case 'open-pay':window.SBData.reservePromotion(state.uid,oid);open('pay',{oid});break;
 case 'qa-contact':open('qa-contact',{requestId:window.SBData.id('qa-request')});break;
 case 'open-test':open('test',{sid});break;
 case 'open-assign':open('assign',{oid});break;
 case 'open-submit':open('submit',{oid});break;
 case 'open-qa':open('qa',{oid});break;
 case 'open-revision':open('revision',{oid});break;
 case 'open-dispute':open('dispute',{oid});break;
 case 'open-resolve':open('resolve',{oid});break;
 case 'open-review':open('review',{oid});break;
 case 'confirm-action':{
  const fn=state.modal?.fn;
  if(fn){state.modal=null;tryAction(fn,term('Готово','Дайын','Done'));}
  break;
 }
 case 'close-modal':close();break;
 case 'cancel-order':confirmAction(term('Отменить неоплаченный DEMO заказ?','Төленбеген DEMO тапсырысын тоқтату керек пе?'),()=>window.SBData.cancel(state.uid,oid));break;
 case 'start-work':tryAction(()=>window.SBData.start(state.uid,oid),term('Работа начата.','Жұмыс басталды.'));break;
 case 'client-approve':confirmAction(term('Принять этот результат?','Осы нәтижені қабылдайсыз ба?','Accept this deliverable?'),()=>window.SBData.acceptDemoDelivery(state.uid,oid),term('Принять результат','Нәтижені қабылдау','Accept result'));break;
 case 'release':confirmAction(term('Зафиксировать DEMO выплату? Реальные деньги не переводятся.','Демо төлемін сақтау керек пе?'),()=>window.SBData.release(state.uid,oid));break;
 case 'read-all':tryAction(()=>window.SBData.markAllRead(state.uid));break;
 case 'open-notification':window.SBData.markRead(state.uid,el.dataset.nid);navigate('order-detail',oid);break;
 case 'withdraw-consent':tryAction(()=>window.SBData.withdrawConsent(state.uid,oid));break;
 case 'read-notification':tryAction(()=>window.SBData.markRead(state.uid,el.dataset.nid));break;
 case 'export':window.SBStorage.download();toast(term('JSON экспортирован.','JSON экспортталды.'));break;
 case 'save-json':{const result=await window.SBStorage.saveFile();if(result==='file')toast(term('JSON сохранён в выбранный файл.','JSON файлға сақталды.'));if(result==='download')toast(term('JSON скачан (прямое сохранение не поддерживается).','JSON жүктелді.'));break;}
 case 'import':$('#json-import').click();break;
 case 'backup':window.SBStorage.backup();toast(term('Локальный снимок сохранен.','Демо көшірмесі сақталды.'));break;
 case 'restore':confirmAction(term('Восстановить предыдущий снимок? Текущие изменения заменятся.','Алдыңғы көшірмені қалпына келтіру керек пе?'),()=>{window.SBStorage.restore();if(!window.SBData.user(state.uid))state.uid=null;});break;
 case 'reset-defense':confirmAction(term('Восстановить исходные демо-данные?','Бастапқы демо деректерді қалпына келтіру керек пе?','Restore the original demo data?'),()=>{resetDemo();state.uid=null;sessionStorage.removeItem('sb-current-user');navigate('landing');});break;
 case 'reset':confirmAction(term('Сбросить ВСЕ изменения и восстановить исходные DEMO данные?','Барлық өзгерістерді жойып, бастапқы демо деректерді қалпына келтіру керек пе?'),()=>{resetDemo();state.filters={query:'',status:'',category:''};state.modal=null;});break;
 case 'clear-filter':state.filters={query:'',status:'',category:''};render(true);break;
 case 'download-cert':certificate(oid);break;
 default:toast(term('Это действие пока не поддерживается.','Бұл әрекет әзірге қолжетімсіз.'),true);
 }
 }catch(e){toast(e.message||String(e),true);}
}
const SBApp={quickDemoEnabled:()=>new URLSearchParams(location.search).get('qa')==='1',catalogDepartment:()=>state.catalogDepartment,canGoBack:()=>navigation.index>0,canGoForward:()=>navigation.index<navigation.latest,uid:()=>state.uid,route:()=>state.route,orderId:()=>state.orderId,mobileOpen:()=>state.mobile,filters:()=>state.filters,inboxState:()=>state.inbox,render,navigate,choose,open,reset:resetDemo};
SBApp.pilotSession=()=>pilotSession;
window.SBApp=SBApp;
function refreshOrderTier(form){
 const srv=service(form.elements.sid.value),level=form.elements.level?.value;
 if(!level||!srv.levels[level])return;
 const tier=srv.levels[level],limit=window.SBBrief.limits[srv.id][level];
 const price=state.modal?.type==='order'&&document.querySelector('[data-order-tier-price]');
 if(price)price.textContent=level+' · '+money(tier.price);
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
 const level=form.elements.level?.value||'Standard';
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
 for(const image of root.querySelectorAll('.payment-brand-logo')){
  image.addEventListener('load',()=>{image.hidden=false;},{once:true});
  if(image.complete&&image.naturalWidth)image.hidden=false;
 }
}
function initialize(){
 document.addEventListener('change',event=>{
  const radio=event.target;
  if(radio.matches('[data-form="qa"] select[name="verdict"]')){
   radio.form.elements.notes.required=radio.value==='reject';
   radio.form.elements.notes.minLength=radio.value==='reject'?12:0;
  }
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
 });window.addEventListener('popstate',restoreNavigation);window.SBStorage.load();const params=new URLSearchParams(location.search);if(params.get('demo')==='reset')resetDemo();const requested={ru:'ru',kk:'kz',en:'en'}[params.get('lang')];if(requested)window.SBData.changeLanguage(requested);if(params.get('demo')==='reset'){params.delete('demo');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);}window.SBData.processDue();setInterval(()=>{const changed=window.SBData.processDue();if(changed&&!state.modal&&document.activeElement?.closest('form')===null)render(true);},60000);try{
  const persona=history.state?.skillbridgeRoute?history.state.skillbridgeRoute.uid:sessionStorage.getItem('sb-current-user');
  state.uid=params.get('demo')==='reset'?null:window.SBData.user(persona)?.id||null;
 }catch{}
 const route=readRoute();
 if(route.route!=='landing'||history.state?.skillbridgeRoute)restoreNavigation({state:history.state});
 else if(state.uid&&!location.hash)state.route='dashboard';
 render();if(window.SBStorage.consumeUpgrade())toast(term('Демо-данные обновлены до новой версии','Демо деректер жаңа нұсқаға жаңартылды','Demo data updated to the new version'));
 document.addEventListener('click',e=>{const act=e.target.closest('[data-action]');if(act){if(act.matches('a[href]')&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return;e.preventDefault();clicked(act);return;}if(e.target.matches('[data-modal-backdrop]'))close();});
 document.addEventListener('submit',e=>{const form=e.target.closest('form[data-form]');if(!form)return;e.preventDefault();if(form.reportValidity())submitForm(form,e.submitter);});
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
 document.addEventListener('input',e=>{
  if(e.target.matches('.assessment-form input[type="radio"]')){
   const form=e.target.form,count=form.querySelectorAll('input[type="radio"]:checked').length,total=window.SBTestBank[form.querySelector('[name="sid"]').value].length;
   $('#assessment-progress').value=count;
   $('#assessment-progress-label').textContent=count+' / '+total+' '+term('ответов','жауап','answered');
  }

  if(e.target.matches('[data-inbox-composer]')){const oid=e.target.closest('form')?.dataset.oid;if(oid)state.inbox.drafts[oid]=e.target.value;const count=$('#inbox-char-count');if(count)count.textContent=e.target.value.length+' / 1500';e.target.style.height='auto';e.target.style.height=Math.min(170,Math.max(68,e.target.scrollHeight))+'px';}
  if(e.target.matches('[data-inbox-search]')){const query=e.target.value,cursor=e.target.selectionStart;state.inbox.query=query;state.inbox.mobileChat=false;render(true);const next=$('[data-inbox-search]');if(next){next.focus({preventScroll:true});try{next.setSelectionRange(cursor,cursor);}catch(err){}}}
 });
 document.addEventListener('keydown',e=>{
  if(document.querySelector('#policy-dialog[open]'))return;
  if(e.key==='Escape'&&state.modal)close();
  if(e.key==='Tab'&&state.modal){
   const stops=[...document.querySelectorAll('.modal :is(button,a[href],input,select,textarea,summary,[tabindex])')].filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length);
   const first=stops[0],last=stops.at(-1);
   if(first&&(e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last||!document.activeElement.closest('.modal'))){
    e.preventDefault();(e.shiftKey?last:first).focus();
   }
  }
  if(e.target.matches('[data-inbox-composer]')&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(e.target.value.trim())e.target.form?.requestSubmit();}
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize);else initialize();
})();