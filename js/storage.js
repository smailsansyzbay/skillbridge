(function(){
'use strict';
const KEY='skillbridge_demo_v1', SNAP='skillbridge_demo_previous_snapshot_v1';
const schema=window.SBSeed.meta.schemaVersion;
// The visitor's data of an older schema is kept once under a key named after the schema it was replaced by.
const ARCHIVE='skillbridge_demo_before_schema_'+schema+'_v1',REJECTED='skillbridge_demo_rejected_v1';
const config=window.SBModel.config;
const clone=value=>JSON.parse(JSON.stringify(value));
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const isId=value=>typeof value==='string'&&value.length>0&&value.length<=120;
const isLanguage=value=>['ru','kz','en'].includes(value);
const isSkillBridge=data=>isRecord(data)&&data.meta?.appName==='SkillBridge'&&Number.isInteger(data.meta.schemaVersion);
let current=null,fileHandle=null,upgraded=false;

function isData(data){
 if(!isSkillBridge(data)||data.meta.schemaVersion!==schema||!isLanguage(data.settings?.language))return false;
 const collections=['users','services','orders','applications','skillTests','messages','reviews','notifications','ledger','activityLog','profileConsent'];
 if(!collections.every(key=>Array.isArray(data[key])&&data[key].every(isRecord)))return false;
 const statuses=['brief_review','clarification_pending','quote_pending','quote_sent','approval_pending','awaiting_payment','paid_held','open_for_performers','accepted_by_performer','confirmed','in_progress','qa_review','revision_requested','client_review','approved','split_done','payout_pending','completed','cancelled','disputed','refunded'];
 const unique=records=>new Set(records.map(record=>record.id)).size===records.length;
 const categories=new Set(Object.keys(config.packages));
 const amounts=Object.keys(window.SBModel.calculate(0));
 return (data.drafts===undefined||Array.isArray(data.drafts)&&data.drafts.every(item=>isRecord(item)&&isId(item.id)&&isId(item.ownerId)&&categories.has(item.serviceId)&&isRecord(item.values)&&typeof item.updatedAt==='string')&&unique(data.drafts))
  &&unique(data.users)&&unique(data.orders)
  &&data.users.every(user=>isId(user.id)&&['business','performer','admin'].includes(user.role)
   &&(!user.companyMembership||(user.role==='business'&&isId(user.companyMembership.companyId)&&['employee','approver'].includes(user.companyMembership.role))))
  &&data.orders.every(order=>isId(order.id)&&statuses.includes(order.status)&&categories.has(order.serviceId)
   &&config.levels.includes(order.level)&&(!order.demoPayment||order.financialSnapshot?.version===config.modelVersion
   &&['card','invoice'].includes(order.financialSnapshot.provider)&&isRecord(order.financialSnapshot.amounts)
   &&amounts.every(field=>field==='withholdings'?isRecord(order.financialSnapshot.amounts[field]):Number.isFinite(order.financialSnapshot.amounts[field]))))
  &&data.ledger.every(row=>isId(row.orderId)&&typeof row.type==='string'&&Number.isFinite(row.amount));
}

// Imported or stored data with a bad field type must never crash a view: impossible dates are dropped
// (record dates fall back to now), prices that are not whole positive tenge are cleared, titles become text.
const DATE_KEYS=['createdAt','updatedAt','deadline','originalDeadline','paidAt','acceptedAt','offersUntil','payUntil','autoAcceptAt','reminderAt','payoutDueAt','paidOutAt','chosenAt','openedAt','startedAt','confirmedAt','customerSignedAt','performerSignedAt','representativeAppointedAt','signedAt','at','dueAt','requestedAt','decidedAt','retryAt','practicalReviewedAt','removedAt'];
const goodDate=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
function sanitizeRecord(item,required=['createdAt']){
 if(!isRecord(item))return;
 for(const key of DATE_KEYS){if(item[key]===undefined||item[key]===null)continue;if(!goodDate(item[key])){if(required.includes(key))item[key]=new Date().toISOString();else delete item[key];}}
}
const isText=value=>typeof value==='string'||isRecord(value)&&['ru','kz','en'].some(lang=>typeof value[lang]==='string');
function sanitize(data){
 for(const o of data.orders){
  sanitizeRecord(o,['createdAt','updatedAt']);
  for(const key of ['dispute','acceptance','delivery','approval','deadlineRequest','refusal','deadlineOutcome','customerRevision'])sanitizeRecord(o[key],[]);
  (o.deliveryVersions||[]).forEach(item=>sanitizeRecord(item,[]));
  if(o.price!==null&&o.price!==undefined&&!(Number.isSafeInteger(o.price)&&o.price>0))o.price=o.financialSnapshot?.amounts?.clientTotal||null;
  if(o.targetWorkingDays!==null&&o.targetWorkingDays!==undefined&&!(Number.isSafeInteger(o.targetWorkingDays)&&o.targetWorkingDays>0))o.targetWorkingDays=null;
  for(const key of ['title','brief']){if(!isText(o[key]))o[key]=o[key]===null||o[key]===undefined?'':String(o[key]).slice(0,3500);}
 }
 for(const list of [data.applications,data.messages,data.reviews,data.notifications,data.activityLog,data.ledger,data.skillTests,data.levelAssignments||[]])for(const item of list)sanitizeRecord(item);
 for(const app of data.applications){if(!(Number.isSafeInteger(app.price)&&app.price>0))app.price=null;if(!(Number.isSafeInteger(app.days)&&app.days>0))app.days=1;}
 data.applications=data.applications.filter(app=>app.price!==null);
 for(const m of data.messages)if(typeof m.text!=='string')m.text=String(m.text??'');
 for(const u of data.users)if(typeof u.name!=='string')u.name=String(u.name??'');
}
function normalize(data){
 sanitize(data);
 // Orders paid in an earlier build waited for a "start" click; work now starts at payment.
 for(const order of data.orders||[])if(order.status==='confirmed'&&order.demoPayment===true){order.status='in_progress';order.startedAt??=order.paidAt||order.confirmedAt;}

 const language=data.settings.language;
 const nonWorkingDates=(Array.isArray(data.settings.nonWorkingDates)?data.settings.nonWorkingDates:[]).filter(date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date));
 data.settings={...window.SBSeed.settings,language,nonWorkingDates};
 data.drafts??=[];
 data.levelAssignments??=[];
 for(const order of data.orders){
  order.lastEventStatus??=order.status;
  order.customerRevisionCount??=order.revisionCount??0;
  order.deliveryVersions??=order.delivery?[{...order.delivery,customerVisible:!!order.qa?.passed}]:[];
  if(order.demoPayment)order.originalDeadline??=order.deadline;
 }
 return window.SBCatalog.enrich(data);
}
function initial(language){
 const data=clone(window.SBSeed);
 if(isLanguage(language))data.settings.language=language;
 return normalize(data);
}
function consumeUpgrade(){const result=upgraded;upgraded=false;return result;}
function load(){
 try{
  const raw=localStorage.getItem(KEY);
  if(raw){
   const data=JSON.parse(raw);
   if(isData(data)){
    current=normalize(data);
    if(JSON.stringify(current)!==raw)save();
    return current;
   }
   if(isSkillBridge(data)&&data.meta.schemaVersion<schema){
    current=initial(data.settings?.language);
    // Never overwrite the only legacy copy if storage has no room for an archive.
    try{
     if(!localStorage.getItem(ARCHIVE))localStorage.setItem(ARCHIVE,raw);
     save();
    }catch(error){console.warn('SkillBridge: legacy data stays in local storage',error);}
    upgraded=true;
    return current;
   }
   // A state this build cannot read (newer schema or failed validation) is kept aside before the demo is reseeded.
   try{localStorage.setItem(REJECTED,raw);}catch{}
  }
 }catch(error){console.warn('SkillBridge: localStorage blocked/unreadable',error);}
 current=initial();save();return current;
}
// Another tab of the same browser may have saved a newer state: take it before this tab changes anything.
function sync(){
 try{
  const raw=localStorage.getItem(KEY);
  if(!raw||!current)return false;
  const revision=Number(/"revision":(\d+)/.exec(raw)?.[1]),stamp=/"lastModified":"([^"]+)"/.exec(raw)?.[1];
  if(revision===Number(current.meta.revision)&&stamp===current.meta.lastModified)return false;
  const data=JSON.parse(raw);
  if(!isData(data))return false;
  current=normalize(data);return true;
 }catch{return false;}
}
function state(){return current||load();}
function save(){
 const data=state();
 data.meta.lastModified=new Date().toISOString();
 // A counter, not the clock: two saves inside one millisecond must still look different to another tab.
 data.meta.revision=(Number(data.meta.revision)||0)+1;
 try{
  const raw=localStorage.getItem(KEY);
  if(raw&&!localStorage.getItem(ARCHIVE)){
   let stored;
   try{stored=JSON.parse(raw);}catch{}
   if(isSkillBridge(stored)&&stored.meta.schemaVersion<schema)localStorage.setItem(ARCHIVE,raw);
  }
  localStorage.setItem(KEY,JSON.stringify(data));
  return true;
 }catch(error){console.warn('SkillBridge: save to localStorage unavailable',error);return false;}
}
function backup(){try{localStorage.setItem(SNAP,JSON.stringify(state()));return true;}catch{return false;}}
function reset(){const lang=state().settings.language;backup();current=initial(lang);save();return current;}
function localized(ru,kz,en){return window.SBI18n?.text(ru,kz,en)||ru;}
function restore(){
 let data;
 try{data=JSON.parse(localStorage.getItem(SNAP));}catch{}
 if(!isData(data))throw Error(localized('Нет снимка для текущей модели SkillBridge.','SkillBridge моделінің осы нұсқасына сақтық көшірме жоқ.','No snapshot for the current SkillBridge model.'));
 const previous=JSON.stringify(state());
 localStorage.setItem(SNAP,previous);
 current=normalize(data);save();return current;
}
function importData(raw){
 let data;
 try{data=JSON.parse(raw);}catch{throw Error(localized('Файл JSON не удалось прочитать.','JSON файлын оқу мүмкін болмады.','The JSON file could not be read.'));}
 if(!isData(data))throw Error(localized(`Нужен файл SkillBridge JSON версии ${schema}.`,`SkillBridge JSON файлының ${schema}-нұсқасы қажет.`,`A SkillBridge JSON version ${schema} file is required.`));
 if(data.users.length>5000||data.orders.length>10000)throw Error(localized('Файл слишком большой для демо.','Файл демо үшін тым үлкен.','This file is too large for the demo.'));
 backup();current=normalize(data);save();return current;
}
function download(){const json=JSON.stringify(state(),null,2);const url=URL.createObjectURL(new Blob([json],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='skillbridge-demo-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);return true;}
async function saveFile(){if('showSaveFilePicker' in window && window.isSecureContext){try{if(!fileHandle)fileHandle=await window.showSaveFilePicker({suggestedName:'skillbridge-demo.json',types:[{description:'SkillBridge JSON',accept:{'application/json':['.json']}}]});const writable=await fileHandle.createWritable();await writable.write(JSON.stringify(state(),null,2));await writable.close();return 'file';}catch(e){if(e.name==='AbortError')return 'cancel';console.warn('Save picker unavailable:',e);download();return 'download';}}download();return 'download';}
function stats(){const d=state();return {users:d.users.length,orders:d.orders.length,size:new Blob([JSON.stringify(d)]).size,modified:d.meta.lastModified};}
window.SBStorage={sync,consumeUpgrade,load,state,save,backup,reset,restore,importData,download,saveFile,isData,stats};
})();