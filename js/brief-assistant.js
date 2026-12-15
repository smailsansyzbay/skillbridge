/* SkillBridge brief assistant — the one flow to publish a task («Новая задача»).
   Describe → up to two clarifying questions (the category, when the words fit two) → review the brief and checklist → publish.
   Template mode: the brief comes from category templates. The assistant never sets the price; the client ticks the consents and publishes. */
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
 T('Привести в порядок прайс-лист на 120 позиций в Excel, добавить наценку 25 % и колонку с остатками','Excel-дегі 120 позициялық прайс-парақты ретке келтіру, 25 % үстеме баға мен қалдық бағанын қосу','Clean up a 120-item price list in Excel, add a 25% markup and a stock column'),
 T('Найти 20 поставщиков упаковки в Алматы и собрать их цены, минимальную партию и доставку','Алматыдағы 20 қаптама жеткізушісін тауып, бағасын, ең аз партиясын және жеткізу шарттарын жинау','Find 20 packaging suppliers in Almaty with their prices, minimum order and delivery terms'),
 T('Заполнить 25 карточек товаров для Kaspi на русском и казахском','Kaspi үшін орыс және қазақ тілдерінде 25 тауар карточкасын толтыру','Fill in 25 product cards for Kaspi in Russian and Kazakh')
];

/* ---------- State ---------- */
const fresh=()=>({step:'describe',text:'',hint:null,levelHint:null,sid:null,custom:false,reason:'',status:null,outside:null,fields:{},questions:[],answers:{},extra:[],columns:'',result:null,level:null,recommended:null,criteria:[],assumptions:[],alternatives:[],ambiguous:false,picked:false,showServices:false,excluded:[],consents:{rules:false},materials:{kind:'later',value:'',note:''},session:null,notice:null,error:null,busy:false,usedAi:false,edited:false,model:null});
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
 pii_detected:T('Уберите из описания персональные данные: телефоны, e-mail, ИИН, номера карт и пароли.','Сипаттамадан дербес деректерді алып тастаңыз: телефон, e-mail, ЖСН, карта нөмірі және құпиясөз.','Remove personal data from the description: phone numbers, e-mails, IINs, card numbers and passwords.')
})[code]||T('Не получилось. Попробуйте ещё раз.','Болмады. Қайталап көріңіз.','That did not work. Please try again.');

/* ---------- Flow ---------- */
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const MIN_ANALYZE=450,MIN_COMPOSE=350;
const maxCriteria=()=>config().clientCriteria?.max||6;

