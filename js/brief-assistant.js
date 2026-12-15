/* SkillBridge brief assistant — the one flow to publish a task («Новая задача»).
   Describe → at most two clarifying questions (the category, when the words fit two) → review the brief,
   the size, the checklist and the materials → publish. Template mode: the brief comes from category templates;
   the assistant never sets the price, the client ticks the consent and publishes. No draft is saved on the way. */
(function(){
'use strict';
const E=()=>window.SBBriefEngine;
const lang=()=>window.SBStorage?.state()?.settings?.language||'ru';
const T=(ru,kz,en)=>lang()==='en'?en:lang()==='kz'?kz:ru;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico=name=>window.SBUI?.ico?window.SBUI.ico(name):'';
const loc=value=>window.SBUI?.loc?window.SBUI.loc(value):value?.ru||value;
const service=sid=>window.SBData?.service(sid);
const config=()=>window.SBModel.config;
const glyph=()=>ico('brief');

const examples=()=>[
 T('Привести в порядок прайс-лист на 120 позиций в Excel, добавить наценку 25 % и колонку с остатками','Excel-дегі 120 позициялық прайс-парақты ретке келтіру, 25 % үстеме баға мен қалдық бағанын қосу','Clean up a 120-item price list in Excel, add a 25% markup and a stock column'),
 T('Найти 20 поставщиков упаковки в Алматы и собрать их цены, минимальную партию и доставку','Алматыдағы 20 қаптама жеткізушісін тауып, бағасын, ең аз партиясын және жеткізу шарттарын жинау','Find 20 packaging suppliers in Almaty with their prices, minimum order and delivery terms'),
 T('Сравнить цены и акции на 40 товаров у 3 конкурентов на Kaspi','Kaspi-дағы 3 бәсекелестің 40 тауар бойынша бағасы мен акцияларын салыстыру','Compare prices and promotions for 40 products at 3 competitors on Kaspi'),
 T('Заполнить 25 карточек товаров для Kaspi на русском и казахском','Kaspi үшін орыс және қазақ тілдерінде 25 тауар карточкасын толтыру','Fill in 25 product cards for Kaspi in Russian and Kazakh')
];

/* ---------- State ---------- */
const fresh=()=>({step:'describe',text:'',hint:null,levelHint:null,sid:null,custom:false,reason:'',outside:null,fields:{},questions:[],answers:{},extra:[],columns:'',result:null,level:null,recommended:null,criteria:[],assumptions:[],alternatives:[],ambiguous:false,picked:false,consents:{rules:false},materials:{kind:'later',value:'',note:''},notice:null,error:null,busy:false,edited:false,phase:0});
let st=fresh();
let open=false,lastFocus=null,timer=null,runId=0;
/* Each analyse/compose run gets a token; Cancel, close and a new run invalidate older ones. */
const stale=run=>run!==runId;
function cancelRun(){runId++;}
/* Template mode only: kept for callers that ask whether a model is online. */
const health={checked:0,ai:false,reason:'template',model:null};
function checkHealth(){return Promise.resolve(health);}
const maxCriteria=()=>config().clientCriteria?.max||6;
const errorText=code=>({
 pii_detected:T('Уберите из описания персональные данные: телефоны, e-mail, ИИН, номера карт и пароли.','Сипаттамадан дербес деректерді алып тастаңыз: телефон, e-mail, ЖСН, карта нөмірі және құпиясөз.','Remove personal data from the description: phone numbers, e-mails, IINs, card numbers and passwords.')
})[code]||T('Не получилось. Попробуйте ещё раз.','Болмады. Қайталап көріңіз.','That did not work. Please try again.');

/* ---------- Flow ---------- */
function startPhases(){clearInterval(timer);st.phase=0;timer=setInterval(()=>{if(st.phase<2){st.phase++;renderMain();}},260);}
function stopPhases(){clearInterval(timer);timer=null;}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const MIN_ANALYZE=700,MIN_COMPOSE=600;

async function analyze(){
 const text=String(st.text||'').trim();
 st.error=null;st.notice=null;
 if(text.length<15){st.error=T('Опишите задачу хотя бы одним предложением (от 15 символов).','Тапсырманы кемінде бір сөйлеммен сипаттаңыз (15 таңбадан).','Describe the task in at least one sentence (15+ characters).');render();focusFirstError();return;}
 if(E().privacy(text)){st.error=errorText('pii_detected');render();focusFirstError();return;}
 const run=++runId;
 Object.assign(st,{step:'analyzing',busy:true,questions:[],answers:{},result:null,fields:{},extra:[],columns:'',outside:null,custom:false,alternatives:[],ambiguous:false,picked:false,consents:{rules:false},materials:{kind:'later',value:'',note:''}});
 render();startPhases();
 const started=Date.now();
 const c=E().classify(text);
 const hinted=st.hint&&E().SERVICES.includes(st.hint)&&!c.outside;
 const sid=hinted?st.hint:c.sid;
 const wait=MIN_ANALYZE-(Date.now()-started);if(wait>0)await sleep(wait);
 if(stale(run))return;
 stopPhases();st.busy=false;
 if(c.outside&&!hinted){Object.assign(st,{step:'outside',outside:E().outsideReason(c.outside,lang())});render();focusHeading();return;}
 // Two category alternatives when the words fit both: the client picks, the engine never decides silently.
 st.alternatives=hinted?[]:(c.alternatives||[]).filter(id=>E().SERVICES.includes(id)).slice(0,2);
 st.ambiguous=!hinted&&(c.ambiguous===true||!sid)&&st.alternatives.length===2;
 st.reason='';
 setService(st.ambiguous?null:sid);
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
function readAnswers(){const out={};for(const q of st.questions){const value=String(st.answers[q.id]??'').trim();if(value)out[q.id]=value;}return out;}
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
 st.step='composing';st.busy=true;render();startPhases();
 const started=Date.now();
 const result=E().composeDemo({sid:st.sid,text:st.text,fields:st.fields,extra:st.extra,columns:st.columns,lang:lang()});
 const wait=MIN_COMPOSE-(Date.now()-started);if(wait>0)await sleep(wait);
 if(stale(run))return;
 stopPhases();st.busy=false;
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
 st.edited=false;st.step='review';
 render();focusHeading();
 announce(T('Бриф готов. Проверьте чек-лист и опубликуйте.','Бриф дайын. Чек-листті тексеріп, жариялаңыз.','Brief ready. Check the checklist and publish.'));
}
/* The client's criteria never repeat a standard item of the chosen size; called again whenever the size changes. */
function refreshCriteria(){
 const level=st.custom?null:st.level,kept=[],out=[];
 for(const c of st.criteria){
  if(!String(c.text||'').trim()){out.push(c);continue;}
  const next=E().dedupeCriteria(st.sid,level,[...kept,c.text],lang());
  if(next.length===kept.length+1){kept.push(c.text);out.push(c);}
 }
 st.criteria=out.slice(0,maxCriteria());
}
function standardItems(){if(!st.sid||st.custom)return [];return E().standardCriteria(st.sid,st.level,lang());}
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
 const r=st.result;st.error=null;
 if(!r)return;
 const title=String(r.title||'').trim(),body=String(r.brief||'').trim();
 if(title.length<5||title.length>130)return fail(T('Название: от 5 до 130 символов.','Атауы: 5–130 таңба.','Title: 5–130 characters.'),'bb-title-input');
 if(body.length<25)return fail(T('«Что сделать — для исполнителя»: минимум 25 символов.','«Не істеу керек — орындаушыға»: кемінде 25 таңба.','“What to do — for the performer”: at least 25 characters.'),'bb-brief-input');
 const scope=scopeCheck();
 if(!scope.ok)return fail(scope.required?T('Заполните обязательные параметры результата.','Нәтиженің міндетті параметрлерін толтырыңыз.','Fill in the required deliverable details.'):T('Объём не помещается в выбранный размер. Выберите рекомендованный размер или уменьшите объём.','Көлем таңдалған өлшемге сыймайды. Ұсынылған өлшемді таңдаңыз немесе көлемді азайтыңыз.','The scope does not fit the selected size. Choose the recommended size or reduce the scope.'));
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
  o=window.SBData.createOrder(uid,{pilotSession:window.SBApp.pilotSession?.(),serviceId:st.sid,custom:st.custom===true,level:st.custom?'M':st.level,materialsReady:true,materialsRights:true,caseRules:true,documentsAccepted:true,scopeAccepted:st.custom===true,title:values.title,brief:values.brief,briefDetails:{goal:values.goal||'',audience:values.audience||'',deliverables:values.deliverables||'',materials:'',acceptance:values.acceptance||''},structuredBrief:structured,notes:values.notes||'',assist,materials:{kind:mat.kind,value:String(mat.value||'').trim(),note:String(mat.note||'').trim()}});
 }catch(error){return fail(String(error?.message||error));}
 close(true,'nav');st=fresh();
 window.SBApp.navigate('order-detail',o.id);
 const id=window.SBUI.orderDisplayId(o.id);
 const until=o.offersUntil?window.SBUI.dueText(o.offersUntil):'';
 const msg=o.status==='open_for_performers'
  ?(until?T(`${id} опубликован. Отклики с ценой и сроком придут ${until}.`,`${id} жарияланды. Бағасы мен мерзімі бар өтінімдер ${until} келеді.`,`${id} is published. Offers with a price and a deadline arrive ${until}.`):T(`${id} опубликован. Исполнители пришлют отклики с ценой и сроком.`,`${id} жарияланды. Орындаушылар бағасы мен мерзімі бар өтінім жібереді.`,`${id} is published. Performers will send offers with a price and a deadline.`))
  :o.status==='quote_pending'?T(`${id} отправлен: размер предложит администратор.`,`${id} жіберілді: өлшемді әкімші ұсынады.`,`${id} is sent: the admin will propose the size.`)
  :T(`${id} отправлен на проверку брифа администратору.`,`${id} әкімшіге бриф тексеруіне жіберілді.`,`${id} is sent to the admin for a brief check.`);
 window.SBApp.toast?.(msg);
 requestAnimationFrame(()=>{window.scrollTo?.({top:0});const h1=document.querySelector('#app h1');if(h1){h1.setAttribute('tabindex','-1');h1.focus({preventScroll:true});}});
}
/* "Заполнить вручную": the production order form, prefilled with the typed text; nothing is saved as a draft. */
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
const stepIndex=()=>({describe:0,analyzing:0,outside:0,clarify:1,composing:1,review:2})[st.step]??0;
function modeBadge(){return `<span class="bb-mode is-demo"><i></i>${esc(T('Режим шаблонов','Үлгі режимі','Template mode'))}</span>`;}
function stepper(){
 const labels=[T('Задача','Тапсырма','Task'),T('Уточнения','Нақтылау','Clarify'),T('Проверка','Тексеру','Review')];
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
 <p class="bb-lead">${esc(T('Помощник подберёт категорию по шаблону, задаст не больше двух вопросов и соберёт бриф с чек-листом приёмки. Цену и срок предложат исполнители, платите после выбора.','Көмекші үлгі бойынша санатты таңдап, екі сұрақтан аспайтын нақтылау қояды және қабылдау чек-лисі бар бриф жинайды. Баға мен мерзімді орындаушылар ұсынады, таңдағаннан кейін төлейсіз.','The assistant picks the category from a template, asks at most two questions and builds the brief with an acceptance checklist. Performers offer the price and deadline; you pay after choosing.'))}</p>
 ${notice()}
 <div class="bb-prompt ${st.error?'has-error':''}">
  <label class="sr-only" for="bb-text">${esc(T('Описание задачи','Тапсырма сипаттамасы','Task description'))}</label>
  <textarea id="bb-text" data-bb-field="text" rows="5" maxlength="${E().LIMITS.text}" ${st.error?'aria-invalid="true" aria-describedby="bb-error"':''} placeholder="${esc(T('Например: привести в порядок прайс-лист на 120 позиций, добавить наценку 25 % и колонку с остатками','Мысалы: 120 позициялық прайс-парақты ретке келтіріп, 25 % үстеме баға мен қалдық бағанын қосу','For example: clean up a 120-item price list, add a 25% markup and a stock column'))}">${esc(st.text)}</textarea>
  <div class="bb-prompt-bar"><span class="bb-privacy">${ico('lock')}${esc(T('Без персональных данных, паролей и контактов','Дербес деректерсіз, құпиясөзсіз және байланыссыз','No personal data, passwords or contacts'))}</span><span class="bb-count" id="bb-count">${count} / ${E().LIMITS.text}</span></div>
 </div>
 <div class="bb-chips" role="group" aria-label="${esc(T('Примеры','Мысалдар','Examples'))}"><span>${esc(T('Попробуйте:','Байқап көріңіз:','Try:'))}</span>${examples().map((text,index)=>`<button type="button" class="bb-chip" data-bb-example="${index}">${esc(text)}</button>`).join('')}</div>
 <ul class="bb-promise">
  <li>${ico('search')}<div><strong>${esc(T('Подбор категории','Санатты таңдау','Category match'))}</strong><span>${esc(T('По шаблонам каталога SkillBridge','SkillBridge каталогының үлгілері бойынша','From the SkillBridge catalog templates'))}</span></div></li>
  <li>${ico('message')}<div><strong>${esc(T('До 2 вопросов','2 сұраққа дейін','Up to 2 questions'))}</strong><span>${esc(T('Только то, от чего зависит размер','Тек өлшемге әсер ететіні','Only what the size depends on'))}</span></div></li>
  <li>${ico('check')}<div><strong>${esc(T('Чек-лист приёмки','Қабылдау чек-листі','Acceptance checklist'))}</strong><span>${esc(T('Каждый пункт — проверка «да/нет»','Әр тармақ — «иә/жоқ» тексерісі','Every item is a yes/no check'))}</span></div></li>
 </ul>`;
}
function viewThinking(){
 const composing=st.step==='composing';
 const steps=composing?[T('Собираю ответы','Жауаптарды жинау','Collecting your answers'),T('Пишу описание задачи','Тапсырма сипаттамасын жазу','Writing the task description'),T('Собираю чек-лист приёмки','Қабылдау чек-лисін жинау','Building the acceptance checklist')]:[T('Подбираю шаблон категории по словам описания','Сипаттама сөздері бойынша санат үлгісін таңдау','Picking the category template from the words of the description'),T('Готовлю вопросы шаблона','Үлгі сұрақтарын дайындау','Preparing the template questions')];
 return `<div class="bb-thinking" aria-busy="true"><div class="bb-orb-wrap"><span class="bb-orb is-pulse">${glyph()}</span></div>
 <h3 class="bb-h" tabindex="-1">${esc(composing?T('Собираем бриф и чек-лист…','Бриф пен чек-лист жиналып жатыр…','Building the brief and checklist…'):T('Подбираем шаблон…','Үлгі таңдалып жатыр…','Picking a template…'))}</h3>
 <ol class="bb-pipeline">${steps.map((label,index)=>`<li class="${index<st.phase?'is-done':index===st.phase?'is-active':''}"><span>${index<st.phase?ico('check'):''}</span>${esc(label)}</li>`).join('')}</ol>
 <p class="bb-muted">${esc(T('Режим шаблонов: бриф собирается по шаблону категории','Үлгі режимі: бриф санат үлгісі бойынша құрастырылады','Template mode: the brief is built from the category template'))}</p></div>`;
}
function fieldLabel(sid,key){const def=window.SBBrief.fields[sid]?.find(([name])=>name===key);return def?T(def[1],def[2],def[3]):key;}
const serviceTitle=sid=>loc(service(sid)?.title)||sid;
function serviceCard(sid){
 const srv=service(sid);
 return `<span class="bb-service-icon">${ico(srv?.icon||'package')}</span><div><span class="bb-eyebrow">${esc(T('Категория по шаблону','Үлгі бойынша санат','Category from the template'))}</span><strong>${esc(loc(srv?.title))}</strong>${st.reason?`<p>${esc(st.reason)}</p>`:''}</div>`;
}
function serviceGrid(ids){
 const services=E().serviceSummary(lang()).filter(item=>!ids||ids.includes(item.id));
 return `<div class="bb-service-grid"${ids?' data-bb-alternatives':''} role="radiogroup" aria-label="${esc(T('Выберите категорию','Санатты таңдаңыз','Choose a category'))}">${services.map(item=>{const on=item.id===st.sid&&(!st.ambiguous||st.picked);return `<button type="button" role="radio" aria-checked="${on}" class="bb-service-option ${on?'is-selected':''}" data-bb-service="${item.id}">${ico(item.icon)}<span>${esc(item.title)}</span></button>`;}).join('')}</div>`;
}
function numberChips(q){
 const values=[...new Set(E().LEVELS.map(level=>window.SBBrief.limits[st.sid]?.[level]?.[q.fieldKey]).filter(value=>Number(value)>0))].sort((a,b)=>a-b).slice(0,3);
 if(!values.length)return '';
 return `<div class="bb-chips" role="group" aria-label="${esc(T('Частые значения','Жиі мәндер','Common values'))}">${values.map(value=>`<button type="button" class="bb-chip" data-bb-chip="${esc(q.id)}" data-value="${value}" aria-pressed="${String(st.answers[q.id]??'')===String(value)}">${value}</button>`).join('')}</div>`;
}
function viewClarify(){
 const ready=st.sid&&(!st.ambiguous||st.picked);
 const facts=ready?Object.entries(st.fields||{}).filter(([key,value])=>value&&!['topics','purpose','category','deliverable'].includes(key)&&String(value).length<=40).slice(0,3):[];
 const qs=ready?st.questions.map(q=>questionField(q)).join(''):'';
 const count=(st.ambiguous||!st.sid?1:0)+(ready?st.questions.length:0);
 const heading=st.ambiguous&&!st.picked?T('Это ближе к чему?','Бұл қайсысына жақын?','Which is it closer to?'):count>1?T('Два уточнения','Екі нақтылау','Two quick details'):count===1?T('Одно уточнение','Бір нақтылау','One quick detail'):T('Всё понятно','Бәрі түсінікті','All clear');
 let category;
 if(st.ambiguous)category=`<p class="bb-lead">${esc(T('Описание подходит к двум категориям. Выберите ту, что ближе, — вопросы подстроятся.','Сипаттама екі санатқа сәйкес келеді. Жақынын таңдаңыз — сұрақтар соған бейімделеді.','The description fits two categories. Pick the closer one and the questions will adapt.'))}</p>${serviceGrid(st.alternatives)}<details class="bb-change"><summary>${esc(T('Другая категория','Басқа санат','Another category'))}</summary>${serviceGrid()}</details>`;
 else if(st.sid)category=`<div class="bb-match">${serviceCard(st.sid)}<details class="bb-change"><summary>${esc(T('Другая категория','Басқа санат','Another category'))}</summary>${serviceGrid()}</details></div>`;
 else category=`<p class="bb-lead">${esc(T('Не удалось уверенно определить категорию. Выберите подходящую — вопросы подстроятся.','Санатты нақты анықтау мүмкін болмады. Сәйкесін таңдаңыз — сұрақтар соған бейімделеді.','We could not match a category with confidence. Pick one and the questions will adapt.'))}</p>${serviceGrid()}`;
 return `<h3 class="bb-h" tabindex="-1">${esc(heading)}</h3>
 ${notice()}
 ${category}
 ${st.custom?`<div class="bb-notice">${ico('info')}<span>${esc(T('Задача нестандартная: размер S, M или L предложит администратор. Бриф всё равно составим.','Тапсырма стандартты емес: S, M немесе L өлшемін әкімші ұсынады. Брифті бәрібір құрастырамыз.','This task is non-standard: an admin will propose the size S, M or L. We will still draft the brief.'))}</span></div>`:''}
 ${facts.length?`<div class="bb-facts"><span>${esc(T('Уже понятно из описания:','Сипаттамадан белгілі:','Already clear from your description:'))}</span>${facts.map(([key,value])=>`<span class="bb-fact"><b>${esc(fieldLabel(st.sid,key))}</b> ${esc(value)}</span>`).join('')}</div>`:''}
 ${qs?`<div class="bb-questions">${qs}</div>`:ready?`<p class="bb-muted">${esc(T('Всё необходимое уже есть в описании.','Қажеттінің бәрі сипаттамада бар.','Everything needed is already in your description.'))}</p>`:''}`;
}
function questionField(q){
 const id='bb-q-'+q.id,value=st.answers[q.id]??'';
 const label=`<label class="bb-q-label" for="${id}">${esc(q.text)}${q.required?' <span class="bb-req" aria-hidden="true">*</span>':''}</label>`;
 const hint=q.hint?`<small class="bb-hint">${esc(T('Размеры каталога: ','Каталог өлшемдері: ','Catalog sizes: ')+q.hint)}</small>`:'';
 let input='';
 if(q.kind==='choice'&&q.options?.length){
  input=`<div class="bb-options" role="radiogroup" aria-labelledby="${id}-legend">${q.options.map((option,index)=>`<label class="bb-option"><input type="radio" name="${id}" value="${esc(option)}" data-bb-answer="${esc(q.id)}" ${value===option?'checked':''} ${index===0?`id="${id}"`:''}><span>${esc(option)}</span></label>`).join('')}</div>`;
  return `<fieldset class="bb-q"><legend id="${id}-legend" class="bb-q-label">${esc(q.text)}${q.required?' <span class="bb-req" aria-hidden="true">*</span>':''}</legend>${input}</fieldset>`;
 }
 if(q.kind==='number')input=`<input id="${id}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-bb-answer="${esc(q.id)}" value="${esc(value)}" ${q.required?'required aria-required="true"':''} placeholder="${esc(T('Число','Сан','Number'))}">${numberChips(q)}`;
 else if(q.kind==='list')input=`<textarea id="${id}" rows="2" maxlength="${E().LIMITS.answer}" data-bb-answer="${esc(q.id)}" ${q.required?'required aria-required="true"':''} placeholder="${esc(T('Например: название, цена, минимальная партия, доставка, сайт','Мысалы: атауы, бағасы, ең аз партия, жеткізу, сайт','For example: name, price, minimum order, delivery, website'))}">${esc(value)}</textarea>`;
 else input=`<input id="${id}" type="text" maxlength="${E().LIMITS.answer}" data-bb-answer="${esc(q.id)}" value="${esc(value)}" ${q.required?'required aria-required="true"':''}>`;
 return `<div class="bb-q">${label}${input}${hint}</div>`;
}
function viewOutside(){
 return `<div class="bb-outside"><span class="bb-outside-icon">${ico('alert')}</span>
 <h3 class="bb-h" tabindex="-1">${esc(T('Это вне каталога SkillBridge','Бұл SkillBridge каталогынан тыс','This is outside the SkillBridge catalog'))}</h3>
 <p class="bb-lead">${esc(st.outside||'')}</p>
 <p class="bb-muted">${esc(T('Такую задачу мы не берём: честно выполнить её на платформе не получится. Измените описание или загляните в каталог.','Платформа адал орындай алмайтын тапсырысты жасамаймыз. Сипаттаманы өзгертіңіз немесе каталогты қараңыз.','We do not take this task: the platform cannot deliver it honestly. Change the description or browse the catalog.'))}</p>
 ${window.SBUI?.exclusions?window.SBUI.exclusions():''}</div>`;
}
function sourceTag(c){
 if(c.edited||c.source==='user')return `<span class="bb-tag is-user">${esc(T('ваш','сіздікі','yours'))}</span>`;
 return c.source==='client'?`<span class="bb-tag is-rec">${esc(T('из описания','сипаттамадан','from your words'))}</span>`:`<span class="bb-tag is-demo">${esc(T('по шаблону','үлгі бойынша','template'))}</span>`;
}
/* Flags only subjective wording: everything else is a countable or yes/no check. */
function measurable(text){return !/(качествен|красив|хорош|удобн|привлекат|стильн|профессионально|сапалы|әдемі|жақсы|ыңғайлы|high[- ]quality|beautiful|nice|good-looking|attractive|stylish|appealing)/i.test(text);}
function materials(){
 const m=st.materials||(st.materials={kind:'later',value:'',note:''});
 const opt=(kind,label)=>`<label class="bb-option"><input type="radio" id="bb-matkind-${kind}" name="bb-mat-kind" value="${kind}" data-bb-mat-kind ${m.kind===kind?'checked':''}><span>${esc(label)}</span></label>`;
 const detail=m.kind==='link'
  ?`<div class="bb-field"><label for="bb-mat-link">${esc(T('Ссылка на исходные данные','Бастапқы деректерге сілтеме','Link to the source data'))}</label><input id="bb-mat-link" type="url" inputmode="url" maxlength="300" placeholder="https://" data-bb-mat="value" value="${esc(m.value)}"></div>`
  :m.kind==='file'
   ?`<div class="bb-field"><label for="bb-mat-file">${esc(T('Файл с исходными данными · DEMO','Бастапқы деректер файлы · DEMO','Source data file · DEMO'))}</label><input id="bb-mat-file" type="file" data-bb-mat-file aria-describedby="bb-mat-file-hint">${m.value?`<p class="bb-muted" data-bb-mat-name>${ico('file')} ${esc(m.value)} · DEMO</p>`:''}<small class="bb-hint" id="bb-mat-file-hint">${esc(T('В демо файл не загружается: сохраняется только его имя.','Демода файл жүктелмейді: тек атауы сақталады.','In the demo the file is not uploaded: only its name is kept.'))}</small></div>`
   :`<p class="bb-muted">${esc(T('Исполнитель получит материалы в переписке заказа после того, как вы его выберете.','Орындаушы материалдарды сіз оны таңдағаннан кейін тапсырыс хат алмасуында алады.','The performer gets the materials in the order messages after you choose them.'))}</p>`;
 return `<section class="bb-section" data-bb-materials><h4 id="bb-mat-h">${esc(T('Материалы','Материалдар','Materials'))}</h4>
 <p class="bb-muted">${esc(T('Исходный файл, прайс или выгрузка. Их увидят только выбранный исполнитель и администратор. Без паролей и персональных данных.','Бастапқы файл, прайс не жүктеме. Оларды тек таңдалған орындаушы мен әкімші көреді. Құпиясөз бен жеке деректерсіз.','The source file, price list or export. Only the chosen performer and the admin see them. No passwords or personal data.'))}</p>
 <div class="bb-options" role="radiogroup" aria-labelledby="bb-mat-h">${opt('link',T('Ссылка','Сілтеме','Link'))}${opt('file',T('Файл · DEMO','Файл · DEMO','File · DEMO'))}${opt('later',T('Передам после выбора исполнителя','Орындаушы таңдалғаннан кейін беремін','I will pass them after choosing a performer'))}</div>
 ${detail}
 ${m.kind==='later'?'':`<div class="bb-field"><label for="bb-mat-note">${esc(T('Что в материалах — необязательно','Материалдарда не бар — міндетті емес','What is in the materials (optional)'))}</label><input id="bb-mat-note" maxlength="300" data-bb-mat="note" value="${esc(m.note)}"></div>`}</section>`;
}
function consents(){
 const copy=window.SBApp?.consentCopy;if(!copy)return '';
 return `<section class="bb-section" data-consents><h4>${esc(T('Согласие для этого заказа','Осы тапсырысқа келісім','Consent for this order'))}</h4>
 <label class="check-row bb-check"><input type="checkbox" id="bb-consent-rules" data-bb-consent="rules" ${st.consents.rules?'checked':''}><span>${esc(copy.rules(st.custom))}</span></label>
 <p class="bb-muted">${esc(copy.profileDocs())}: ${copy.docsLinks()}</p></section>`;
}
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
 const sizes=st.custom
  ?`<div class="bb-size is-custom">${ico('message')}<div><strong>${esc(T('Размер определит администратор','Өлшемді әкімші анықтайды','Size set by the admin'))}</strong><span>${esc(T('Администратор предложит размер, вы его подтвердите. Цену и срок предложат исполнители; оплата — после вашего выбора.','Әкімші өлшемді ұсынады, сіз оны растайсыз. Баға мен мерзімді орындаушылар ұсынады; төлем — сіз таңдағаннан кейін.','An admin proposes the size and you confirm it. Performers offer the price and the deadline; payment follows your choice.'))}</span></div>${st.recommended?`<button type="button" class="btn btn-line btn-sm" data-bb-uncustom>${esc(T('Вернуться к каталогу','Каталогқа оралу','Back to catalog sizes'))}</button>`:''}</div>`
  :`<div class="bb-sizes" role="radiogroup" aria-label="${esc(T('Размер задачи','Тапсырма өлшемі','Task size'))}">${config().levels.map(level=>{const tier=srv.levels[level];return `<label class="bb-size ${level===st.level?'is-selected':''}"><input type="radio" name="bb-level" value="${level}" data-bb-level ${level===st.level?'checked':''}><span class="bb-size-top"><strong>${level}</strong>${level===st.recommended?`<span class="bb-tag is-rec">${esc(T('рекомендуем','ұсынамыз','recommended'))}</span>`:''}</span><span class="bb-size-price">${esc(window.SBUI.rangeLabel(level))}</span><small>${esc(loc(tier.deliverable))}</small></label>`;}).join('')}</div>
   ${scope.exceeds?`<div class="bb-notice is-warn" role="alert">${ico('alert')}<span>${esc(scope.recommendation?T(`Объём не помещается в ${st.level}. Подходит размер ${scope.recommendation}.`,`Көлем ${st.level} өлшеміне сыймайды. ${scope.recommendation} өлшемі сәйкес.`,`The scope does not fit ${st.level}. Size ${scope.recommendation} fits.`):T('Объём больше любого размера каталога — нужен индивидуальный заказ.','Көлем каталогтың кез келген өлшемінен үлкен — жеке тапсырыс қажет.','The scope exceeds every catalog size — a custom order is needed.'))}</span>${scope.recommendation?`<button type="button" class="btn btn-soft btn-sm" data-bb-pick-level="${scope.recommendation}">${esc(T('Выбрать ','Таңдау: ','Choose ')+scope.recommendation)}</button>`:`<button type="button" class="btn btn-soft btn-sm" data-bb-make-custom>${esc(T('Сделать индивидуальным','Жеке тапсырыс ету','Make it custom'))}</button>`}</div>`:''}
   <p class="bb-muted bb-price-note">${ico('shield')}${esc(T('Помощник предлагает размер и не назначает цену: цену внутри диапазона предложит исполнитель.','Көмекші өлшемді ұсынады және бағаны тағайындамайды: диапазон ішіндегі бағаны орындаушы ұсынады.','The assistant suggests the size and never sets the price: the performer offers a price inside the range.'))}</p>`;
 const std=standardItems();
 const platform=st.custom?`<p class="bb-muted">${esc(T('Для нестандартной задачи администратор утвердит стандартные пункты вместе с размером.','Стандартты емес тапсырма үшін әкімші стандартты тармақтарды өлшеммен бірге бекітеді.','For a non-standard task the admin confirms the standard items together with the size.'))}</p>`
  :`<ul class="bb-criteria is-locked" data-bb-standard>${std.map(item=>`<li>${ico('lock')}<span>${esc(item)}</span><span class="sr-only">${esc(T('нельзя изменить','өзгертуге болмайды','cannot be changed'))}</span></li>`).join('')}</ul>`;
 const crit=st.criteria.map((c,index)=>`<li class="${c.edited?'is-edited':''}">${sourceTag(c)}<textarea id="bb-crit-${index}" rows="2" aria-label="${esc(T('Пункт чек-листа','Чек-лист тармағы','Checklist item')+' '+(std.length+index+1))}" data-bb-criterion="${index}" maxlength="${E().LIMITS.criterion}">${esc(c.text)}</textarea><button type="button" class="bb-icon-btn" data-bb-remove-criterion="${index}" aria-label="${esc(T('Удалить пункт','Тармақты жою','Remove item')+' '+(std.length+index+1))}">${ico('x')}</button>${c.text&&!measurable(c.text)?`<small class="bb-hint">${esc(T('Субъективный пункт: замените числом или проверкой «да/нет»','Субъективті тармақ: санмен немесе «иә/жоқ» тексерісімен ауыстырыңыз','Subjective item: replace it with a number or a yes/no check'))}</small>`:''}</li>`).join('');
 const assumptions=st.assumptions.map((a,index)=>`<li><input aria-label="${esc(T('Допущение','Болжам','Assumption')+' '+(index+1))}" data-bb-assumption="${index}" maxlength="${E().LIMITS.line}" value="${esc(a)}"><button type="button" class="bb-icon-btn" data-bb-remove-assumption="${index}" aria-label="${esc(T('Удалить допущение','Болжамды жою','Remove assumption')+' '+(index+1))}">${ico('x')}</button></li>`).join('');
 return `<div class="bb-review-head"><div><span class="bb-eyebrow">${esc(loc(srv?.title))}</span><h3 class="bb-h" tabindex="-1">${esc(T('Проверьте и опубликуйте','Тексеріп, жариялаңыз','Check and publish'))}</h3><p class="bb-muted">${esc(T('Составлено по шаблону категории. Всё можно изменить — публикуете вы.','Санат үлгісі бойынша құрастырылды. Бәрін өзгертуге болады — жариялайтын өзіңіз.','Built from the category template. Everything is editable; you publish.'))}</p></div></div>
 ${notice()}
 <section class="bb-section"><h4>${esc(T('Суть задачи','Тапсырманың мәні','The task'))}</h4>
  <div class="bb-field"><label for="bb-title-input">${esc(T('Название','Атауы','Title'))}</label><input id="bb-title-input" data-bb-result="title" maxlength="130" value="${esc(r.title)}"></div>
  <div class="bb-field"><label for="bb-brief-input">${esc(T('Что сделать — для исполнителя','Не істеу керек — орындаушыға','What to do — for the performer'))}</label><textarea id="bb-brief-input" data-bb-result="brief" rows="5" maxlength="3500">${esc(r.brief)}</textarea></div>
 </section>
 <section class="bb-section"><h4>${esc(T('Размер и цена','Өлшемі мен бағасы','Size and price'))}</h4>${sizes}</section>
 <section class="bb-section"><h4>${esc(T('Параметры результата','Нәтиже параметрлері','Deliverable details'))}</h4><div class="bb-field-grid">${fields}</div></section>
 <section class="bb-section" data-bb-checklist><h4>${esc(T('Чек-лист приёмки','Қабылдау чек-листі','Acceptance checklist'))}</h4>
  <p class="bb-sub-h">${ico('lock')}${esc(st.custom?T('Стандартные пункты','Стандартты тармақтар','Standard items'):T(`Стандарт размера ${st.level} — проверяется всегда`,`${st.level} өлшемінің стандарты — әрқашан тексеріледі`,`Size ${st.level} standard — always checked`))}</p>${platform}
  <p class="bb-sub-h">${ico('edit')}${esc(T('Ваши пункты — каждый проверяется «да/нет»','Сіздің тармақтарыңыз — әрқайсысы «иә/жоқ» тексеріледі','Your items — each one is a yes/no check'))}</p>
  <ul class="bb-criteria is-editable">${crit}</ul>
  ${st.criteria.length<maxCriteria()?`<button type="button" class="btn btn-line btn-sm" data-bb-add-criterion>${ico('plus')}${esc(T('Добавить пункт','Тармақ қосу','Add an item'))}</button>`:''}
 </section>
 ${materials()}
 ${st.assumptions.length?`<section class="bb-section"><h4>${esc(T('Допущения','Болжамдар','Assumptions'))}</h4><ul class="bb-assumptions">${assumptions}</ul></section>`:''}
 <details class="bb-section bb-context"><summary>${esc(T('Контекст для исполнителя (необязательно)','Орындаушыға контекст (міндетті емес)','Context for the performer (optional)'))}</summary>
  <div class="bb-field"><label for="bb-goal">${esc(T('Цель и контекст','Мақсат пен контекст','Goal and context'))}</label><input id="bb-goal" data-bb-result="goal" maxlength="200" value="${esc(r.goal)}"></div>
  <div class="bb-field"><label for="bb-audience">${esc(T('Для кого делаем','Кімге арналған','Who is this for?'))}</label><input id="bb-audience" data-bb-result="audience" maxlength="200" value="${esc(r.audience)}"></div>
  <div class="bb-field"><label for="bb-deliverable">${esc(T('Формат и объём результата','Нәтиженің форматы мен көлемі','Output format and scope'))}</label><input id="bb-deliverable" data-bb-result="deliverable" maxlength="200" value="${esc(r.deliverable)}"></div>
 </details>
 ${consents()}`;
}
function readiness(){
 if(!st.sid)return st.step==='describe'?Math.min(30,Math.round(String(st.text).trim().length/4)):10;
 if(st.step==='clarify'){const required=st.questions.filter(q=>q.required);const done=required.filter(q=>String(st.answers[q.id]??'').trim()).length;return 40+Math.round(30*(required.length?done/required.length:1));}
 if(st.step==='review'){const scope=scopeCheck();return scope.ok&&st.consents.rules?100:scope.ok?90:80;}
 return 40;
}
function aside(){
 const sid=st.sid,srv=sid&&service(sid);
 const r=st.result;
 const fields=r?r.fields:st.fields;
 const shown=sid?Object.entries(fields||{}).filter(([key,value])=>value&&key!=='topics'&&window.SBBrief.fields[sid].some(([name])=>name===key)).slice(0,6):[];
 const tier=sid&&!st.custom&&st.level&&srv?.levels?.[st.level];
 const pct=readiness();
 const own=st.criteria.filter(c=>String(c.text).trim()).length,std=standardItems().length;
 return `<div class="bb-card" aria-label="${esc(T('Предпросмотр брифа','Бриф алдын ала қарау','Brief preview'))}">
 <div class="bb-card-head"><span class="bb-eyebrow">${esc(T('Живой бриф','Тірі бриф','Live brief'))}</span><span class="bb-ready" style="--p:${pct}">${pct}%</span></div>
 <h4>${esc(r?.title||(st.text?E().topicOf(st.text):T('Бриф появится здесь','Бриф осында пайда болады','Your brief will appear here')))}</h4>
 <dl class="bb-dl">
  <div><dt>${esc(T('Категория','Санат','Category'))}</dt><dd>${esc(srv&&(!st.ambiguous||st.picked)?loc(srv.title):'—')}</dd></div>
  <div><dt>${esc(T('Размер','Өлшем','Size'))}</dt><dd>${st.custom?esc(T('Размер определит администратор','Өлшемді әкімші анықтайды','Size set by the admin')):tier?`${esc(st.level)} · <b>${esc(window.SBUI.rangeLabel(st.level))}</b>`:esc(T('после уточнений','нақтылаудан кейін','after clarifying'))}</dd></div>
  <div><dt>${esc(T('Срок','Мерзім','Timing'))}</dt><dd>${esc(st.custom?T('по оценке','баға бойынша','per quote'):T('предложит исполнитель в отклике','орындаушы өтінімде ұсынады','proposed by the performer in the offer'))}</dd></div>
 </dl>
 ${shown.length?`<ul class="bb-card-fields">${shown.map(([key,value])=>`<li>${ico('check')}<span><b>${esc(fieldLabel(sid,key))}:</b> ${esc(value)}</span></li>`).join('')}</ul>`:''}
 ${st.step==='review'?`<p class="bb-card-meta">${ico('shield')}${esc(T(`Чек-лист: ${std} стандартных + ${own} ваших пунктов`,`Чек-лист: ${std} стандартты + сіздің ${own} тармақ`,`Checklist: ${std} standard + ${own} of yours`))}</p>`:''}
 <p class="bb-card-note">${esc(T('Оплата — после выбора исполнителя · DEMO','Төлем — орындаушы таңдалғаннан кейін · DEMO','Payment after you choose a performer · DEMO'))}</p></div>`;
}
function footer(){
 const back=['clarify','review','outside'].includes(st.step)?`<button type="button" class="btn btn-line" data-bb-back>${esc(T('Назад','Артқа','Back'))}</button>`:'';
 let primary='';
 if(st.step==='describe')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-next ${String(st.text).trim().length<15?'aria-disabled="true"':''}>${esc(T('Дальше','Әрі қарай','Next'))}${ico('arrow')}</button>`;
 else if(st.step==='clarify')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-next>${esc(T('Показать бриф','Брифті көрсету','Show the brief'))}${ico('arrow')}</button>`;
 else if(st.step==='review')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-next data-bb-publish>${esc(T('Опубликовать','Жариялау','Publish'))}</button>`;
 else if(st.step==='outside')primary=`<button type="button" class="btn btn-primary bb-primary" data-bb-catalog>${ico('package')}${esc(T('Открыть каталог','Каталогты ашу','Open catalog'))}</button>`;
 else primary=`<button type="button" class="btn btn-line" data-bb-cancel>${esc(T('Отменить','Болдырмау','Cancel'))}</button>`;
 const manualLink=['describe','clarify'].includes(st.step)?`<button type="button" class="bb-link" data-bb-manual>${ico('edit')}${esc(T('Заполнить вручную','Қолмен толтыру','Fill in manually'))}</button>`:'';
 const note=st.step==='review'?`<span class="bb-foot-note">${esc(T('Цену и срок предложат исполнители','Баға мен мерзімді орындаушылар ұсынады','Performers offer the price and deadline'))}</span>`:'';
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
 root.innerHTML=`<div class="bb-overlay" data-bb-backdrop><section class="bb-shell is-${st.step}" role="dialog" aria-modal="true" aria-labelledby="bb-title">
 <header class="bb-top"><div class="bb-brand"><span class="bb-orb">${glyph()}</span><div><span class="bb-eyebrow">${esc(T('Помощник по брифу','Бриф көмекшісі','Brief assistant'))}</span><h2 id="bb-title">${esc(T('Новая задача','Жаңа тапсырма','New task'))}</h2></div></div><div class="bb-top-right">${modeBadge()}<button type="button" class="bb-icon-btn bb-close" data-bb-close aria-label="${esc(T('Закрыть','Жабу','Close'))}">${ico('x')}</button></div></header>
 ${stepper()}
 <div class="bb-body"><main class="bb-main" id="bb-main">${mainView()}</main><aside class="bb-aside" id="bb-aside">${aside()}</aside></div>
 <footer class="bb-foot" id="bb-foot">${footer()}</footer></section></div>`;
}
function renderMain(){const main=document.getElementById('bb-main');if(main&&(st.step==='analyzing'||st.step==='composing'))main.innerHTML=viewThinking();}
function renderLive(){
 const asideEl=document.getElementById('bb-aside');if(asideEl)asideEl.innerHTML=aside();
 const foot=document.getElementById('bb-foot');
 if(foot&&st.step==='describe'){const next=foot.querySelector('[data-bb-next]');if(next)next.toggleAttribute('aria-disabled',String(st.text).trim().length<15);}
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
function focusFirstError(qid){
 requestAnimationFrame(()=>{
  const target=qid?document.getElementById(qid.startsWith('bb-')?qid:'bb-q-'+qid):document.querySelector('#bb-main [aria-invalid="true"]')||(st.step==='describe'?document.getElementById('bb-text'):null);
  const el=target||document.getElementById('bb-error');
  el?.closest('details')?.setAttribute('open','');
  el?.focus({preventScroll:true});el?.scrollIntoView?.({block:'center'});
 });
}

/* ---------- Open / close ---------- */
function openBuilder(options={}){
 const uid=window.SBApp?.uid?.();
 const user=uid&&window.SBData.user(uid);
 if(!user||user.role!=='business'){window.SBApp.open('account',{role:'business',order:{builder:true,text:String(options.text||'').slice(0,E().LIMITS.text),sid:options.sid,level:options.level}});return;}
 if(window.SBApp.close)window.SBApp.close();
 const text=String(options.text||'').trim();
 if(text||options.sid||!['clarify','review'].includes(st.step)){
  st=fresh();
  st.text=text.slice(0,E().LIMITS.text);
  st.hint=E().SERVICES.includes(options.sid)?options.sid:null;
  st.levelHint=E().LEVELS.includes(options.level)?options.level:null;
 }
 lastFocus=document.activeElement;
 open=true;
 document.body.classList.add('bb-open');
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
 open=false;stopPhases();cancelRun();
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
 <div class="bb-entry-copy"><span class="bb-entry-badge">${glyph()}${esc(T('Помощник по брифу · режим шаблонов','Бриф көмекшісі · үлгі режимі','Brief assistant · template mode'))}</span><h2 id="bb-entry-${variant}">${esc(compact?T('Не знаете, какая услуга нужна? Опишите задачу','Қандай қызмет керек екенін білмейсіз бе? Тапсырманы сипаттаңыз','Not sure which service you need? Describe the task'):T('Опишите задачу — получите готовый бриф','Тапсырманы сипаттаңыз — дайын бриф алыңыз','Describe the task — get a ready brief'))}</h2>${compact?'':`<p>${esc(T('Помощник подберёт категорию по шаблону, задаст пару вопросов и соберёт чек-лист приёмки. Вы проверяете и публикуете задачу.','Көмекші үлгі бойынша санатты таңдап, бірнеше сұрақ қояды және қабылдау чек-лисін жинайды. Тапсырманы өзіңіз тексеріп, жариялайсыз.','The assistant picks a category from a template, asks a couple of questions and builds the acceptance checklist. You review and publish the task.'))}</p>`}</div>
 <form class="bb-entry-form" data-bb-entry><label class="sr-only" for="bb-entry-input-${variant}">${esc(T('Описание задачи','Тапсырма сипаттамасы','Task description'))}</label><textarea id="bb-entry-input-${variant}" name="need" rows="2" maxlength="1000" placeholder="${esc(T('Например: привести в порядок прайс-лист на 120 позиций и добавить наценку','Мысалы: 120 позициялық прайс-парақты ретке келтіріп, үстеме баға қосу','For example: clean up a 120-item price list and add a markup'))}"></textarea><button class="btn btn-primary" type="submit">${glyph()}${esc(T('Собрать бриф','Бриф жинау','Build the brief'))}</button></form>
 ${compact?'':`<div class="bb-chips is-entry"><span>${esc(T('Например:','Мысалы:','For example:'))}</span>${examples().slice(0,3).map((text,index)=>`<button type="button" class="bb-chip" data-bb-entry-example="${index}">${esc(text)}</button>`).join('')}</div>`}
 </section>`;
}

