(function(){
'use strict';
const st=()=>window.SBStorage.state(), save=()=>window.SBStorage.save();
const id=(p)=>p+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8));
const now=()=>new Date().toISOString();
const requireThat=(yes,msg)=>{if(!yes)throw Error(window.SBMessages.render(msg));};
const user=(uid)=>st().users.find(x=>x.id===uid);
const service=(sid)=>st().services.find(x=>x.id===sid);
const order=(oid)=>{const o=st().orders.find(x=>x.id===oid);requireThat(o,'orderMissing');return o;};
const hasRole=(uid,r)=>user(uid)?.role===r;
const {config,calculate}=window.SBModel;
function quote(order){
 if(order.financialSnapshot)return {...order.financialSnapshot.amounts};
 return calculate(order.price??service(order.serviceId)?.levels[order.level||'M']?.price??0);
}
const priceFor=o=>quote(o).caseprice;
const share=o=>quote(o).performerNet;
const commission=o=>quote(o).commission;
const criteriaFor=o=>o.criteria||service(o.serviceId).levels[o.level||'M'].criteria;
const chargeQuote=quote;
function log(o,actor,action,reason,previousStatus=o.lastEventStatus??null){
 const createdAt=now();
 const type=o.status==='client_review'&&previousStatus!==o.status&&previousStatus!=='disputed'?'delivery_submitted':previousStatus!==o.status?'stage_changed':action==='Sent a message'?'message_sent':action.startsWith('Rated ')?'review_left':'order_updated';
 st().activityLog.unshift({id:id('evt'),orderId:o.id,actorId:actor,actorRole:user(actor)?.role||'system',type,action,previousStatus,newStatus:o.status,reason,visibility:action.startsWith('QA ')&&!o.qa?.passed?'internal':'participants',createdAt});
 o.lastEventStatus=o.status;
 o.updatedAt=createdAt;
}
function notify(uid,key,params,type='info'){
 if(!uid)return;
 const unique=['eligibleCase','payoutOverdue','deadlineApproaching'].includes(key);
 if(unique&&st().notifications.some(n=>n.userId===uid&&n.key===key&&n.params?.orderId===params?.orderId))return;st().notifications.unshift({id:id('nt'),userId:uid,type,key,params,createdAt:now(),read:false});}
function notifyAdmin(key,params){st().users.filter(x=>x.role==='admin').forEach(x=>notify(x.id,key,params));}
const calendarDeadline=(hours,from=Date.now())=>new Date(from+hours*3600000).toISOString();
// Working days from now to a moment, on the same calendar as workingDeadline: the days after today up to and including the last day.
function workingDaysLeft(until,from=Date.now()){
 const settings=st().settings,holidays=new Set(settings.nonWorkingDates||[]);
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:settings.timezone||'Asia/Almaty',year:'numeric',month:'2-digit',day:'2-digit'});
 const keyOf=value=>{const parts=Object.fromEntries(formatter.formatToParts(value).map(part=>[part.type,part.value]));return parts.year+'-'+parts.month+'-'+parts.day;};
 const working=key=>{const day=new Date(key+'T00:00:00Z').getUTCDay();return day!==0&&day!==6&&!holidays.has(key);};
 const end=keyOf(new Date(until));let key=keyOf(new Date(from)),count=0;
 if(key>=end)return 0;
 const cursor=new Date(key+'T00:00:00Z');
 for(let guard=0;guard<400&&key<end;guard++){cursor.setUTCDate(cursor.getUTCDate()+1);key=cursor.toISOString().slice(0,10);if(working(key))count++;}
 return count;
}
function workingDeadline(days,from=Date.now()){
 const settings=st().settings;
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:settings.timezone||'Asia/Almaty',year:'numeric',month:'2-digit',day:'2-digit'});
 const holidays=new Set(settings.nonWorkingDates||[]);
 const dt=new Date(from);
 const keyOf=value=>{const parts=Object.fromEntries(formatter.formatToParts(value).map(part=>[part.type,part.value]));return parts.year+'-'+parts.month+'-'+parts.day;};
 const working=key=>{const day=new Date(key+'T00:00:00Z').getUTCDay();return day!==0&&day!==6&&!holidays.has(key);};
 // A window opened on a day off starts at 09:00 Almaty time of the next working day, so it always contains working hours.
 if(days>0&&!working(keyOf(dt))){
  do dt.setUTCDate(dt.getUTCDate()+1);while(!working(keyOf(dt)));
  const start=new Date(keyOf(dt)+'T04:00:00Z');dt.setTime(start.getTime());
 }
 for(let n=0;n<days;){
  dt.setUTCDate(dt.getUTCDate()+1);
  const parts=Object.fromEntries(formatter.formatToParts(dt).map(part=>[part.type,part.value]));
  const dateKey=parts.year+'-'+parts.month+'-'+parts.day;
  const day=new Date(dateKey+'T00:00:00Z').getUTCDay();
  if(day!==0&&day!==6&&!holidays.has(dateKey))n++;
 }
 return dt.toISOString();
}
function nextOrderId(){let n=Math.max(1002,...st().orders.map(o=>Number((o.id.match(/SB-(\d+)/)||[])[1])||0));return `SB-${n+1}`;}
function companyKey(uid){
 const account=user(uid);
 return account?.role==='business'?account.companyMembership?.companyId||account.id:null;
}
function canApprove(o,uid){
 const account=user(uid);
 return account?.role==='business'&&account.companyMembership?.role==='approver'&&uid!==o.businessId&&companyKey(uid)===companyKey(o.businessId);
}
const canPay=(o,uid)=>o.approval?o.approval.decision==='approved'&&canApprove(o,uid):o.businessId===uid;
const applied=(o,uid)=>st().applications.some(item=>item.orderId===o.id&&item.performerId===uid);
const visible=(o,uid)=>!!user(uid)&&(hasRole(uid,'admin')||o.businessId===uid||o.performerId===uid||!!o.approval&&canApprove(o,uid)||['open_for_performers','accepted_by_performer'].includes(o.status)&&applied(o,uid));
function publish(o){
 o.status=st().applications.some(item=>item.orderId===o.id)?'accepted_by_performer':'open_for_performers';o.openedAt??=now();
 o.offersUntil=workingDeadline(config.stepWindows.offersDays[o.level||'M']);o.noOffersNotified=false;o.chooseReminded=false;
 st().users.filter(u=>u.role==='performer'&&u.available&&canSeeCase(o,u.id)).forEach(u=>notify(u.id,'eligibleCase',{orderId:o.id}));
}
function requestPayment(o){
 const membership=user(o.businessId)?.companyMembership;
 if(membership?.role==='employee'){
  o.status='approval_pending';
  o.approval={companyId:membership.companyId,requestedAt:now(),decision:'pending',amount:chargeQuote(o).clientTotal};
  st().users.filter(account=>canApprove(o,account.id)).forEach(account=>notify(account.id,'approvalRequested',{orderId:o.id}));
 }else o.status='awaiting_payment';
}
function decideApproval(actor,oid,approved){return mutate(()=>{
 const o=order(oid);
 requireThat(canApprove(o,actor)&&o.status==='approval_pending'&&o.approval?.decision==='pending','approvalUnavailable');
 Object.assign(o.approval,{decision:approved?'approved':'rejected',decidedAt:now(),approverId:actor});
 o.status=approved?'awaiting_payment':'cancelled';
 log(o,actor,'Corporate approval decision');
 notify(o.businessId,approved?'approvalGranted':'approvalRejected',{orderId:o.id});
 // The chosen performer and the others who made an offer learn that the company declined the order.
 if(!approved)for(const item of st().applications.filter(a=>a.orderId===o.id))notify(item.performerId,'orderDeclinedByCompany',{orderId:o.id});
 return o;
});}
function qualification(uid,sid){
 if(!user(uid)?.selfEmployed)return false;
 const group=service(sid)?.skillGroup;
 return st().skillTests.some(test=>test.userId===uid&&test.passed&&test.practicalApproved&&(test.serviceId===sid||(group&&service(test.serviceId)?.skillGroup===group)));
}
// Take a newer state saved by another tab first; report a failed save instead of losing it silently.
function mutate(f){window.SBStorage.sync?.();const out=f();if(save()===false)window.SBApp?.saveFailed?.();return out;}
function drafts(actor){
 return hasRole(actor,'business')?(st().drafts||[]).filter(item=>item.ownerId===actor).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)):[];
}
const briefAssistOf=value=>value&&typeof value==='object'&&['ai','demo'].includes(value.mode)?{mode:value.mode,model:String(value.model||'').slice(0,60),version:1,at:typeof value.at==='string'?value.at.slice(0,40):now(),edited:value.edited===true,criteria:Number.isInteger(value.criteria)&&value.criteria>=0&&value.criteria<=20?value.criteria:0}:undefined;
function saveDraft(actor,draftId,serviceId,fields,custom=false,file,assist){
 return mutate(()=>{
  requireThat(hasRole(actor,'business')&&service(serviceId),'draftUnavailable');
  const previous=draftId&&drafts(actor).find(item=>item.id===draftId);
  requireThat(!draftId||previous,'draftUnavailable');
  const allowed=new Set(['title','brief','repeatId','level','materialsReady','materialsRights','caseRules','documents','scopeAccepted','goal','audience','deliverables','materials','acceptance','notes',...window.SBBrief.fields[serviceId].map(([key])=>'scope-'+key)]);
  const values=Object.fromEntries(Object.entries(fields||{}).filter(([key,value])=>allowed.has(key)&&typeof value==='string').map(([key,value])=>[key,value.slice(0,3500)]));
  const item={id:previous?.id||id('draft'),ownerId:actor,serviceId,custom,values,updatedAt:now(),file:file??previous?.file};
  const assisted=briefAssistOf(assist)||previous?.assist;
  if(assisted)item.assist=assisted;
  const list=st().drafts??=[];
  if(previous)list.splice(list.indexOf(previous),1,item);else list.push(item);
  return item;
 });
}
function duplicateDraft(actor,draftId){
 const item=drafts(actor).find(entry=>entry.id===draftId);
 requireThat(item,'draftUnavailable');
 return saveDraft(actor,null,item.serviceId,item.values,item.custom,item.file,item.assist);
}
function deleteDraft(actor,draftId){return mutate(()=>{
 const item=drafts(actor).find(entry=>entry.id===draftId);
 requireThat(item,'draftUnavailable');
 st().drafts.splice(st().drafts.indexOf(item),1);
});}
function convertDraft(actor,draftId,input){
 requireThat(drafts(actor).some(item=>item.id===draftId),'draftUnavailable');
 return createOrder(actor,{...input,draftId});
}
function createOrder(actor,input){return mutate(()=>{requireThat(hasRole(actor,'business'),'createCustomerOnly');requireThat(service(input.serviceId),'serviceMissing');const title=String(input.title||'').trim(),brief=String(input.brief||'').trim();requireThat(title.length>=5&&title.length<=130,'titleLength');requireThat(brief.length>=25&&brief.length<=3500,'briefLength');requireThat(input.materialsRights===true&&input.caseRules===true,'acceptTerms');const custom=input.custom===true;
requireThat(!custom||input.scopeAccepted===true,'acceptScope');
const level=input.level||'M';
requireThat(service(input.serviceId).levels[level],'invalidLevel');
requireThat(!input.structuredBrief||input.materialsReady===true,'materialsNotReady');
const result=input.structuredBrief&&window.SBBrief.validate(input.serviceId,level,custom,input.structuredBrief);
if(result?.error==='structuredBriefRequired')throw Error(window.SBMessages.render('structuredBriefRequired'));
if(result?.error==='structuredScopeExceeded')throw Error(window.SBMessages.render('structuredScopeExceeded',{level:result.recommendation||({ru:'Свой заказ',kz:'Жеке тапсырыс',en:'Custom Case'})[st().settings.language]}));
const price=null,days=null;
const briefDetails={};
for(const key of ['goal','audience','deliverables','materials','acceptance']){
 const value=String(input.briefDetails?.[key]||'').trim();
 requireThat(value.length<=1500,'briefFieldLength');
 if(value)briefDetails[key]=value;
}
// B-10 step 5, B-17 п. 1: the client's own criteria are checklist items next to the standard ones of the size.
// The same filter as in the brief assistant: no phones, IINs, e-mails or passwords in a brief that performers will read.
 const personal=window.SBBriefEngine?.privacy?.([input.title,input.brief,input.notes,...Object.values(briefDetails),...Object.values(input.structuredBrief||{}).filter(value=>typeof value==='string'&&!/^\d{1,6}$/.test(value.trim()))].filter(Boolean).join('\n'));
 requireThat(!personal,'personalDataInBrief');
 const own=window.SBBrief.checkCriteria(briefDetails.acceptance);
requireThat(own.lines.length<=config.clientCriteria.max,'clientCriteriaCount');
requireThat(own.lines.every(line=>line.length>=config.clientCriteria.minLength&&line.length<=config.clientCriteria.maxLength),'clientCriteriaLength');
if(own.blocked.length)throw Error(window.SBMessages.render('criterionNotCheckable',{text:own.blocked[0]}));
const standard=service(input.serviceId).levels[level];
const mergedCriteria=Object.fromEntries(Object.entries(standard.criteria).map(([language,items])=>[language,[...items,...own.lines]]));
const mergedMeta=[...standard.criteriaMeta,...own.lines.map((_,index)=>({index:standard.criteriaMeta.length+index,key:false,client:true}))];
// Materials of the brief: a link, a DEMO file name (nothing is uploaded) or "after the choice". Shown to the chosen performer and the admin.
const materials=(()=>{const m=input.materials;if(!m||!['link','file','later'].includes(m.kind))return null;const value=String(m.value||'').trim();
 if(m.kind==='link')requireThat(/^https?:\/\/[^\s]{3,}$/i.test(value)&&value.length<=300,'materialsLink');
 if(m.kind==='file')requireThat(value.length>=3&&value.length<=120,'materialsFile');
 const note=String(m.note||'').trim().slice(0,300);
 requireThat(!window.SBBriefEngine?.privacy?.([value,note].join('\n')),'personalDataInBrief');
 return {kind:m.kind,value:m.kind==='later'?'':value,note:note||null,demo:m.kind==='file'};})();
const repeat=input.repeatId?st().orders.find(previous=>previous.id===input.repeatId&&previous.businessId===actor&&previous.status==='completed'):null;
const draft=input.draftId&&drafts(actor).find(item=>item.id===input.draftId);
// A draft that could not be saved (full storage) does not block the order itself.
const reviewWarning=/(отч[её]тность|налоговая|договор|диплом|эссе|пароль|отзывы|tax filing|password|academic essay|credentials|банк картасы|құпиясөз|дипломдық жұмыс)/iu.test([title,brief,...Object.values(result?.brief||{})].join(' '));
const o={id:nextOrderId(),pilotSession:typeof input.pilotSession==='string'?input.pilotSession:undefined,quickDemo:input.quickDemo===true&&actor==='b1'&&input.serviceId==='excel'&&level==='M'&&!custom,repeatOf:repeat?.id,preferredPerformer:repeat?.performerId||(hasRole(input.preferredPerformer,'performer')?input.preferredPerformer:null),serviceId:input.serviceId,custom,level,reviewWarning,materialsReady:input.materialsReady===true,materials,keyCriteria:mergedMeta,clientCriteria:own.lines,acceptances:[{doc:'materials',version:1,at:now()},{doc:'case-rules',version:1,at:now()},...(input.documentsAccepted===true?['offer','agreement','privacy'].map(doc=>({doc,version:1,at:now()})):[])],criteria:mergedCriteria,price,targetWorkingDays:days,businessId:actor,performerId:null,title,brief,briefDetails,structuredBrief:result?.brief,briefAssist:briefAssistOf(draft?.assist||input.assist),notes:String(input.notes||'').slice(0,2000),inputFile:input.inputFile||null,status:custom?'quote_pending':'open_for_performers',demoPayment:false,internalCorrectionCount:0,customerRevisionCount:0,qaAttemptCount:0,deliveryVersion:0,deadline:null,createdAt:now(),updatedAt:now(),delivery:null,qa:null,review:null,demoPayout:false,dispute:null};st().orders.unshift(o);
 if(reviewWarning){
  o.afterBriefReview=o.status;
  o.status='brief_review';
  notify(o.businessId,'briefNeedsReview',{orderId:o.id});
  notifyAdmin('briefNeedsReview',{orderId:o.id});
 }else if(o.status==='open_for_performers')publish(o);
 if(draft)st().drafts.splice(st().drafts.indexOf(draft),1);
 log(o,actor,'Created draft order');notifyAdmin('orderCreated',{orderId:o.id});return o;});}
