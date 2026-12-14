'use strict';
/* SkillBridge AI Brief Builder endpoint (Vercel Node function).
   GET  /api/brief            → availability {ai:'online'|'off', reason}
   POST /api/brief {stage:'analyze'|'compose', ...} → normalised brief data
   The API key lives only in the server environment (ANTHROPIC_API_KEY). Nothing here sets prices or publishes orders. */
const {load}=require('./_lib/engine.cjs');
const prompt=require('./_lib/prompt.cjs');
const limits=require('./_lib/limits.cjs');
const {callClaude,callFake,ProviderError}=require('./_lib/provider.cjs');

const MAX_BODY=8192;
const LANGS=new Set(['ru','kz','en']);

function send(res,status,payload,extra={}){
 res.statusCode=status;
 res.setHeader('content-type','application/json; charset=utf-8');
 res.setHeader('cache-control','no-store');
 res.setHeader('x-content-type-options','nosniff');
 for(const [key,value] of Object.entries(extra))res.setHeader(key,value);
 res.end(JSON.stringify(payload));
}
const fail=(res,status,error,extra={})=>send(res,status,{ok:false,error,...extra},extra.retryAfter?{'retry-after':String(extra.retryAfter)}:{});

function clientIp(req){
 const header=name=>String(req.headers[name]||'').split(',')[0].trim();
 return header('x-real-ip')||header('x-vercel-forwarded-for')||header('x-forwarded-for')||req.socket?.remoteAddress||'unknown';
}
function originAllowed(req){
 const origin=String(req.headers.origin||'');
 if(!origin)return false;
 let host;try{host=new URL(origin).host;}catch{return false;}
 const own=String(req.headers['x-forwarded-host']||req.headers.host||'');
 if(host&&host===own)return true;
 const listed=String(process.env.BRIEF_ALLOWED_ORIGINS||'').split(',').map(item=>item.trim()).filter(Boolean);
 if(listed.includes(origin))return true;
 return !process.env.VERCEL&&/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
}
async function readBody(req){
 const declared=Number(req.headers['content-length']||0);
 if(declared>MAX_BODY)throw Object.assign(new Error('too_large'),{status:413});
 if(req.body!==undefined&&req.body!==null){
  const raw=typeof req.body==='string'?req.body:Buffer.isBuffer(req.body)?req.body.toString('utf8'):JSON.stringify(req.body);
  if(Buffer.byteLength(raw)>MAX_BODY)throw Object.assign(new Error('too_large'),{status:413});
  return typeof req.body==='object'&&!Buffer.isBuffer(req.body)?req.body:JSON.parse(raw);
 }
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY)throw Object.assign(new Error('too_large'),{status:413});chunks.push(chunk);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');
}
const fake=()=>process.env.BRIEF_FAKE_PROVIDER==='1'&&!process.env.VERCEL;

/* GET is public: cache the budget lookup briefly so health checks cannot drain the store quota. */
let budgetCache={at:0,value:null};
async function availability(){
 const cfg=limits.settings();
 if(!process.env.ANTHROPIC_API_KEY&&!fake())return {ok:true,ai:'off',reason:'not_configured'};
 const store=limits.store();
 if(!store)return {ok:true,ai:'off',reason:'limits_not_configured'};
 try{
  let budget=Date.now()-budgetCache.at<30000?budgetCache.value:null;
  if(!budget){budget=await limits.budgetState(store,cfg);budgetCache={at:Date.now(),value:budget};}
  if(budget.exhausted)return {ok:true,ai:'off',reason:'budget_exhausted'};
 }catch{return {ok:true,ai:'off',reason:'limits_unavailable'};}
 return {ok:true,ai:'online',reason:'ok',model:fake()?'fake-local':cfg.model,durableLimits:store.durable};
}

function validInput(body,E){
 if(!body||typeof body!=='object'||Array.isArray(body))return null;
 const stage=body.stage;
 if(stage!=='analyze'&&stage!=='compose')return null;
 const lang=LANGS.has(body.lang)?body.lang:'ru';
 const text=String(body.text??'').trim();
 if(text.length<15||text.length>E.LIMITS.text)return null;
 if(stage==='analyze'){
  const hint=E.SERVICES.includes(body.hint)?body.hint:null;
  return {stage,lang,text,hint};
 }
 const sid=String(body.sid||'');
 if(!E.SERVICES.includes(sid))return null;
 if(!Array.isArray(body.answers)||body.answers.length>4)return null;
 const answers=body.answers.map(item=>({question:String(item?.question??'').replace(/\s+/g,' ').trim().slice(0,200),answer:String(item?.answer??'').replace(/\s+/g,' ').trim().slice(0,E.LIMITS.answer)}));
 const fields=E.normalizeAnalyze({sid,fields:body.fields&&typeof body.fields==='object'?body.fields:{}}).fields;
 return {stage,lang,text,sid,custom:body.custom===true,answers,fields,session:String(body.session||'')};
}

