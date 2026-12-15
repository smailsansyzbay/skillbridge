/* Deployment guard: static site only, a CSP that matches index.html, fonts and lazy modules wired correctly.
   Run: node tests/deploy.test.cjs */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const vercel=JSON.parse(read('vercel.json'));
const html=read('index.html');
const css=read('css/chek.css');

// No server code is deployed.
assert.ok(!vercel.functions,'vercel.json declares no functions');
assert.ok(!fs.existsSync(path.join(root,'api')),'no api/ folder (Vercel would deploy it as functions)');

// The CSP allows only this origin, and its script hashes are exactly the inline scripts of index.html.
const headers=Object.fromEntries(vercel.headers.find(rule=>rule.source==='/(.*)').headers.map(h=>[h.key,h.value]));
const csp=headers['Content-Security-Policy'];
assert.ok(csp,'a Content-Security-Policy header');
const directives=Object.fromEntries(csp.split(';').map(part=>part.trim().split(/\s+/)).map(([name,...values])=>[name,values]));
assert.deepEqual(directives['default-src'],["'self'"]);
for(const [name,values] of Object.entries(directives))for(const value of values)assert.ok(/^'(self|none|unsafe-inline|unsafe-hashes|sha256-[A-Za-z0-9+/=]+)'$|^(data:|blob:)$/.test(value),name+' allows only this origin: '+value);
assert.ok(!directives['script-src'].includes("'unsafe-inline'")&&!directives['script-src'].includes("'unsafe-eval'"),'no inline or eval scripts');
const hash=text=>"'sha256-"+createHash('sha256').update(text).digest('base64')+"'";
const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>hash(m[1]));
// Inline event handlers in the templates (onchange="…") run only through 'unsafe-hashes' with their exact source.
const handlers=new Set();
for(const file of fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')))for(const [,code] of read('js/'+file).matchAll(/\son[a-z]+="([^"]*)"/g))handlers.add(hash(code));
assert.deepEqual(directives['script-src'].filter(v=>v.startsWith("'sha256-")).sort(),[...inline,...handlers].sort(),'script-src hashes match the inline scripts of index.html and the inline handlers in js/');
assert.equal(directives['script-src'].includes("'unsafe-hashes'"),handlers.size>0,"'unsafe-hashes' only while templates carry inline handlers");
assert.deepEqual(directives['frame-ancestors'],["'none'"]);
assert.equal(headers['X-Frame-Options'],'DENY');

// Long cache for versioned code and for fonts (font files are renamed when they change).
const cache=source=>vercel.headers.find(rule=>rule.source===source)?.headers.find(h=>h.key==='Cache-Control')?.value;
assert.match(cache('/(js|css)/(.*)'),/immutable/);
assert.match(cache('/assets/fonts/(.*)'),/immutable/);

// Scripts: every file exists; the lazy ones are not in index.html and are known to the loader.
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]);
for(const file of scripts)assert.ok(fs.existsSync(path.join(root,file)),file);
assert.equal(scripts[0],'js/loader.js','the loader runs first');
const loader=read('js/loader.js');
for(const lazy of ['js/show.js','js/brief-engine.js','js/seed-text.js','js/assessments.js']){
 assert.ok(!scripts.includes(lazy),lazy+' is loaded on demand');
 assert.ok(loader.includes("'"+lazy+"'")&&fs.existsSync(path.join(root,lazy)),lazy+' known to the loader');
}

// Fonts: every file in CSS or a preload exists, every file is used, ₸ sits in the latin files.
const faces=[...css.matchAll(/@font-face\{[^}]*\}/g)].map(m=>m[0]);
const used=new Set(faces.map(face=>/url\("\.\.\/(assets\/fonts\/[^"]+)"\)/.exec(face)[1]));
for(const file of used)assert.ok(fs.existsSync(path.join(root,file)),file);
for(const [,file] of html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g))assert.ok(used.has(file),'preloaded font is used: '+file);
for(const file of fs.readdirSync(path.join(root,'assets/fonts')).filter(f=>f.endsWith('.woff2')))assert.ok(used.has('assets/fonts/'+file),'font file in use: '+file);
const inRange=(range,code)=>range.split(',').some(part=>{const [a,b]=part.trim().replace('U+','').split('-').map(x=>parseInt(x,16));return code>=a&&code<=(b??a);});
for(const face of faces){
 const range=/unicode-range:([^;}]+)/.exec(face)[1];
 if(/latin-ext/.test(face))assert.ok(!inRange(range,0x20B8),'₸ is not in a latin-ext range');
 else if(/latin/.test(face))assert.ok(inRange(range,0x20B8),'₸ is in the latin range: '+face.slice(0,80));
}

// The build's prerendered landing comes from js/ui.js itself and sits next to the boot screen.
const {renderLanding,addPrerender}=require('../tools/prerender.cjs');
const built=addPrerender(html,renderLanding(root));
assert.match(built,/<div id="app"><div class="boot">[\s\S]*?<\/div><div class="sb-pre">[\s\S]*id="hero-title"[\s\S]*<\/div><\/div>/,'prerendered landing in #app');
assert.match(html,/html:not\(\.sb-pre-on\) \.sb-pre/,'the prerender stays hidden unless the inline script allows it');

// The README says nothing about an AI API or a payment provider logo.
const readme=read('README.md');
for(const banned of [/Claude API/i,/ANTHROPIC/,/Freedom/i,/api\/brief/,/\bAI Brief Builder\b/])assert.doesNotMatch(readme,banned);
console.log('PASS: static deployment, CSP matches index.html, cache headers, lazy modules, fonts with ₸ in the latin files.');
