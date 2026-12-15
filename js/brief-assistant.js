/* SkillBridge AI Brief Builder — interface.
   Describe → Clarify → Review → handoff into the existing order form (via a private draft).
   AI never sets the price, never ticks the order conditions and never publishes an order. */
(function(){
'use strict';
const E=()=>window.SBBriefEngine;
const lang=()=>window.SBStorage?.state()?.settings?.language||'ru';
const T=(ru,kz,en)=>lang()==='en'?en:lang()==='kz'?kz:ru;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico=name=>window.SBUI?.ico?window.SBUI.ico(name):'';
const money=value=>window.SBUI?.money?window.SBUI.money(value):value+' ₸';
const loc=value=>window.SBUI?.loc?window.SBUI.loc(value):value?.ru||value;
const service=sid=>window.SBData?.service(sid);
const config=()=>window.SBModel.config;
const API='api/brief';
const ANALYZE_TIMEOUT=16000,COMPOSE_TIMEOUT=18000,HEALTH_TIMEOUT=3500;

const examples=()=>[
 T('Найти 20 поставщиков упаковки в Алматы и собрать их цены, минимальную партию и доставку','Алматыдағы 20 қаптама жеткізушісін тауып, бағасын, ең аз партиясын және жеткізу шарттарын жинау','Find 20 packaging suppliers in Almaty with their prices, minimum order and delivery terms'),
 T('Сравнить цены и акции на 40 товаров у 3 конкурентов на Kaspi','Kaspi-дағы 3 бәсекелестің 40 тауар бойынша бағасы мен акцияларын салыстыру','Compare prices and promotions for 40 products at 3 competitors on Kaspi'),
 T('Сделать сводную таблицу продаж за месяц в Excel: 2 листа и 3 графика','Айлық сату бойынша Excel жиынтық кестесі: 2 парақ және 3 диаграмма','Build a monthly sales summary in Excel: 2 sheets and 3 charts'),
 T('Заполнить 25 карточек товаров для интернет-магазина на русском и казахском','Интернет-дүкенге орыс және қазақ тілдерінде 25 тауар карточкасын толтыру','Fill in 25 product cards for an online store in Russian and Kazakh')
];

/* ---------- State ---------- */
const fresh=()=>({step:'describe',text:'',hint:null,sid:null,custom:false,reason:'',status:null,outside:null,fields:{},questions:[],answers:{},extra:[],columns:'',result:null,level:null,recommended:null,criteria:[],assumptions:[],session:null,notice:null,error:null,busy:false,usedAi:false,edited:false,model:null,phase:0,fellBack:false});
let st=fresh();
let open=false,lastFocus=null,timer=null,request=null,runId=0;
/* Each analyse/compose run gets a token; Cancel, close and a new run invalidate older ones. */
const stale=run=>run!==runId;
function cancelRun(){runId++;if(request){request.cancelled=true;request.abort();}}
const health={checked:0,ai:false,reason:'unchecked',model:null};
const urlDemo=()=>/(?:^|[?&])ai=demo(?:&|$)/.test(location.search);
const forcedDemo=()=>urlDemo()||health.forceDemo===true;
const aiMode=()=>false;

/* ---------- Network ---------- */
async function call(payload,timeout){
 const controller=new AbortController();request=controller;
 const timeoutId=setTimeout(()=>controller.abort(),timeout);
 controller.cancelled=false;
 try{
  const response=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:controller.signal,credentials:'same-origin',cache:'no-store'});
  let data=null;try{data=await response.json();}catch{}
  if(!response.ok||!data?.ok)return {error:data?.error||'provider_unavailable',retryAfter:data?.retryAfter};
  return data;
 }catch(error){return {error:error?.name==='AbortError'?(controller.cancelled?'cancelled':'timeout'):'network'};}
 finally{clearTimeout(timeoutId);if(request===controller)request=null;}
}
async function checkHealth(force=false){
 if(!force&&Date.now()-health.checked<60000)return health;
 if(location.protocol==='file:'){Object.assign(health,{checked:Date.now(),ai:false,reason:'static'});return health;}
 const controller=new AbortController();const id=setTimeout(()=>controller.abort(),HEALTH_TIMEOUT);
 try{
  const response=await fetch(API,{method:'GET',signal:controller.signal,cache:'no-store'});
  const data=await response.json();
  Object.assign(health,{checked:Date.now(),ai:data?.ai==='online',reason:data?.reason||'unknown',model:data?.model||null});
 }catch{Object.assign(health,{checked:Date.now(),ai:false,reason:'unreachable'});}
 finally{clearTimeout(id);}
 return health;
}
const errorText=code=>({
 pii_detected:T('Уберите из описания персональные данные: телефоны, e-mail, ИИН, номера карт и пароли.','Сипаттамадан дербес деректерді алып тастаңыз: телефон, e-mail, ЖСН, карта нөмірі және құпиясөз.','Remove personal data from the description: phone numbers, e-mails, IINs, card numbers and passwords.'),
 rate_limited:T('Слишком много запросов. Подождите минуту или продолжите в DEMO-режиме.','Сұраныс тым көп. Бір минут күтіңіз немесе DEMO режимінде жалғастырыңыз.','Too many requests. Wait a minute or continue in DEMO mode.'),
 budget_exhausted:T('Лимит ИИ на сегодня исчерпан. Продолжаем в DEMO-режиме.','Бүгінгі ЖИ лимиті таусылды. DEMO режимінде жалғастырамыз.','Today’s AI limit is used up. Continuing in DEMO mode.'),
 session_limit:T('Сессия ИИ для этого брифа завершилась (лимит, 30 минут или смена сети). Бриф собран по шаблону — проверьте его или начните заново.','Бұл бриф үшін ЖИ сессиясы аяқталды (лимит, 30 минут немесе желі ауысты). Бриф үлгі бойынша жасалды — тексеріңіз немесе қайта бастаңыз.','The AI session for this brief has ended (limit, 30 minutes or a network change). The brief was built from a template — review it or start again.')
})[code]||T('ИИ сейчас недоступен — продолжаем в DEMO-режиме (шаблон, не ИИ).','ЖИ қазір қолжетімсіз — DEMO режимінде жалғастырамыз (үлгі, ЖИ емес).','AI is unavailable right now — continuing in DEMO mode (template, not AI).');