// P10 — the coordinator supplies the custom quote; the client decides before paying.
function askClarification(actor,oid,questions){return mutate(()=>{
 const o=order(oid);
 requireThat(hasRole(actor,'admin')&&!o.demoPayment&&['brief_review','quote_pending','open_for_performers'].includes(o.status),'clarificationUnavailable');
 const items=Array.isArray(questions)?questions.map(value=>String(value).trim()).filter(Boolean):[];
 requireThat(items.length>0&&items.length<=8&&items.every(text=>text.length>=5&&text.length<=500),'clarificationRequired');
 o.afterBriefReview=o.status==='brief_review'?o.afterBriefReview:o.status;
 const round={questions:items,askedBy:actor,askedAt:now(),before:structuredClone({title:o.title,brief:o.brief,details:o.briefDetails,structured:o.structuredBrief})};
 (o.clarifications??=[]).push(round);
 o.status='clarification_pending';
 log(o,actor,'Clarification requested');
 notify(o.businessId,'clarificationAsked',{orderId:o.id});
 return o;
});}
function answerClarification(actor,oid,answers,updates){return mutate(()=>{
 const o=order(oid),round=o.clarifications?.at(-1);
 requireThat(o.businessId===actor&&!o.demoPayment&&o.status==='clarification_pending'&&round&&!round.answers,'clarificationUnavailable');
 const title=String(updates?.title||'').trim(),brief=String(updates?.brief||'').trim();
 const expected=String(updates?.deliverables??o.briefDetails?.deliverables??'').trim();
 requireThat(Array.isArray(answers)&&answers.length===round.questions.length&&answers.every(text=>typeof text==='string'&&text.trim().length&&text.length<=1000)&&title.length>=5&&title.length<=130&&brief.length>=25&&brief.length<=3500&&expected.length<=1500,'clarificationRequired');
 const structured=updates.structured;
 const checked=structured&&window.SBBrief.validate(o.serviceId,o.level,o.custom,structured);
 requireThat(!checked?.error,'clarificationRequired');
 Object.assign(o,{title,brief,briefDetails:{...o.briefDetails,deliverables:expected},structuredBrief:checked?.brief??o.structuredBrief,status:'brief_review'});
 round.answers=answers.map(text=>text.trim());round.answeredAt=now();
 round.after=structuredClone({title,brief,details:o.briefDetails,structured:o.structuredBrief});
 log(o,actor,'Clarification answered');
 notifyAdmin('clarificationAnswered',{orderId:o.id});
 return o;
});}
function reviewBrief(actor,oid,approved,reason){return mutate(()=>{
 const o=order(oid);
 requireThat(hasRole(actor,'admin')&&o.status==='brief_review'&&String(reason||'').trim().length>=12,'briefReviewUnavailable');
 const detail=String(reason).trim().slice(0,1200);
 o.briefDecision={approved,reason:detail,at:now(),by:actor};
 if(o.clarifications?.length)o.clarifications.at(-1).decision={...o.briefDecision};
 if(approved){
  o.status=o.afterBriefReview;
  if(o.status==='open_for_performers')publish(o);
  notify(o.businessId,'briefApproved',{orderId:o.id});
 }else{
  o.status='cancelled';
  notify(o.businessId,'briefDeclined',{orderId:o.id,reason:detail});
 }
 log(o,actor,'Brief decision',detail);
 return o;
});}
function sendQuote(actor,oid,level){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='quote_pending','quoteUnavailable');
 requireThat(!!service(o.serviceId).levels[level],'invalidQuote');
 const checks={
  ru:['Весь объём из брифа сдан: позиции, листы или карточки — столько, сколько указано','Файл в формате из брифа открывается без ошибок','Ссылка на результат открывается без запроса доступа'],
  kz:['Брифтегі бүкіл көлем тапсырылды: позициялар, парақтар не карточкалар — көрсетілген санда','Бриф пішіміндегі файл қатесіз ашылады','Нәтиже сілтемесі рұқсат сұратпай ашылады'],
  en:['The full scope of the brief is delivered: as many items, sheets or cards as stated','The file in the brief\'s format opens without errors','The result link opens without an access request']
 };
 const own=o.clientCriteria||[];
 for(const language of Object.keys(checks))checks[language]=[...checks[language],...own];
 const keyCriteria=checks.ru.map((_,index)=>({index,key:index<2,client:index>=checks.ru.length-own.length}));
 Object.assign(o,{level,criteria:checks,keyCriteria,status:'quote_sent'});
 log(o,actor,'Custom quote sent');notify(o.businessId,'quoteSubmitted',{orderId:o.id});return o;
});}
function answerQuote(actor,oid,accepted){return mutate(()=>{
 const o=order(oid);requireThat(o.businessId===actor&&o.status==='quote_sent','quoteUnavailable');
 if(accepted)publish(o);else o.status='cancelled';log(o,actor,'Size proposal decision');notifyAdmin(accepted?'quoteAccepted':'quoteRejected',{orderId:o.id});return o;
});}
function pay(actor,oid,provider='card',representative=false){return mutate(()=>{
 const o=order(oid);
 requireThat(canPay(o,actor)&&o.status==='awaiting_payment'&&!o.demoPayment&&o.performerId&&Number.isSafeInteger(o.price)&&!o.clarifications?.some(round=>!round.answers),'paymentUnavailable');
 requireThat(['card','invoice'].includes(provider),'invalidPaymentMethod');
 requireThat(!o.payUntil||Date.parse(o.payUntil)>Date.now(),'paymentWindowExpired');
 const pricing=quote(o);
 const paidAt=now();
 const deadline=workingDeadline(o.targetWorkingDays,Date.parse(paidAt));
 Object.assign(o,{demoPaymentProvider:provider,demoPayment:true,customerSignedAt:paidAt,paidAt,confirmedAt:paidAt,status:'in_progress',startedAt:paidAt,deadline,originalDeadline:deadline,payUntil:undefined});
 if(provider==='invoice')o.demoInvoice='DEMO-INV-'+o.id;
 // F-08: the client appoints SkillBridge as authorised representative and remains the tax agent (a sample in the demo).
 if(representative)o.representativeAppointedAt=paidAt;
 o.financialSnapshot={version:config.modelVersion,provider,amounts:pricing};
 o.agreedBrief=structuredClone({title:o.title,brief:o.brief,details:o.briefDetails,structured:o.structuredBrief,level:o.level,criteria:criteriaFor(o),deliverable:o.custom?o.brief:service(o.serviceId).levels[o.level].deliverable,price:pricing.clientTotal,deadline});
 record(o,'held',pricing.clientTotal);
 record(o,'provider_card_fee',pricing.cardFee);
 o.payerId=actor;
 log(o,actor,provider==='invoice'?'Invoice DEMO: payment held':'Card DEMO: payment held');
 notify(o.businessId,'paymentConfirmed',{orderId:o.id});
 notifyAdmin('paymentConfirmed',{orderId:o.id});
 notify(o.performerId,'assignmentConfirmed',{orderId:o.id,userId:actor});
 return o;
});}
function record(o,type,amount){if(!Number.isFinite(amount))return;if(st().ledger.some(entry=>entry.orderId===o.id&&entry.type===type))return;st().ledger.unshift({id:id('txn'),orderId:o.id,type,amount,createdAt:now(),demo:true});}
function cancel(actor,oid){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor||hasRole(actor,'admin'),'insufficientPermissions');requireThat(['brief_review','clarification_pending','quote_pending','quote_sent','open_for_performers','accepted_by_performer','approval_pending','awaiting_payment'].includes(o.status)&&!o.demoPayment,'unpaidCancellationOnly');o.status='cancelled';log(o,actor,'Cancelled unpaid order');return o;});}
function apply(actor,oid,signed,offer){return mutate(()=>{
 const o=order(oid);
 requireThat(hasRole(actor,'performer'),'applySpecialistOnly');
 requireThat(['open_for_performers','accepted_by_performer'].includes(o.status),'applicationsClosed');
 requireThat(canTake(actor)&&user(actor).available,'activeCaseLimit');
 requireThat(signed===true,'acceptContract');
 refreshLevel(actor,o.serviceId);
 requireThat(qualification(actor,o.serviceId),'categoryTestRequired');
 requireThat(canSeeCase(o,actor),'accessLevelRequired');
 requireThat(!applied(o,actor),'alreadyApplied');
 const price=Number(offer?.price),days=Number(offer?.days);
 requireThat(window.SBModel.inRange(o.level,price),'offerPriceRange');
 requireThat(Number.isInteger(days)&&days>=1&&days<=config.offerDaysMax[o.level||'M'],'deadlineRange');
 st().applications.unshift({id:id('app'),orderId:oid,performerId:actor,price,days,signedAt:now(),createdAt:now()});
 o.status='accepted_by_performer';
 log(o,actor,'Performer sent an offer');
 notify(o.businessId,'offerReceived',{orderId:o.id});
 return o;
});}
// The performer accepts the platform agreement once per profile (civil-law contract with each client; SkillBridge prepares the withholding calculation).
const performerAgreement=uid=>(user(uid)?.acceptances||[]).find(item=>item.doc==='performer-agreement')||null;
function acceptPerformerAgreement(actor){return mutate(()=>{
 requireThat(hasRole(actor,'performer'),'applySpecialistOnly');
 const account=user(actor);
 if(!performerAgreement(actor))(account.acceptances??=[]).push({doc:'performer-agreement',version:1,at:now()});
 return performerAgreement(actor);
});}
// The client accepted the offer, the user agreement and the privacy policy when publishing this order.
const documentsAccepted=o=>!!o?.acceptances?.some(item=>item.doc==='offer');
function extendOffers(actor,oid){return mutate(()=>{
 const o=order(oid);
 requireThat(o.businessId===actor&&['open_for_performers','accepted_by_performer'].includes(o.status)&&o.offersUntil&&Date.parse(o.offersUntil)<=Date.now(),'extendOffersUnavailable');
 o.offersUntil=workingDeadline(config.stepWindows.offersDays[o.level||'M']);o.noOffersNotified=false;o.chooseReminded=false;
 log(o,actor,'Offer window extended');
 return o;
});}
// Which step window runs now and when it ends (T-10). Shown on the order page.
function stepWindow(o){
 if(o.status==='open_for_performers'&&o.offersUntil)return {kind:'offers',until:o.offersUntil};
 if(o.status==='accepted_by_performer'&&o.offersUntil)return {kind:'choose',until:workingDeadline(config.stepWindows.chooseDays,Date.parse(o.offersUntil))};
 if(['awaiting_payment','approval_pending'].includes(o.status)&&o.payUntil)return {kind:'pay',until:o.payUntil};
 if(failureKind(o))return {kind:'failure',until:failureUntil(o)};
 if(['confirmed','in_progress','revision_requested'].includes(o.status)&&o.deadline)return {kind:'work',until:o.deadline};
 if(o.status==='disputed'&&o.dispute?.dueAt&&!o.dispute.resolved)return {kind:'dispute',until:o.dispute.dueAt};
 if(o.status==='client_review'&&o.autoAcceptAt)return {kind:'review',until:o.autoAcceptAt};
 return null;
}
function decline(actor,oid){return mutate(()=>{
 const o=order(oid);
 requireThat(hasRole(actor,'performer')&&canSeeCase(o,actor)&&!st().applications.some(item=>item.orderId===oid&&item.performerId===actor),'applicationsClosed');
 (o.declinedBy??=[]).push(actor);
 return o;
});}
function offers(oid){return st().applications.filter(item=>item.orderId===oid&&item.signedAt);}
function repeatCount(businessId,performerId,serviceId,at=Date.now()){
 const from=at-config.repeatLimit.days*86400000,company=companyKey(businessId);
 return st().orders.filter(o=>!isSample(o)&&companyKey(o.businessId)===company&&o.performerId===performerId&&o.serviceId===serviceId&&o.chosenAt&&Date.parse(o.chosenAt)>=from&&!['cancelled'].includes(o.status)&&!o.cancelledBeforeStart).length;
}
const repeatLimitReached=(businessId,performerId,serviceId)=>repeatCount(businessId,performerId,serviceId)>=config.repeatLimit.orders;
function choose(actor,oid,performerId){return mutate(()=>{
 const o=order(oid),offer=offers(oid).find(item=>item.performerId===performerId);
 requireThat(o.businessId===actor,'chooseCustomerOnly');
 requireThat(o.status==='accepted_by_performer'&&offer,'matchingUnavailable');
 requireThat(hasRole(performerId,'performer')&&qualification(performerId,o.serviceId),'qualifiedSpecialistRequired');
 requireThat(canTake(performerId,oid)&&user(performerId).available,'specialistUnavailable');
 requireThat(!repeatLimitReached(actor,performerId,o.serviceId),'repeatLimit');
 Object.assign(o,{performerId,price:offer.price,targetWorkingDays:offer.days,performerSignedAt:offer.signedAt,chosenAt:now()});
 o.payUntil=workingDeadline(config.stepWindows.payDays);
 requestPayment(o);
 log(o,actor,`Client chose ${user(performerId).name}`);
 notify(performerId,'offerChosen',{orderId:o.id});
 return o;
});}
// T-10: a chosen performer is released when the client does not pay in time or when the performer withdraws.
function releaseChoice(o,reason){
 const previous=o.performerId;
 (o.releases??=[]).push({performerId:previous,reason,at:now()});
 Object.assign(o,{performerId:null,price:null,targetWorkingDays:null,performerSignedAt:null,chosenAt:null,payUntil:undefined,approval:undefined,chooseReminded:false});
 if(reason==='payment_timeout')o.offersUntil=now();
 o.status=offers(o.id).length?'accepted_by_performer':'open_for_performers';
 return previous;
}
function withdrawOffer(actor,oid){return mutate(()=>{
 const o=order(oid),data=st(),mine=data.applications.find(item=>item.orderId===oid&&item.performerId===actor);
 requireThat(hasRole(actor,'performer')&&mine&&!o.demoPayment&&['open_for_performers','accepted_by_performer','awaiting_payment','approval_pending'].includes(o.status),'withdrawUnavailable');
 requireThat(o.performerId===actor||!['awaiting_payment','approval_pending'].includes(o.status),'withdrawUnavailable');
 data.applications=data.applications.filter(item=>item!==mine);
 if(o.performerId===actor)releaseChoice(o,'withdrawn');
 else if(!offers(oid).length)o.status='open_for_performers';
 log(o,actor,'Performer withdrew the offer');
 notify(o.businessId,'offerWithdrawn',{orderId:o.id});
 return o;
});}
// T-10: after payment the performer may refuse the task; the client then chooses a refund or re-posting (F-48).
function refuse(actor,oid,reason){return mutate(()=>{
 const o=order(oid);
 requireThat(hasRole(actor,'performer')&&o.performerId===actor&&['confirmed','in_progress'].includes(o.status)&&!o.refusal,'refusalUnavailable');
 requireThat(String(reason||'').trim().length>=12,'decisionReasonRequired');
 o.refusal={performerId:actor,reason:String(reason).trim().slice(0,1200),at:now()};
 log(o,actor,'Performer refused the task',o.refusal.reason);
 notify(o.businessId,'performerRefused',{orderId:o.id});notifyAdmin('performerRefused',{orderId:o.id});
 return o;
});}
// T-10: the performer asks for more time once per order; the client decides. A refusal keeps the deadline.
function requestExtension(actor,oid,days,reason){return mutate(()=>{
 const o=order(oid);
 requireThat(hasRole(actor,'performer')&&o.performerId===actor&&['confirmed','in_progress'].includes(o.status)&&!o.refusal&&!o.extensionRequested&&o.deadlineRequest?.decision!=='pending'&&Date.parse(o.deadline)>Date.now(),'extensionUnavailable');
 requireThat(Number.isInteger(days)&&days>=1&&days<=config.extensionMaxDays&&String(reason||'').trim().length>=12,'invalidExtension');
 const request={previousDeadline:o.deadline,proposedDeadline:workingDeadline(days,Date.parse(o.deadline)),proposedAt:now(),reason:String(reason).trim().slice(0,1200),decision:'pending',actorId:actor,byPerformer:true,days};
 (o.deadlineRequests??=[]).push(request);o.deadlineRequest=request;o.extensionRequested=true;
 log(o,actor,'Performer asked for more time',request.reason);
 notify(o.businessId,'extensionRequested',{orderId:o.id});
 return o;
});}
function start(actor,oid){return mutate(()=>{const o=order(oid);requireThat(o.performerId===actor,'taskOwnership');
 // T-15: work starts at payment. The call stays for orders saved by an earlier build in the 'confirmed' state.
 if(o.status==='in_progress'&&o.demoPayment&&!o.refusal)return o;
 requireThat(o.status==='confirmed'&&o.demoPayment&&o.performerSignedAt&&!o.refusal,'startUnavailable');o.status='in_progress';o.startedAt=now();log(o,actor,'Performer started work');notify(o.businessId,'workStarted',{orderId:o.id});return o;});}
