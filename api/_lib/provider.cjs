'use strict';
/* Claude Messages API call with structured outputs (output_config.format json_schema). */
const {load}=require('./engine.cjs');

const API_URL='https://api.anthropic.com/v1/messages';

class ProviderError extends Error{constructor(code,status){super(code);this.code=code;this.status=status;}}

async function callClaude({system,user,schema,model,maxTokens,timeoutMs=11000}){
 const key=process.env.ANTHROPIC_API_KEY;
 if(!key)throw new ProviderError('not_configured');
 const body={model,max_tokens:maxTokens,system,messages:[{role:'user',content:user}],output_config:{effort:process.env.BRIEF_EFFORT||'low',format:{type:'json_schema',schema}}};
 if(/^claude-haiku/.test(model))body.thinking={type:'disabled'};
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeoutMs);
 let response;
 try{
  response=await fetch(API_URL,{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':process.env.ANTHROPIC_VERSION||'2026-10-21'},body:JSON.stringify(body),signal:controller.signal});
 }catch(error){throw new ProviderError(error?.name==='AbortError'?'timeout':'provider_unavailable');}
 finally{clearTimeout(timer);}
 if(response.status===401||response.status===403)throw new ProviderError('provider_auth',response.status);
 if(response.status===429||response.status===529||response.status>=500)throw new ProviderError('provider_busy',response.status);
 if(!response.ok)throw new ProviderError('provider_unavailable',response.status);
 let data;try{data=await response.json();}catch{throw new ProviderError('invalid_output');}
 if(data.stop_reason==='refusal')throw Object.assign(new ProviderError('refused'),{usage:data.usage});
 if(data.stop_reason==='max_tokens')throw Object.assign(new ProviderError('incomplete'),{usage:data.usage});
 const text=(data.content||[]).find(block=>block.type==='text')?.text;
 let json;try{json=JSON.parse(text);}catch{throw Object.assign(new ProviderError('invalid_output'),{usage:data.usage});}
 return {json,usage:data.usage,model:data.model||model};
}

/* Local test double. Never active on Vercel. Produces model-shaped JSON from the demo rules
   so the whole AI path (limits, sessions, normalisation, UI) can be exercised without a key. */
async function callFake({stage,text,lang,sid,fields,answers}){
 if(process.env.VERCEL)throw new ProviderError('not_configured');
 const {engine:E}=load();
 await new Promise(resolve=>setTimeout(resolve,500));
 if(/FAKE_TIMEOUT/.test(text))throw new ProviderError('timeout');
 if(/FAKE_REFUSAL/.test(text))throw new ProviderError('refused');
 const usage={input_tokens:2400,output_tokens:420};
 if(stage==='analyze'){
  const c=E.classify(text);
  if(c.outside)return {json:{status:'out_of_scope',service_id:'none',reason:E.outsideReason(c.outside,lang),fields:[],questions:[]},usage,model:'fake-local'};
  if(!c.sid)return {json:{status:'needs_info',service_id:'none',reason:E.pick(lang,'Нужно чуть больше деталей.','Тағы аздап мәлімет керек.','A bit more detail is needed.'),fields:[],questions:[]},usage,model:'fake-local'};
  const extracted=E.extract(c.sid,text,lang);
  return {json:{status:'ok',service_id:c.sid,reason:E.pick(lang,'Запрос похож на задачу этой услуги.','Сұраныс осы қызмет тапсырмасына ұқсайды.','The request matches this service.'),fields:Object.entries(extracted).map(([key,value])=>({key,value})),questions:[{text:E.pick(lang,'Есть ли пример результата, на который ориентироваться?','Бағдар ретінде нәтиже үлгісі бар ма?','Is there an example result to follow?'),kind:'text',field_key:'none',options:[]}]},usage,model:'fake-local'};
 }
 const result=E.composeDemo({sid,text,fields,extra:answers.filter(item=>item.answer&&item.answer!=='—').slice(0,1),columns:'',lang});
 return {json:{title:result.title,brief:result.brief,deliverable:result.deliverable,goal:'',audience:'',fields:Object.entries(result.fields).map(([key,value])=>({key,value:String(value)})),criteria:result.criteria,assumptions:result.assumptions},usage,model:'fake-local'};
}

module.exports={callClaude,callFake,ProviderError};