async function handler(req,res){
 const started=Date.now();
 let stage='health',code='ok';
 try{
  if(req.method==='GET'||req.method==='HEAD')return send(res,200,await availability());
  if(req.method!=='POST'){res.setHeader('allow','GET, POST');return fail(res,405,'method_not_allowed');}
  if(!originAllowed(req))return fail(res,403,'forbidden_origin');
  if(!/^application\/json\b/i.test(String(req.headers['content-type']||'')))return fail(res,415,'bad_request');
  const {engine:E}=load();
  let body;
  try{body=await readBody(req);}catch(error){return fail(res,error.status===413?413:400,'bad_request');}
  const input=validInput(body,E);
  if(!input)return fail(res,400,'bad_request');
  stage=input.stage;
  const texts=[input.text,...(input.answers||[]).flatMap(item=>[item.question,item.answer]),...Object.values(input.fields||{})];
  if(texts.some(value=>E.privacy(value)))return fail(res,422,'pii_detected');
  if(!process.env.ANTHROPIC_API_KEY&&!fake())return fail(res,503,'not_configured');
  const store=limits.store();
  if(!store)return fail(res,503,'limits_not_configured');
  const ip=clientIp(req);
  let session=null;
  if(stage==='compose'){
   session=limits.readSession(input.session,ip);
   if(!session)return fail(res,403,'session_limit');
  }
  const cfg=limits.settings();
  const system=stage==='analyze'?prompt.analyzeSystem(input.lang):prompt.composeSystem(input.lang,input.sid,input.custom);
  const user=stage==='analyze'?prompt.analyzeUser(input.text,input.hint):prompt.composeUser(input.text,input.fields,input.answers);
  const estimate=Math.ceil((system.length+user.length)/2.2)+600;
  let admission;
  try{
   admission=await limits.admit(store,ip,estimate);
   if(admission.ok&&stage==='compose'&&!(await store.once('bb:sess:'+session.s,1900))){
    await limits.settle(store,admission.reservation,{});
    return fail(res,429,'session_limit');
   }
  }catch{return fail(res,503,'limits_unavailable');}
  if(!admission.ok){if(admission.error==='budget_exhausted')budgetCache={at:0,value:null};code=admission.error;return fail(res,429,admission.error,admission.retryAfter?{retryAfter:admission.retryAfter}:{});}
  const schema=prompt.schemas()[stage];
  let result;
  try{
   result=fake()
    ?await callFake({stage,text:input.text,lang:input.lang,sid:input.sid,fields:input.fields,answers:input.answers||[]})
    :await callClaude({system,user,schema,model:cfg.model,maxTokens:cfg.maxTokens});
  }catch(error){
   const usage=error instanceof ProviderError?error.usage:null;
   code=error instanceof ProviderError?error.code:'server_error';
   /* A timed-out call may still be billed, so it keeps its full reservation. */
   if(code!=='timeout'){try{await limits.settle(store,admission.reservation,usage||{});}catch{}}
   return fail(res,code==='timeout'?504:502,code);
  }
  try{await limits.settle(store,admission.reservation,result.usage);}catch{}
  if(stage==='analyze'){
   const normalized=E.normalizeAnalyze(result.json);
   return send(res,200,{ok:true,mode:'ai',model:result.model,session:limits.issueSession(ip),result:{status:normalized.status,sid:normalized.sid,reason:normalized.reason,fields:normalized.fields,questions:normalized.questions}});
  }
  const normalized=E.normalizeCompose(result.json,input.sid);
  if(!E.isUsableCompose(normalized)){code='invalid_output';return fail(res,502,'invalid_output');}
  return send(res,200,{ok:true,mode:'ai',model:result.model,result:normalized});
 }catch{
  code='server_error';
  return fail(res,500,'server_error');
 }finally{
  /* Metadata only. Request text, answers and model output are never logged. */
  if(code!=='ok')console.warn(JSON.stringify({event:'brief_builder',stage,code,ms:Date.now()-started}));
 }
}

module.exports=handler;
module.exports.default=handler;
module.exports._internal={availability,validInput,originAllowed,resetBudgetCache:()=>{budgetCache={at:0,value:null};}};
