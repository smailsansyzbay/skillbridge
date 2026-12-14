'use strict';
/* Durable usage limits for the public AI endpoint.
   Store: Upstash Redis over REST (works with the Vercel Marketplace integration), no npm dependency.
   Without a durable store the endpoint refuses AI calls on Vercel (fail closed); the in-memory
   store is only for local development or when BRIEF_ALLOW_MEMORY_LIMITS=1 is set explicitly. */
const crypto=require('node:crypto');

const env=(name,fallback)=>{const value=process.env[name];return value===undefined||value===''?fallback:value;};
const num=(name,fallback)=>{const raw=env(name,'');if(raw==='')return fallback;const value=Number(raw);return Number.isFinite(value)&&value>=0?value:fallback;};

const PRICES={ /* USD per million tokens, Claude pricing page (Dec 2026) */
 'claude-haiku-5-5':[0.10,0.50],
 'claude-sonnet-5-5':[2,10],
 'claude-opus-5-5':[4,20]
};
function settings(){
 const model=env('BRIEF_MODEL','claude-haiku-5-5');
 const [pin,pout]=PRICES[model]||[5,25];
 return {
  model,
  maxTokens:Math.min(4000,Math.max(600,num('BRIEF_MAX_TOKENS',1400))),
  priceIn:num('BRIEF_PRICE_IN_PER_MTOK',pin),
  priceOut:num('BRIEF_PRICE_OUT_PER_MTOK',pout),
  ip10min:num('BRIEF_IP_LIMIT_10MIN',12),
  ipDay:num('BRIEF_IP_LIMIT_DAY',40),
  dailyCalls:num('BRIEF_DAILY_CALL_LIMIT',300),
  monthlyBudgetMicro:Math.round(num('BRIEF_MONTHLY_BUDGET_USD',3)*1e6)
 };
}

/* ---------- Stores ---------- */
function upstashConfig(){
 const url=env('UPSTASH_REDIS_REST_URL',env('KV_REST_API_URL',''));
 const token=env('UPSTASH_REDIS_REST_TOKEN',env('KV_REST_API_TOKEN',''));
 return url&&token?{url:url.replace(/\/+$/,''),token}:null;
}
function upstashStore({url,token}){
 async function pipeline(commands){
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),2500);
  try{
   const response=await fetch(url+'/pipeline',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(commands),signal:controller.signal});
   if(!response.ok)throw new Error('store_http_'+response.status);
   const data=await response.json();
   if(!Array.isArray(data)||data.some(item=>item&&item.error))throw new Error('store_error');
   return data.map(item=>item.result);
  }finally{clearTimeout(timer);}
 }
 return {
  durable:true,
  async incr(key,by,ttl){const result=await pipeline([['SET',key,'0','EX',String(ttl),'NX'],['INCRBY',key,String(by)]]);return Number(result[1]);},
  async get(key){const [value]=await pipeline([['GET',key]]);return Number(value||0);},
  async once(key,ttl){const [value]=await pipeline([['SET',key,'1','EX',String(ttl),'NX']]);return value==='OK';}
 };
}
const memory=new Map();
function memoryStore(){
 const alive=key=>{const item=memory.get(key);if(item&&item.expires<Date.now()){memory.delete(key);return undefined;}return item;};
 return {
  durable:false,
  async incr(key,by,ttl){const item=alive(key)||{value:0,expires:Date.now()+ttl*1000};item.value+=by;memory.set(key,item);return item.value;},
  async get(key){return alive(key)?.value||0;},
  async once(key,ttl){if(alive(key))return false;memory.set(key,{value:1,expires:Date.now()+ttl*1000});return true;}
 };
}
function store(){
 const upstash=upstashConfig();
 if(upstash)return upstashStore(upstash);
 const onVercel=Boolean(process.env.VERCEL);
 if(!onVercel||env('BRIEF_ALLOW_MEMORY_LIMITS','')==='1')return memoryStore();
 return null;
}

