// Build step: the landing page for a first-time visitor in Russian, rendered with the site's own code (js/ui.js) at build
// time and put into dist/index.html. It paints with the stylesheet, before the scripts arrive; the app then renders the same
// markup over it. A small inline script in index.html shows it only when the app would show exactly this page (landing,
// Russian, no profile chosen, no presentation); every other visit sees the usual boot screen until the app starts.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function renderLanding(root){
 const entries=new Map();
 const storage={getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,String(value)),removeItem:key=>entries.delete(key)};
 const app={landingCategory:()=>'excel',quickDemoEnabled:()=>false,uid:()=>null,route:()=>'landing',stampLanding:()=>null};
 const context={console,Date,URL,Blob,structuredClone,Intl,localStorage:storage,sessionStorage:storage,crypto:globalThis.crypto,
  location:{search:'',hash:'',pathname:'/',hostname:'localhost'},navigator:{language:'ru'},
  SBApp:new Proxy(app,{get:(target,key)=>key in target?target[key]:()=>null})};
 context.window=context;
 vm.createContext(context);
 for(const name of ['model','seed','catalog','storage','messages','brief','data','version','ui','examples','i18n'])
  vm.runInContext(fs.readFileSync(path.join(root,'js',name+'.js'),'utf8'),context,{filename:name+'.js'});
 context.SBStorage.load();
 if(context.SBStorage.state().settings.language!=='ru')throw new Error('prerender expects the Russian seed');
 return context.SBUI.tape()+context.SBUI.renderLanding();
}

function addPrerender(html,markup){
 const boot=/(<div id="app">)(<div class="boot">[\s\S]*?<\/div>)(<\/div>)/;
 if(!boot.test(html))throw new Error('index.html: boot screen not found');
 return html.replace(boot,(all,open,splash,close)=>open+splash+'<div class="sb-pre">'+markup+'</div>'+close);
}
module.exports={renderLanding,addPrerender};