/* ---------- Events ---------- */
function clearError(){if(st.error){st.error=null;document.getElementById('bb-error')?.remove();}}
function onInput(event){
 const target=event.target;
 if(!open||!target.closest('#bb-root'))return;
 if(target.dataset.bbField==='text'){st.text=target.value.slice(0,E().LIMITS.text);if(st.error){st.error=null;target.removeAttribute('aria-invalid');document.getElementById('bb-error')?.remove();}renderLive();return;}
 if(target.dataset.bbAnswer){
  st.answers[target.dataset.bbAnswer]=target.value;clearError();
  target.closest('.bb-q')?.querySelectorAll('[data-bb-chip]').forEach(chip=>chip.setAttribute('aria-pressed',String(chip.dataset.value===target.value.trim())));
  renderLive();return;
 }
 if(target.dataset.bbMat){st.materials[target.dataset.bbMat]=target.value;return;}
 if(!st.result)return;
 if(target.dataset.bbResult){st.result[target.dataset.bbResult]=target.value;st.edited=true;renderLive();return;}
 if(target.dataset.bbScope){
  const key=target.dataset.bbScope;
  st.result.fields[key]=target.value.trim();st.edited=true;
  renderLive();clearTimeout(onInput.t);
  onInput.t=setTimeout(()=>{if(open&&st.step==='review'){const fit=E().levelFor(st.sid,st.result.fields);st.recommended=fit.level||st.recommended;rerenderKeepFocus();}},500);
  return;
 }
 if(target.dataset.bbCriterion!==undefined){
  const c=st.criteria[+target.dataset.bbCriterion];
  if(c){c.text=target.value;c.edited=true;st.edited=true;const tag=target.parentElement.querySelector('.bb-tag');if(tag&&!tag.classList.contains('is-user')){tag.className='bb-tag is-user';tag.textContent=T('ваш','сіздікі','yours');}target.parentElement.classList.add('is-edited');renderLive();}
  return;
 }
 if(target.dataset.bbAssumption!==undefined){st.assumptions[+target.dataset.bbAssumption]=target.value;st.edited=true;return;}
}
function onChange(event){
 const target=event.target;
 if(!open||!target.closest('#bb-root'))return;
 if(target.matches('[data-bb-level]')){st.level=target.value;refreshCriteria();rerenderKeepFocus();announce(T(`Размер ${st.level}`,`${st.level} өлшемі`,`Size ${st.level}`));return;}
 if(target.matches('input[type="radio"][data-bb-answer]')){st.answers[target.dataset.bbAnswer]=target.value;renderLive();return;}
 if(target.matches('[data-bb-mat-kind]')){st.materials.kind=target.value;st.materials.value='';st.error=null;rerenderKeepFocus();return;}
 if(target.matches('[data-bb-mat-file]')){const file=target.files?.[0];st.materials.value=file?String(file.name).slice(0,120):'';rerenderKeepFocus();announce(file?T('Файл выбран: ','Файл таңдалды: ','File chosen: ')+file.name:'');return;}
 if(target.matches('[data-bb-consent]')){st.consents[target.dataset.bbConsent]=target.checked;clearError();renderLive();return;}
}
function onClick(event){
 const entryExample=event.target.closest('[data-bb-entry-example]');
 if(entryExample){const form=entryExample.closest('.bb-entry');const input=form?.querySelector('textarea');if(input){input.value=examples()[+entryExample.dataset.bbEntryExample]||'';input.focus();}return;}
 const opener=event.target.closest('[data-bb-open]');
 if(opener){event.preventDefault();event.stopPropagation();openBuilder({sid:opener.dataset.bbSid,level:opener.dataset.bbLevel,text:opener.dataset.bbText});return;}
 if(!open)return;
 const el=event.target.closest('#bb-root [data-bb-close],#bb-root [data-bb-cancel],#bb-root [data-bb-back],#bb-root [data-bb-next],#bb-root [data-bb-example],#bb-root [data-bb-service],#bb-root [data-bb-chip],#bb-root [data-bb-manual],#bb-root [data-bb-catalog],#bb-root [data-bb-add-criterion],#bb-root [data-bb-remove-criterion],#bb-root [data-bb-remove-assumption],#bb-root [data-bb-pick-level],#bb-root [data-bb-make-custom],#bb-root [data-bb-uncustom]');
 if(!el){if(event.target.matches('[data-bb-backdrop]'))close(true);return;}
 const d=el.dataset;
 if('bbClose' in d){close(true);return;}
 if('bbCancel' in d){cancelRun();stopPhases();st.busy=false;st.step=st.result?'review':st.sid?'clarify':'describe';render();focusHeading();return;}
 if('bbBack' in d){st.error=null;st.notice=null;st.step=st.step==='review'?'clarify':'describe';render();focusHeading();return;}
 if('bbNext' in d){
  if(el.getAttribute('aria-disabled')==='true'){st.error=T('Опишите задачу хотя бы одним предложением (от 15 символов).','Тапсырманы кемінде бір сөйлеммен сипаттаңыз (15 таңбадан).','Describe the task in at least one sentence (15+ characters).');render();focusFirstError();return;}
  if(st.step==='describe')analyze();
  else if(st.step==='clarify'){if(st.ambiguous&&!st.picked){st.error=T('Выберите один из вариантов.','Нұсқалардың бірін таңдаңыз.','Choose one of the options.');render();focusFirstError();return;}compose();}
  else if(st.step==='review')publish();
  return;
 }
 if('bbExample' in d){st.text=examples()[+d.bbExample]||'';st.error=null;render();const t=document.getElementById('bb-text');t?.focus();t?.setSelectionRange(t.value.length,t.value.length);return;}
 if('bbService' in d){
  setService(d.bbService);st.picked=true;st.reason='';st.error=null;st.result=null;
  render();
  requestAnimationFrame(()=>{const first=document.querySelector('#bb-main .bb-questions input,#bb-main .bb-questions textarea')||document.querySelector('#bb-root [data-bb-next]');first?.focus({preventScroll:true});});
  announce(T('Категория: ','Санат: ','Category: ')+serviceTitle(st.sid));
  return;
 }
 if('bbChip' in d){st.answers[d.bbChip]=d.value;st.error=null;rerenderKeepFocus();return;}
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
  const stops=[...document.querySelectorAll('#bb-root :is(button,a[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"]))')].filter(el=>!el.disabled&&(el.getClientRects().length||el.closest('label')?.getClientRects().length));
  if(!stops.length)return;
  const first=stops[0],last=stops.at(-1);
  if((event.shiftKey&&document.activeElement===first)||(!event.shiftKey&&document.activeElement===last)||!document.activeElement.closest('#bb-root')){event.preventDefault();(event.shiftKey?last:first).focus();}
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
