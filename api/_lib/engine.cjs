'use strict';
/* Loads the same catalog, field definitions and Brief Builder engine that the browser uses,
   so the server and the site can never disagree about services, fields or limits. */
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

let cached=null;
function load(){
 if(cached)return cached;
 const silent={log(){},info(){},warn(){},error(){}};
 const context={console:silent,structuredClone,Intl,Date,Math,JSON};
 context.window=context;context.globalThis=context;context.SBSeed={};
 vm.createContext(context);
 for(const name of ['model','catalog','brief','brief-engine']){
  const file=path.join(__dirname,'..','..','js',name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:name+'.js'});
 }
 cached={engine:context.SBBriefEngine,brief:context.SBBrief,model:context.SBModel,catalog:context.SBCatalog};
 return cached;
}
module.exports={load};