const customerRevisions=o=>o.customerRevisionCount??o.revisionCount??0;
function deliveryFileKind(name){
 if(typeof name!=='string')return '';
 if(/\.(txt|csv|tsv|md)$/i.test(name))return 'text';
 return /\.(xlsx|xls|pdf|docx|pptx|png|jpe?g)$/i.test(name)?'metadata':'';
}
function deliveryLink(value){
 try{
  const url=new URL(String(value||'').trim());
  return url.protocol==='https:'||url.protocol==='http:'?url.href:'';
 }catch{return '';}
}
function submit(actor,oid,input){return mutate(()=>{const o=order(oid);requireThat(o.performerId===actor,'taskOwnership');requireThat(['in_progress','revision_requested'].includes(o.status)&&!o.refusal,'submitUnavailable');const late=failureKind(o)==='deadline';const body=String(input.text||'').trim();requireThat(body.length>=12,'deliveryLength');const resultLink=deliveryLink(input.link);
 const file=input.file;
 const kind=deliveryFileKind(file?.name);
 const textFile=kind==='text'&&typeof file.content==='string'&&file.content.length>0&&file.content.length<=131072;
 const metadata=kind==='metadata'&&Number.isSafeInteger(file.size)&&file.size>0;
 const attachment=textFile?file:metadata?{name:file.name,size:file.size,type:String(file.type||'application/octet-stream')}:null;
 requireThat(attachment||resultLink,'deliveryArtifactRequired');
 const versions=o.deliveryVersions??=(o.delivery?[o.delivery]:[]);o.deliveryVersion=(o.deliveryVersion??o.delivery?.version??0)+1;
 if(o.delivery)o.delivery.superseded=true;
 o.delivery={text:body,link:resultLink,file:attachment,at:now(),by:actor,version:o.deliveryVersion,changeSummary:String(input.changeSummary||'').slice(0,1000),customerVisible:true,superseded:false};versions.push(o.delivery);o.qa=null;if(late)o.lateDelivery={at:now(),deadline:o.deadline};o.status='client_review';o.autoAcceptAt=workingDeadline(config.autoAcceptWorkingDays);o.reminderAt=workingDeadline(config.autoAcceptWorkingDays-1);o.reminded=false;log(o,actor,`Submitted version ${o.delivery.version} for acceptance`);notify(o.businessId,'deliverySubmitted',{orderId:o.id});return o;});}
