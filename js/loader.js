// Loads the parts of the demo that most visits never use only when they are needed, so the first screen waits for less:
// - show.js        presentation mode: with ?show=1, during a tour (this tab or a tour's data kept aside) or on «Показ за 5 минут»;
// - brief-engine   the brief assistant's template engine: when the assistant opens or an order form is sent;
// - seed-text      Kazakh and English versions of the fictional seed texts: for ҚАЗ and EN only;
// - assessments    the full test bank: when a performer opens a test.
// When the browser is idle after the first load, the files (and the Kazakh font files) are fetched into the browser cache
// (immutable on Vercel), so they still open if the network drops later. The app starts after the files it needs at once (SBLoader.ready).
(function(){
'use strict';
const own=document.currentScript?.src||'';
let version='';try{version=new URL(own,location.href).searchParams.get('v')||'';}catch(error){}
const files={show:['js/show.js'],brief:['js/brief-engine.js'],seedText:['js/seed-text.js'],tests:['js/assessments.js']};
const loaded={show:()=>!!window.SBShow,brief:()=>!!window.SBBriefEngine,seedText:()=>!!window.SBSeedText,tests:()=>window.SBTestBankFull===true};
const url=path=>path+(version?'?v='+encodeURIComponent(version):'');
const pending={};
function inject(path){
 return pending[path]??=new Promise((resolve,reject)=>{
  const tag=document.createElement('script');tag.src=url(path);tag.async=false;
  tag.onload=()=>resolve();
  tag.onerror=()=>{delete pending[path];tag.remove();reject(new Error('SkillBridge: '+path+' could not be loaded'));};
  document.head.append(tag);
 });
}
function load(name){
 if(loaded[name]?.())return Promise.resolve();
 return Promise.all(files[name].map(inject)).then(()=>{if(name==='tests')window.SBTestBankFull=true;});
}
const read=(store,key)=>{try{return window[store].getItem(key);}catch(error){return null;}};
const params=new URLSearchParams(location.search);
// Language before the app starts: ?lang= wins, otherwise the stored demo settings.
const language=(()=>{
 const asked={ru:'ru',kk:'kz',en:'en'}[params.get('lang')];if(asked)return asked;
 return /"settings":\{[^}]*"language":"(ru|kz|en)"/.exec(read('localStorage','skillbridge_demo_v1')||'')?.[1]||'ru';
})();
const needShow=params.get('show')==='1'||read('sessionStorage','sb-show-step')!==null||read('localStorage','sb-show-backup')!==null;
const ready=language!=='ru'?load('seedText').catch(error=>console.warn(error)):Promise.resolve();
let markStarted;const started=new Promise(resolve=>{markStarted=resolve;});
if(needShow){
 // Fetch now, run once the app has started: the tour drives the app.
 const hint=document.createElement('link');hint.rel='preload';hint.as='script';hint.href=url(files.show[0]);document.head.append(hint);
 started.then(()=>load('show')).catch(error=>console.error(error));
}

// A click or a form that needs a part that is not here yet waits for it and then happens as usual.
function hold(event,name,again){
 event.preventDefault();event.stopImmediatePropagation();
 load(name).then(again,error=>console.error(error));
}
window.addEventListener('click',event=>{
 const target=event.target;if(!target?.closest)return;
 const showControl=target.closest('button[data-show],a[data-show]');
 if(showControl&&!loaded.show()){hold(event,'show',()=>showControl.click());return;}
 const language=target.closest('[data-action="language"]');
 if(language&&language.dataset.language!=='ru'&&!loaded.seedText()){hold(event,'seedText',()=>language.click());return;}
 const opener=target.closest('[data-bb-open],[data-action="start-order"]');
 if(opener&&!loaded.brief()){hold(event,'brief',()=>opener.click());}
},true);
window.addEventListener('submit',event=>{
 const form=event.target;
 if(!loaded.brief()&&form?.matches?.('form[data-bb-entry],form[data-form="create-order"]')){const submitter=event.submitter;hold(event,'brief',()=>{if(form.isConnected)form.requestSubmit(submitter?.isConnected?submitter:undefined);});}
},true);

started.then(()=>{
 // Code that opens the assistant directly gets the engine first as well.
 const assistant=window.SBBriefAssistant;
 if(assistant&&!assistant.__lazy){const open=assistant.open;assistant.open=options=>{if(loaded.brief())return open(options);load('brief').then(()=>open(options),error=>console.error(error));};assistant.__lazy=true;}
 // Warm the cache when the browser has nothing else to do. The font files are the production ones (one sans file with every
 // letter, Kazakh included, and the italic serif); loading their faces keeps them in the cache for offline use too.
 const warm=()=>{
  for(const name of Object.keys(files))if(!loaded[name]())for(const path of files[name])if(!pending[path])fetch(url(path),{priority:'low'}).catch(()=>{});
  document.fonts?.load('16px "SB Sans"','ҚқӘә').catch(()=>{});document.fonts?.load('italic 16px "EB Garamond"','Аа').catch(()=>{});
 };
 const idle=window.requestIdleCallback||(fn=>setTimeout(fn,3000));
 const later=()=>idle(warm,{timeout:6000});
 if(document.readyState==='complete')later();else window.addEventListener('load',later,{once:true});
});
window.SBLoader={ready,load,started:()=>markStarted(),language};
})();
