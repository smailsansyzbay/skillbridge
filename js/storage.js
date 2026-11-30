(function(){
'use strict';
const KEY='skillbridge_demo_v1', SNAP='skillbridge_demo_previous_snapshot_v1';
let current=null, fileHandle=null;
const clone=(v)=>JSON.parse(JSON.stringify(v));
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const isId=value=>typeof value==='string'&&value.length>0&&value.length<=120;
function isData(data){
 if(!isRecord(data)||data.meta?.appName!=='SkillBridge'||![3,4].includes(data.meta.schemaVersion)||!['ru','kz','en'].includes(data.settings?.language))return false;
 const collections=['users','services','orders','applications','skillTests','messages','reviews','notifications','ledger','activityLog','profileConsent'];
 if(!collections.every(key=>Array.isArray(data[key])&&data[key].every(isRecord)))return false;
 const statuses=['brief_review','clarification_pending','quote_pending','quote_sent','express_pending','approval_pending','awaiting_payment','paid_held','open_for_performers','accepted_by_performer','confirmed','in_progress','qa_review','revision_requested','client_review','approved','split_done','payout_pending','completed','cancelled','disputed','refunded'];
 const unique=records=>new Set(records.map(record=>record.id)).size===records.length;
 const categories=new Set(window.SBSeed.services.map(service=>service.id));
 return (data.drafts===undefined||Array.isArray(data.drafts)&&data.drafts.every(item=>isRecord(item)&&isId(item.id)&&isId(item.ownerId)&&categories.has(item.serviceId)&&isRecord(item.values)&&typeof item.updatedAt==='string')&&unique(data.drafts))
  &&unique(data.users)&&unique(data.orders)
  &&data.users.every(user=>isId(user.id)&&['business','performer','admin'].includes(user.role)
   &&(!user.companyMembership||(user.role==='business'&&isId(user.companyMembership.companyId)&&['employee','approver'].includes(user.companyMembership.role))))
  &&data.orders.every(order=>isId(order.id)&&statuses.includes(order.status)&&categories.has(order.serviceId)
   &&['Mini','Standard','Plus',undefined].includes(order.level)&&(!order.financialSnapshot||
   (order.financialSnapshot.version==='v6'&&isRecord(order.financialSnapshot.amounts)
   &&['caseprice','clientTotal','performerGross','performerNet','commission','serviceFee','pilotDiscount','opv','vosms','ipn','so','halykAcceptance','halykPayout','platformRevenue','marginY1','marginFromM13','reviewCost'].every(field=>(Number.isFinite(order.financialSnapshot.amounts[field])||order.financialSnapshot.provider==='invoice'&&['halykAcceptance','marginY1','marginFromM13'].includes(field)&&order.financialSnapshot.amounts[field]===null)))))
  &&data.ledger.every(row=>isId(row.orderId)&&typeof row.type==='string'&&Number.isFinite(row.amount));
}
let upgraded=false, backupPending=null;
function migrate(data){
 const previousVersion=data.meta.schemaVersion;
 const defaults=clone(window.SBSeed.settings);
 data.drafts??=[];
 if(previousVersion===3){
  for(const account of window.SBSeed.users.filter(user=>user.companyMembership)){
   if(!data.users.some(user=>user.id===account.id))data.users.push(clone(account));
  }
 }
 const seed=window.SBSeed;
 if((data.meta.personaSeedVersion??0)<seed.meta.personaSeedVersion){
  for(const accountId of ['b1','b2','b3','demo-dana-director']){
   const persona=seed.users.find(account=>account.id===accountId);
   const saved=data.users.find(account=>account.id===accountId);
   if(!saved)data.users.push(clone(persona));
   else if(saved.demo===true&&saved.role==='business'){
    const {name,age,size,field,bio,companyMembership}=clone(persona);
    Object.assign(saved,{name,age,size,field,bio});
    if(companyMembership)saved.companyMembership=companyMembership;
   }
  }
  data.meta.personaSeedVersion=seed.meta.personaSeedVersion;
 }
 data.settings={...defaults,language:data.settings.language,releasePilotOnPlatformFailure:typeof data.settings.releasePilotOnPlatformFailure==='boolean'?data.settings.releasePilotOnPlatformFailure:defaults.releasePilotOnPlatformFailure,nonWorkingDates:(Array.isArray(data.settings.nonWorkingDates)?data.settings.nonWorkingDates:[]).filter(date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date))};
 for(const order of data.orders){
  order.lastEventStatus??=order.status;
  order.customerRevisionCount??=order.revisionCount??0;
  order.internalCorrectionCount??=0;
  order.qaAttemptCount??=order.qa?1:0;
  order.deliveryVersion??=order.delivery?.version??0;
  order.deliveryVersions??=order.delivery?[{...order.delivery,customerVisible:!!order.qa?.passed}]:[];
  if(order.demoPayment)order.originalDeadline??=order.deadline;
 }
 data.meta.schemaVersion=4;
 data.schemaVersion=4;
 return window.SBCatalog.enrich(data);
}
function consumeUpgrade(){const result=upgraded;upgraded=false;return result;}
function initial(){return clone(window.SBSeed);}
function load(){
 try{
  const raw=localStorage.getItem(KEY);
  if(raw){
   const data=JSON.parse(raw);
   if(isData(data)){
    if(data.meta.schemaVersion===3){try{localStorage.setItem(SNAP,raw);}catch{backupPending=raw;}}
    current=migrate(data);
    if(data.meta.schemaVersion===4&&JSON.stringify(data)!==raw)save();
    return current;
   }
   upgraded=data?.meta?.appName==='SkillBridge'&&Number(data.meta.schemaVersion)<3;
   if(upgraded){try{localStorage.setItem(SNAP,raw);}catch{backupPending=raw;}}
  }
 }catch(e){console.warn('SkillBridge: localStorage blocked/unreadable',e);}
 current=initial();save();return current;
}
function state(){return current||load();}
function save(){const d=state();d.meta.lastModified=new Date().toISOString();try{if(backupPending){localStorage.setItem(SNAP,backupPending);backupPending=null;}localStorage.setItem(KEY,JSON.stringify(d));return true;}catch(e){console.warn('SkillBridge: save to localStorage unavailable',e);return false;}}
function backup(){try{localStorage.setItem(SNAP,JSON.stringify(state()));return true;}catch(e){return false;}}
function reset(){backup();current=initial();save();return current;}
function restore(){try{const v=JSON.parse(localStorage.getItem(SNAP));if(!isData(v))throw Error('No valid saved snapshot');const old=state();current=migrate(v);try{localStorage.setItem(SNAP,JSON.stringify(old));}catch(e){}save();return current;}catch(e){throw Error('Нет корректного снимка для восстановления / Қалпына келтіру нұсқасы табылмады.');}}
function importData(raw){let data;try{data=JSON.parse(raw);}catch(e){throw Error('Некорректный JSON: файл не удалось разобрать.');}if(!isData(data))throw Error(window.SBI18n?.text('Нужен файл SkillBridge JSON версии 3 или 4.','SkillBridge JSON 3 немесе 4-нұсқасы қажет.','A SkillBridge JSON version 3 or 4 file is required.')||'SkillBridge JSON schema 3 or 4 required.');if(data.users.length>5000||data.orders.length>10000)throw Error('Файл слишком большой для демо-версии.');backup();current=migrate(data);save();return current;}
function download(){const json=JSON.stringify(state(),null,2);const url=URL.createObjectURL(new Blob([json],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='skillbridge-demo-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);return true;}
async function saveFile(){if('showSaveFilePicker' in window && window.isSecureContext){try{if(!fileHandle)fileHandle=await window.showSaveFilePicker({suggestedName:'skillbridge-demo.json',types:[{description:'SkillBridge JSON',accept:{'application/json':['.json']}}]});const writable=await fileHandle.createWritable();await writable.write(JSON.stringify(state(),null,2));await writable.close();return 'file';}catch(e){if(e.name==='AbortError')return 'cancel';console.warn('Save picker unavailable:',e);download();return 'download';}}download();return 'download';}
function stats(){const d=state();return {users:d.users.length,orders:d.orders.length,size:new Blob([JSON.stringify(d)]).size,modified:d.meta.lastModified};}
window.SBStorage={consumeUpgrade,load,state,save,backup,reset,restore,importData,download,saveFile,isData,stats};
})();