/* ---------- Flow ---------- */
function startPhases(){
 clearInterval(timer);st.phase=0;
 timer=setInterval(()=>{if(st.phase<3){st.phase++;renderMain();}},aiMode()?900:420);
}
function stopPhases(){clearInterval(timer);timer=null;}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function analyze(){
 const text=String(st.text||'').trim();
 st.error=null;st.notice=null;
 if(text.length<15){st.error=T('Опишите задачу хотя бы одним предложением (от 15 символов).','Тапсырманы кемінде бір сөйлеммен сипаттаңыз (15 таңбадан).','Describe the task in at least one sentence (15+ characters).');render();focusFirstError();return;}
 const pii=E().privacy(text);
 if(pii){st.error=errorText('pii_detected');render();focusFirstError();return;}
 const run=++runId;
 Object.assign(st,{step:'analyzing',busy:true,questions:[],answers:{},result:null,fields:{},extra:[],columns:'',session:null,usedAi:false,status:null,outside:null,custom:false,model:null});
 render();startPhases();
 await checkHealth();
 if(stale(run))return;
 let outcome=null;
 const started=Date.now();
 if(aiMode()){
  const data=await call({stage:'analyze',lang:lang(),text,hint:st.hint},ANALYZE_TIMEOUT);
  if(stale(run)||data.error==='cancelled')return;
  if(data.ok){
   const result=E().normalizeAnalyze(data.result);
   outcome={...result,ai:true};st.session=data.session||null;st.model=data.model||health.model;
  }else if(data.error==='pii_detected'){stopPhases();Object.assign(st,{step:'describe',busy:false,error:errorText('pii_detected')});render();focusFirstError();return;}
  else{st.notice={kind:'warn',text:errorText(data.error)};st.fellBack=true;if(data.error==='rate_limited'||data.error==='budget_exhausted')health.forceDemo=true;}
 }
 if(!outcome){
  const c=E().classify(text);
  const sid=st.hint&&E().SERVICES.includes(st.hint)&&!c.outside?st.hint:c.sid;
  outcome={status:c.outside?'out_of_scope':sid?'ok':'needs_info',sid,reason:c.outside?E().outsideReason(c.outside,lang()):'',fields:sid?E().extract(sid,text,lang()):{},questions:[],ai:false};
  const wait=1700-(Date.now()-started);if(wait>0)await sleep(wait);
  if(stale(run))return;
 }
 stopPhases();st.phase=4;st.busy=false;st.usedAi=outcome.ai;
 if(outcome.status==='out_of_scope'){Object.assign(st,{step:'outside',outside:outcome.reason||E().outsideReason('software',lang())});render();focusHeading();return;}
 st.status=outcome.status;st.reason=outcome.reason||'';st.custom=outcome.status==='custom';
 setService(outcome.sid,outcome.fields,outcome.questions);
 st.step='clarify';render();focusHeading();
}
function setService(sid,fields,aiQuestions=[]){
 st.sid=sid||null;
 if(!st.sid){st.questions=[];st.fields={};return;}
 const base={...E().extract(st.sid,st.text,lang()),...(fields||{})};
 st.fields=base;
 st.questions=E().questions(st.sid,base,lang(),aiQuestions);
 st.answers={};
}
function readAnswers(){
 const out={};
 for(const q of st.questions){const value=String(st.answers[q.id]??'').trim();if(value)out[q.id]=value;}
 return out;
}
function missingRequired(){return st.questions.filter(q=>q.required&&!String(st.answers[q.id]??'').trim());}
async function compose(){
 st.error=null;
 if(!st.sid){st.error=T('Выберите услугу, чтобы продолжить.','Жалғастыру үшін қызметті таңдаңыз.','Choose a service to continue.');render();focusFirstError();return;}
 const missing=missingRequired();
 if(missing.length){st.error=T('Ответьте на обязательные вопросы (отмечены *).','Міндетті сұрақтарға жауап беріңіз (* белгісі).','Answer the required questions (marked *).');render();focusFirstError(missing[0].id);return;}
 for(const q of st.questions){
  const value=String(st.answers[q.id]??'').trim();
  if(value&&q.kind==='number'&&!(/^\d{1,6}$/.test(value)&&Number(value)>=(q.fieldKey==='charts'?0:1))){st.error=T('Введите целое число.','Бүтін сан енгізіңіз.','Enter a whole number.');render();focusFirstError(q.id);return;}
  if(value&&E().privacy(value)){st.error=errorText('pii_detected');render();focusFirstError(q.id);return;}
 }
 const applied=E().applyAnswers(st.sid,st.fields,st.questions,readAnswers());
 st.fields=applied.fields;st.extra=applied.extra;st.columns=applied.columns;
 const run=++runId;
 st.step='composing';st.busy=true;render();startPhases();
 const started=Date.now();
 let result=null;
 if(aiMode()&&st.usedAi&&st.session){
  const answers=st.questions.map(q=>({question:q.text,answer:String(st.answers[q.id]??'').trim()||'—'}));
  const data=await call({stage:'compose',lang:lang(),text:st.text,session:st.session,sid:st.sid,custom:st.custom,fields:st.fields,answers},COMPOSE_TIMEOUT);
  if(stale(run)||data.error==='cancelled')return;
  if(data.ok){const normalized=E().normalizeCompose(data.result,st.sid);if(E().isUsableCompose(normalized)){result=normalized;st.model=data.model||st.model;}else st.notice={kind:'warn',text:errorText('invalid_output')};}
  else{st.notice={kind:'warn',text:errorText(data.error)};st.fellBack=true;if(data.error==='rate_limited'||data.error==='budget_exhausted')health.forceDemo=true;st.usedAi=false;}
 }
 if(!result){
  result=E().composeDemo({sid:st.sid,text:st.text,fields:st.fields,extra:st.extra,columns:st.columns,lang:lang()});
  st.usedAi=false;
  const wait=1500-(Date.now()-started);if(wait>0)await sleep(wait);
  if(stale(run))return;
 }else{
  /* The client's explicit answers always win over the model's values. */
  result.fields={...result.fields,...E().applyAnswers(st.sid,{},st.questions,readAnswers()).fields};
  for(const [key,value] of Object.entries(st.fields))if(!result.fields[key])result.fields[key]=value;
 }
 stopPhases();st.busy=false;
 st.result=result;
 st.criteria=result.criteria.map(text=>({text,source:st.usedAi?'ai':'demo',edited:false}));
 st.assumptions=[...result.assumptions];
 const fit=E().levelFor(st.sid,result.fields);
 st.recommended=fit.level||null;
 st.level=fit.level||'M';
 if(fit.exceeds)st.custom=true;
 st.edited=false;st.step='review';render();focusHeading();
 announce(T('Бриф готов. Проверьте и при необходимости отредактируйте.','Бриф дайын. Тексеріп, қажет болса өзгертіңіз.','Brief ready. Review and edit if needed.'));
}
function scopeCheck(){
 if(!st.result||!st.sid)return {ok:false};
 const check=E().validateFor(st.sid,st.level,st.custom,st.result.fields);
 if(check.brief)return {ok:true};
 if(check.error==='structuredBriefRequired')return {ok:false,required:true};
 return {ok:false,exceeds:check.exceeds,recommendation:check.recommendation};
}
function handoff(){
 const uid=window.SBApp.uid();
 const r=st.result;
 st.error=null;
 if(!r)return;
 const title=String(r.title||'').trim(),body=String(r.brief||'').trim();
 if(title.length<5||title.length>130){st.error=T('Название: от 5 до 130 символов.','Атауы: 5–130 таңба.','Title: 5–130 characters.');render();focusFirstError('bb-title-input');return;}
 if(body.length<25){st.error=T('Описание задачи: минимум 25 символов.','Тапсырма сипаттамасы: кемінде 25 таңба.','Task description: at least 25 characters.');render();focusFirstError('bb-brief-input');return;}
 const scope=scopeCheck();
 if(!scope.ok){st.error=scope.required?T('Заполните обязательные параметры результата.','Нәтиженің міндетті параметрлерін толтырыңыз.','Fill in the required deliverable details.'):T('Объём не помещается в выбранный размер. Выберите рекомендованный размер или уменьшите объём.','Көлем таңдалған өлшемге сыймайды. Ұсынылған өлшемді таңдаңыз немесе көлемді азайтыңыз.','The scope does not fit the selected size. Choose the recommended size or reduce the scope.');render();focusFirstError();return;}
 const piiField=[title,body,...Object.values(r.fields||{}),...st.criteria.map(c=>c.text),...st.assumptions].find(value=>E().privacy(value));
 if(piiField){st.error=errorText('pii_detected');render();focusFirstError();return;}
 const values=E().draftValues({sid:st.sid,level:st.level,custom:st.custom,result:r,criteria:st.criteria.filter(c=>String(c.text).trim()),assumptions:st.assumptions.filter(a=>String(a).trim()),lang:lang()});
 const assist={mode:st.usedAi?'ai':'demo',model:st.usedAi?String(st.model||'').slice(0,60):'',version:1,at:new Date().toISOString(),edited:st.edited,criteria:st.criteria.filter(c=>String(c.text).trim()).length};
 try{
  const draft=window.SBData.saveDraft(uid,null,st.sid,values,st.custom===true,undefined,assist);
  const target={sid:st.sid,draftId:draft.id,custom:st.custom===true,level:st.custom?undefined:st.level,assisted:true};
  close(true,'modal');
  window.SBApp.open('order',target);
  st=fresh();
 }catch(error){st.error=String(error?.message||error);render();}
}
function manual(){
 const uid=window.SBApp.uid();
 const sid=st.sid||st.hint||'information';
 const values={};
 if(String(st.text||'').trim().length)values.brief=String(st.text).trim().slice(0,3500);
 try{
  const draft=Object.keys(values).length?window.SBData.saveDraft(uid,null,sid,values,false):null;
  close(true,'modal');
  window.SBApp.open('order',draft?{sid,draftId:draft.id,custom:false,level:'M'}:{sid,level:'M'});
  st=fresh();
 }catch(error){st.error=String(error?.message||error);render();}
}