async function analyze(){
 const text=String(st.text||'').trim();
 st.error=null;st.notice=null;
 if(text.length<15){st.error=T('Опишите задачу хотя бы одним предложением (от 15 символов).','Тапсырманы кемінде бір сөйлеммен сипаттаңыз (15 таңбадан).','Describe the task in at least one sentence (15+ characters).');render();focusFirstError();return;}
 if(E().privacy(text)){st.error=errorText('pii_detected');render();focusFirstError();return;}
 const run=++runId;
 Object.assign(st,{step:'analyzing',busy:true,questions:[],answers:{},result:null,fields:{},extra:[],columns:'',session:null,usedAi:false,status:null,outside:null,custom:false,model:null,alternatives:[],ambiguous:false,consents:{rules:false},materials:{kind:'later',value:'',note:''}});
 render();
 const started=Date.now();
 const c=E().classify(text);
 const hinted=st.hint&&E().SERVICES.includes(st.hint)&&!c.outside;
 const sid=hinted?st.hint:c.sid;
 const wait=MIN_ANALYZE-(Date.now()-started);if(wait>0)await sleep(wait);
 if(stale(run))return;
 st.busy=false;
 if(c.outside&&!hinted){Object.assign(st,{step:'outside',outside:E().outsideReason(c.outside,lang())});render();focusHeading();return;}
 // Two category alternatives when the words fit both: the client picks, the engine never decides silently.
 st.alternatives=hinted?[]:(c.alternatives||[]).filter(id=>E().SERVICES.includes(id)).slice(0,2);
 st.ambiguous=!hinted&&(c.ambiguous===true||!sid)&&st.alternatives.length===2;
 st.excluded=c.excluded||[];
 setService(sid);
 if(!st.sid||st.ambiguous||st.questions.length){st.step='clarify';render();focusHeading();return;}
 compose();
}
/* At most two questions: only what the size depends on and is missing from the description. */
function setService(sid){
 st.sid=sid||null;
 if(!st.sid){st.questions=[];st.fields={};return;}
 const base=E().extract(st.sid,st.text,lang());
 st.fields=base;
 st.questions=E().questions(st.sid,base,lang(),[]).filter(q=>q.required).slice(0,2);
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
 if(!st.sid){st.step='clarify';st.error=T('Выберите категорию, чтобы продолжить.','Жалғастыру үшін санатты таңдаңыз.','Choose a category to continue.');render();focusFirstError();return;}
 const missing=missingRequired();
 if(missing.length){st.error=T('Ответьте на вопросы (отмечены *).','Сұрақтарға жауап беріңіз (* белгісі).','Answer the questions (marked *).');render();focusFirstError(missing[0].id);return;}
 for(const q of st.questions){
  const value=String(st.answers[q.id]??'').trim();
  if(value&&q.kind==='number'&&!(/^\d{1,6}$/.test(value)&&Number(value)>=(q.fieldKey==='charts'?0:1))){st.error=T('Введите целое число.','Бүтін сан енгізіңіз.','Enter a whole number.');render();focusFirstError(q.id);return;}
  if(value&&E().privacy(value)){st.error=errorText('pii_detected');render();focusFirstError(q.id);return;}
 }
 const applied=E().applyAnswers(st.sid,st.fields,st.questions,readAnswers());
 st.fields=applied.fields;st.extra=applied.extra;st.columns=applied.columns;
 const run=++runId;
 st.step='composing';st.busy=true;render();
 const started=Date.now();
 const result=E().composeDemo({sid:st.sid,text:st.text,fields:st.fields,extra:st.extra,columns:st.columns,lang:lang()});
 const wait=MIN_COMPOSE-(Date.now()-started);if(wait>0)await sleep(wait);
 if(stale(run))return;
 st.busy=false;st.usedAi=false;
 st.result=result;
 const sources=result.criteriaSource||[];
 st.criteria=result.criteria.map((text,index)=>({text,source:sources[index]==='client'?'client':'template',edited:false}));
 st.assumptions=[...(result.assumptions||[])];
 const fit=E().levelFor(st.sid,result.fields);
 st.recommended=fit.level||null;
 st.level=fit.level||'M';
 // A size chosen in the catalog wins when the scope fits it.
 if(st.levelHint&&E().LEVELS.includes(st.levelHint)&&!fit.exceeds){const check=E().validateFor(st.sid,st.levelHint,false,result.fields);if(check.brief)st.level=st.levelHint;}
 st.custom=!!fit.exceeds;
 refreshCriteria();
 st.edited=false;st.step='review';render();focusHeading();
 announce(T('Бриф готов. Проверьте чек-лист и опубликуйте.','Бриф дайын. Чек-листті тексеріп, жариялаңыз.','Brief ready. Check the checklist and publish.'));
}
/* The client's criteria never repeat a standard item of the chosen size; called again when the size changes. */
function refreshCriteria(){
 const level=st.custom?null:st.level,kept=[],out=[];
 for(const c of st.criteria){
  if(!String(c.text||'').trim()){out.push(c);continue;}
  const next=E().dedupeCriteria(st.sid,level,[...kept,c.text],lang());
  if(next.length===kept.length+1){kept.push(c.text);out.push(c);}
 }
 st.criteria=out.slice(0,maxCriteria());
}
function standardItems(){
 if(!st.sid||st.custom)return [];
 return E().standardCriteria(st.sid,st.level,lang());
}
function scopeCheck(){
 if(!st.result||!st.sid)return {ok:false};
 const check=E().validateFor(st.sid,st.level,st.custom,st.result.fields);
 if(check.brief)return {ok:true};
 if(check.error==='structuredBriefRequired')return {ok:false,required:true};
 return {ok:false,exceeds:check.exceeds,recommendation:check.recommendation};
}
function fail(message,target){st.error=message;render();focusFirstError(target);}
function publish(){
 const uid=window.SBApp.uid();
 const r=st.result;
 st.error=null;
 if(!r)return;
 const title=String(r.title||'').trim(),body=String(r.brief||'').trim();
 if(title.length<5||title.length>130)return fail(T('Название: от 5 до 130 символов.','Атауы: 5–130 таңба.','Title: 5–130 characters.'),'bb-title-input');
 if(body.length<25)return fail(T('«Что сделать — для исполнителя»: минимум 25 символов.','«Не істеу керек — орындаушыға»: кемінде 25 таңба.','“What to do — for the performer”: at least 25 characters.'),'bb-brief-input');
 const scope=scopeCheck();
 if(!scope.ok)return fail(scope.required?T('Заполните обязательные параметры объёма.','Көлемнің міндетті параметрлерін толтырыңыз.','Fill in the required scope details.'):T('Объём не помещается в выбранный размер. Выберите рекомендованный размер или уменьшите объём.','Көлем таңдалған өлшемге сыймайды. Ұсынылған өлшемді таңдаңыз немесе көлемді азайтыңыз.','The scope does not fit the selected size. Choose the recommended size or reduce the scope.'));
 const criteria=st.criteria.map(c=>String(c.text||'').replace(/\s+/g,' ').trim()).filter(Boolean);
 const cc=config().clientCriteria;
 if(criteria.length>cc.max)return fail(T(`Не больше ${cc.max} своих пунктов чек-листа.`,`Чек-листке өз тармақтарыңыз ${cc.max}-ден аспасын.`,`No more than ${cc.max} checklist items of your own.`));
 const shortIndex=st.criteria.findIndex(c=>{const v=String(c.text||'').trim();return v&&(v.length<cc.minLength||v.length>cc.maxLength);});
 if(shortIndex>=0)return fail(T(`Пункт чек-листа: от ${cc.minLength} до ${cc.maxLength} символов.`,`Чек-лист тармағы: ${cc.minLength}–${cc.maxLength} таңба.`,`Checklist item: ${cc.minLength}–${cc.maxLength} characters.`),'bb-crit-'+shortIndex);
 const vagueIndex=st.criteria.findIndex(c=>String(c.text||'').trim()&&window.SBBrief.checkCriteria(c.text).blocked.length);
 if(vagueIndex>=0)return fail(T('Этот пункт не проверить «да/нет»: замените оценку числом, форматом или фактом.','Бұл тармақты «иә/жоқ» деп тексеру мүмкін емес: бағалауды санмен, пішіммен немесе дерекпен ауыстырыңыз.','This item cannot be checked yes/no: replace the judgement with a number, a format or a fact.'),'bb-crit-'+vagueIndex);
 const piiField=[title,body,...Object.values(r.fields||{}),...criteria,...st.assumptions,r.goal,r.audience,r.deliverable].find(value=>value&&E().privacy(String(value)));
 if(piiField)return fail(errorText('pii_detected'));
 const mat=st.materials||{kind:'later'};
 if(mat.kind==='link'&&!/^https?:\/\/[^\s]{3,}$/i.test(String(mat.value||'').trim()))return fail(T('Материалы: вставьте ссылку, которая начинается с https://, или выберите «Передам после выбора исполнителя».','Материалдар: https:// деп басталатын сілтеме қойыңыз немесе «Орындаушы таңдалғаннан кейін беремін» нұсқасын таңдаңыз.','Materials: paste a link that starts with https://, or choose “I will pass them after choosing a performer”.'),'bb-mat-link');
 if(mat.kind==='file'&&String(mat.value||'').trim().length<3)return fail(T('Материалы: выберите файл (в демо сохраняется только имя) или другой вариант.','Материалдар: файлды таңдаңыз (демода тек атауы сақталады) немесе басқа нұсқаны таңдаңыз.','Materials: pick a file (the demo keeps only its name) or another option.'),'bb-mat-file');
 if(E().privacy(String(mat.value||'')+'\n'+String(mat.note||'')))return fail(errorText('pii_detected'),'bb-mat-note');
 if(!st.consents.rules)return fail(T('Отметьте согласие с правилами заказа — без него задачу не опубликовать.','Тапсырыс ережелерімен келісімді белгілеңіз — онсыз тапсырма жарияланбайды.','Tick the order rules consent: the task cannot be published without it.'),'bb-consent-rules');
 const values=E().draftValues({sid:st.sid,level:st.level,custom:st.custom,result:r,criteria:criteria.map(text=>({text})),assumptions:st.assumptions.filter(a=>String(a).trim()),lang:lang()});
 const structured=Object.fromEntries(Object.entries(values).filter(([key])=>key.startsWith('scope-')).map(([key,value])=>[key.slice(6),value]));
 const assist={mode:'demo',model:'',version:1,at:new Date().toISOString(),edited:st.edited,criteria:criteria.length};
 let o;
 try{
  o=window.SBData.createOrder(uid,{pilotSession:window.SBApp.pilotSession?.(),serviceId:st.sid,custom:st.custom===true,level:st.custom?'M':st.level,
   materialsReady:true,materialsRights:true,caseRules:true,documentsAccepted:true,scopeAccepted:st.custom===true,
   title:values.title,brief:values.brief,briefDetails:{goal:values.goal||'',audience:values.audience||'',deliverables:values.deliverables||'',materials:'',acceptance:values.acceptance||''},
   structuredBrief:structured,notes:values.notes||'',assist,materials:{kind:mat.kind,value:String(mat.value||'').trim(),note:String(mat.note||'').trim()}});
 }catch(error){return fail(String(error?.message||error));}
 close(true,'nav');
 st=fresh();
 window.SBApp.navigate('order-detail',o.id);
 const id=window.SBUI.orderDisplayId(o.id);
 const msg=o.status==='open_for_performers'?(o.offersUntil?T(`${id} опубликован. Отклики с ценой и сроком придут до ${window.SBUI.date(o.offersUntil)}.`,`${id} жарияланды. Бағасы мен мерзімі бар өтінімдер ${window.SBUI.date(o.offersUntil)} дейін келеді.`,`${id} is published. Offers with a price and a deadline arrive until ${window.SBUI.date(o.offersUntil)}.`):T(`${id} опубликован. Исполнители пришлют отклики с ценой и сроком.`,`${id} жарияланды. Орындаушылар бағасы мен мерзімі бар өтінім жібереді.`,`${id} is published. Performers will send offers with a price and a deadline.`))
  :o.status==='quote_pending'?T(`${id} отправлен: размер предложит администратор.`,`${id} жіберілді: өлшемді әкімші ұсынады.`,`${id} is sent: the admin will propose the size.`)
  :T(`${id} отправлен на проверку брифа администратору.`,`${id} әкімшіге бриф тексеруіне жіберілді.`,`${id} is sent to the admin for a brief check.`);
 window.SBApp.toast?.(msg);
 requestAnimationFrame(()=>{window.scrollTo?.({top:0});const h1=document.querySelector('#app h1');if(h1){h1.setAttribute('tabindex','-1');h1.focus({preventScroll:true});}});
}
/* "Заполнить вручную": the manual form gets the typed text; nothing is saved as a draft until the client types there. */
function manual(){
 const sid=st.sid||st.hint||'excel';
 const text=String(st.text||'').trim().slice(0,3500);
 close(true,'modal');
 window.SBApp.open('order',{sid,level:st.level||st.levelHint||'M',brief:text});
 st=fresh();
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
const tpl=()=>ico('spark');
const stepIndex=()=>({describe:0,analyzing:0,outside:0,clarify:1,composing:1,review:2})[st.step]??0;
function stepper(){
 const labels=[T('Задача','Тапсырма','Task'),T('Уточнения','Нақтылау','Details'),T('Проверка','Тексеру','Review')];
 const current=stepIndex();
 return `<ol class="bb-steps" aria-label="${esc(T('Шаги','Қадамдар','Steps'))}">${labels.map((label,index)=>`<li class="${index<current?'is-done':index===current?'is-current':''}" ${index===current?'aria-current="step"':''}><span class="bb-step-n">${index<current?ico('check'):'0'+(index+1)}</span><span class="bb-step-l">${esc(label)}</span></li>`).join('')}</ol>`;
}
function notice(){
 const parts=[];
 if(st.notice)parts.push(`<div class="bb-notice ${st.notice.kind==='warn'?'is-warn':''}" role="status">${ico('info')}<span>${esc(st.notice.text)}</span></div>`);
 if(st.error)parts.push(`<div class="bb-notice is-error" role="alert" id="bb-error">${ico('alert')}<span>${esc(st.error)}</span></div>`);
 return parts.join('');
}
function viewDescribe(){
 const count=String(st.text||'').length;
 return `<h3 class="bb-h" tabindex="-1">${esc(T('Опишите задачу своими словами','Тапсырманы өз сөзіңізбен сипаттаңыз','Describe your task in your own words'))}</h3>
 <p class="bb-lead">${esc(T('Бриф и чек-лист приёмки соберём по шаблону категории. Цену и срок предложат исполнители, платите после выбора.','Бриф пен қабылдау чек-листін санат үлгісі бойынша жинаймыз. Баға мен мерзімді орындаушылар ұсынады, таңдағаннан кейін төлейсіз.','We build the brief and the acceptance checklist from the category template. Performers offer the price and deadline; you pay after choosing.'))}</p>
 ${notice()}
 <div class="bb-prompt ${st.error?'has-error':''}">
  <label class="sr-only" for="bb-text">${esc(T('Описание задачи','Тапсырма сипаттамасы','Task description'))}</label>
  <textarea id="bb-text" data-bb-field="text" data-bb-grow rows="4" maxlength="${E().LIMITS.text}" ${st.error?'aria-invalid="true" aria-describedby="bb-error"':''} placeholder="${esc(T('Например: привести в порядок прайс-лист на 120 позиций, добавить наценку 25 % и колонку с остатками','Мысалы: 120 позициялық прайс-парақты ретке келтіріп, 25 % үстеме баға мен қалдық бағанын қосу','For example: clean up a 120-item price list, add a 25% markup and a stock column'))}">${esc(st.text)}</textarea>
  <div class="bb-prompt-bar"><span class="bb-privacy">${ico('lock')}${esc(T('Без телефонов, e-mail, ИИН и паролей','Телефон, e-mail, ЖСН және құпиясөзсіз','No phone numbers, e-mails, IINs or passwords'))}</span><span class="bb-count" id="bb-count">${count} / ${E().LIMITS.text}</span></div>
 </div>
 <div class="bb-chips" role="group" aria-label="${esc(T('Примеры','Мысалдар','Examples'))}"><span>${esc(T('Например:','Мысалы:','For example:'))}</span>${examples().map((text,index)=>`<button type="button" class="bb-chip" data-bb-example="${index}">${esc(text)}</button>`).join('')}</div>`;
}
function viewThinking(){
 const composing=st.step==='composing';
 return `<div class="bb-thinking" aria-busy="true"><span class="bb-glyph is-lg">${tpl()}</span>
 <h3 class="bb-h" tabindex="-1">${esc(composing?T('Собираем бриф и чек-лист…','Бриф пен чек-лист жиналып жатыр…','Building the brief and checklist…'):T('Подбираем шаблон категории…','Санат үлгісі таңдалып жатыр…','Picking the category template…'))}</h3>
 <p class="bb-muted">${esc(T('По словам вашего описания и шаблону категории.','Сипаттамаңыздың сөздері мен санат үлгісі бойынша.','From the words of your description and the category template.'))}</p>
 <button type="button" class="bb-link" data-bb-cancel>${esc(T('Отменить','Болдырмау','Cancel'))}</button></div>`;
}
function fieldLabel(sid,key){const def=window.SBBrief.fields[sid]?.find(([name])=>name===key);return def?T(def[1],def[2],def[3]):key;}
const serviceTitle=sid=>loc(service(sid)?.title)||sid;
function servicePicker(){
 const services=E().serviceSummary(lang());
 return `<div class="bb-chipset is-services" role="radiogroup" aria-label="${esc(T('Категория','Санат','Category'))}">${services.map(item=>`<button type="button" role="radio" aria-checked="${item.id===st.sid}" class="bb-choice bb-service-option ${item.id===st.sid?'is-selected':''}" data-bb-service="${item.id}">${esc(item.title)}</button>`).join('')}</div>`;
}
function numberChips(q){
 const rows=E().LEVELS.map(level=>window.SBBrief.limits[st.sid]?.[level]?.[q.fieldKey]).filter(value=>Number(value)>0);
 const values=[...new Set(rows)].sort((a,b)=>a-b).slice(0,3);
 return values.map(value=>`<button type="button" class="bb-choice ${String(st.answers[q.id]??'')===String(value)?'is-selected':''}" data-bb-chip="${esc(q.id)}" data-value="${value}" aria-pressed="${String(st.answers[q.id]??'')===String(value)}">${value}</button>`).join('');
}
function questionField(q,index){
 const id='bb-q-'+q.id,value=st.answers[q.id]??'';
 const req=q.required?' <span class="bb-req" aria-hidden="true">*</span>':'';
 if(q.kind==='choice'&&q.options?.length){
  return `<fieldset class="bb-q"><legend class="bb-q-label"><span class="bb-q-n ck-mono">${index}</span>${esc(q.text)}${req}</legend><div class="bb-chipset" role="radiogroup">${q.options.map((option,i)=>`<label class="bb-choice ${value===option?'is-selected':''}"><input type="radio" class="sr-only" name="${id}" value="${esc(option)}" data-bb-answer="${esc(q.id)}" ${value===option?'checked':''} ${i===0?`id="${id}"`:''}><span>${esc(option)}</span></label>`).join('')}</div></fieldset>`;
 }
 const label=`<label class="bb-q-label" for="${id}"><span class="bb-q-n ck-mono">${index}</span>${esc(q.text)}${req}</label>`;
 let input='';
 if(q.kind==='number')input=`<div class="bb-num"><input id="${id}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-bb-answer="${esc(q.id)}" value="${esc(value)}" ${q.required?'required aria-required="true"':''} placeholder="${esc(T('Число','Сан','Number'))}"><div class="bb-chipset" aria-label="${esc(T('Частые значения','Жиі мәндер','Common values'))}">${numberChips(q)}</div></div>`;
 else if(q.kind==='list')input=`<textarea id="${id}" rows="2" data-bb-grow maxlength="${E().LIMITS.answer}" data-bb-answer="${esc(q.id)}" ${q.required?'required aria-required="true"':''} placeholder="${esc(T('Например: название, цена, минимальная партия, доставка','Мысалы: атауы, бағасы, ең аз партия, жеткізу','For example: name, price, minimum order, delivery'))}">${esc(value)}</textarea>`;
 else input=`<input id="${id}" type="text" maxlength="${E().LIMITS.answer}" data-bb-answer="${esc(q.id)}" value="${esc(value)}" ${q.required?'required aria-required="true"':''}>`;
 return `<div class="bb-q">${label}${input}</div>`;
}
function viewClarify(){
 const facts=Object.entries(st.fields||{}).filter(([key,value])=>value&&!['topics','purpose','category','deliverable'].includes(key)&&String(value).length<=40).slice(0,3);
 let n=0;
 const category=st.ambiguous||!st.sid
  ?`<fieldset class="bb-q"><legend class="bb-q-label"><span class="bb-q-n ck-mono">${++n}</span>${esc(st.ambiguous?T('Это ближе к чему?','Бұл қайсысына жақын?','Which is it closer to?'):T('Какая категория подходит?','Қай санат сәйкес келеді?','Which category fits?'))}</legend>
    ${st.ambiguous?`<div class="bb-chipset is-alt" role="radiogroup">${st.alternatives.map(id=>`<button type="button" role="radio" aria-checked="${id===st.sid&&st.picked===true}" class="bb-choice bb-service-option ${id===st.sid&&st.picked===true?'is-selected':''}" data-bb-service="${id}">${esc(serviceTitle(id))}</button>`).join('')}</div><details class="bb-change"><summary>${esc(T('Другая категория','Басқа санат','Another category'))}</summary>${servicePicker()}</details>`:servicePicker()}</fieldset>`
  :`<p class="bb-match">${esc(T('Категория','Санат','Category'))}: <strong>${esc(serviceTitle(st.sid))}</strong> <button type="button" class="bb-link" data-bb-change-service>${esc(T('изменить','өзгерту','change'))}</button></p>${st.showServices?servicePicker():''}`;
 const ready=st.sid&&(!st.ambiguous||st.picked);
 const qs=ready?st.questions.map(q=>questionField(q,++n)).join(''):'';
 const count=n;
 return `<h3 class="bb-h" tabindex="-1">${esc(count>1?T('Два уточнения','Екі нақтылау','Two quick details'):count===1?T('Одно уточнение','Бір нақтылау','One quick detail'):T('Всё понятно','Бәрі түсінікті','All clear'))}</h3>
 ${notice()}
 ${category}
 ${facts.length&&st.sid&&ready?`<p class="bb-facts"><span>${esc(T('Из описания:','Сипаттамадан:','From your description:'))}</span> ${facts.map(([key,value])=>`<span class="bb-fact">${esc(fieldLabel(st.sid,key))} — ${esc(value)}</span>`).join('<span aria-hidden="true"> · </span>')}</p>`:''}
 ${qs?`<div class="bb-questions">${qs}</div>`:ready?`<p class="bb-muted">${esc(T('Всё нужное уже есть в описании.','Қажеттінің бәрі сипаттамада бар.','Everything needed is already in your description.'))}</p>`:''}`;
}
function viewOutside(){
 return `<div class="bb-outside">
 <h3 class="bb-h" tabindex="-1">${esc(T('Это вне каталога SkillBridge','Бұл SkillBridge каталогынан тыс','This is outside the SkillBridge catalogue'))}</h3>
 <p class="bb-lead">${esc(st.outside||'')}</p>
 <p class="bb-muted">${esc(T('Такую задачу мы не берём: честно выполнить её на платформе не получится. Измените описание или посмотрите каталог.','Платформа адал орындай алмайтын тапсырысты алмаймыз. Сипаттаманы өзгертіңіз немесе каталогты қараңыз.','We do not take this task: the platform cannot deliver it honestly. Change the description or browse the catalogue.'))}</p>
 ${window.SBUI?.exclusions?`<details class="bb-more"><summary>${esc(T('Что мы не берём','Қабылдамайтын жұмыстар','Work we do not take'))}</summary>${window.SBUI.exclusions()}</details>`:''}</div>`;
}
function sourceTag(c){
 if(c.edited||c.source==='user')return `<span class="bb-tag is-user">${esc(T('ваш','сіздікі','yours'))}</span>`;
 return c.source==='client'?`<span class="bb-tag is-client">${esc(T('из описания','сипаттамадан','from your words'))}</span>`:`<span class="bb-tag is-demo">${esc(T('по шаблону','үлгі бойынша','template'))}</span>`;
}
/* Flags only subjective wording: everything else is a countable or yes/no check. */
function measurable(text){return !/(качествен|красив|хорош|удобн|привлекат|стильн|профессионально|сапалы|әдемі|жақсы|ыңғайлы|high[- ]quality|beautiful|nice|good-looking|attractive|stylish|appealing)/i.test(text);}
function sizeBlock(srv,scope){
 if(st.custom)return `<div class="bb-custom"><p><strong>${esc(T('Размер определит администратор','Өлшемді әкімші анықтайды','The admin sets the size'))}</strong> — ${esc(T('объём больше любого размера каталога. Администратор предложит S, M или L, вы подтвердите; цену и срок предложат исполнители.','көлем каталогтың кез келген өлшемінен үлкен. Әкімші S, M немесе L ұсынады, сіз растайсыз; баға мен мерзімді орындаушылар ұсынады.','the scope exceeds every catalogue size. The admin proposes S, M or L and you confirm; performers offer the price and deadline.'))}</p>${st.recommended?`<button type="button" class="bb-link" data-bb-uncustom>${esc(T('Вернуться к размерам каталога','Каталог өлшемдеріне оралу','Back to catalogue sizes'))}</button>`:''}</div>`;
 const tier=srv.levels[st.level];
 return `<div class="bb-sizes" role="radiogroup" aria-label="${esc(T('Размер задачи','Тапсырма өлшемі','Task size'))}">${config().levels.map(level=>`<label class="bb-size ${level===st.level?'is-selected':''}"><input type="radio" class="sr-only" name="bb-level" value="${level}" data-bb-level ${level===st.level?'checked':''}><span class="bb-size-code">${level}</span><span class="bb-size-price">${esc(window.SBUI.rangeLabel(level))}</span>${level===st.recommended?`<span class="bb-size-rec">${esc(T('подходит','сәйкес','fits'))}</span>`:''}</label>`).join('')}</div>
 <p class="bb-scope"><span class="bb-scope-k">${esc(T(`Что входит в ${st.level}`,`${st.level} өлшеміне не кіреді`,`What ${st.level} covers`))}:</span> ${esc(loc(tier.deliverable))}</p>
 ${scope.exceeds?`<div class="bb-notice is-warn" role="alert">${ico('alert')}<span>${esc(scope.recommendation?T(`Объём не помещается в ${st.level}. Подходит размер ${scope.recommendation}.`,`Көлем ${st.level} өлшеміне сыймайды. ${scope.recommendation} өлшемі сәйкес.`,`The scope does not fit ${st.level}. Size ${scope.recommendation} fits.`):T('Объём больше любого размера каталога — нужна нестандартная задача.','Көлем каталогтың кез келген өлшемінен үлкен — стандартты емес тапсырма қажет.','The scope exceeds every catalogue size — a custom task is needed.'))}</span>${scope.recommendation?`<button type="button" class="btn btn-line btn-sm" data-bb-pick-level="${scope.recommendation}">${esc(T('Выбрать ','Таңдау: ','Choose ')+scope.recommendation)}</button>`:`<button type="button" class="btn btn-line btn-sm" data-bb-make-custom>${esc(T('Оформить как нестандартную задачу','Стандартты емес тапсырма ретінде рәсімдеу','Make it a custom task'))}</button>`}</div>`:''}`;
}
function scopeFields(scope){
 const defs=window.SBBrief.fields[st.sid],r=st.result;
 const rows=defs.map(([key,ru,kz,en,type])=>{
  if(!st.custom&&window.SBBrief.limits[st.sid]?.[st.level]?.[key]===0)return '';
  const required=window.SBBrief.required(st.sid,key);
  const max=!st.custom?window.SBBrief.limits[st.sid]?.[st.level]?.[key]:undefined;
  const bad=scope.exceeds?.find(([name])=>name===key);
  return `<div class="bb-field ${bad?'has-error':''} ${required?'is-required':''}"><label for="bb-f-${key}">${esc(T(ru,kz,en))}${required?' <span class="bb-req" aria-hidden="true">*</span>':''}</label><input id="bb-f-${key}" data-bb-scope="${key}" ${type==='number'?'type="text" inputmode="numeric" pattern="[0-9]*"':'type="text" maxlength="300"'} value="${esc(r.fields?.[key]??'')}" ${required?'aria-required="true"':''} ${bad?`aria-invalid="true" aria-describedby="bb-f-${key}-err"`:''}>${bad?`<small class="bb-field-error" id="bb-f-${key}-err">${esc(T(`${st.level}: до ${max}`,`${st.level}: ${max} дейін`,`${st.level}: up to ${max}`))}</small>`:''}</div>`;
 }).join('');
 const open=scope.exceeds||scope.required;
 return `<details class="bb-more bb-params" ${open?'open':''}><summary>${esc(T('Параметры объёма','Көлем параметрлері','Scope details'))}</summary><div class="bb-field-grid">${rows}</div></details>`;
}
function checklist(){
 const std=standardItems();
 const own=st.criteria.map((c,index)=>`<li class="bb-ci is-own ${c.edited?'is-edited':''}"><span class="bb-ci-n ck-mono">${String(std.length+index+1).padStart(2,'0')}</span><div class="bb-ci-body"><label class="sr-only" for="bb-crit-${index}">${esc(T('Пункт чек-листа','Чек-лист тармағы','Checklist item')+' '+(std.length+index+1))}</label><textarea id="bb-crit-${index}" rows="1" data-bb-grow data-bb-criterion="${index}" maxlength="${E().LIMITS.criterion}">${esc(c.text)}</textarea>${c.text&&!measurable(c.text)?`<small class="bb-hint">${esc(T('Субъективный пункт: замените числом или проверкой «да/нет»','Субъективті тармақ: санмен немесе «иә/жоқ» тексерісімен ауыстырыңыз','Subjective item: replace it with a number or a yes/no check'))}</small>`:''}</div>${sourceTag(c)}<button type="button" class="bb-icon-btn" data-bb-remove-criterion="${index}" aria-label="${esc(T('Удалить пункт','Тармақты жою','Remove item')+' '+(std.length+index+1))}">${ico('x')}</button></li>`).join('');
 const stdRows=std.map((text,index)=>`<li class="bb-ci is-std"><span class="bb-ci-n ck-mono">${String(index+1).padStart(2,'0')}</span><div class="bb-ci-body"><span>${esc(text)}</span></div><span class="bb-tag is-std">${esc(T(`стандарт ${st.level}`,`${st.level} стандарты`,`${st.level} standard`))}</span></li>`).join('');
 return `<section class="bb-section bb-checklist-sec" aria-labelledby="bb-check-h"><h4 id="bb-check-h">${esc(T('Чек-лист приёмки','Қабылдау чек-листі','Acceptance checklist'))}</h4>
 <p class="bb-sub">${esc(st.custom?T('Стандартные пункты администратор добавит вместе с размером. Ваши пункты — ниже; каждый проверяется «да/нет».','Стандартты тармақтарды әкімші өлшеммен бірге қосады. Сіздің тармақтарыңыз — төменде; әрқайсысы «иә/жоқ» тексеріледі.','The admin adds the standard items together with the size. Your items are below; each is a yes/no check.'):T('По нему вы примете работу: каждый пункт проверяется «да/нет».','Жұмысты осы бойынша қабылдайсыз: әр тармақ «иә/жоқ» тексеріледі.','You accept the work against it: every item is a yes/no check.'))}</p>
 <ol class="bb-checklist">${stdRows}${own}</ol>
 ${st.criteria.length<maxCriteria()?`<button type="button" class="bb-link bb-add" data-bb-add-criterion>${ico('plus')}${esc(T('Добавить пункт','Тармақ қосу','Add an item'))}</button>`:''}</section>`;
}
function consents(){
 const copy=window.SBApp?.consentCopy;
 if(!copy)return '';
 return `<section class="bb-section bb-consents-sec"><h4 id="bb-consents-h">${esc(T('Согласие для этого заказа','Осы тапсырысқа келісім','Consent for this order'))}</h4><fieldset class="bb-consents" data-consents aria-labelledby="bb-consents-h">
 <div class="bb-check-row"><input type="checkbox" id="bb-consent-rules" data-bb-consent="rules" ${st.consents.rules?'checked':''}><label for="bb-consent-rules">${esc(copy.rules(st.custom))}</label></div></fieldset>
 <p class="bb-muted bb-docs-note">${esc(copy.profileDocs())}: ${copy.docsLinks()}</p></section>`;
}
// Materials: a link, a DEMO file (only its name is kept) or "after the choice". Nothing is uploaded.
function materials(){
 const m=st.materials||(st.materials={kind:'later',value:'',note:''});
 const opt=(kind,label)=>`<label class="bb-mat-opt ${m.kind===kind?'is-selected':''}"><input type="radio" id="bb-matkind-${kind}" name="bb-mat-kind" value="${kind}" data-bb-mat-kind ${m.kind===kind?'checked':''}><span>${esc(label)}</span></label>`;
 const detail=m.kind==='link'?`<div class="bb-field"><label for="bb-mat-link">${esc(T('Ссылка на исходные данные','Бастапқы деректерге сілтеме','Link to the source data'))}</label><input id="bb-mat-link" type="url" inputmode="url" maxlength="300" placeholder="https://" data-bb-mat="value" value="${esc(m.value)}"></div>`
  :m.kind==='file'?`<div class="bb-field"><label for="bb-mat-file">${esc(T('Файл с исходными данными · DEMO','Бастапқы деректер файлы · DEMO','Source data file · DEMO'))}</label><input id="bb-mat-file" type="file" data-bb-mat-file aria-describedby="bb-mat-file-hint">${m.value?`<p class="bb-mat-name" data-bb-mat-name>${esc(m.value)} <span class="ck-demo">DEMO</span></p>`:''}<small class="bb-hint" id="bb-mat-file-hint">${esc(T('В демо файл не загружается: сохраняется только его имя.','Демода файл жүктелмейді: тек атауы сақталады.','In the demo the file is not uploaded: only its name is kept.'))}</small></div>`
  :`<p class="bb-muted">${esc(T('Исполнитель получит материалы в журнале заказа после того, как вы его выберете.','Орындаушы материалдарды сіз оны таңдағаннан кейін тапсырыс журналында алады.','The performer gets the materials in the order journal after you choose them.'))}</p>`;
 return `<section class="bb-section bb-materials" aria-labelledby="bb-mat-h"><h4 id="bb-mat-h">${esc(T('Материалы','Материалдар','Materials'))}</h4>
 <p class="bb-sub">${esc(T('Исходный файл, прайс или выгрузка. Их увидит только выбранный исполнитель и администратор. Без паролей и персональных данных.','Бастапқы файл, прайс не жүктеме. Оларды тек таңдалған орындаушы мен әкімші көреді. Құпиясөз бен жеке деректерсіз.','The source file, price list or export. Only the chosen performer and the admin see them. No passwords or personal data.'))}</p>
 <div class="bb-mat-opts" role="radiogroup" aria-labelledby="bb-mat-h">${opt('link',T('Ссылка','Сілтеме','Link'))}${opt('file',T('Файл · DEMO','Файл · DEMO','File · DEMO'))}${opt('later',T('Передам после выбора исполнителя','Орындаушы таңдалғаннан кейін беремін','I will pass them after choosing a performer'))}</div>
 ${detail}
 ${m.kind==='later'?'':`<div class="bb-field"><label for="bb-mat-note">${esc(T('Что в материалах — необязательно','Материалдарда не бар — міндетті емес','What is in the materials (optional)'))}</label><input id="bb-mat-note" maxlength="300" data-bb-mat="note" value="${esc(m.note)}"></div>`}</section>`;
}
function viewReview(){
 const r=st.result,srv=service(st.sid),scope=scopeCheck();
 const assumptions=st.assumptions.map((a,index)=>`<li><input aria-label="${esc(T('Допущение','Болжам','Assumption')+' '+(index+1))}" data-bb-assumption="${index}" maxlength="${E().LIMITS.line}" value="${esc(a)}"><button type="button" class="bb-icon-btn" data-bb-remove-assumption="${index}" aria-label="${esc(T('Удалить допущение','Болжамды жою','Remove assumption')+' '+(index+1))}">${ico('x')}</button></li>`).join('');
 return `<div class="bb-review-head"><p class="bb-eyebrow">${esc(loc(srv?.title))} · <button type="button" class="bb-link" data-bb-back>${esc(T('изменить','өзгерту','change'))}</button></p><h3 class="bb-h" tabindex="-1">${esc(T('Проверьте и опубликуйте','Тексеріп, жариялаңыз','Check and publish'))}</h3>
 <p class="bb-honest"><span class="bb-glyph">${tpl()}</span>${esc(T('Собрано по шаблону категории. Всё можно изменить — публикуете вы.','Санат үлгісі бойынша жиналды. Бәрін өзгертуге болады — жариялайтын өзіңіз.','Built from the category template. Everything is editable; you publish.'))}</p></div>
 ${notice()}
 <section class="bb-section"><div class="bb-field"><label for="bb-title-input">${esc(T('Название','Атауы','Title'))}</label><input id="bb-title-input" data-bb-result="title" maxlength="130" value="${esc(r.title)}"></div>
  <div class="bb-field"><label for="bb-brief-input">${esc(T('Что сделать — для исполнителя','Не істеу керек — орындаушыға','What to do — for the performer'))}</label><textarea id="bb-brief-input" data-bb-result="brief" data-bb-grow rows="4" maxlength="3500">${esc(r.brief)}</textarea></div></section>
 <section class="bb-section" aria-labelledby="bb-size-h"><h4 id="bb-size-h">${esc(T('Размер и цена','Өлшемі мен бағасы','Size and price'))}</h4>${sizeBlock(srv,scope)}${scopeFields(scope)}
  <p class="bb-muted bb-price-note">${esc(T('Цену внутри диапазона и срок предложат исполнители в откликах. Платите после выбора · DEMO.','Диапазон ішіндегі баға мен мерзімді орындаушылар өтінімде ұсынады. Таңдағаннан кейін төлейсіз · DEMO.','Performers offer a price within the range and a deadline. You pay after choosing · DEMO.'))}</p></section>
 ${checklist()}
 ${materials()}
 ${st.assumptions.length||st.excluded?.length?`<details class="bb-more"><summary>${esc(T(`Допущения брифа (${st.assumptions.length})`,`Бриф болжамдары (${st.assumptions.length})`,`Brief assumptions (${st.assumptions.length})`))}</summary><ul class="bb-assumptions">${assumptions}</ul></details>`:''}
 <details class="bb-more bb-context"><summary>${esc(T('Контекст для исполнителя — необязательно','Орындаушыға контекст — міндетті емес','Context for the performer — optional'))}</summary>
  <div class="bb-field"><label for="bb-goal">${esc(T('Цель и контекст','Мақсат пен контекст','Goal and context'))}</label><input id="bb-goal" data-bb-result="goal" maxlength="200" value="${esc(r.goal)}"></div>
  <div class="bb-field"><label for="bb-audience">${esc(T('Для кого делаем','Кімге арналған','Who is this for?'))}</label><input id="bb-audience" data-bb-result="audience" maxlength="200" value="${esc(r.audience)}"></div>
  <div class="bb-field"><label for="bb-deliverable">${esc(T('Формат и объём результата','Нәтиженің форматы мен көлемі','Output format and scope'))}</label><input id="bb-deliverable" data-bb-result="deliverable" maxlength="200" value="${esc(r.deliverable)}"></div>
 </details>
 ${consents()}`;
}
function footer(){
 const back=['clarify','review','outside'].includes(st.step)?`<button type="button" class="btn btn-line" data-bb-back>${esc(T('Назад','Артқа','Back'))}</button>`:'';
 let primary='';
 if(st.step==='describe')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-next ${String(st.text).trim().length<15?'aria-disabled="true"':''}>${esc(T('Дальше','Әрі қарай','Next'))}${ico('arrow')}</button>`;
 else if(st.step==='clarify')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-next>${esc(T('Показать бриф','Брифті көрсету','Show the brief'))}${ico('arrow')}</button>`;
 else if(st.step==='review')primary=`<button type="button" class="btn btn-primary bb-primary bb-publish" data-bb-next>${esc(T('Опубликовать','Жариялау','Publish'))}</button>`;
 else if(st.step==='outside')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-catalog>${esc(T('Открыть каталог','Каталогты ашу','Open the catalogue'))}</button>`;
 const manualLink=['describe','clarify','review'].includes(st.step)?`<button type="button" class="bb-link" data-bb-manual>${esc(T('Заполнить вручную','Қолмен толтыру','Fill in manually'))}</button>`:'';
 return `<div class="bb-foot-left">${manualLink}</div><div class="bb-foot-right">${back}${primary}</div>`;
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
 root.innerHTML=`<div class="bb-overlay" data-bb-backdrop><section class="bb-shell is-${st.step}" role="dialog" aria-modal="true" aria-labelledby="bb-title">
 <header class="bb-top"><span class="bb-glyph">${tpl()}</span><div class="bb-brand"><h2 id="bb-title">${esc(T('Новая задача','Жаңа тапсырма','New task'))}</h2><p class="bb-mode is-demo">${esc(T('Помощник по брифу · по шаблону','Бриф көмекшісі · үлгі бойынша','Brief assistant · template-based'))}</p></div><button type="button" class="bb-icon-btn bb-close" data-bb-close aria-label="${esc(T('Закрыть','Жабу','Close'))}">${ico('x')}</button></header>
 ${stepper()}
 <main class="bb-main" id="bb-main">${mainView()}</main>
 <footer class="bb-foot" id="bb-foot">${footer()}</footer></section></div>`;
 grow();
}
function grow(scope=document.getElementById('bb-root')){scope?.querySelectorAll('textarea[data-bb-grow]').forEach(fit);}
function fit(area){if(!area||area.offsetParent===null)return;area.style.height='auto';area.style.height=Math.min(area.scrollHeight+2,420)+'px';}
function renderLive(){
 const foot=document.getElementById('bb-foot');if(foot&&st.step==='describe'){const next=foot.querySelector('[data-bb-next]');if(next)next.toggleAttribute('aria-disabled',String(st.text).trim().length<15);}
 const count=document.getElementById('bb-count');if(count)count.textContent=String(st.text).length+' / '+E().LIMITS.text;
}
function rerenderKeepFocus(){
 const active=document.activeElement;
 const key=active&&(active.id||null);
 const pos=active&&'selectionStart' in active?active.selectionStart:null;
 const scroll=document.getElementById('bb-main')?.scrollTop||0;
 render();
 const main=document.getElementById('bb-main');if(main)main.scrollTop=scroll;
 if(key){const next=document.getElementById(key);if(next){next.focus({preventScroll:true});if(pos!==null)try{next.setSelectionRange(pos,pos);}catch{}}}
}
function focusHeading(){requestAnimationFrame(()=>{const h=document.querySelector('#bb-main .bb-h');h?.focus({preventScroll:true});document.getElementById('bb-main')?.scrollTo?.({top:0});});}
function focusFirstError(qid){requestAnimationFrame(()=>{
 const target=qid?(document.getElementById(qid.startsWith('bb-')?qid:'bb-q-'+qid)):document.querySelector('#bb-main [aria-invalid="true"]')||(st.step==='describe'?document.getElementById('bb-text'):null);
 const el=target||document.getElementById('bb-error');
 el?.closest('details')?.setAttribute('open','');
 el?.focus({preventScroll:true});el?.scrollIntoView?.({block:'center'});
});}

/* ---------- Open / close ---------- */
function openBuilder(options={}){
 const uid=window.SBApp?.uid?.();
 const user=uid&&window.SBData.user(uid);
 if(!user||user.role!=='business'){
  window.SBApp.open('account',{role:'business',order:{builder:true,text:String(options.text||'').slice(0,E().LIMITS.text),sid:options.sid,level:options.level}});
  return;
 }
 if(window.SBApp.close)window.SBApp.close();
 const text=String(options.text||'').trim();
 if(text||options.sid||!['clarify','review'].includes(st.step)){st=fresh();st.text=text.slice(0,E().LIMITS.text);st.hint=E().SERVICES.includes(options.sid)?options.sid:null;st.levelHint=E().LEVELS.includes(options.level)?options.level:null;}
 lastFocus=document.activeElement;
 open=true;document.body.classList.add('bb-open');
 // Phones: the back gesture closes the assistant instead of leaving the page.
 if(window.matchMedia?.('(max-width:760px)').matches&&!history.state?.sbBrief){try{history.pushState({...(history.state||{}),sbBrief:true},'',location.href);}catch(error){}}
 render();
 if(options.autostart&&st.text.trim().length>=15){analyze();return;}
 requestAnimationFrame(()=>{const target=document.getElementById(st.step==='describe'?'bb-text':'bb-main');target?.focus({preventScroll:true});});
}
let closingFromHistory=false;
window.addEventListener('popstate',event=>{if(open&&!event.state?.sbBrief){closingFromHistory=true;try{close(true);}finally{closingFromHistory=false;}}});
function close(keepState=false,handoff=''){
 if(!open)return;
 open=false;cancelRun();
 document.body.classList.remove('bb-open');
 if(rootEl)rootEl.innerHTML='';
 if(!closingFromHistory&&history.state?.sbBrief){
  // Handing over to the manual form or another page: the assistant's history entry is reused instead of going back.
  if(handoff){const {sbBrief,...rest}=history.state;try{history.replaceState(handoff==='modal'?{...rest,sbOverlay:true}:rest,'',location.href);}catch(error){}}
  else history.back();
 }
 if(!keepState&&st.busy)st=fresh();
 if(st.busy){st.busy=false;st.step=st.result?'review':st.sid?'clarify':'describe';}
 if(!handoff&&lastFocus&&document.body.contains(lastFocus))lastFocus.focus({preventScroll:true});
}

/* ---------- Entry component for pages ---------- */
function entryCard(variant='dashboard'){
 const compact=variant==='catalog';
 return `<section class="bb-entry ${compact?'is-compact':''}" aria-labelledby="bb-entry-${variant}">
 <div class="bb-entry-copy"><p class="bb-entry-badge"><span class="bb-glyph">${tpl()}</span>${esc(T('Помощник по брифу · по шаблону','Бриф көмекшісі · үлгі бойынша','Brief assistant · template-based'))}</p><h2 id="bb-entry-${variant}">${esc(compact?T('Не знаете, какая категория нужна? Опишите задачу','Қай санат керек екенін білмейсіз бе? Тапсырманы сипаттаңыз','Not sure which category you need? Describe the task'):T('Опишите задачу — бриф и чек-лист соберём по шаблону','Тапсырманы сипаттаңыз — бриф пен чек-листті үлгі бойынша жинаймыз','Describe the task: we build the brief and checklist from a template'))}</h2></div>
 <form class="bb-entry-form" data-bb-entry><label class="sr-only" for="bb-entry-input-${variant}">${esc(T('Описание задачи','Тапсырма сипаттамасы','Task description'))}</label><textarea id="bb-entry-input-${variant}" name="need" rows="2" maxlength="1000" placeholder="${esc(T('Например: привести в порядок прайс-лист на 120 позиций и добавить наценку','Мысалы: 120 позициялық прайс-парақты ретке келтіріп, үстеме баға қосу','For example: clean up a 120-item price list and add a markup'))}"></textarea><button class="btn btn-primary" type="submit">${ico('arrow')}${esc(T('Собрать бриф','Бриф жинау','Build the brief'))}</button></form>
 ${compact?'':`<div class="bb-chips is-entry"><span>${esc(T('Например:','Мысалы:','For example:'))}</span>${examples().slice(0,3).map((text,index)=>`<button type="button" class="bb-chip" data-bb-entry-example="${index}">${esc(text)}</button>`).join('')}</div>`}
 </section>`;
}

/* ---------- Events ---------- */
function onInput(event){
 const target=event.target;
 if(!open||!target.closest('#bb-root'))return;
 if(target.matches('textarea[data-bb-grow]'))fit(target);
 if(target.dataset.bbField==='text'){st.text=target.value.slice(0,E().LIMITS.text);if(st.error){st.error=null;target.removeAttribute('aria-invalid');document.getElementById('bb-error')?.remove();}renderLive();return;}
 if(target.dataset.bbAnswer){st.answers[target.dataset.bbAnswer]=target.value;if(st.error){st.error=null;document.getElementById('bb-error')?.remove();}target.closest('.bb-q')?.querySelectorAll('[data-bb-chip]').forEach(chip=>{const on=chip.dataset.value===target.value.trim();chip.classList.toggle('is-selected',on);chip.setAttribute('aria-pressed',String(on));});return;}
 if(!st.result)return;
 if(target.dataset.bbResult){st.result[target.dataset.bbResult]=target.value;st.edited=true;return;}
 if(target.dataset.bbScope){
  const key=target.dataset.bbScope;st.result.fields[key]=target.value.trim();st.edited=true;
  clearTimeout(onInput.t);onInput.t=setTimeout(()=>{if(open&&st.step==='review'){const before=st.recommended;const fit2=E().levelFor(st.sid,st.result.fields);st.recommended=fit2.level||before;rerenderKeepFocus();}},500);
  return;
 }
 if(target.dataset.bbCriterion!==undefined){const c=st.criteria[+target.dataset.bbCriterion];if(c){c.text=target.value;c.edited=true;st.edited=true;const li=target.closest('li');const tag=li?.querySelector('.bb-tag');if(tag&&!tag.classList.contains('is-user')){tag.className='bb-tag is-user';tag.textContent=T('ваш','сіздікі','yours');}li?.classList.add('is-edited');}return;}
 if(target.dataset.bbMat){st.materials[target.dataset.bbMat]=target.value;return;}
 if(target.dataset.bbAssumption!==undefined){st.assumptions[+target.dataset.bbAssumption]=target.value;st.edited=true;return;}
}
function onChange(event){
 const target=event.target;
 if(!open||!target.closest('#bb-root'))return;
 if(target.matches('[data-bb-level]')){st.level=target.value;refreshCriteria();rerenderKeepFocus();announce(T(`Размер ${st.level}`,`${st.level} өлшемі`,`Size ${st.level}`));return;}
 if(target.matches('input[type="radio"][data-bb-answer]')){st.answers[target.dataset.bbAnswer]=target.value;rerenderKeepFocus();return;}
 if(target.matches('[data-bb-mat-kind]')){st.materials.kind=target.value;st.materials.value='';if(st.error){st.error=null;}rerenderKeepFocus();return;}
 if(target.matches('[data-bb-mat-file]')){const file=target.files?.[0];st.materials.value=file?String(file.name).slice(0,120):'';rerenderKeepFocus();announce(file?T('Файл выбран: ','Файл таңдалды: ','File chosen: ')+file.name:'');return;}
 if(target.matches('[data-bb-consent]')){st.consents[target.dataset.bbConsent]=target.checked;if(st.error){st.error=null;document.getElementById('bb-error')?.remove();}return;}
}
function onClick(event){
 const entryExample=event.target.closest('[data-bb-entry-example]');
 if(entryExample){const form=entryExample.closest('.bb-entry');const input=form?.querySelector('textarea');if(input){input.value=examples()[+entryExample.dataset.bbEntryExample]||'';input.focus();}return;}
 const opener=event.target.closest('[data-bb-open]');
 if(opener){event.preventDefault();event.stopPropagation();openBuilder({sid:opener.dataset.bbSid,level:opener.dataset.bbLevel,text:opener.dataset.bbText});return;}
 if(!open)return;
 const el=event.target.closest('#bb-root [data-bb-close],#bb-root [data-bb-cancel],#bb-root [data-bb-back],#bb-root [data-bb-next],#bb-root [data-bb-example],#bb-root [data-bb-service],#bb-root [data-bb-chip],#bb-root [data-bb-change-service],#bb-root [data-bb-manual],#bb-root [data-bb-catalog],#bb-root [data-bb-add-criterion],#bb-root [data-bb-remove-criterion],#bb-root [data-bb-remove-assumption],#bb-root [data-bb-pick-level],#bb-root [data-bb-make-custom],#bb-root [data-bb-uncustom]');
 if(!el){if(event.target.matches('[data-bb-backdrop]'))close(true);return;}
 const d=el.dataset;
 if('bbClose' in d){close(true);return;}
 if('bbCancel' in d){cancelRun();st.busy=false;st.step=st.result?'review':st.sid?'clarify':'describe';render();focusHeading();return;}
 if('bbBack' in d){st.error=null;st.notice=null;if(st.step==='review'){st.step='clarify';st.showServices=!st.ambiguous;}else st.step='describe';render();focusHeading();return;}
 if('bbNext' in d){
  if(el.getAttribute('aria-disabled')==='true'){st.error=T('Опишите задачу хотя бы одним предложением (от 15 символов).','Тапсырманы кемінде бір сөйлеммен сипаттаңыз (15 таңбадан).','Describe the task in at least one sentence (15+ characters).');render();focusFirstError();return;}
  if(st.step==='describe')analyze();else if(st.step==='clarify'){if(st.ambiguous&&!st.picked){st.error=T('Выберите один из вариантов.','Нұсқалардың бірін таңдаңыз.','Choose one of the options.');render();focusFirstError();return;}compose();}else if(st.step==='review')publish();return;
 }
 if('bbExample' in d){st.text=examples()[+d.bbExample]||'';st.error=null;render();const t=document.getElementById('bb-text');t?.focus();t?.setSelectionRange(t.value.length,t.value.length);return;}
 if('bbService' in d){setService(d.bbService);st.picked=true;st.showServices=false;st.reason='';st.error=null;st.result=null;render();requestAnimationFrame(()=>{const first=document.querySelector('#bb-main .bb-questions input,#bb-main .bb-questions textarea')||document.querySelector('#bb-root [data-bb-next]');first?.focus({preventScroll:true});});announce(T('Категория: ','Санат: ','Category: ')+serviceTitle(st.sid));return;}
 if('bbChangeService' in d){st.showServices=!st.showServices;render();return;}
 if('bbChip' in d){st.answers[d.bbChip]=d.value;if(st.error){st.error=null;}rerenderKeepFocus();return;}
 if('bbManual' in d){manual();return;}
 if('bbCatalog' in d){close(false,'nav');st=fresh();window.SBApp.navigate('catalog');return;}
 if('bbAddCriterion' in d){if(st.criteria.length>=maxCriteria())return;st.criteria.push({text:'',source:'user',edited:true});rerenderKeepFocus();requestAnimationFrame(()=>document.getElementById('bb-crit-'+(st.criteria.length-1))?.focus());return;}
 if('bbRemoveCriterion' in d){st.criteria.splice(+d.bbRemoveCriterion,1);st.edited=true;rerenderKeepFocus();announce(T('Пункт удалён','Тармақ жойылды','Item removed'));return;}
 if('bbRemoveAssumption' in d){st.assumptions.splice(+d.bbRemoveAssumption,1);st.edited=true;rerenderKeepFocus();return;}
 if('bbPickLevel' in d){st.level=d.bbPickLevel;st.error=null;refreshCriteria();render();announce(T(`Выбран размер ${st.level}`,`${st.level} өлшемі таңдалды`,`Size ${st.level} selected`));return;}
 if('bbMakeCustom' in d){st.custom=true;st.error=null;refreshCriteria();render();return;}
 if('bbUncustom' in d){st.custom=false;st.level=st.recommended||'M';refreshCriteria();render();return;}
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
 if(document.querySelector('#policy-dialog[open]'))return;
 if(event.key==='Escape'){event.stopPropagation();close(true);return;}
 if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){const next=document.querySelector('#bb-root [data-bb-next]');if(next){event.preventDefault();next.click();}return;}
 if(event.key==='Tab'){
  const stops=[...document.querySelectorAll('#bb-root :is(button,a[href],input:not(.sr-only),select,textarea,summary,[tabindex]:not([tabindex="-1"])),#bb-root label.bb-choice input,#bb-root label.bb-size input')].filter(el=>!el.disabled&&(el.getClientRects().length||el.closest('label')?.getClientRects().length));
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
 window.addEventListener('resize',()=>{if(open)grow();});
}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();}

window.SBBriefAssistant={open:openBuilder,close,entryCard,isOpen:()=>open,checkHealth,state:()=>st};
})();