// P3/P4 — a verified performer is checked against two key criteria.
const disputeReasons=['deadline','missing','format','incomplete','scope','unavailable','other'];
function revision(actor,oid,reason,details){return mutate(()=>{
 const o=order(oid);
 requireThat(o.businessId===actor,'revisionCustomerOnly');
 requireThat(o.status==='client_review','clientReviewUnavailable');
 requireThat(String(reason||'').trim().length>=12,'revisionReason');
 const {classification='in_scope',criterion,expected='',file}=details||{};
 const text=String(reason).trim().slice(0,1200);
 requireThat(!details||(['in_scope','new_requirement','unclear'].includes(classification)&&Number.isInteger(criterion)&&criterion>=0&&criterion<criteriaFor(o).ru.length&&String(expected).trim().length>=8),'invalidRevisionDetails');
 const request={classification,criterion,reason:text,expected:String(expected).slice(0,1200),file,at:now(),by:actor};
 if(classification!=='in_scope'){
  (o.scopeRequests??=[]).push({...request,status:'pending'});
  log(o,actor,'Scope review requested',text);
  notifyAdmin('scopeReviewRequested',{orderId:o.id});
  return o;
 }
 requireThat(customerRevisions(o)<config.freeRevisions,'revisionQuota');
 o.customerRevisionCount=customerRevisions(o)+1;
 o.customerRevision=request;
 o.correctionKind='customer';
 o.status='revision_requested';
 {const fixBy=workingDeadline(config.revisionWorkingDays);if(!o.deadline||Date.parse(o.deadline)<Date.parse(fixBy)){o.deadline=fixBy;o.deadlineNotified=false;o.failureNotified=false;}}
 o.qa={...(o.qa||{}),clientRevisionReason:text};
 log(o,actor,'Client requested in-scope revision',text);
 notify(o.performerId,'clientCorrection',{orderId:o.id,reason:text});
 return o;
});}
function decideScope(actor,oid,index,decision,reason){return mutate(()=>{
 const o=order(oid),request=o.scopeRequests?.[index];
 requireThat(hasRole(actor,'admin')&&request?.status==='pending'&&['new_case','declined'].includes(decision)&&String(reason||'').trim().length>=12,'scopeDecisionUnavailable');
 Object.assign(request,{status:decision,decidedBy:actor,decidedAt:now(),decisionReason:String(reason).trim().slice(0,1200)});
 log(o,actor,'Scope request decided',request.decisionReason);
 notify(o.businessId,'scopeDecisionRecorded',{orderId:o.id});
 return o;
});}
function acceptAt(o,at){
 o.status='approved';
 o.acceptedAt=new Date(at).toISOString();
 o.payoutDueAt=workingDeadline(config.payoutWorkingDays,at);
 refreshLevel(o.performerId,o.serviceId);
}
function accept(actor,oid,checks){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor,'acceptCustomerOnly');requireThat(o.status==='client_review'&&o.delivery?.customerVisible,'qaApprovalRequired');
 // B-10 step 5, B-11 п. 1: the client confirms every item of the brief checklist.
 const total=criteriaFor(o).ru.length;
 requireThat(Array.isArray(checks)&&checks.length===total&&checks.every(value=>value===true),'checklistRequired');
 o.acceptance={checks:[...checks],at:now(),by:actor};
 acceptAt(o,Date.now());log(o,actor,'SME accepted deliverable');notifyAdmin('readyForPayout',{orderId:o.id});notify(o.performerId,'clientAccepted',{orderId:o.id});return o;});}
function dispute(actor,oid,reason,kind='other',criterion){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor,'disputeCustomerOnly');// T-15: a dispute follows the free revision and names its checklist item; before that the route is the revision.
 requireThat(o.status==='client_review'&&customerRevisions(o)>=config.freeRevisions,'disputeUnavailable');const named0=Number.isInteger(o.customerRevision?.criterion)?o.customerRevision.criterion:criterion;requireThat(Number.isInteger(named0)&&named0>=0&&named0<criteriaFor(o).ru.length,'disputeCriterion');requireThat(disputeReasons.includes(kind)&&String(reason||'').trim().length>=14,'disputeReason');o.dispute={kind,reason:String(reason).slice(0,1500),by:actor,createdAt:now(),resolved:false,dueAt:workingDeadline(config.disputeDecisionWorkingDays)};
 // T-15: a dispute continues the item named in the revision request; without one it names the item chosen at acceptance.
 const named=Number.isInteger(o.customerRevision?.criterion)?o.customerRevision.criterion:criterion;
 if(Number.isInteger(named)&&named>=0&&named<criteriaFor(o).ru.length)o.dispute.criterion=named;
 o.status='disputed';log(o,actor,'SME opened dispute');notifyAdmin('disputeOpened',{orderId:o.id});if(o.performerId)notify(o.performerId,'disputeOpenedPerformer',{orderId:o.id});return o;});}