/* ---------- Rendering ---------- */
let rootEl=null;
function ensureRoot(){
 if(rootEl&&document.body.contains(rootEl))return rootEl;
 rootEl=document.createElement('div');rootEl.id='bb-root';document.body.append(rootEl);
 const live=document.createElement('div');live.id='bb-live';live.className='sr-only';live.setAttribute('aria-live','polite');document.body.append(live);
 return rootEl;
}
function announce(text){const live=document.getElementById('bb-live');if(live){live.textContent='';setTimeout(()=>{live.textContent=text;},40);}}
const stepIndex=()=>({describe:0,analyzing:0,outside:0,clarify:1,composing:1,review:2})[st.step]??0;
function modeBadge(){
 if(st.fellBack)return `<span class="bb-mode is-demo"><i></i>${esc(T('Режим шаблонов','Үлгі режимі','Template mode'))}</span>`;
 if(aiMode()&&health.model==='fake-local')return `<span class="bb-mode is-ai"><i></i>${esc(T('ИИ · локальный тест','ЖИ · жергілікті тест','AI · local test'))}</span>`;
 if(aiMode())return `<span class="bb-mode is-ai" title="${esc(health.model||'')}"><i></i>${esc(T('ИИ · Claude','ЖИ · Claude','AI · Claude'))}</span>`;
 return `<span class="bb-mode is-demo"><i></i>${esc(T('Режим шаблонов','Үлгі режимі','Template mode'))}</span>`;
}
function stepper(){
 const labels=[T('Задача','Тапсырма','Task'),T('Уточнения','Нақтылау','Clarify'),T('Бриф','Бриф','Brief'),T('Заказ','Тапсырыс','Order')];
 const current=stepIndex();
 return `<ol class="bb-steps" aria-label="${esc(T('Шаги','Қадамдар','Steps'))}">${labels.map((label,index)=>`<li class="${index<current?'is-done':index===current?'is-current':''}" ${index===current?'aria-current="step"':''}><span>${index<current?ico('check'):index+1}</span>${esc(label)}</li>`).join('')}</ol>`;
}
function notice(){
 const parts=[];
 if(st.notice)parts.push(`<div class="bb-notice ${st.notice.kind==='warn'?'is-warn':''}" role="status">${ico(st.notice.kind==='warn'?'alert':'info')}<span>${esc(st.notice.text)}</span></div>`);
 if(st.error)parts.push(`<div class="bb-notice is-error" role="alert" id="bb-error">${ico('alert')}<span>${esc(st.error)}</span></div>`);
 return parts.join('');
}
function viewDescribe(){
 const count=String(st.text||'').length;
 return `<h3 class="bb-h" tabindex="-1">${esc(T('Опишите задачу своими словами','Тапсырманы өз сөзіңізбен сипаттаңыз','Describe your task in your own words'))}</h3>
 <p class="bb-lead">${esc(T('Помощник подберёт услугу из каталога, задаст до четырёх уточняющих вопросов и предложит измеримые критерии приёмки. Цену предлагает исполнитель внутри диапазона размера.','Көмекші каталогтан қызметті таңдап, төрт нақтылаушы сұраққа дейін қояды және өлшенетін қабылдау өлшемдерін ұсынады. Бағаны орындаушы өлшем диапазоны ішінде ұсынады.','The assistant matches a catalog service, asks up to four short questions and proposes measurable acceptance criteria. The performer offers the price within the size range.'))}</p>
 ${notice()}
 <div class="bb-prompt ${st.error?'has-error':''}">
  <label class="sr-only" for="bb-text">${esc(T('Описание задачи','Тапсырма сипаттамасы','Task description'))}</label>
  <textarea id="bb-text" data-bb-field="text" rows="5" maxlength="${E().LIMITS.text}" ${st.error?'aria-invalid="true" aria-describedby="bb-error"':''} placeholder="${esc(T('Например: найти 20 поставщиков упаковки в Алматы и собрать их цены и условия доставки','Мысалы: Алматыдағы 20 қаптама жеткізушісін тауып, бағасы мен жеткізу шарттарын жинау','For example: find 20 packaging suppliers in Almaty and collect their prices and delivery terms'))}">${esc(st.text)}</textarea>
  <div class="bb-prompt-bar"><span class="bb-privacy">${ico('lock')}${esc(T('Без персональных данных, паролей и контактов','Дербес деректерсіз, құпиясөзсіз және байланыссыз','No personal data, passwords or contacts'))}</span><span class="bb-count" id="bb-count">${count} / ${E().LIMITS.text}</span></div>
 </div>
 <div class="bb-chips" role="group" aria-label="${esc(T('Примеры','Мысалдар','Examples'))}"><span>${esc(T('Попробуйте:','Байқап көріңіз:','Try:'))}</span>${examples().map((text,index)=>`<button type="button" class="bb-chip" data-bb-example="${index}">${esc(text)}</button>`).join('')}</div>
 <ul class="bb-promise">
  <li>${ico('search')}<div><strong>${esc(T('Подбор услуги','Қызметті таңдау','Service match'))}</strong><span>${esc(T('Из каталога SkillBridge','SkillBridge каталогынан','From the SkillBridge catalog'))}</span></div></li>
  <li>${ico('message')}<div><strong>${esc(T('До 4 вопросов','4 сұраққа дейін','Up to 4 questions'))}</strong><span>${esc(T('Только то, что важно для результата','Тек нәтижеге маңыздысы','Only what matters for the result'))}</span></div></li>
  <li>${ico('check')}<div><strong>${esc(T('Критерии приёмки','Қабылдау өлшемдері','Acceptance criteria'))}</strong><span>${esc(T('Измеримые и редактируемые','Өлшенетін және өзгертуге болады','Measurable and editable'))}</span></div></li>
 </ul>`;
}
function viewThinking(){
 const composing=st.step==='composing';
 const steps=composing
  ?[T('Собираю ответы','Жауаптарды жинау','Collecting your answers'),T('Пишу описание задачи','Тапсырма сипаттамасын жазу','Writing the task description'),T('Формулирую критерии приёмки','Қабылдау өлшемдерін тұжырымдау','Drafting acceptance criteria'),T('Проверяю объём и размер','Көлем мен өлшемді тексеру','Checking scope and size')]
  :aiMode()?[T('Читаю описание','Сипаттаманы оқу','Reading the description'),T('Подбираю услугу из каталога','Каталогтан қызмет таңдау','Matching a catalog service'),T('Извлекаю параметры','Параметрлерді анықтау','Extracting parameters'),T('Готовлю уточняющие вопросы','Нақтылау сұрақтарын дайындау','Preparing questions')]:[T('Подбираю шаблон категории по словам описания','Сипаттама сөздері бойынша санат үлгісін таңдау','Picking the category template from the words of the description'),T('Готовлю вопросы шаблона','Үлгі сұрақтарын дайындау','Preparing the template questions')];
 return `<div class="bb-thinking" aria-busy="true"><div class="bb-orb-wrap"><span class="bb-orb is-pulse">${ico('spark')}</span></div>
 <h3 class="bb-h" tabindex="-1">${esc(composing?T('Составляем бриф…','Бриф құрастырылуда…','Drafting your brief…'):aiMode()?T('Анализируем задачу…','Тапсырма талданып жатыр…','Analysing your task…'):T('Подбираем шаблон…','Үлгі таңдалып жатыр…','Picking a template…'))}</h3>
 <ol class="bb-pipeline">${steps.map((label,index)=>`<li class="${index<st.phase?'is-done':index===st.phase?'is-active':''}"><span>${index<st.phase?ico('check'):''}</span>${esc(label)}</li>`).join('')}</ol>
 <p class="bb-muted">${esc(aiMode()?T('Обычно 3–8 секунд','Әдетте 3–8 секунд','Usually 3–8 seconds'):T('Режим шаблонов: бриф собирается по шаблону категории','Үлгі режимі: бриф санат үлгісі бойынша құрастырылады','Template mode: the brief is built from the category template'))}</p></div>`;
}
function fieldLabel(sid,key){const def=window.SBBrief.fields[sid]?.find(([name])=>name===key);return def?T(def[1],def[2],def[3]):key;}
function serviceCard(sid){
 const srv=service(sid);
 return `<span class="bb-service-icon">${ico(srv?.icon||'package')}</span><div><span class="bb-eyebrow">${esc(st.usedAi?T('ИИ подобрал услугу','ЖИ қызметті таңдады','AI matched a service'):T('Подходящая услуга','Сәйкес қызмет','Suggested service'))}</span><strong>${esc(loc(srv?.title))}</strong>${st.reason?`<p>${esc(st.reason)}</p>`:''}</div>`;
}
function viewClarify(){
 const services=E().serviceSummary(lang());
 const pickList=`<div class="bb-service-grid" role="radiogroup" aria-label="${esc(T('Выберите услугу','Қызметті таңдаңыз','Choose a service'))}">${services.map(item=>`<button type="button" role="radio" aria-checked="${item.id===st.sid}" class="bb-service-option ${item.id===st.sid?'is-selected':''}" data-bb-service="${item.id}">${ico(item.icon)}<span>${esc(item.title)}</span></button>`).join('')}</div>`;
 const facts=Object.entries(st.fields||{}).filter(([key,value])=>value&&key!=='topics');
 const qs=st.questions.map(q=>questionField(q)).join('');
 return `<h3 class="bb-h" tabindex="-1">${esc(st.sid?T('Пара уточнений — и бриф готов','Бірнеше нақтылау — бриф дайын','A few details and your brief is ready'):T('Какая услуга подходит?','Қай қызмет сәйкес келеді?','Which service fits?'))}</h3>
 ${notice()}
 ${st.sid?`<div class="bb-match">${serviceCard(st.sid)}<details class="bb-change"><summary>${esc(T('Другая услуга','Басқа қызмет','Different service'))}</summary>${pickList}</details></div>`:`<p class="bb-lead">${esc(T('Не удалось уверенно определить услугу. Выберите подходящую — вопросы подстроятся.','Қызметті нақты анықтау мүмкін болмады. Сәйкесін таңдаңыз — сұрақтар соған бейімделеді.','We could not match a service with confidence. Pick one and the questions will adapt.'))}</p>${pickList}`}
 ${st.custom?`<div class="bb-notice">${ico('info')}<span>${esc(T('Задача нестандартная: размер S, M или L предложит администратор. Бриф всё равно составим.','Тапсырма стандартты емес: S, M немесе L өлшемін әкімші ұсынады. Брифті бәрібір құрастырамыз.','This task is non-standard: an admin will propose the size S, M or L. We will still draft the brief.'))}</span></div>`:''}
 ${facts.length?`<div class="bb-facts"><span>${esc(T('Уже понятно из описания:','Сипаттамадан белгілі:','Already clear from your description:'))}</span>${facts.map(([key,value])=>`<span class="bb-fact"><b>${esc(fieldLabel(st.sid,key))}</b> ${esc(value)}</span>`).join('')}</div>`:''}
 ${st.sid&&qs?`<div class="bb-questions">${qs}</div>`:st.sid?`<p class="bb-muted">${esc(T('Всё необходимое уже есть в описании.','Қажеттінің бәрі сипаттамада бар.','Everything needed is already in your description.'))}</p>`:''}`;
}
function questionField(q){
 const id='bb-q-'+q.id,value=st.answers[q.id]??'';
 const label=`<label class="bb-q-label" for="${id}">${esc(q.text)}${q.required?' <span class="bb-req" aria-hidden="true">*</span>':''}${q.source==='ai'?` <span class="bb-tag is-ai">${esc(T('вопрос ИИ','ЖИ сұрағы','AI question'))}</span>`:''}</label>`;
 const hint=q.hint?`<small class="bb-hint">${esc(T('Размеры каталога: ','Каталог өлшемдері: ','Catalog sizes: ')+q.hint)}</small>`:'';
 let input='';
 if(q.kind==='choice'&&q.options?.length){
  input=`<div class="bb-options" role="radiogroup" aria-labelledby="${id}-legend">${q.options.map((option,index)=>`<label class="bb-option"><input type="radio" name="${id}" value="${esc(option)}" data-bb-answer="${esc(q.id)}" ${value===option?'checked':''} ${index===0?`id="${id}"`:''}><span>${esc(option)}</span></label>`).join('')}</div>`;
  return `<fieldset class="bb-q"><legend id="${id}-legend" class="bb-q-label">${esc(q.text)}${q.source==='ai'?` <span class="bb-tag is-ai">${esc(T('вопрос ИИ','ЖИ сұрағы','AI question'))}</span>`:''}</legend>${input}<small class="bb-hint">${esc(T('Можно пропустить','Өткізіп жіберуге болады','Optional'))}</small></fieldset>`;
 }
 if(q.kind==='number')input=`<input id="${id}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-bb-answer="${esc(q.id)}" value="${esc(value)}" ${q.required?'required aria-required="true"':''} placeholder="${esc(T('Число','Сан','Number'))}">`;
 else if(q.kind==='list')input=`<textarea id="${id}" rows="2" maxlength="${E().LIMITS.answer}" data-bb-answer="${esc(q.id)}" ${q.required?'required aria-required="true"':''} placeholder="${esc(T('Например: название, цена, минимальная партия, доставка, сайт','Мысалы: атауы, бағасы, ең аз партия, жеткізу, сайт','For example: name, price, minimum order, delivery, website'))}">${esc(value)}</textarea>`;
 else input=`<input id="${id}" type="text" maxlength="${E().LIMITS.answer}" data-bb-answer="${esc(q.id)}" value="${esc(value)}" ${q.required?'required aria-required="true"':''} placeholder="${esc(q.required?'':T('Можно пропустить','Өткізіп жіберуге болады','Optional'))}">`;
 return `<div class="bb-q">${label}${input}${hint}</div>`;
}
function viewOutside(){
 return `<div class="bb-outside"><span class="bb-outside-icon">${ico('alert')}</span>
 <h3 class="bb-h" tabindex="-1">${esc(T('Это вне каталога SkillBridge','Бұл SkillBridge каталогынан тыс','This is outside the SkillBridge catalog'))}</h3>
 <p class="bb-lead">${esc(st.outside||'')}</p>
 <p class="bb-muted">${esc(T('Такую задачу мы не берём: честно выполнить её на платформе не получится. Измените описание или загляните в каталог.','Платформа адал орындай алмайтын тапсырысты жасамаймыз. Сипаттаманы өзгертіңіз немесе каталогты қараңыз.','We do not take this task: the platform cannot deliver it honestly. Change the description or browse the catalog.'))}</p>
 ${window.SBUI?.exclusions?window.SBUI.exclusions():''}</div>`;
}
function criteriaPlatform(){
 if(st.custom)return `<p class="bb-muted">${esc(T('Для нестандартной задачи администратор утвердит критерии вместе с размером.','Стандартты емес тапсырма үшін әкімші критерийлерді өлшеммен бірге бекітеді.','For a non-standard task the admin confirms the criteria together with the size.'))}</p>`;
 const list=loc(service(st.sid)?.levels?.[st.level]?.criteria)||[];
 return `<ul class="bb-criteria is-locked">${list.map(item=>`<li>${ico('lock')}<span>${esc(item)}</span><span class="sr-only">${esc(T('нельзя изменить','өзгертуге болмайды','cannot be changed'))}</span></li>`).join('')}</ul>`;
}
function sourceTag(c){
 if(c.edited||c.source==='user')return `<span class="bb-tag is-user">${esc(T('ваш','сіздікі','yours'))}</span>`;
 return c.source==='ai'?`<span class="bb-tag is-ai">${esc(T('предложено ИИ','ЖИ ұсынды','AI-suggested'))}</span>`:`<span class="bb-tag is-demo">${esc(T('шаблон','үлгі','template'))}</span>`;
}
/* Flags only subjective wording: everything else is a countable or yes/no check. */
function measurable(text){return !/(качествен|красив|хорош|удобн|привлекат|стильн|профессионально|сапалы|әдемі|жақсы|ыңғайлы|high[- ]quality|beautiful|nice|good-looking|attractive|stylish|appealing)/i.test(text);}
function viewReview(){
 const r=st.result,sid=st.sid,srv=service(sid);
 const defs=window.SBBrief.fields[sid];
 const scope=scopeCheck();
 const fields=defs.map(([key,ru,kz,en,type])=>{
  const hidden=!st.custom&&window.SBBrief.limits[sid]?.[st.level]?.[key]===0;
  if(hidden)return '';
  const required=window.SBBrief.required(sid,key);
  const max=!st.custom?window.SBBrief.limits[sid]?.[st.level]?.[key]:undefined;
  const bad=scope.exceeds?.find(([name])=>name===key);
  return `<div class="bb-field ${bad?'has-error':''}"><label for="bb-f-${key}">${esc(T(ru,kz,en))}${required?' <span class="bb-req" aria-hidden="true">*</span>':''}</label><input id="bb-f-${key}" data-bb-scope="${key}" ${type==='number'?'type="text" inputmode="numeric" pattern="[0-9]*"':'type="text" maxlength="300"'} value="${esc(r.fields?.[key]??'')}" ${required?'aria-required="true"':''} ${bad?`aria-invalid="true" aria-describedby="bb-f-${key}-err"`:''}>${bad?`<small class="bb-field-error" id="bb-f-${key}-err">${esc(T(`${st.level}: максимум ${max}`,`${st.level}: ең көбі ${max}`,`${st.level}: up to ${max}`))}</small>`:max!==undefined&&type==='number'?`<small class="bb-hint">${esc(st.level+' ≤ '+max)}</small>`:''}</div>`;
 }).join('');
 const sizes=st.custom?`<div class="bb-size is-custom">${ico('message')}<div><strong>${esc(T('Размер определит администратор','Өлшемді әкімші анықтайды','Size set by the admin'))}</strong><span>${esc(T('Администратор предложит размер, вы его подтвердите. Цену и срок предложат исполнители; оплата — после вашего выбора.','Әкімші өлшемді ұсынады, сіз оны растайсыз. Баға мен мерзімді орындаушылар ұсынады; төлем — сіз таңдағаннан кейін.','An admin proposes the size and you confirm it. Performers offer the price and the deadline; payment follows your choice.'))}</span></div>${st.recommended?`<button type="button" class="btn btn-line btn-sm" data-bb-uncustom>${esc(T('Вернуться к каталогу','Каталогқа оралу','Back to catalog sizes'))}</button>`:''}</div>`
  :`<div class="bb-sizes" role="radiogroup" aria-label="${esc(T('Размер задачи','Тапсырма өлшемі','Task size'))}">${config().levels.map(level=>{const tier=srv.levels[level];return `<label class="bb-size ${level===st.level?'is-selected':''}"><input type="radio" name="bb-level" value="${level}" data-bb-level ${level===st.level?'checked':''}><span class="bb-size-top"><strong>${level}</strong>${level===st.recommended?`<span class="bb-tag is-rec">${esc(T('рекомендуем','ұсынамыз','recommended'))}</span>`:''}</span><span class="bb-size-price">${esc(window.SBUI.rangeLabel(level))}</span><small>${esc(loc(tier.deliverable))}</small></label>`;}).join('')}</div>
   ${scope.exceeds?`<div class="bb-notice is-warn" role="alert">${ico('alert')}<span>${esc(scope.recommendation?T(`Объём не помещается в ${st.level}. Подходит размер ${scope.recommendation}.`,`Көлем ${st.level} өлшеміне сыймайды. ${scope.recommendation} өлшемі сәйкес.`,`The scope does not fit ${st.level}. Size ${scope.recommendation} fits.`):T('Объём больше любого размера каталога — нужен индивидуальный заказ.','Көлем каталогтың кез келген өлшемінен үлкен — жеке тапсырыс қажет.','The scope exceeds every catalog size — a custom order is needed.'))}</span>${scope.recommendation?`<button type="button" class="btn btn-soft btn-sm" data-bb-pick-level="${scope.recommendation}">${esc(T('Выбрать ','Таңдау: ','Choose ')+scope.recommendation)}</button>`:`<button type="button" class="btn btn-soft btn-sm" data-bb-make-custom>${esc(T('Сделать индивидуальным','Жеке тапсырыс ету','Make it custom'))}</button>`}</div>`:''}
   <p class="bb-muted bb-price-note">${ico('shield')}${esc(T('Помощник предлагает размер и не назначает цену: цену внутри диапазона предложит исполнитель.','Көмекші өлшемді ұсынады және бағаны тағайындамайды: диапазон ішіндегі бағаны орындаушы ұсынады.','The assistant suggests the size and never sets the price: the performer offers a price inside the range.'))}</p>`;
 const crit=st.criteria.map((c,index)=>`<li class="${c.edited?'is-edited':''}">${sourceTag(c)}<textarea rows="2" aria-label="${esc(T('Критерий','Өлшем','Criterion')+' '+(index+1))}" data-bb-criterion="${index}" maxlength="${E().LIMITS.criterion}">${esc(c.text)}</textarea><button type="button" class="bb-icon-btn" data-bb-remove-criterion="${index}" aria-label="${esc(T('Удалить критерий','Өлшемді жою','Remove criterion')+' '+(index+1))}">${ico('x')}</button>${c.text&&!measurable(c.text)?`<small class="bb-hint">${esc(T('Субъективный критерий: замените числом или проверкой «да/нет»','Субъективті өлшем: санмен немесе «иә/жоқ» тексерісімен ауыстырыңыз','Subjective criterion: replace it with a number or a yes/no check'))}</small>`:''}</li>`).join('');
 const assumptions=st.assumptions.map((a,index)=>`<li><input aria-label="${esc(T('Допущение','Болжам','Assumption')+' '+(index+1))}" data-bb-assumption="${index}" maxlength="${E().LIMITS.line}" value="${esc(a)}"><button type="button" class="bb-icon-btn" data-bb-remove-assumption="${index}" aria-label="${esc(T('Удалить допущение','Болжамды жою','Remove assumption')+' '+(index+1))}">${ico('x')}</button></li>`).join('');
 return `<div class="bb-review-head"><div><span class="bb-eyebrow">${esc(loc(srv?.title))}</span><h3 class="bb-h" tabindex="-1">${esc(T('Проверьте бриф','Брифті тексеріңіз','Review your brief'))}</h3><p class="bb-muted">${esc(st.usedAi?T('Составлено ИИ. Всё можно изменить — заказ не публикуется автоматически.','ЖИ құрастырды. Барлығын өзгертуге болады — тапсырыс автоматты түрде жарияланбайды.','Drafted by AI. Everything is editable — nothing is published automatically.'):T('Составлено по шаблону. Всё можно изменить; бриф подтверждаете вы.','Үлгі бойынша құрастырылды. Барлығын өзгертуге болады; брифті өзіңіз растайсыз.','Drafted from a template. Everything is editable; you confirm the brief.'))}</p></div></div>
 ${notice()}
 <section class="bb-section"><h4>${esc(T('Суть задачи','Тапсырманың мәні','The task'))}</h4>
  <div class="bb-field"><label for="bb-title-input">${esc(T('Название','Атауы','Title'))}</label><input id="bb-title-input" data-bb-result="title" maxlength="130" value="${esc(r.title)}"></div>
  <div class="bb-field"><label for="bb-brief-input">${esc(T('Описание для исполнителя','Орындаушыға сипаттама','Description for the performer'))}</label><textarea id="bb-brief-input" data-bb-result="brief" rows="5" maxlength="3500">${esc(r.brief)}</textarea></div>
 </section>
 <section class="bb-section"><h4>${esc(T('Параметры результата','Нәтиже параметрлері','Deliverable details'))}</h4><div class="bb-field-grid">${fields}</div></section>
 <section class="bb-section"><h4>${esc(T('Размер и цена','Өлшемі мен бағасы','Size and price'))}</h4>${sizes}</section>
 <section class="bb-section"><h4>${esc(T('Критерии приёмки','Қабылдау өлшемдері','Acceptance criteria'))}</h4>
  <p class="bb-sub-h">${ico('lock')}${esc(T('Правила платформы — проверяются всегда','Платформа ережелері — әрқашан тексеріледі','Platform rules — always checked'))}</p>${criteriaPlatform()}
  <p class="bb-sub-h">${ico('edit')}${esc(T('Ваши критерии — по ним вы принимаете результат','Сіздің өлшемдеріңіз — нәтижені солар бойынша қабылдайсыз','Your criteria — you accept the result against them'))}</p>
  <ul class="bb-criteria is-editable">${crit}</ul>
  ${st.criteria.length<6?`<button type="button" class="btn btn-line btn-sm" data-bb-add-criterion>${ico('plus')}${esc(T('Добавить критерий','Өлшем қосу','Add criterion'))}</button>`:''}
 </section>
 ${st.assumptions.length?`<section class="bb-section"><h4>${esc(T('Допущения','Болжамдар','Assumptions'))}</h4><ul class="bb-assumptions">${assumptions}</ul></section>`:''}
 <details class="bb-section bb-context"><summary>${esc(T('Контекст для исполнителя (необязательно)','Орындаушыға контекст (міндетті емес)','Context for the performer (optional)'))}</summary>
  <div class="bb-field"><label for="bb-goal">${esc(T('Цель и контекст','Мақсат пен контекст','Goal and context'))}</label><input id="bb-goal" data-bb-result="goal" maxlength="200" value="${esc(r.goal)}"></div>
  <div class="bb-field"><label for="bb-audience">${esc(T('Для кого делаем','Кімге арналған','Who is this for?'))}</label><input id="bb-audience" data-bb-result="audience" maxlength="200" value="${esc(r.audience)}"></div>
  <div class="bb-field"><label for="bb-deliverable">${esc(T('Формат и объём результата','Нәтиженің форматы мен көлемі','Output format and scope'))}</label><input id="bb-deliverable" data-bb-result="deliverable" maxlength="200" value="${esc(r.deliverable)}"></div>
 </details>`;
}
function readiness(){
 if(!st.sid)return st.step==='describe'?Math.min(30,Math.round(String(st.text).trim().length/4)):10;
 if(st.step==='clarify'){
  const required=st.questions.filter(q=>q.required);
  const done=required.filter(q=>String(st.answers[q.id]??'').trim()).length;
  return 40+Math.round(30*(required.length?done/required.length:1));
 }
 if(st.step==='review'){const scope=scopeCheck();return scope.ok&&st.criteria.some(c=>String(c.text).trim())?100:85;}
 return 40;
}
function aside(){
 const sid=st.sid,srv=sid&&service(sid);
 const r=st.result;
 const fields=r?r.fields:st.fields;
 const shown=sid?Object.entries(fields||{}).filter(([key,value])=>value&&key!=='topics'&&window.SBBrief.fields[sid].some(([name])=>name===key)).slice(0,6):[];
 const tier=sid&&!st.custom&&st.level&&srv?.levels?.[st.level];
 const pct=readiness();
 return `<div class="bb-card" aria-label="${esc(T('Предпросмотр брифа','Бриф алдын ала қарау','Brief preview'))}">
 <div class="bb-card-head"><span class="bb-eyebrow">${esc(T('Живой бриф','Тірі бриф','Live brief'))}</span><span class="bb-ready" style="--p:${pct}">${pct}%</span></div>
 <h4>${esc(r?.title||(st.text?E().topicOf(st.text):T('Бриф появится здесь','Бриф осында пайда болады','Your brief will appear here')))}</h4>
 <dl class="bb-dl">
  <div><dt>${esc(T('Услуга','Қызмет','Service'))}</dt><dd>${esc(srv?loc(srv.title):'—')}</dd></div>
  <div><dt>${esc(T('Размер','Өлшем','Size'))}</dt><dd>${st.custom?esc(T('Размер определит администратор','Өлшемді әкімші анықтайды','Size set by the admin')):tier?`${esc(st.level)} · <b>${esc(window.SBUI.rangeLabel(st.level))}</b>`:esc(T('после уточнений','нақтылаудан кейін','after clarifying'))}</dd></div>
  <div><dt>${esc(T('Срок','Мерзім','Timing'))}</dt><dd>${esc(st.custom?T('по оценке','баға бойынша','per quote'):T('предложит исполнитель в отклике','орындаушы өтінімде ұсынады','proposed by the performer in the offer'))}</dd></div>
 </dl>
 ${shown.length?`<ul class="bb-card-fields">${shown.map(([key,value])=>`<li>${ico('check')}<span><b>${esc(fieldLabel(sid,key))}:</b> ${esc(value)}</span></li>`).join('')}</ul>`:''}
 ${st.step==='review'?`<p class="bb-card-meta">${ico('shield')}${esc(T(`Критериев приёмки: ${st.criteria.filter(c=>String(c.text).trim()).length} ваших + правила платформы`,`Қабылдау өлшемдері: сіздің ${st.criteria.filter(c=>String(c.text).trim()).length} + платформа ережелері`,`Acceptance: ${st.criteria.filter(c=>String(c.text).trim()).length} of yours + platform rules`))}</p>`:''}
 <p class="bb-card-note">${esc(T('Оплата — после выбора исполнителя · DEMO','Төлем — орындаушы таңдалғаннан кейін · DEMO','Payment after you choose a performer · DEMO'))}</p></div>`;
}
function footer(){
 const back=['clarify','review','outside'].includes(st.step)?`<button type="button" class="btn btn-line" data-bb-back>${esc(T('Назад','Артқа','Back'))}</button>`:'';
 let primary='';
 if(st.step==='describe')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-next ${String(st.text).trim().length<15?'aria-disabled="true"':''}>${ico('spark')}${esc(T('Проанализировать','Талдау','Analyse'))}</button>`;
 else if(st.step==='clarify')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-next>${ico('spark')}${esc(T('Составить бриф','Бриф құрастыру','Draft the brief'))}</button>`;
 else if(st.step==='review')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-next>${esc(T('Перенести в заказ','Тапсырысқа көшіру','Move to order form'))}${ico('arrow')}</button>`;
 else if(st.step==='outside')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-catalog>${ico('package')}${esc(T('Открыть каталог','Каталогты ашу','Open catalog'))}</button>`;
 else primary=`<button type="button" class="btn btn-line" data-bb-cancel>${esc(T('Отменить','Болдырмау','Cancel'))}</button>`;
 const manualLink=st.step==='outside'?'':`<button type="button" class="bb-link" data-bb-manual>${ico('edit')}${esc(T('Заполнить вручную','Қолмен толтыру','Fill in manually'))}</button>`;
 const note=st.step==='review'?`<span class="bb-foot-note">${esc(T('Заказ не публикуется автоматически','Тапсырыс автоматты түрде жарияланбайды','Nothing is published automatically'))}</span>`:'';
 return `<div class="bb-foot-left">${manualLink}${note}</div><div class="bb-foot-right">${back}${primary}</div>`;
}
function mainView(){
 switch(st.step){
  case 'analyzing':case 'composing':return viewThinking();
  case 'clarify':return viewClarify();
  case 'review':return viewReview();
  case 'outside':return viewOutside();
  default:return viewDescribe();
 }
}
function render(){
 if(!open)return;
 const root=ensureRoot();
 const toggle=false?`<button type="button" class="bb-mode-switch" data-bb-toggle-mode>${esc(forcedDemo()?T('Включить ИИ','ЖИ қосу','Use AI'):T('Режим DEMO','DEMO режимі','Use DEMO'))}</button>`:'';
 root.innerHTML=`<div class="bb-overlay" data-bb-backdrop><section class="bb-shell is-${st.step}" role="dialog" aria-modal="true" aria-labelledby="bb-title">
 <header class="bb-top"><div class="bb-brand"><span class="bb-orb">${ico('spark')}</span><div><span class="bb-eyebrow">SkillBridge</span><h2 id="bb-title">${esc(T('Помощник по брифу','Бриф көмекшісі','Brief assistant'))}</h2></div></div><div class="bb-top-right">${modeBadge()}${toggle}<button type="button" class="bb-icon-btn bb-close" data-bb-close aria-label="${esc(T('Закрыть','Жабу','Close'))}">${ico('x')}</button></div></header>
 ${stepper()}
 <div class="bb-body"><main class="bb-main" id="bb-main">${mainView()}</main><aside class="bb-aside" id="bb-aside">${aside()}</aside></div>
 <footer class="bb-foot" id="bb-foot">${footer()}</footer></section></div>`;
}
function renderMain(){const main=document.getElementById('bb-main');if(main&&(st.step==='analyzing'||st.step==='composing'))main.innerHTML=viewThinking();}
function renderLive(){
 const asideEl=document.getElementById('bb-aside');if(asideEl)asideEl.innerHTML=aside();
 const foot=document.getElementById('bb-foot');if(foot&&st.step==='describe'){const next=foot.querySelector('[data-bb-next]');if(next)next.toggleAttribute('aria-disabled',String(st.text).trim().length<15);}
 const count=document.getElementById('bb-count');if(count)count.textContent=String(st.text).length+' / '+E().LIMITS.text;
}
function rerenderKeepFocus(){
 const active=document.activeElement;
 const key=active&&(active.id||null);
 const pos=active&&'selectionStart' in active?active.selectionStart:null;
 render();
 if(key){const next=document.getElementById(key);if(next){next.focus({preventScroll:true});if(pos!==null)try{next.setSelectionRange(pos,pos);}catch{}}}
}
function focusHeading(){requestAnimationFrame(()=>{const h=document.querySelector('#bb-main .bb-h');h?.focus({preventScroll:true});document.getElementById('bb-main')?.scrollTo?.({top:0});});}
function focusFirstError(qid){requestAnimationFrame(()=>{
 const target=qid?(document.getElementById(qid.startsWith('bb-')?qid:'bb-q-'+qid)):document.querySelector('#bb-main [aria-invalid="true"]')||document.getElementById('bb-text');
 (target||document.getElementById('bb-error'))?.focus({preventScroll:false});
});}

