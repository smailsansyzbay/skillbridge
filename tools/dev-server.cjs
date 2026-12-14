#!/usr/bin/env node
/* Local preview: static site + the /api/brief function, close to the Vercel setup.
   Usage: node tools/dev-server.cjs [port]
   Real AI: ANTHROPIC_API_KEY=... node tools/dev-server.cjs
   Offline AI test double: BRIEF_FAKE_PROVIDER=1 node tools/dev-server.cjs
   Without either, the Brief Builder runs in DEMO mode. */
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const handler=require('../api/brief.js');
const port=Number(process.argv[2]||process.env.PORT||4173);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.csv':'text/csv; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/brief')return handler(req,res);
 let file=path.normalize(path.join(root,decodeURIComponent(url.pathname)));
 if(!file.startsWith(root+path.sep)&&file!==root){res.statusCode=403;return res.end();}
 const hidden=path.relative(root,file).split(path.sep).some(part=>part.startsWith('.')||part==='api'||part==='node_modules');
 if(hidden||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html');
 res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');
 res.setHeader('cache-control','no-cache');
 fs.createReadStream(file).pipe(res);
});
server.listen(port,()=>console.log(`SkillBridge preview: http://localhost:${port}/  (AI: ${process.env.ANTHROPIC_API_KEY?'Claude API':process.env.BRIEF_FAKE_PROVIDER==='1'?'local test double':'DEMO mode'})`));
