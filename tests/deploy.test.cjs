/* Deployment guard: static site only, a CSP that matches index.html, cache headers, lazy modules wired correctly, fonts present.
   Run: node tests/deploy.test.cjs */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const vercel=JSON.parse(read('vercel.json'));
const html=read('index.html');

// No server code is deployed.
assert.ok(!vercel.functions,'vercel.json declares no functions');
assert.ok(!fs.existsSync(path.join(root,'api')),'no api/ folder (Vercel would deploy it as functions)');
assert.equal(vercel.buildCommand,'node tools/stamp.cjs --build','the production build command');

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
// Inline event handlers in the templates (onchange="…") would run only through 'unsafe-hashes' with their exact source.
const handlers=new Set();
for(const file of fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')))for(const [,code] of read('js/'+file).matchAll(/\son[a-z]+="([^"]*)"/g))handlers.add(hash(code));
assert.deepEqual(directives['script-src'].filter(v=>v.startsWith("'sha256-")).sort(),[...inline,...handlers].sort(),'script-src hashes match the inline scripts of index.html and the inline handlers in js/');
assert.equal(directives['script-src'].includes("'unsafe-hashes'"),handlers.size>0,"'unsafe-hashes' only while templates carry inline handlers");
assert.deepEqual(directives['frame-ancestors'],["'none'"]);
assert.equal(headers['X-Frame-Options'],'DENY');
assert.equal(headers['X-Content-Type-Options'],'nosniff');

// Long cache for versioned code and for fonts (a changed font file must get a new name); the page itself is revalidated.
const cache=source=>vercel.headers.find(rule=>rule.source===source)?.headers.find(h=>h.key==='Cache-Control')?.value;
assert.match(cache('/(js|css)/(.*)'),/immutable/);
assert.match(cache('/assets/fonts/(.*)'),/immutable/);
assert.match(cache('/((?!assets/|css/|js/|data/|public/).*)'),/no-cache/);
for(const [,tag,url] of html.matchAll(/<(script|link)\b[^>]*?(?:src|href)="((?:js|css)\/[^"]+)"/g))assert.match(url,/\?v=/,'versioned URL: '+url);
// Direct order and catalogue URLs: assets that the preload scanner asks for under /orders/… are served from the root.
assert.ok(vercel.rewrites.some(rule=>rule.source==='/(orders|catalog)/(css|js|assets)/(.*)'&&rule.destination==='/$2/$3'),'nested asset rewrite');
assert.ok(vercel.rewrites.at(-1).destination==='/index.html','fallback rewrite to index.html');

// Scripts: every file exists; the lazy ones are not in index.html and are known to the loader.
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]);
for(const file of scripts)assert.ok(fs.existsSync(path.join(root,file)),file);
assert.equal(scripts[0],'js/loader.js','the loader runs first');
const loader=read('js/loader.js');
for(const lazy of ['js/show.js','js/brief-engine.js','js/seed-text.js','js/assessments.js']){
 assert.ok(!scripts.includes(lazy),lazy+' is loaded on demand');
 assert.ok(loader.includes("'"+lazy+"'")&&fs.existsSync(path.join(root,lazy)),lazy+' known to the loader');
}
for(const file of fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')))assert.ok(scripts.includes('js/'+file)||loader.includes("'js/"+file+"'"),'js/'+file+' is loaded');

// Fonts (the production files, unchanged): every file named in CSS or a preload exists and every font file is used.
const css=fs.readdirSync(path.join(root,'css')).filter(f=>f.endsWith('.css')).map(f=>read('css/'+f)).join('\n');
const used=new Set([...css.matchAll(/url\("?\.\.\/(assets\/fonts\/[^")]+)"?\)/g)].map(m=>m[1]));
assert.ok(used.size>0,'fonts are self-hosted');
for(const file of used)assert.ok(fs.existsSync(path.join(root,file)),file);
for(const [,file] of html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g))assert.ok(used.has(file),'preloaded font is used: '+file);
for(const file of fs.readdirSync(path.join(root,'assets/fonts')).filter(f=>f.endsWith('.woff2')))assert.ok(used.has('assets/fonts/'+file),'font file in use: '+file);
assert.doesNotMatch(css.replace(/http:\/\/www\.w3\.org\/2000\/svg/g,''),/@import|fonts\.googleapis|url\(["']?https?:/,'no remote styles or fonts');

// The README says nothing about an AI API or a payment provider logo.
const readme=read('README.md');
for(const banned of [/Claude API/i,/ANTHROPIC/,/Freedom/i,/api\/brief/,/\bAI Brief Builder\b/])assert.doesNotMatch(readme,banned);
assert.doesNotMatch(read('tools/stamp.cjs'),/freedom/i,'no payment provider logo hook in the build');
console.log('PASS: static deployment, CSP matches index.html, cache headers, nested asset rewrite, lazy modules, production fonts.');