/* ---------- Open / close ---------- */
function openBuilder(options={}){
 const uid=window.SBApp?.uid?.();
 const user=uid&&window.SBData.user(uid);
 if(!user||user.role!=='business'){
  window.SBApp.open('account',{role:'business',order:{builder:true,text:String(options.text||'').slice(0,E().LIMITS.text),sid:options.sid}});
  return;
 }
 if(window.SBApp.close)window.SBApp.close();
 const text=String(options.text||'').trim();
 if(text||options.sid||!['clarify','review'].includes(st.step)){st=fresh();st.text=text.slice(0,E().LIMITS.text);st.hint=E().SERVICES.includes(options.sid)?options.sid:null;}
 lastFocus=document.activeElement;
 open=true;document.body.classList.add('bb-open');
 // Phones: the back gesture closes the assistant instead of leaving the page.
 if(window.matchMedia?.('(max-width:760px)').matches&&!history.state?.sbBrief){try{history.pushState({...(history.state||{}),sbBrief:true},'',location.href);}catch(error){}}
 render();
 checkHealth().then(()=>{if(open&&!st.busy)rerenderKeepFocus();});
 if(options.autostart&&st.text.trim().length>=15){analyze();return;}
 requestAnimationFrame(()=>{const target=document.getElementById(st.step==='describe'?'bb-text':'bb-main');target?.focus({preventScroll:true});});
}
let closingFromHistory=false;
window.addEventListener('popstate',event=>{if(open&&!event.state?.sbBrief){closingFromHistory=true;try{close(true);}finally{closingFromHistory=false;}}});
function close(keepState=false,handoff=''){
 if(!open)return;
 open=false;stopPhases();cancelRun();
 document.body.classList.remove('bb-open');
 if(rootEl)rootEl.innerHTML='';
 if(!closingFromHistory&&history.state?.sbBrief){
  // Handing over to the order dialog or another page: the assistant's history entry is reused instead of going back.
  if(handoff){const {sbBrief,...rest}=history.state;try{history.replaceState(handoff==='modal'?{...rest,sbOverlay:true}:rest,'',location.href);}catch(error){}}
  else history.back();
 }
 if(!keepState&&st.busy)st=fresh();
 if(lastFocus&&document.body.contains(lastFocus))lastFocus.focus({preventScroll:true});
}

