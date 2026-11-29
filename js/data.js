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
// P1, P5, P12, P13, P14, P17 — all case amounts use this calculation.
function quote(order){
 const settings=st().settings,round=Math.round;
 const base=order.custom?order.price:(service(order.serviceId)?.levels[order.level||'Standard']?.price??0);
 const caseprice=order.express?round(base*(1+settings.expressRate)):base;
 const serviceFee=round(caseprice*settings.serviceFeeRate);
 const pilotDiscount=order.pilotEligible?round(caseprice*settings.pilotDiscountRate):0;
 const clientTotal=caseprice+serviceFee-pilotDiscount;
 const commission=round(caseprice*settings.commissionRate),performerGross=caseprice-commission;
 const opv=round(performerGross*settings.tax.opv),vosms=round(performerGross*settings.tax.vosms);
 const ipn=round((performerGross-opv-vosms)*settings.tax.ipn),performerNet=performerGross-opv-vosms-ipn;
 const so=performerGross*settings.tax.so;
 const halykAcceptance=clientTotal*settings.halyk[order.demoPaymentProvider==='card'?'card':'qr'];
 const halykPayout=Math.max(settings.halyk.payoutMin,performerNet*settings.halyk.payout);
 const platformRevenue=commission+serviceFee-pilotDiscount,marginY1=platformRevenue-halykAcceptance-halykPayout-so;
 const {full,short,shortShare,rework}=settings.review;
 const reviewCost=((1-shortShare)*full+shortShare*short)*(1+rework);
 return {reviewCost,base,caseprice,serviceFee,pilotDiscount,clientTotal,commission,performerGross,opv,vosms,ipn,performerNet,so,halykAcceptance,halykPayout,platformRevenue,marginY1,marginFromM13:marginY1-reviewCost};
}
const priceFor=o=>quote(o).caseprice;
const share=o=>quote(o).performerNet;
const commission=o=>quote(o).commission;
function criteriaFor(o){return o.criteria||service(o.serviceId).levels[o.level||'Standard'].criteria;}
function pilotEligible(o){
 const data=st();
 return data.users.filter(u=>u.role==='business').slice(0,data.settings.pilotDiscountSlots).some(u=>u.id===o.businessId)&&!data.orders.some(other=>other.id!==o.id&&other.businessId===o.businessId&&other.demoPayment);
}
function chargeQuote(o){return quote({...o,pilotEligible:o.demoPayment?o.pilotEligible:pilotEligible(o)});}
function log(o,actor,action){st().activityLog.unshift({id:id('evt'),orderId:o.id,actorId:actor,action,createdAt:now()});o.updatedAt=now();}
function notify(uid,key,params,type='info'){if(!uid)return;st().notifications.unshift({id:id('nt'),userId:uid,type,key,params,createdAt:now(),read:false});}
function notifyAdmin(key,params){st().users.filter(x=>x.role==='admin').forEach(x=>notify(x.id,key,params));}
function workingDeadline(days,from=Date.now()){let dt=new Date(from),n=0;while(n<days){dt.setDate(dt.getDate()+1);if(dt.getDay()!==0&&dt.getDay()!==6)n++;}return dt.toISOString();}
function nextOrderId(){let n=Math.max(1002,...st().orders.map(o=>Number((o.id.match(/SB-(\d+)/)||[])[1])||0));return `SB-${n+1}`;}
const visible=(o,uid)=>hasRole(uid,'admin')||o.businessId===uid||o.performerId===uid;
function qualification(uid,sid){
 const group=service(sid)?.skillGroup;
 return st().skillTests.some(test=>test.userId===uid&&test.passed&&test.practicalApproved&&(test.serviceId===sid||(group&&service(test.serviceId)?.skillGroup===group)));
}
function mutate(f){const out=f();save();return out;}
function createOrder(actor,input){return mutate(()=>{requireThat(hasRole(actor,'business'),'createCustomerOnly');requireThat(service(input.serviceId),'serviceMissing');const title=String(input.title||'').trim(),brief=String(input.brief||'').trim();requireThat(title.length>=5&&title.length<=130,'titleLength');requireThat(brief.length>=25&&brief.length<=3500,'briefLength');requireThat(input.materialsRights===true&&input.caseRules===true,'acceptTerms');const custom=input.custom===true;
requireThat(!custom||input.scopeAccepted===true,'acceptScope');
const level=input.level||'Standard';
requireThat(service(input.serviceId).levels[level],'invalidLevel');
const price=custom?0:service(input.serviceId).levels[level].price;
const days=st().settings.targetWorkingDays;

requireThat(Number.isInteger(days)&&days>=1&&days<=365,'deadlineRange');
const briefDetails={};
for(const key of ['goal','audience','deliverables','materials','acceptance']){
 const value=String(input.briefDetails?.[key]||'').trim();
 requireThat(value.length<=1500,'briefFieldLength');
 if(value)briefDetails[key]=value;
}
const repeat=input.repeatId?st().orders.find(previous=>previous.id===input.repeatId&&previous.businessId===actor&&previous.status==='completed'):null;
const o={id:nextOrderId(),repeatOf:repeat?.id,preferredPerformer:repeat?.performerId||(hasRole(input.preferredPerformer,'performer')?input.preferredPerformer:null),serviceId:input.serviceId,custom,level,reviewWarning:/отч[её]тность|налоговая|договор|диплом|эссе|пароль|отзывы/iu.test(brief),keyCriteria:service(input.serviceId).levels[level].criteriaMeta,acceptances:[{doc:'materials',version:1,at:now()},{doc:'case-rules',version:1,at:now()}],criteria:service(input.serviceId).levels[level].criteria,expressRequested:input.express===true,price,targetWorkingDays:days,businessId:actor,performerId:null,title,brief,briefDetails,notes:String(input.notes||'').slice(0,2000),inputFile:input.inputFile||null,status:custom?'quote_pending':input.express?'express_pending':'awaiting_payment',demoPayment:false,revisionCount:0,deadline:workingDeadline(days),createdAt:now(),updatedAt:now(),delivery:null,qa:null,review:null,demoPayout:false,dispute:null};st().orders.unshift(o);log(o,actor,'Created draft order');notifyAdmin('orderCreated',{orderId:o.id});return o;});}
// P10 — the coordinator supplies the custom quote; the customer decides before paying.
function sendQuote(actor,oid,price,level,days){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='quote_pending','quoteUnavailable');
 requireThat(Number.isSafeInteger(price)&&price>=st().settings.customMinPrice&&Number.isSafeInteger(days)&&days>0&&days<=365&&service(o.serviceId).levels[level],'invalidQuote');
 Object.assign(o,{price,level,criteria:service(o.serviceId).levels[level].criteria,targetWorkingDays:days,status:'quote_sent'});
 log(o,actor,'Custom quote sent');return o;
});}
function answerQuote(actor,oid,accepted){return mutate(()=>{
 const o=order(oid);requireThat(o.businessId===actor&&o.status==='quote_sent','quoteUnavailable');
 o.status=accepted?(o.expressRequested?'express_pending':'awaiting_payment'):'cancelled';log(o,actor,'Custom quote decision');return o;
});}
// P12 — Express is confirmed by the coordinator before payment.
function answerExpress(actor,oid,accepted){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='express_pending','expressUnavailable');
 o.express=!!accepted;o.status='awaiting_payment';log(o,actor,'Express decision');return o;
});}
function pay(actor,oid,provider='qr'){return mutate(()=>{
 const o=order(oid);requireThat(o.businessId===actor&&o.status==='awaiting_payment'&&!o.demoPayment,'paymentUnavailable');
 requireThat(['qr','card'].includes(provider),'invalidPaymentMethod');
 o.pilotEligible=pilotEligible(o);o.demoPaymentProvider=provider;o.demoPayment=true;o.customerSignedAt=now();o.status='paid_held';
 o.deadline=o.express?new Date(Date.now()+86400000).toISOString():workingDeadline(o.targetWorkingDays);
 record(o,'held',quote(o).clientTotal);
 log(o,actor,'Halyk ePay DEMO: payment held');return o;
});}
function record(o,type,amount){st().ledger.unshift({id:id('txn'),orderId:o.id,type,amount,createdAt:now(),demo:true});}
function openPaid(actor,oid){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='paid_held','paymentNotHeld');
 o.status='open_for_performers';o.openedAt=now();log(o,actor,'Case opened for performers');return o;
});}
function cancel(actor,oid){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor||hasRole(actor,'admin'),'insufficientPermissions');requireThat(['quote_pending','quote_sent','express_pending','awaiting_payment'].includes(o.status),'unpaidCancellationOnly');o.status='cancelled';log(o,actor,'Cancelled unpaid order');return o;});}
function apply(actor,oid,signed){return mutate(()=>{const o=order(oid);requireThat(hasRole(actor,'performer'),'applySpecialistOnly');requireThat(['open_for_performers','accepted_by_performer'].includes(o.status),'applicationsClosed');requireThat(canTake(actor)&&user(actor).available,'activeCaseLimit');requireThat(signed===true,'acceptContract');requireThat(canSeeCase(o,actor),'categoryTestRequired');requireThat(!st().applications.some(a=>a.orderId===oid&&a.performerId===actor),'alreadyApplied');st().applications.unshift({id:id('app'),orderId:oid,performerId:actor,signedAt:now(),createdAt:now()});o.status='accepted_by_performer';log(o,actor,'Performer applied');notifyAdmin('applicationReceived',{orderId:o.id,name:user(actor).name});return o;});}
function assign(actor,oid,performerId){return mutate(()=>{const o=order(oid);requireThat(hasRole(actor,'admin'),'assignCoordinatorOnly');requireThat(['open_for_performers','accepted_by_performer'].includes(o.status)&&o.demoPayment&&st().applications.some(a=>a.orderId===oid&&a.performerId===performerId&&a.signedAt),'matchingUnavailable');requireThat(hasRole(performerId,'performer')&&qualification(performerId,o.serviceId),'qualifiedSpecialistRequired');requireThat(canTake(performerId)&&user(performerId).available,'specialistUnavailable');o.performerId=performerId;o.performerSignedAt=st().applications.find(a=>a.orderId===oid&&a.performerId===performerId).signedAt;o.status='confirmed';log(o,actor,`Coordinator confirmed ${user(performerId).name}`);notify(performerId,'assignmentConfirmed',{orderId:o.id});notify(o.businessId,'specialistSelected',{orderId:o.id});return o;});}
function start(actor,oid){return mutate(()=>{const o=order(oid);requireThat(o.performerId===actor,'taskOwnership');requireThat(o.status==='confirmed','startUnavailable');o.status='in_progress';log(o,actor,'Performer started work');notify(o.businessId,'workStarted',{orderId:o.id});return o;});}
function submit(actor,oid,input){return mutate(()=>{const o=order(oid);requireThat(o.performerId===actor,'taskOwnership');requireThat(['in_progress','revision_requested'].includes(o.status),'submitUnavailable');const body=String(input.text||'').trim();requireThat(body.length>=12,'deliveryLength');o.delivery={text:body,file:input.file||null,at:now(),by:actor,version:(o.delivery?.version||0)+1};o.qa=null;o.status='qa_review';log(o,actor,`Submitted version ${o.delivery.version} for QA`);notifyAdmin('qaPending',{orderId:o.id});return o;});}
// P3/P4 — a verified specialist is checked against two key criteria.
function reviewChecklist(o){
 const short=performerStanding(o.performerId).verified;
 const criteria=criteriaFor(o);
 return {type:short?'short':'full',criteria:Object.fromEntries(Object.entries(criteria).map(([lang,items])=>[lang,short?items.filter((_,index)=>(o.keyCriteria||service(o.serviceId).levels[o.level||'Standard'].criteriaMeta).some(item=>item.key&&item.index===index)):items]))};
}
function qa(actor,oid,passed,notes,checks){return mutate(()=>{const o=order(oid);requireThat(hasRole(actor,'admin'),'qaCoordinatorOnly');requireThat(o.status==='qa_review'&&o.delivery,'noDelivery');const checklist=reviewChecklist(o);const note=String(notes||'').trim().slice(0,1200);requireThat(note.length>0,'qaFeedbackRequired');if(passed)requireThat(Array.isArray(checks)&&checks.length===checklist.criteria.ru.length&&checks.every(x=>x===true),'qaChecklistRequired');else requireThat(note.length>=12,'qaRejectionReason');o.qa={type:checklist.type,passed,note,checks:checks||[],at:now(),by:actor};if(passed){o.status='client_review';o.autoAcceptAt=workingDeadline(st().settings.autoAcceptWorkingDays);o.reminderAt=workingDeadline(st().settings.autoAcceptWorkingDays-1);o.reminded=false;notify(o.businessId,'qaPassed',{orderId:o.id});}else if(o.revisionCount<st().settings.maxRevisions){o.revisionCount++;o.status='revision_requested';notify(o.performerId,'qaCorrection',{orderId:o.id,note});}else{o.status='disputed';o.dispute={reason:'Повторный отказ QA: '+note,by:actor,createdAt:now(),resolved:false};notify(o.businessId,'qaDispute',{orderId:o.id});}log(o,actor,'QA '+checklist.type+(passed?' accepted':' rejected'));return o;});}
function revision(actor,oid,reason){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor,'revisionCustomerOnly');requireThat(o.status==='client_review','clientReviewUnavailable');requireThat(o.revisionCount<st().settings.maxRevisions,'revisionQuota');requireThat(String(reason||'').trim().length>=12,'revisionReason');o.revisionCount++;o.status='revision_requested';o.qa={...(o.qa||{}),clientRevisionReason:String(reason).slice(0,1200)};log(o,actor,'Client requested in-scope revision');notify(o.performerId,'clientCorrection',{orderId:o.id,reason});return o;});}
function accept(actor,oid){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor,'acceptCustomerOnly');requireThat(o.status==='client_review'&&o.qa?.passed,'qaApprovalRequired');o.status='approved';log(o,actor,'SME accepted deliverable');notifyAdmin('readyForPayout',{orderId:o.id});notify(o.performerId,'clientAccepted',{orderId:o.id});return o;});}
function dispute(actor,oid,reason){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor,'disputeCustomerOnly');requireThat(['client_review','revision_requested'].includes(o.status),'disputeUnavailable');requireThat(String(reason||'').trim().length>=14,'disputeReason');o.dispute={reason:String(reason).slice(0,1500),by:actor,createdAt:now(),resolved:false};o.status='disputed';log(o,actor,'SME opened dispute');notifyAdmin('disputeOpened',{orderId:o.id});return o;});}
function resolve(actor,oid,resolution,reason){return mutate(()=>{const o=order(oid);requireThat(hasRole(actor,'admin'),'resolveCoordinatorOnly');requireThat(o.status==='disputed'&&o.dispute&&!o.dispute.resolved,'noOpenDispute');requireThat(['refund','revision','accept'].includes(resolution),'invalidResolution');if(resolution==='revision'){requireThat(o.revisionCount<st().settings.maxRevisions,'revisionLimitRefund');o.revisionCount++;o.status='revision_requested';}else if(resolution==='accept'){requireThat(o.qa?.passed,'qaApprovalRequired');o.status='approved';}else{requireThat(String(reason||'').trim().length>=12,'refundReason');o.status='refunded';o.dispute.refundReason=reason;record(o,'demo_refund',quote(o).clientTotal);}o.dispute.resolved=true;o.dispute.resolution=resolution;o.dispute.resolvedAt=now();log(o,actor,`Dispute resolved: ${resolution}`);notify(o.businessId,({refund:'disputeRefund',revision:'disputeRevision',accept:'disputeAccept'})[resolution],{orderId:o.id});notify(o.performerId,({refund:'disputeRefund',revision:'disputeRevision',accept:'disputeAccept'})[resolution],{orderId:o.id});return o;});}
// P5/P14 — acceptance, settlement and payout are separate demo events.
function split(actor,oid){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='approved','settlementUnavailable');
 const q=quote(o);
 for(const [type,amount] of Object.entries({split_performer_gross:q.performerGross,tax_opv:q.opv,tax_vosms:q.vosms,tax_ipn:q.ipn,platform_commission:q.commission,platform_service_fee:q.serviceFee,so_contribution:q.so,halyk_acceptance_fee:q.halykAcceptance,halyk_payout_fee:q.halykPayout}))record(o,type,amount);
 if(q.pilotDiscount)record(o,'pilot_discount',q.pilotDiscount);
 o.status='split_done';log(o,actor,'Halyk DEMO split');return o;
});}
function schedulePayout(actor,oid){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='split_done','payoutScheduleUnavailable');
 o.payoutDueAt=workingDeadline(st().settings.payoutWorkingDays);
 o.status='payout_pending';log(o,actor,'Demo payout scheduled');return o;
});}
function completePayout(o,actor){
 o.demoPayout=true;o.status='completed';o.paidOutAt=now();
 if(o.inputFile){delete o.inputFile.content;o.inputFile.removed=true;o.inputFile.removedAt=now();}
 record(o,'performer_net_payout',quote(o).performerNet);log(o,actor,'Halyk DEMO payout complete');return o;
}
function release(actor,oid){return mutate(()=>{
 const o=order(oid);requireThat(hasRole(actor,'admin')&&o.status==='payout_pending','payoutUnavailable');
 return completePayout(o,actor);
});}
function processDue(at=Date.now()){
 let changed=false;
 for(const o of st().orders){
  if(o.status==='client_review'&&!o.reminded&&o.reminderAt&&Date.parse(o.reminderAt)<=at&&at<Date.parse(o.autoAcceptAt)){notify(o.businessId,'autoAcceptReminder',{orderId:o.id});o.reminded=true;changed=true;}
  if(o.status==='client_review'&&o.autoAcceptAt&&Date.parse(o.autoAcceptAt)<=at){
   o.status='approved';log(o,'system','Case automatically accepted');changed=true;
  }
  if(o.status==='payout_pending'&&o.payoutDueAt&&Date.parse(o.payoutDueAt)<=at){completePayout(o,'system');changed=true;}
 }
 if(changed)save();
}
function review(actor,oid,rating,text,consent){return mutate(()=>{const o=order(oid);requireThat(o.businessId===actor&&o.status==='completed','reviewUnavailable');requireThat(!st().reviews.some(x=>x.orderId===oid),'reviewAlreadyLeft');const r=Number(rating);requireThat(Number.isInteger(r)&&r>=1&&r<=5,'reviewRating');requireThat(String(text||'').trim().length>=8,'reviewLength');st().reviews.unshift({id:id('rev'),orderId:oid,authorId:actor,performerId:o.performerId,rating:r,text:String(text).trim().slice(0,1000),publishedConsent:!!consent,createdAt:now(),demo:true});o.review=true;log(o,actor,`Rated ${r}/5`);notify(o.performerId,'reviewReceived',{orderId:o.id});return o;});}
function message(actor,oid,text){return mutate(()=>{const o=order(oid);requireThat(visible(o,actor),'chatUnavailable');let txt=String(text||'').trim();requireThat(txt.length>0&&txt.length<=1500,'chatLength');st().messages.push({id:id('msg'),orderId:oid,authorId:actor,text:txt,createdAt:now(),readBy:[actor]});log(o,actor,'Sent a message');[o.businessId,o.performerId,...st().users.filter(x=>x.role==='admin').map(x=>x.id)].filter(x=>x&&x!==actor).forEach(x=>notify(x,'chatReceived',{orderId:o.id},'message'));return o;});}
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
function test(actor,sid,answers,practical){return mutate(()=>{requireThat(hasRole(actor,'performer'),'testSpecialistOnly');const qs=window.SBTestBank[sid];requireThat(Array.isArray(qs),'invalidTest');requireThat(Array.isArray(answers)&&answers.length===qs.length&&answers.every(x=>Number.isInteger(x)&&x>=0&&x<=2),'testAnswersRequired');requireThat(typeof practical==='string'&&practical.trim().length>=20&&practical.length<=1500,'practicalLength');const score=qs.reduce((n,q,i)=>n+(answers[i]===q.correct?1:0),0),passed=score>=3;st().skillTests.unshift({id:id('test'),userId:actor,serviceId:sid,score,total:qs.length,passed,practical,practicalApproved:false,createdAt:now()});notify(actor,passed?'testPassed':'testFailed',{serviceId:sid,score,total:qs.length});return {score,total:qs.length,passed};});}
// P4 — a passed quiz requires a coordinator-approved practical answer.
function reviewPractical(actor,testId,approved){return mutate(()=>{
 const attempt=st().skillTests.find(test=>test.id===testId);
 requireThat(hasRole(actor,'admin')&&attempt?.passed&&attempt.practical&&!attempt.practicalReviewedAt,'practicalReviewUnavailable');
 attempt.practicalApproved=approved;attempt.practicalReviewedAt=now();
 const skills=user(attempt.userId).skills;
 if(approved&&!skills.includes(attempt.serviceId))skills.push(attempt.serviceId);
 return attempt;
});}
function performerStanding(uid){
 const completed=st().orders.filter(o=>o.performerId===uid&&o.status==='completed').length;
 const reviews=st().reviews.filter(r=>r.performerId===uid),rating=reviews.length?reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length:null;
 const config=st().settings;
 return {rating,completed,paused:completed>=config.shortCheck.minCases&&rating!==null&&rating<config.pauseBelowRating,
 verified:completed>=config.shortCheck.minCases&&rating>=config.shortCheck.minRating,
 limit:completed>=config.secondActiveCase.minCases&&rating>=config.secondActiveCase.minRating?2:1};
}
function canTake(uid){
 const standing=performerStanding(uid);
 return !standing.paused&&st().orders.filter(o=>o.performerId===uid&&['confirmed','in_progress','qa_review','client_review','revision_requested','disputed'].includes(o.status)).length<standing.limit;
}
// P11 — offer repeat work to the preferred available specialist first.
function canSeeCase(o,uid){
 if(!qualification(uid,o.serviceId)||!['open_for_performers','accepted_by_performer'].includes(o.status))return false;
 if(!o.openedAt||Date.now()-Date.parse(o.openedAt)>=86400000)return true;
 const eligible=id=>user(id)?.available&&qualification(id,o.serviceId)&&canTake(id);
 if(o.preferredPerformer&&eligible(o.preferredPerformer))return uid===o.preferredPerformer;
 if(o.level==='Plus'||o.custom||o.express||o.preferredPerformer){
  const preferred=st().users.some(u=>u.role==='performer'&&eligible(u.id)&&performerStanding(u.id).verified);
  return !preferred||performerStanding(uid).verified;
 }
 return true;
}
// P9 — keep the original payment held while reopening the case.
function replacePerformer(actor,oid,reason){return mutate(()=>{
 const o=order(oid);
 requireThat(hasRole(actor,'admin')&&['confirmed','in_progress'].includes(o.status)&&String(reason||'').trim().length>=12,'replacementReason');
 o.status='open_for_performers';o.performerId=null;delete o.performerSignedAt;o.preferredPerformer=null;o.openedAt=now();o.deadline=o.express?new Date(Date.now()+86400000).toISOString():workingDeadline(o.targetWorkingDays);
 st().applications=st().applications.filter(a=>a.orderId!==oid);
 log(o,actor,'Coordinator reopened case: '+reason);
 notify(o.businessId,'specialistReplacement',{orderId:o.id});return o;
});}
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
function updateProfile(actor,input){return mutate(()=>{const u=user(actor);requireThat(u,'userMissing');const name=String(input.name||'').trim(),description=String(input.bio||'').trim();requireThat(name.length>=2&&name.length<=70,'nameLength');requireThat(description.length<=1000,'bioLength');u.name=name;u.bio=description;u.available=!!input.available;if(u.role==='business'){requireThat(String(input.company||'').trim().length>=2,'companyRequired');u.company=String(input.company).trim().slice(0,120);}if(u.role==='performer'){u.field=String(input.field||'').trim().slice(0,100);}return u;});}
function markRead(actor,idv){return mutate(()=>{const n=st().notifications.find(x=>x.id===idv&&x.userId===actor);if(n)n.read=true;return n;});}
function markAllRead(actor){return mutate(()=>{st().notifications.filter(x=>x.userId===actor).forEach(x=>x.read=true);});}
function changeLanguage(lang){return mutate(()=>{requireThat(['ru','kz','en'].includes(lang),'unsupportedLanguage');st().settings.language=lang;});}
function getPortfolio(uid){return st().orders.filter(o=>o.performerId===uid&&o.status==='completed').map(o=>({order:o,review:st().reviews.find(r=>r.orderId===o.id)}));}
function stats(uid){const d=st(),r=user(uid)?.role;const os=r==='admin'?d.orders:r==='business'?d.orders.filter(o=>o.businessId===uid):d.orders.filter(o=>o.performerId===uid);return {all:os.length,active:os.filter(o=>!['completed','refunded','cancelled'].includes(o.status)).length,complete:os.filter(o=>o.status==='completed').length,pending:os.filter(o=>['qa_review','client_review','disputed'].includes(o.status)).length,unread:d.notifications.filter(x=>x.userId===uid&&!x.read).length,payouts:d.ledger.filter(x=>x.type==='performer_net_payout'&&(r==='performer'?order(x.orderId).performerId===uid:true)).reduce((a,b)=>a+b.amount,0),commissions:d.ledger.filter(x=>x.type==='platform_commission').reduce((a,b)=>a+b.amount,0)};}
// P1 — local development checks from Financial Model v6.
if(['localhost','127.0.0.1',''].includes(window.location?.hostname)){
 const expected={Mini:[13125,10000,7920,3125,2357,1557],Standard:[21000,16000,12672,5000,3861,3061],Plus:[36750,28000,22176,8750,6797,5998]};
 const fields=['clientTotal','performerGross','performerNet','platformRevenue','marginY1','marginFromM13'];
 for(const [level,values] of Object.entries(expected)){
  const result=quote({serviceId:'excel',level});
  fields.forEach((field,index)=>console.assert(Math.round(result[field])===values[index],level+' '+field,result[field],values[index]));
 }
}
window.SBData={requestQaCall,reviewChecklist,reviewPractical,performerStanding,replacePerformer,canSeeCase,quote,chargeQuote,criteriaFor,sendQuote,answerQuote,answerExpress,openPaid,split,schedulePayout,processDue,user,service,order,hasRole,visible,qualification,share,commission,priceFor,createOrder,pay,cancel,apply,assign,start,submit,qa,revision,accept,dispute,resolve,release,review,message,unreadMessages,markThreadRead,test,updateProfile,markRead,markAllRead,changeLanguage,getPortfolio,stats,id,workingDeadline};
})();