// B-11 п. 3: when the deadline is missed the client chooses a full refund or re-posting the task with priority.
function failureKind(o,at=Date.now()){
 if(!o.performerId||o.demoPayment!==true||!['confirmed','in_progress','revision_requested'].includes(o.status))return null;
 if(o.refusal)return 'refusal';
 // A pending extension request of the performer is answered first; the deadline choice follows a refusal.
 if(o.deadline&&Date.parse(o.deadline)<=at)return 'deadline';
 return null;
}
// T-15: the client has failureChoiceDays working days to choose. A late result that was delivered stays on review, and the
// client may still take the refund or re-post until the result is accepted.
const failureUntil=o=>workingDeadline(config.stepWindows.failureChoiceDays,Date.parse(failureSince(o)));
const lateChoiceOpen=o=>o.status==='client_review'&&!!o.lateDelivery&&o.demoPayment===true;
const failureSince=o=>o.refusal&&!(o.deadline&&Date.parse(o.deadline)<Date.parse(o.refusal.at))?o.refusal.at:o.deadline;
// A performer's extension request is open until the deadline; unanswered, it expires and the deadline rule applies.
const extensionOpen=(o,at=Date.now())=>!!o.deadlineRequest?.byPerformer&&o.deadlineRequest.decision==='pending'&&Date.parse(o.deadline)>at;
const deadlineMissed=o=>!!failureKind(o);
function deadlineChoice(actor,oid,choice){return mutate(()=>{
 const o=order(oid);
 requireThat(o.businessId===actor||actor==='system'&&choice==='refund','chooseCustomerOnly');
 requireThat(lateChoiceOpen(o)&&actor!=='system'||deadlineMissed(o)&&(actor!=='system'||Date.parse(failureUntil(o))<=Date.now()),'deadlineChoiceUnavailable');
 requireThat(['refund','republish'].includes(choice),'invalidResolution');
 const previous=o.performerId,amount=quote(o).clientTotal,kind=failureKind(o)||'deadline';
 if(choice==='refund'){
  o.status='refunded';o.deadlineOutcome={choice,at:now(),performerId:previous,kind,auto:actor==='system'};
  record(o,'demo_refund',amount);
  log(o,actor,actor==='system'?'No choice by the client in time: full refund by default':'Deadline missed: full refund chosen by the client');
  notify(previous,'deadlineRefund',{orderId:o.id});notifyAdmin('deadlineRefund',{orderId:o.id});
  return o;
 }
 // The reserve goes back to the client; the same brief is posted again and shown first to performers.
 const data=st();
 // The demo ledger keeps one entry of each type per order, so the first payment is cleared before the new one; the lost card fee of a re-posted order is not shown (the model counts it in the refund share).
 data.ledger=data.ledger.filter(row=>row.orderId!==o.id);
 data.applications=data.applications.filter(item=>item.orderId!==o.id);
 (o.declinedBy??=[]).push(previous);
 (o.republications??=[]).push({at:now(),performerId:previous,price:amount,deadline:o.deadline,kind});
 Object.assign(o,{priority:true,performerId:null,price:null,targetWorkingDays:null,performerSignedAt:null,chosenAt:null,deadline:null,originalDeadline:null,
  demoPayment:false,demoPaymentProvider:undefined,financialSnapshot:undefined,agreedBrief:undefined,paidAt:undefined,confirmedAt:undefined,deadlineRequest:undefined,deadlineNotified:false,openedAt:now(),
  refusal:undefined,startedAt:undefined,payUntil:undefined,extensionRequested:false,failureNotified:false,
  delivery:undefined,autoAcceptAt:undefined,reminderAt:undefined,approval:undefined,payerId:undefined,customerSignedAt:undefined,representativeAppointedAt:undefined,replacementRequest:undefined,lateDelivery:undefined,chooseReminded:false,noOffersNotified:false});
 publish(o);
 log(o,actor,'Deadline missed: task re-posted with priority, reserve returned to the client');
 notify(previous,'deadlineRepublished',{orderId:o.id});notifyAdmin('deadlineRepublished',{orderId:o.id});
 return o;
});}
function respondToDispute(actor,oid,response){return mutate(()=>{
 const o=order(oid);
 requireThat(o.performerId===actor&&hasRole(actor,'performer')&&o.status==='disputed'&&o.dispute&&!o.dispute.response,'disputeResponseUnavailable');
 requireThat(String(response||'').trim().length>=14,'disputeReason');
 o.dispute.response={text:String(response).trim().slice(0,1500),performerId:actor,at:now()};
 log(o,actor,'Performer responded to dispute');
 return o;
});}
function resolve(actor,oid,resolution,reason){return mutate(()=>{
 const o=order(oid);
 requireThat(hasRole(actor,'admin'),'resolveCoordinatorOnly');
 requireThat(o.status==='disputed'&&o.dispute&&!o.dispute.resolved,'noOpenDispute');
 requireThat(['refund','revision','accept'].includes(resolution),'invalidResolution');
 const detail=String(reason||'').trim().slice(0,1200);
 requireThat(detail.length>=12,'decisionReasonRequired');
 if(resolution==='revision'){
  requireThat(o.performerId&&customerRevisions(o)<config.freeRevisions,'revisionQuota');requireThat(o.delivery&&!o.refusal,'qaApprovalRequired');
  o.customerRevisionCount=customerRevisions(o)+1;o.correctionKind='customer';o.status='revision_requested';
 }else if(resolution==='accept'){
  requireThat(o.delivery?.customerVisible,'qaApprovalRequired');acceptAt(o,Date.now());
 }else{
  requireThat(o.demoPayment&&!st().ledger.some(row=>row.orderId===oid&&row.type==='platform_commission'),'noOpenDispute');
  requireThat(detail.length>=12,'refundReason');
  o.status='refunded';o.dispute.refundReason=detail;
  record(o,'demo_refund',quote(o).clientTotal);
 }
 Object.assign(o.dispute,{resolved:true,resolution,resolvedAt:now(),decisionReason:detail});
 log(o,actor,'Dispute resolved',detail);
 const notification={refund:'disputeRefund',revision:'disputeRevision',accept:'disputeAccept'}[resolution];
 notify(o.businessId,notification,{orderId:o.id});
 if(o.performerId)notify(o.performerId,notification,{orderId:o.id});
 return o;
});}
function split(actor,oid){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='approved','settlementUnavailable');
 const q=quote(o);
 for(const [type,amount] of Object.entries({split_performer_gross:q.performerGross,social_payment:q.socialPayment,platform_commission:q.commission,provider_card_fee:q.cardFee,provider_payout_fee:q.payoutFee,simplified_tax:q.tax,platform_contribution:q.contribution}))record(o,type,amount);
 o.status='split_done';log(o,actor,'Split DEMO');return o;
});}
function schedulePayout(actor,oid){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='split_done','payoutScheduleUnavailable');
 o.payoutDueAt??=workingDeadline(config.payoutWorkingDays,Date.parse(o.acceptedAt||o.updatedAt));
 o.status='payout_pending';log(o,actor,'Demo payout scheduled');notify(o.performerId,'payoutScheduled',{orderId:o.id});return o;
});}
function completePayout(o,actor){
 o.demoPayout=true;o.status='completed';o.paidOutAt=now();
 if(o.inputFile){delete o.inputFile.content;o.inputFile.removed=true;o.inputFile.removedAt=now();}
 record(o,'performer_net_payout',quote(o).performerNet);log(o,actor,'DEMO payout complete');notify(o.performerId,'payoutCompleted',{orderId:o.id});return o;
}
function release(actor,oid){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='payout_pending','payoutUnavailable');
 return completePayout(o,actor);
});}
function processDue(at=Date.now(),options={}){
 let changed=false;const windows=options.windows!==false;
 for(const o of st().orders){
  if(['approved','split_done'].includes(o.status)&&o.payoutDueAt&&Date.parse(o.payoutDueAt)<at&&!o.payoutOverdueNotified){
   notifyAdmin('payoutOverdue',{orderId:o.id});notify(o.performerId,'payoutOverdue',{orderId:o.id});o.payoutOverdueNotified=true;changed=true;
  }
  // T-10: step windows. No offers in the window: the client is told once. Unpaid choice: the performer is released.
  if(windows&&o.status==='open_for_performers'&&o.offersUntil&&Date.parse(o.offersUntil)<=at&&!o.noOffersNotified&&!isSample(o)){
   notify(o.businessId,'noOffers',{orderId:o.id});o.noOffersNotified=true;changed=true;
  }
  if(windows&&o.status==='accepted_by_performer'&&o.offersUntil&&Date.parse(workingDeadline(config.stepWindows.chooseDays,Date.parse(o.offersUntil)))<=at&&!o.chooseReminded&&!isSample(o)){
   notify(o.businessId,'chooseReminder',{orderId:o.id});o.chooseReminded=true;changed=true;
  }
  if(windows&&['awaiting_payment','approval_pending'].includes(o.status)&&o.payUntil&&Date.parse(o.payUntil)<=at&&o.performerId){
   const previous=releaseChoice(o,'payment_timeout');log(o,'system','Payment window expired: the performer is released');
   notify(previous,'choiceReleased',{orderId:o.id});notify(o.businessId,'paymentWindowExpired',{orderId:o.id});changed=true;
  }
  if(windows&&failureKind(o,at)){
   if(o.deadlineRequest?.byPerformer&&o.deadlineRequest.decision==='pending'){o.deadlineRequest.decision='expired';o.deadlineRequest.decidedAt=new Date(at).toISOString();changed=true;}
   if(!o.failureNotified){notify(o.businessId,'performerFailed',{orderId:o.id});o.failureNotified=true;changed=true;}
   // T-12: the client's money is not left hanging. Without a choice in time the order is refunded in full.
   if(Date.parse(failureUntil(o))<=at){
    const previous=o.performerId,kind=failureKind(o,at);o.status='refunded';o.deadlineOutcome={choice:'refund',at:new Date(at).toISOString(),performerId:previous,kind,auto:true};
    record(o,'demo_refund',quote(o).clientTotal);log(o,'system','No choice by the client in time: full refund by default');
    notify(o.businessId,'failureAutoRefund',{orderId:o.id});notify(previous,'failureAutoRefundPerformer',{orderId:o.id});notifyAdmin('failureAutoRefund',{orderId:o.id});changed=true;continue;
   }
  }
  if(windows&&o.status==='in_progress'&&sla(o,at)?.state==='approaching'&&!o.deadlineNotified){
   notify(o.performerId,'deadlineApproaching',{orderId:o.id});o.deadlineNotified=true;changed=true;
  }
  if(o.status==='client_review'&&!o.reminded&&o.reminderAt&&Date.parse(o.reminderAt)<=at&&at<Date.parse(o.autoAcceptAt)){notify(o.businessId,'autoAcceptReminder',{orderId:o.id});o.reminded=true;changed=true;}
  if(o.status==='client_review'&&o.autoAcceptAt&&Date.parse(o.autoAcceptAt)<=at){
   o.acceptance={auto:true,at:new Date(at).toISOString()};acceptAt(o,at);log(o,'system','Case automatically accepted');changed=true;
  }
  if(o.status==='payout_pending'&&o.payoutDueAt&&Date.parse(o.payoutDueAt)<=at){completePayout(o,'system');changed=true;}
 }
 if(changed)save();
 return changed;
}
function review(actor,oid,rating,text,consent){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor&&['approved','split_done','payout_pending','completed'].includes(o.status),'reviewUnavailable');requireThat(!st().reviews.some(x=>x.orderId===oid),'reviewAlreadyLeft');const r=Number(rating);requireThat(Number.isInteger(r)&&r>=1&&r<=5,'reviewRating');requireThat(String(text||'').trim().length>=8,'reviewLength');st().reviews.unshift({id:id('rev'),orderId:oid,authorId:actor,performerId:o.performerId,rating:r,text:String(text).trim().slice(0,1000),publishedConsent:!!consent,createdAt:now(),demo:true});o.review=true;refreshLevel(o.performerId,o.serviceId);log(o,actor,`Rated ${r}/5`);notify(o.performerId,'reviewReceived',{orderId:o.id});return o;});}
// B-10 step 2: contacts are exchanged inside the platform only. The demo does not block a message; it marks it.
const contactPatterns=[
 /(?:\+7|(?<![\d ])8)[\s(-]*7\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}(?!\d)/u, // a Kazakhstan mobile number
 /[\w.+-]+@[\w-]+\.[a-z]{2,}/iu, // e-mail
 /(?:t\.me|wa\.me|telegram\.me|instagram\.com|vk\.com)\/[\w.]+/iu, // a link to a profile
 /(?:^|[\s(])@[a-z][a-z0-9_.]{3,}/iu, // a handle
 /(?:напиш\p{L}*|пиш\p{L}*|позвон\p{L}*|звон\p{L}*|найд\p{L}*|мой|моя|мне в|write (?:to )?me|text me|call me|my|жаз\p{L}*|менің)[^.!?\n]{0,40}(?:телеграм\p{L}*|telegram|whats?app|ватсап\p{L}*|вотсап\p{L}*|инст\p{L}*|insta\w*|номер\p{L}*|телефон\p{L}*|почт\p{L}*)/iu // an invitation to another channel
];
const hasContacts=text=>contactPatterns.some(pattern=>pattern.test(String(text||'')));
// The order chat refuses what the brief refuses: an IIN, a payment card number or a password. Phones and e-mails are only flagged.
function chatSensitive(text){
 const value=String(text||'');
 if(/(парол|password|құпиясөз|pin-?код|пин-?код|cvv|cvc)/i.test(value))return 'password';
 for(const match of value.matchAll(/(?<!\d)(?:\d[ -]?){13,19}(?!\d)/g)){const digits=match[0].replace(/\D/g,'');if(digits.length>=13&&digits.length<=19){let sum=0;for(let i=0;i<digits.length;i++){let n=Number(digits[digits.length-1-i]);if(i%2){n*=2;if(n>9)n-=9;}sum+=n;}if(sum%10===0)return 'card';}}
 if(/(?<![\d+])(?:\d[ \-]?){11}\d(?![ \-]?\d)/.test(value)&&!/(?:\+7|\b8)[\s\-()]*7\d{2}/.test(value.match(/(?<![\d+])(?:\d[ \-]?){11}\d/)?.[0]||''))return 'iin';
 return null;
}
function message(actor,oid,text){return mutate(()=>{const o=order(oid);requireThat(visible(o,actor),'chatUnavailable');let txt=String(text||'').trim();requireThat(txt.length>0&&txt.length<=1500,'chatLength');requireThat(!chatSensitive(txt),'chatPersonalData');const entry={id:id('msg'),orderId:oid,authorId:actor,text:txt,createdAt:now(),readBy:[actor]};
 if(hasContacts(txt)&&!hasRole(actor,'admin'))entry.contactWarning=true;
 st().messages.push(entry);log(o,actor,'Sent a message');[o.businessId,o.performerId,...st().users.filter(x=>x.role==='admin').map(x=>x.id)].filter(x=>x&&x!==actor).forEach(x=>notify(x,'chatReceived',{orderId:o.id},'message'));return o;});}
// Message read state is stored with each message. Old demo JSON without readBy remains compatible.
function unreadMessages(actor,oid=null){return st().messages.filter(m=>{
 const o=st().orders.find(x=>x.id===m.orderId);
 return !!o&&visible(o,actor)&&(!oid||m.orderId===oid)&&m.authorId!==actor&&!(Array.isArray(m.readBy)&&m.readBy.includes(actor));
}).length;}
function markThreadRead(actor,oid){
 const o=order(oid);requireThat(visible(o,actor),'chatUnavailable');
 const unseen=st().messages.filter(m=>m.orderId===oid&&m.authorId!==actor&&!(Array.isArray(m.readBy)&&m.readBy.includes(actor)));
 const alerts=st().notifications.filter(n=>n.userId===actor&&n.type==='message'&&!n.read&&(n.params?.orderId===oid||(!n.key&&n.text?.includes(oid))));
 if(!unseen.length&&!alerts.length)return 0;
 unseen.forEach(m=>{if(!Array.isArray(m.readBy))m.readBy=[];m.readBy.push(actor);});
 alerts.forEach(n=>{n.read=true;});
 save();return unseen.length;
}
// After a failed attempt the next one opens at the same time on the next working day: no unlimited instant retries.
const testRetryAt=(uid,sid)=>{const last=st().skillTests.filter(t=>t.userId===uid&&t.serviceId===sid).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))[0];if(!last||last.passed)return null;const at=last.retryAt||workingDeadline(1,Date.parse(last.createdAt));return Date.parse(at)>Date.now()?at:null;};
function test(actor,sid,answers,practical){return mutate(()=>{requireThat(hasRole(actor,'performer'),'testSpecialistOnly');requireThat(!testRetryAt(actor,sid),'testCooldown');const qs=window.SBTestBank[sid];requireThat(Array.isArray(qs),'invalidTest');requireThat(Array.isArray(answers)&&answers.length===qs.length&&answers.every(x=>Number.isInteger(x)&&x>=0&&x<=2),'testAnswersRequired');requireThat(typeof practical==='string'&&practical.trim().length>=20&&practical.length<=1500,'practicalLength');const score=qs.reduce((n,q,i)=>n+(answers[i]===q.correct?1:0),0),passed=score>=(window.SBAssessments?.passMark?.(qs.length)??3);st().skillTests.unshift({id:id('test'),userId:actor,serviceId:sid,score,total:qs.length,passed,practical,practicalApproved:false,createdAt:now(),...(passed?{}:{retryAt:workingDeadline(1)})});notify(actor,passed?'testPassed':'testFailed',{serviceId:sid,score,total:qs.length});return {score,total:qs.length,passed,retryAt:passed?null:workingDeadline(1)};});}
// P4 — a passed quiz requires a coordinator-approved practical answer.
function reviewPractical(actor,testId,approved,reason){return mutate(()=>{
 const attempt=st().skillTests.find(test=>test.id===testId);
 requireThat(hasRole(actor,'admin')&&attempt?.passed&&attempt.practical&&!attempt.practicalReviewedAt,'practicalReviewUnavailable');
 requireThat(approved||String(reason||'').trim().length>=12,'decisionReasonRequired');
 attempt.practicalReviewReason=String(reason||'').trim().slice(0,1200);
 attempt.practicalReviewerId=actor;
 attempt.practicalApproved=approved;attempt.practicalReviewedAt=now();
 const skills=user(attempt.userId).skills;
 if(approved&&!skills.includes(attempt.serviceId))skills.push(attempt.serviceId);
 notify(attempt.userId,approved?'practicalApproved':'practicalDeclined',{serviceId:attempt.serviceId,reason:attempt.practicalReviewReason});
 return attempt;
});}
function performerStanding(uid){
 const completedOrders=st().orders.filter(o=>o.performerId===uid&&o.status==='completed'&&!isSample(o));
 const completedIds=new Set(completedOrders.map(o=>o.id)),completed=completedIds.size;
 const reviews=st().reviews.filter(r=>r.performerId===uid&&completedIds.has(r.orderId)),rating=reviews.length?reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length:null;
 // One limit for everyone (T-12): it never depends on the rating (B-07) or on the level.
 return {rating,completed,paused:false,verified:false,limit:config.activeTaskLimit};
}
// ---- Access levels (B-07, T-09) ----
// What a performer has done in one category. Demo work samples are not counted.
function categoryRecord(uid,sid){
 const data=st(),all=data.orders.filter(o=>o.serviceId===sid&&!isSample(o));
 const mine=all.filter(o=>o.performerId===uid);
 const accepted=mine.filter(o=>['approved','split_done','payout_pending','completed'].includes(o.status));
 const ids=new Set(accepted.map(o=>o.id));
 const ratings=data.reviews.filter(r=>r.performerId===uid&&ids.has(r.orderId)).map(r=>r.rating);
 const dated=accepted.filter(o=>Number.isFinite(Date.parse(o.delivery?.at))&&Number.isFinite(Date.parse(o.originalDeadline||o.deadline)));
 const since=Date.now()-config.failureMarkDays*86400000,fresh=value=>Date.parse(value)>=since;
 const missedAt=all.flatMap(o=>[...(o.deadlineOutcome?.performerId===uid?[o.deadlineOutcome.at]:[]),...(o.republications||[]).filter(item=>item.performerId===uid).map(item=>item.at)]);
 const lateAt=mine.filter(o=>o.lateDelivery).map(o=>o.lateDelivery.at);
 const lostAt=mine.filter(o=>o.dispute?.resolved&&o.dispute.resolution==='refund').map(o=>o.dispute.resolvedAt);
 const missed=missedAt.length+lateAt.length,lostDisputes=lostAt.length;
 // Marks older than failureMarkDays no longer close the history path.
 const activeMarks=[...missedAt,...lateAt,...lostAt].filter(fresh),marksUntil=activeMarks.length?new Date(Math.max(...activeMarks.map(Date.parse))+config.failureMarkDays*86400000).toISOString():null;
 const recentMarks=[...missedAt,...lateAt].filter(fresh).length;
 return {recentMarks,accepted,ratings,rating:ratings.length?ratings.reduce((sum,value)=>sum+value,0)/ratings.length:null,
  clients:new Set(accepted.map(o=>companyKey(o.businessId))).size,
  onTime:dated.length?dated.filter(o=>Date.parse(o.delivery.at)<=Date.parse(o.deadline)).length/dated.length:null,
  firstPass:accepted.length?accepted.filter(o=>customerRevisions(o)===0).length/accepted.length:null,
  missed,lostDisputes,clean:activeMarks.length===0,marksUntil};
}
function levelProgress(uid,sid){
 const level=accessLevel(uid,sid),next=level>=1&&level<3?level+1:null,record=categoryRecord(uid,sid);
 const pending=(st().levelAssignments||[]).find(item=>item.userId===uid&&item.serviceId===sid&&item.status==='pending')||null;
 const granted=user(uid)?.levelLog?.filter(item=>item.serviceId===sid).at(-1)||null;
 if(!next)return {level,next:null,record,pending,granted,eligible:false};
 const rule=config.levelRules[next],from=config.levels.indexOf(rule.size);
 const counted=record.accepted.filter(o=>config.levels.indexOf(o.level)>=from);
 const ids=new Set(counted.map(o=>o.id));
 const ratings=st().reviews.filter(r=>r.performerId===uid&&ids.has(r.orderId)).map(r=>r.rating);
 const rating=ratings.length?ratings.reduce((sum,value)=>sum+value,0)/ratings.length:null;
 const clients=new Set(counted.map(o=>companyKey(o.businessId))).size;
 // Tasks of the needed size are open to this performer only when the current level already shows them.
 const reachable=config.accessLevels[level].includes(rule.size)&&level>=(config.categoryMinAccessLevel[sid]||1);
 const met={tasks:counted.length>=rule.tasks,clients:clients>=rule.clients,rating:rating!==null&&ratings.length>=rule.clients&&rating>=rule.rating,clean:record.clean};
 return {level,next,rule,record,pending,granted,reachable,tasks:counted.length,clients,rating,met,eligible:Object.values(met).every(Boolean)};
}
function grantLevel(uid,sid,level,by,actor){
 const account=user(uid);
 if(((account.accessLevels??={})[sid]||0)>=level)return false;
 account.accessLevels[sid]=level;
 // An assignment for a level already reached by history is closed: it can neither lower the level nor block the next one.
 for(const item of st().levelAssignments||[])if(item.userId===uid&&item.serviceId===sid&&item.status==='pending'&&item.level<=level&&by!=='assignment')Object.assign(item,{status:'superseded',reviewedAt:now()});
 (account.levelLog??=[]).push({serviceId:sid,level,by,actorId:actor||null,at:now()});
 notify(uid,'levelUp',{serviceId:sid,level});
}
// Called after acceptance and after a rating: the level grows by history, never falls.
function refreshLevel(uid,sid){
 if(!uid||!hasRole(uid,'performer'))return;
 for(let guard=0;guard<2;guard++){
  const progress=levelProgress(uid,sid);
  if(!progress.next||!progress.eligible)return;
  grantLevel(uid,sid,progress.next,'history');
 }
}
// The second way to a level (and the only one at launch): a practical assignment of the next size, checked by the admin
// against the acceptance checklist of that size.
const assignmentSize=level=>config.levels[level-1];
function submitLevelAssignment(actor,sid,answer,link){return mutate(()=>{
 const progress=levelProgress(actor,sid);
 requireThat(hasRole(actor,'performer')&&service(sid)&&progress.next&&!progress.pending,'levelAssignmentUnavailable');
 const declined=(st().levelAssignments||[]).find(item=>item.userId===actor&&item.serviceId===sid&&item.status==='declined');
 if(declined&&Date.parse(declined.reviewedAt)+config.levelAssignmentRetryDays*86400000>Date.now())throw Error(window.SBMessages.render('levelAssignmentRetry',{days:config.levelAssignmentRetryDays}));
 const text=String(answer||'').trim();
 requireThat(text.length>=40&&text.length<=3000,'levelAssignmentLength');
 const item={id:id('lvl'),userId:actor,serviceId:sid,level:progress.next,size:assignmentSize(progress.next),answer:text,link:deliveryLink(link),status:'pending',createdAt:now()};
 (st().levelAssignments??=[]).unshift(item);
 notifyAdmin('levelAssignmentSubmitted',{serviceId:sid,userId:actor});
 return item;
});}
function reviewLevelAssignment(actor,assignmentId,approved,checks,reason){return mutate(()=>{
 const item=(st().levelAssignments||[]).find(entry=>entry.id===assignmentId);
 requireThat(hasRole(actor,'admin')&&item?.status==='pending','levelAssignmentUnavailable');
 const total=service(item.serviceId).levels[item.size].criteria.ru.length,detail=String(reason||'').trim().slice(0,1200);
 requireThat(Array.isArray(checks)&&checks.length===total,'checklistRequired');
 requireThat(approved?checks.every(value=>value===true):detail.length>=12,approved?'checklistRequired':'decisionReasonRequired');
 Object.assign(item,{status:approved?'approved':'declined',checks:[...checks],reason:detail,reviewerId:actor,reviewedAt:now()});
 if(approved)grantLevel(item.userId,item.serviceId,item.level,'assignment',actor);
 else notify(item.userId,'levelAssignmentDeclined',{serviceId:item.serviceId,reason:detail});
 return item;
});}
const levelAssignments=()=>st().levelAssignments||[];
function canTake(uid,orderBeingAssigned){
 const standing=performerStanding(uid);
 const active=['confirmed','in_progress','qa_review','revision_requested','client_review','disputed'];
 const commitments=st().orders.filter(o=>o.id!==orderBeingAssigned&&(
  o.performerId===uid&&[...active,'awaiting_payment','approval_pending'].includes(o.status)
 ));
 return !standing.paused&&commitments.length<standing.limit;
}
// P11 — offer repeat work to the preferred available performer first.
const requiredAccessLevel=o=>Math.max(config.categoryMinAccessLevel[o.serviceId]||1,config.levels.indexOf(o.level||'M')+1);
function accessLevel(uid,sid){
 if(!qualification(uid,sid))return 0;
 const stored=Number(user(uid)?.accessLevels?.[sid]);
 return Number.isInteger(stored)&&stored>=1&&stored<=3?stored:1;
}
// The named performer sees a repeat order first for half of the offers window, so the window never ends before others can answer.
const priorityWindowHours=o=>config.priorityHours/2;
function canSeeCase(o,uid){
 if(!qualification(uid,o.serviceId)||o.declinedBy?.includes(uid))return false;
 if(!['open_for_performers','accepted_by_performer'].includes(o.status))return false;
 if(accessLevel(uid,o.serviceId)<requiredAccessLevel(o))return false;
 if(!o.openedAt||Date.now()-Date.parse(o.openedAt)>=priorityWindowHours(o)*3600000)return true;
 // "Hire again": the performer named by the client sees the task first, within the repeat limit.
 const eligible=id=>user(id)?.available&&qualification(id,o.serviceId)&&accessLevel(id,o.serviceId)>=requiredAccessLevel(o)&&canTake(id)&&!o.declinedBy?.includes(id)&&!repeatLimitReached(o.businessId,id,o.serviceId);
 if(o.preferredPerformer&&eligible(o.preferredPerformer))return uid===o.preferredPerformer;
 return true;
}
function canReplace(){return false;}
function answerDeadline(actor,oid,accepted){return mutate(()=>{
 const o=order(oid),request=o.deadlineRequest;
 requireThat(o.businessId===actor&&request?.decision==='pending'&&['open_for_performers','accepted_by_performer','confirmed','in_progress','disputed'].includes(o.status)&&(!request.byPerformer||extensionOpen(o)),'extensionUnavailable');
 request.decision=accepted?'accepted':'rejected';
 request.decidedAt=now();
 if(accepted)o.deadline=request.proposedDeadline;
 else if(request.byPerformer)notify(o.performerId,'extensionRejected',{orderId:o.id});
 else if(o.status!=='disputed'){
  o.status='disputed';
  o.dispute={reason:request.reason,kind:'deadline_extension_rejected',by:actor,createdAt:request.decidedAt,resolved:false};
 }
 if(accepted&&request.byPerformer)notify(o.performerId,'extensionAccepted',{orderId:o.id});
 log(o,actor,'Deadline decision');
 return o;
});}
function rehearsalCoordinator(o){
 if(!o.quickDemo)return null;
 return st().users.find(account=>account.role==='admin'&&account.demo)?.id||null;
}
function acceptDemoContract(actor,oid,signed,offer){return apply(actor,oid,signed,offer);}
function submitDemoDelivery(actor,oid,input){return submit(actor,oid,input);}
function acceptDemoDelivery(actor,oid,checks){
 const o=accept(actor,oid,checks),coordinator=rehearsalCoordinator(o);
 if(coordinator){split(coordinator,oid);schedulePayout(coordinator,oid);release(coordinator,oid);}
 return o;
}
function operations(at=Date.now()){
 const orders=st().orders;
 const status=(...values)=>o=>values.includes(o.status);
 const payout=status('approved','split_done','payout_pending');
 const active=status('confirmed','in_progress','revision_requested','client_review','approved','split_done','payout_pending','disputed');
 const checks={
  briefs:status('brief_review'),clarifications:status('clarification_pending'),quotes:status('quote_pending','quote_sent'),
  matching:status('open_for_performers'),confirmation:status('accepted_by_performer','awaiting_payment','approval_pending'),active,
  revisions:o=>o.status==='revision_requested',
  approaching:o=>sla(o,at)?.state==='approaching',overdue:o=>sla(o,at)?.state==='overdue'&&!payout(o),
  extensions:o=>active(o)&&o.deadlineRequest?.decision==='pending',levels:()=>false,
  disputes:status('disputed'),payouts:payout,overduePayouts:o=>payout(o)&&sla(o,at)?.state==='overdue'
 };
 return Object.fromEntries(Object.entries(checks).map(([key,test])=>[key,orders.filter(test)]));
}
function responsible(o){
 if(['completed','cancelled','refunded'].includes(o.status))return null;
 if(failureKind(o))return 'customer';
 if(o.replacementRequest?.pending)return 'coordinator';
 if(o.deadlineRequest?.decision==='pending')return 'customer';
 if(['quote_sent','clarification_pending','accepted_by_performer','approval_pending','awaiting_payment','client_review'].includes(o.status))return 'customer';
 if(['open_for_performers','confirmed','in_progress','revision_requested'].includes(o.status))return 'performer';
 return 'coordinator';
}
function sla(o,at=Date.now()){
 const terminal=['completed','cancelled','refunded'];
 if(terminal.includes(o.status))return null;
 const hours=(value,n)=>calendarDeadline(n,Date.parse(value));
 const target={
  quote_pending:()=>hours(o.createdAt,config.customQuoteHours),
  qa_review:()=>workingDeadline(config.qaTargetWorkingDays,Date.parse(o.delivery.at)),
  client_review:()=>o.autoAcceptAt,
  approved:()=>o.payoutDueAt,
  split_done:()=>o.payoutDueAt,
  payout_pending:()=>o.payoutDueAt,
  confirmed:()=>o.deadline,
  open_for_performers:()=>o.deadline,
  accepted_by_performer:()=>o.deadline,
  in_progress:()=>o.deadline,
  revision_requested:()=>o.deadline
 }[o.status]?.();
 if(!target)return null;
 const minutes=Math.ceil((Date.parse(target)-at)/60000);
 return {target,minutes,state:minutes<0?'overdue':minutes<=120?'approaching':'on_track'};
}
function requestQaCall(actor,input){
 requireThat(hasRole(actor,'performer'),'qaCallSpecialistOnly');
 requireThat(['morning','afternoon','evening'].includes(input.slot),'qaCallTime');
 const note=String(input.note||'').trim(),requestId=String(input.requestId||'');
 requireThat(note.length<=500&&requestId.length>=8&&requestId.length<=100,'invalidQaCall');
 const previous=st().activityLog.find(entry=>entry.type==='demo_qa_call'&&entry.actorId===actor&&entry.requestId===requestId);
 if(previous)return previous;
 const entry={id:id('qa-call'),type:'demo_qa_call',actorId:actor,orderId:null,action:'Demo QA call preference recorded',slot:input.slot,note,requestId,createdAt:now(),demo:true};
 st().activityLog.unshift(entry);
 if(!save()){st().activityLog.shift();throw Error(window.SBMessages.render('qaCallSaveFailed'));}
 return entry;
}
function updateProfile(actor,input){return mutate(()=>{const u=user(actor);requireThat(u,'userMissing');const name=String(input.name||'').trim(),description=String(input.bio||'').trim();requireThat(actor==='a1'||name.length>=2&&name.length<=70,'nameLength');requireThat(description.length<=1000,'bioLength');if(actor!=='a1')u.name=name;u.bio=description;u.available=!!input.available;if(u.role==='business'){requireThat(String(input.company||'').trim().length>=2,'companyRequired');u.company=String(input.company).trim().slice(0,120);}if(u.role==='performer'){u.field=String(input.field||'').trim().slice(0,100);}return u;});}
function markRead(actor,idv){return mutate(()=>{const n=st().notifications.find(x=>x.id===idv&&x.userId===actor);if(n)n.read=true;return n;});}
function markAllRead(actor){return mutate(()=>{st().notifications.filter(x=>x.userId===actor).forEach(x=>x.read=true);});}
function changeLanguage(lang){return mutate(()=>{requireThat(['ru','kz','en'].includes(lang),'unsupportedLanguage');st().settings.language=lang;});}
function withdrawConsent(actor,oid){return mutate(()=>{
 const o=order(oid);
 requireThat(o.businessId===actor&&['approved','split_done','payout_pending','completed'].includes(o.status),'reviewUnavailable');
 const review=st().reviews.find(r=>r.orderId===oid);
 if(review){review.publishedConsent=false;review.consentWithdrawnAt=now();log(o,actor,'Publication consent withdrawn');}
 return o;
});}
// Schema 9: the seeded month is ordinary demo data (histories, levels, repeat limits and finance count it). Only an order
// marked demoSeed (a work sample saved by an earlier build) is a sample.
const isSample=o=>o?.demoSeed===true;
const isWorkSample=o=>isSample(o)&&o?.status==='completed';
const inPilotSession=(o,session)=>!!session&&o.pilotSession===session&&!isSample(o);
function getPortfolio(uid){return st().orders.filter(o=>o.performerId===uid&&o.status==='completed').map(o=>({order:o,review:st().reviews.find(r=>r.orderId===o.id)}));}
function analytics(scope=()=>true){
 const data=st(),orders=data.orders.filter(o=>!isSample(o)&&scope(o));
 const orderIds=new Set(orders.map(o=>o.id)),paid=orders.filter(o=>o.demoPayment);
 const paidIds=new Set(paid.map(o=>o.id));
 const reviews=data.reviews.filter(r=>paidIds.has(r.orderId));
 const completed=paid.filter(o=>o.status==='completed');
 const paidByCompany=new Map();
 for(const order of paid){
  const company=companyKey(order.businessId);
  if(company)paidByCompany.set(company,(paidByCompany.get(company)||0)+1);
 }
 const repeat=[...paidByCompany.values()].filter(count=>count>1).length;
 const performers=data.users.filter(u=>u.role==='performer');
 const observed=paid.filter(o=>o.qaAttemptCount>0);
 const dated=completed.filter(o=>Number.isFinite(Date.parse(o.delivery?.at))&&Number.isFinite(Date.parse(o.deadline)));
 const offered=data.notifications.filter(n=>n.key==='eligibleCase'&&orderIds.has(n.params?.orderId));
 const acceptance=offered.filter(n=>data.applications.some(a=>a.orderId===n.params.orderId&&a.performerId===n.userId)).length;
 const divide=(n,d)=>d?n/d:null;
 const sum=(orders,key)=>orders.reduce((total,o)=>total+quote(o)[key],0);
 const ledger=(type)=>data.ledger.filter(row=>row.type===type&&orderIds.has(row.orderId)).reduce((total,row)=>total+row.amount,0);
 return {
  registeredBusinesses:new Set(data.users.filter(u=>u.role==='business').map(u=>companyKey(u.id))).size,
  payingBusinesses:paidByCompany.size,repeatCustomers:repeat,repeatRate:divide(repeat,paidByCompany.size),
  completed:completed.length,repeatOrders:paid.filter(o=>o.repeatOf).length,repeatOrderClients:new Set(paid.filter(o=>o.repeatOf).map(o=>companyKey(o.businessId))).size,averageOrderValue:divide(sum(paid,'clientTotal'),paid.length),ordersPerCustomer:divide(paid.length,paidByCompany.size),
  byCategory:data.services.map(service=>[service.id,paid.filter(o=>o.serviceId===service.id).length]),
  registeredPerformers:performers.length,qualified:performers.filter(u=>data.services.some(s=>qualification(u.id,s.id))).length,
  available:performers.filter(u=>u.available).length,active:performers.filter(u=>orders.some(o=>o.performerId===u.id&&!['completed','cancelled','refunded'].includes(o.status))).length,
  casesPerPerformer:divide(completed.length,performers.length),acceptanceRate:divide(acceptance,offered.length),
  onTime:divide(dated.filter(o=>Date.parse(o.delivery.at)<=Date.parse(o.deadline)).length,dated.length),onTimeSample:dated.length,
  qaFirstPass:divide(observed.filter(o=>o.deliveryVersions?.[0]?.qa?.passed).length,observed.filter(o=>o.deliveryVersions?.[0]?.qa).length),
  corrections:divide(observed.filter(o=>o.internalCorrectionCount>0).length,observed.length),
  revisions:divide(paid.filter(o=>customerRevisions(o)>0).length,paid.length),
  refunds:divide(paid.filter(o=>o.status==='refunded').length,paid.length),disputes:divide(paid.filter(o=>o.dispute).length,paid.length),
  averageRating:divide(reviews.reduce((n,r)=>n+r.rating,0),reviews.length),ratingSample:new Set(reviews.map(r=>r.orderId)).size,
  cash:{held:ledger('held'),refunded:ledger('demo_refund'),gross:ledger('split_performer_gross'),net:ledger('performer_net_payout')}
 };
}
// Team model assumptions next to what the site has measured (H7). Contacts are entered by hand: sales are personal (F-17).
function pilotFacts(scope=()=>true){
 const data=st(),orders=data.orders.filter(o=>!isSample(o)&&scope(o)),paid=orders.filter(o=>(o.demoPayment||o.status==='refunded'&&o.financialSnapshot)&&!o.cancelledBeforeStart);
 const divide=(n,d)=>d?n/d:null,a=config.modelAssumptions;
 const companies=new Set(paid.map(o=>companyKey(o.businessId)));
 const refunded=paid.filter(o=>o.status==='refunded'),disputed=paid.filter(o=>o.dispute);
 const mix=Object.fromEntries(config.levels.map(level=>[level,divide(paid.filter(o=>o.level===level).length,paid.length)]));
 // Same formula as the model: fee minus provider fees, a refund keeps only the acceptance fee, each dispute costs admin time.
 const contribution=divide(paid.reduce((sum,o)=>{const q=quote(o);return sum+(o.status==='refunded'?-q.cardFee:q.contribution);},0)-disputed.length*a.disputeAdminCost,paid.length);
 const contacts=Number.isFinite(data.pilot?.contacts)?data.pilot.contacts:null;
 return {sample:paid.length,cancelledBeforeStart:orders.filter(o=>o.cancelledBeforeStart).length,mix,averageOrder:divide(paid.reduce((sum,o)=>sum+quote(o).clientTotal,0),paid.length),
  disputes:divide(disputed.length,paid.length),refunds:divide(refunded.length,paid.length),
  ordersPerClient:divide(paid.length,companies.size),payingClients:companies.size,contacts,
  // Team model: every order costs the fixed package price; the share stays 1 unless a size ever has a range.
  priceToMidpoint:divide(paid.reduce((sum,o)=>{const [low,high]=config.ranges[o.level]||[];return sum+(low?quote(o).clientTotal/((low+high)/2):1);},0),paid.length),
  // The team model has no contact funnel, so the fact is the share of paying clients among the contacts entered.
  payingPerContacts:contacts?companies.size/contacts*(a.contacts||1):null,contribution};
}
function setPilotContacts(actor,value){return mutate(()=>{
 requireThat(hasRole(actor,'admin'),'insufficientPermissions');
 const contacts=Number(value);
 requireThat(Number.isInteger(contacts)&&contacts>=0&&contacts<=100000,'invalidContacts');
 (st().pilot??={}).contacts=contacts;
 return contacts;
});}
function stats(uid){
 const data=st(),role=user(uid)?.role;
 const orders=data.orders.filter(o=>role==='admin'?!isWorkSample(o):!isSample(o)&&(role==='business'?o.businessId===uid:o.performerId===uid));
 const ids=new Set(orders.map(o=>o.id));
 const total=type=>data.ledger.filter(x=>x.type===type&&ids.has(x.orderId)).reduce((sum,x)=>sum+x.amount,0);
 return {all:orders.length,active:orders.filter(o=>!['completed','refunded','cancelled'].includes(o.status)).length,
  complete:orders.filter(o=>o.status==='completed').length,pending:orders.filter(o=>['qa_review','client_review','disputed'].includes(o.status)).length,
  unread:data.notifications.filter(x=>x.userId===uid&&!x.read).length,payouts:total('performer_net_payout'),commissions:total('platform_commission')};
}
window.SBData={chatSensitive,testRetryAt,performerAgreement,acceptPerformerAgreement,documentsAccepted,failureSince,failureUntil,lateChoiceOpen,extensionOpen,withdrawOffer,refuse,requestExtension,extendOffers,stepWindow,failureKind,categoryRecord,levelProgress,submitLevelAssignment,reviewLevelAssignment,levelAssignments,assignmentSize,hasContacts,pilotFacts,setPilotContacts,deadlineChoice,deadlineMissed,choose,offers,applied,repeatCount,repeatLimitReached,accessLevel,requiredAccessLevel,canTake,canReplace,deliveryFileKind,deliveryLink,isSample,isWorkSample,inPilotSession,acceptDemoContract,submitDemoDelivery,acceptDemoDelivery,operations,responsible,calendarDeadline,drafts,saveDraft,duplicateDraft,deleteDraft,convertDraft,askClarification,answerClarification,respondToDispute,decideScope,reviewBrief,analytics,disputeReasons,withdrawConsent,canApprove,canPay,decideApproval,companyKey,answerDeadline,sla,customerRevisions,requestQaCall,reviewPractical,performerStanding,canSeeCase,quote,chargeQuote,criteriaFor,sendQuote,answerQuote,decline,split,schedulePayout,processDue,user,service,order,hasRole,visible,qualification,share,commission,priceFor,createOrder,pay,cancel,apply,start,submit,revision,accept,dispute,resolve,release,review,message,unreadMessages,markThreadRead,test,updateProfile,markRead,markAllRead,changeLanguage,getPortfolio,stats,id,workingDeadline,workingDaysLeft};
})();