/* ---------- Entry component for pages ---------- */
function entryCard(variant='dashboard'){
 const compact=variant==='catalog';
 return `<section class="bb-entry ${compact?'is-compact':''}" aria-labelledby="bb-entry-${variant}">
 <div class="bb-entry-copy"><span class="bb-entry-badge">${ico('spark')}${esc(T('Помощник по брифу · режим шаблонов','Бриф көмекшісі · үлгі режимі','Brief assistant · template mode'))}</span><h2 id="bb-entry-${variant}">${esc(compact?T('Не знаете, какая услуга нужна? Опишите задачу','Қандай қызмет керек екенін білмейсіз бе? Тапсырманы сипаттаңыз','Not sure which service you need? Describe the task'):T('Опишите задачу — получите готовый бриф','Тапсырманы сипаттаңыз — дайын бриф алыңыз','Describe the task — get a ready brief'))}</h2>${compact?'':`<p>${esc(T('Помощник подберёт услугу, задаст пару вопросов и предложит критерии приёмки. Вы всё проверяете перед заказом.','Көмекші қызметті таңдап, бірнеше сұрақ қояды және қабылдау өлшемдерін ұсынады. Тапсырыс алдында бәрін өзіңіз тексересіз.','The assistant picks a service, asks a couple of questions and proposes acceptance criteria. You review everything before ordering.'))}</p>`}</div>
 <form class="bb-entry-form" data-bb-entry><label class="sr-only" for="bb-entry-input-${variant}">${esc(T('Описание задачи','Тапсырма сипаттамасы','Task description'))}</label><textarea id="bb-entry-input-${variant}" name="need" rows="2" maxlength="1000" placeholder="${esc(T('Например: собрать цены на 80 товаров у 3 конкурентов на Kaspi','Мысалы: Kaspi-дағы 3 бәсекелестен 80 тауардың бағасын жинау','For example: collect prices for 80 products from 3 competitors on Kaspi'))}"></textarea><button class="btn btn-primary" type="submit">${ico('spark')}${esc(T('Составить бриф','Бриф құрастыру','Draft a brief'))}</button></form>
 ${compact?'':`<div class="bb-chips is-entry"><span>${esc(T('Например:','Мысалы:','For example:'))}</span>${examples().slice(0,3).map((text,index)=>`<button type="button" class="bb-chip" data-bb-entry-example="${index}">${esc(text)}</button>`).join('')}</div>`}
 </section>`;
}