/* ---------- Keys ---------- */
const day=()=>new Date().toISOString().slice(0,10);
const month=()=>new Date().toISOString().slice(0,7);
const tenMinutes=()=>Math.floor(Date.now()/600000);
function secret(){
 const configured=env('BRIEF_SESSION_SECRET','');
 if(configured.length>=16)return configured;
 return crypto.createHash('sha256').update('sb-brief-session:'+env('ANTHROPIC_API_KEY','local-dev')).digest('hex');
}
function ipHash(ip){return crypto.createHmac('sha256',secret()).update(String(ip||'unknown')).digest('hex').slice(0,16);}

/* ---------- Limits ---------- */
async function budgetState(s,cfg=settings()){
 const spent=await s.get('bb:usd:'+month());
 return {spent,exhausted:cfg.monthlyBudgetMicro>0&&spent>=cfg.monthlyBudgetMicro};
}
/* Checks every limit before a provider call and reserves the worst-case cost.
   Returns {ok:true,reservation} or {ok:false,error,retryAfter}. */
async function admit(s,ip,estimatedInputTokens){
 const cfg=settings();
 const who=ipHash(ip);
 const shortKey=`bb:ip:${who}:${tenMinutes()}`;
 const dayKey=`bb:ipd:${who}:${day()}`;
 const shortCount=await s.incr(shortKey,1,660);
 if(cfg.ip10min&&shortCount>cfg.ip10min)return {ok:false,error:'rate_limited',retryAfter:600-Math.floor(Date.now()/1000)%600};
 const dayCount=await s.incr(dayKey,1,90000);
 if(cfg.ipDay&&dayCount>cfg.ipDay)return {ok:false,error:'rate_limited',retryAfter:3600};
 const calls=await s.incr('bb:calls:'+day(),1,90000);
 if(cfg.dailyCalls&&calls>cfg.dailyCalls)return {ok:false,error:'budget_exhausted'};
 const reserve=Math.ceil(estimatedInputTokens*cfg.priceIn+cfg.maxTokens*cfg.priceOut);
 const spent=await s.incr('bb:usd:'+month(),reserve,40*86400);
 if(cfg.monthlyBudgetMicro&&spent>cfg.monthlyBudgetMicro){await s.incr('bb:usd:'+month(),-reserve,40*86400);return {ok:false,error:'budget_exhausted'};}
 return {ok:true,reservation:reserve};
}
/* Replaces the reservation with the real cost from the API usage block. */
async function settle(s,reservation,usage){
 const cfg=settings();
 const input=Number(usage?.input_tokens||0)+Number(usage?.cache_creation_input_tokens||0)+Number(usage?.cache_read_input_tokens||0);
 const output=Number(usage?.output_tokens||0);
 const actual=Math.ceil(input*cfg.priceIn+output*cfg.priceOut);
 const delta=actual-reservation;
 if(delta)await s.incr('bb:usd:'+month(),delta,40*86400);
 return actual;
}

/* ---------- Session tokens: at most one analyse + one compose per brief ---------- */
const b64=value=>Buffer.from(value).toString('base64url');
function issueSession(ip){
 const payload=b64(JSON.stringify({s:crypto.randomBytes(12).toString('base64url'),i:ipHash(ip),t:Date.now()}));
 const sig=crypto.createHmac('sha256',secret()).update(payload).digest('base64url');
 return payload+'.'+sig;
}
function readSession(token,ip){
 const [payload,sig]=String(token||'').split('.');
 if(!payload||!sig||payload.length>200)return null;
 const expected=crypto.createHmac('sha256',secret()).update(payload).digest('base64url');
 const a=Buffer.from(sig),b=Buffer.from(expected);
 if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return null;
 let data;try{data=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));}catch{return null;}
 if(!data||typeof data.s!=='string'||data.i!==ipHash(ip)||!Number.isFinite(data.t)||Date.now()-data.t>30*60000)return null;
 return data;
}

module.exports={settings,store,admit,settle,budgetState,issueSession,readSession,ipHash,PRICES};