/* ---------- Events ---------- */
function onInput(event){
 const target=event.target;
 if(!open||!target.closest('#bb-root'))return;
 if(target.dataset.bbField==='text'){st.text=target.value.slice(0,E().LIMITS.text);if(st.error){st.error=null;target.removeAttribute('aria-invalid');document.getElementById('bb-error')?.remove();}renderLive();return;}
 if(target.dataset.bbAnswer){st.answers[target.dataset.bbAnswer]=target.value;if(st.error){st.error=null;document.getElementById('bb-error')?.remove();}renderLive();return;}
 if(!st.result)return;
 if(target.dataset.bbResult){st.result[target.dataset.bbResult]=target.value;st.edited=true;renderLive();return;}
 if(target.dataset.bbScope){
  const key=target.dataset.bbScope;st.result.fields[key]=target.value.trim();st.edited=true;
  if(event.type==='change'||target.type!=='text'||target.inputMode!=='numeric')rerenderKeepFocus();else{renderLive();clearTimeout(onInput.t);onInput.t=setTimeout(()=>{if(open&&st.step==='review')rerenderKeepFocus();},500);}
  return;
 }
 if(target.dataset.bbCriterion!==undefined){const c=st.criteria[+target.dataset.bbCriterion];if(c){c.text=target.value;c.edited=true;st.edited=true;const tag=target.parentElement.querySelector('.bb-tag');if(tag&&!tag.classList.contains('is-user')){tag.className='bb-tag is-user';tag.textContent=T('ваш','сіздікі','yours');}target.parentElement.classList.add('is-edited');renderLive();}return;}
 if(target.dataset.bbAssumption!==undefined){st.assumptions[+target.dataset.bbAssumption]=target.value;st.edited=true;return;}
}
function onChange(event){
 const target=event.target;
 if(!open||!target.closest('#bb-root'))return;
 if(target.matches('[data-bb-level]')){st.level=target.value;rerenderKeepFocus();announce(T(`Размер ${st.level}`,`${st.level} өлшемі`,`Size ${st.level}`));return;}
 if(target.matches('input[type="radio"][data-bb-answer]')){st.answers[target.dataset.bbAnswer]=target.value;renderLive();}
}
function onClick(event){
 const entryExample=event.target.closest('[data-bb-entry-example]');
 if(entryExample){const form=entryExample.closest('.bb-entry');const input=form?.querySelector('textarea');if(input){input.value=examples()[+entryExample.dataset.bbEntryExample]||'';input.focus();}return;}
 const opener=event.target.closest('[data-bb-open]');
 if(opener){event.preventDefault();openBuilder({sid:opener.dataset.bbSid,text:opener.dataset.bbText});return;}
 if(!open)return;
 const el=event.target.closest('#bb-root [data-bb-close],#bb-root [data-bb-cancel],#bb-root [data-bb-back],#bb-root [data-bb-next],#bb-root [data-bb-example],#bb-root [data-bb-service],#bb-root [data-bb-manual],#bb-root [data-bb-catalog],#bb-root [data-bb-add-criterion],#bb-root [data-bb-remove-criterion],#bb-root [data-bb-remove-assumption],#bb-root [data-bb-pick-level],#bb-root [data-bb-make-custom],#bb-root [data-bb-uncustom],#bb-root [data-bb-toggle-mode]');
 if(!el){if(event.target.matches('[data-bb-backdrop]'))close(true);return;}
 const d=el.dataset;
 if('bbClose' in d){close(true);return;}
 if('bbCancel' in d){cancelRun();stopPhases();st.busy=false;st.step=st.result?'review':st.sid?'clarify':'describe';render();return;}
 if('bbBack' in d){st.error=null;st.notice=null;st.step=st.step==='review'?'clarify':'describe';render();focusHeading();return;}
 if('bbNext' in d){if(el.getAttribute('aria-disabled')==='true'){st.error=T('Опишите задачу хотя бы одним предложением (от 15 символов).','Тапсырманы кемінде бір сөйлеммен сипаттаңыз (15 таңбадан).','Describe the task in at least one sentence (15+ characters).');render();focusFirstError();return;}if(st.step==='describe')analyze();else if(st.step==='clarify')compose();else if(st.step==='review')handoff();return;}
 if('bbExample' in d){st.text=examples()[+d.bbExample]||'';st.error=null;render();const t=document.getElementById('bb-text');t?.focus();t?.setSelectionRange(t.value.length,t.value.length);return;}
 if('bbService' in d){const answers={...st.answers};setService(d.bbService,{},[]);for(const q of st.questions)if(answers[q.id])st.answers[q.id]=answers[q.id];st.reason='';st.error=null;render();focusHeading();return;}
 if('bbManual' in d){manual();return;}
 if('bbCatalog' in d){close(false,'nav');st=fresh();window.SBApp.navigate('catalog');return;}
 if('bbAddCriterion' in d){st.criteria.push({text:'',source:'user',edited:true});render();requestAnimationFrame(()=>document.querySelector(`[data-bb-criterion="${st.criteria.length-1}"]`)?.focus());return;}
 if('bbRemoveCriterion' in d){st.criteria.splice(+d.bbRemoveCriterion,1);st.edited=true;render();return;}
 if('bbRemoveAssumption' in d){st.assumptions.splice(+d.bbRemoveAssumption,1);st.edited=true;render();return;}
 if('bbPickLevel' in d){st.level=d.bbPickLevel;render();announce(T(`Выбран размер ${st.level}`,`${st.level} өлшемі таңдалды`,`Size ${st.level} selected`));return;}
 if('bbMakeCustom' in d){st.custom=true;render();return;}
 if('bbUncustom' in d){st.custom=false;st.level=st.recommended||'M';render();return;}
 if('bbToggleMode' in d){health.forceDemo=!forcedDemo();render();announce(forcedDemo()?T('Включён DEMO-режим','DEMO режимі қосылды','DEMO mode on'):T('Включён ИИ','ЖИ қосылды','AI on'));return;}
}
function onSubmit(event){
 const form=event.target.closest('form[data-bb-entry]');
 if(!form)return;
 event.preventDefault();
 const text=String(form.elements.need?.value||'').trim();
 openBuilder({text,autostart:text.length>=15});
}
function onKey(event){
 if(!open)return;
 if(event.key==='Escape'){event.stopPropagation();close(true);return;}
 if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){const next=document.querySelector('#bb-root [data-bb-next]');if(next){event.preventDefault();next.click();}return;}
 if(event.key==='Tab'){
  const stops=[...document.querySelectorAll('#bb-root :is(button,a[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"]))')].filter(el=>!el.disabled&&el.getClientRects().length);
  if(!stops.length)return;
  const first=stops[0],last=stops.at(-1);
  if(event.shiftKey&&document.activeElement===first||!event.shiftKey&&document.activeElement===last||!document.activeElement.closest('#bb-root')){event.preventDefault();(event.shiftKey?last:first).focus();}
 }
}
function init(){
 document.addEventListener('input',onInput);
 document.addEventListener('change',onChange);
 document.addEventListener('click',onClick,true);
 document.addEventListener('submit',onSubmit,true);
 document.addEventListener('keydown',onKey,true);
}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();}

window.SBBriefAssistant={open:openBuilder,close,entryCard,isOpen:()=>open,checkHealth,state:()=>st};
})();
