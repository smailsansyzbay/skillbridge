// Guard rails for css/chek.css: colours only as tokens in :root, three radii, the type scale, no endless motion.
const fs=require('fs'),path=require('path'),assert=require('assert');
const css=fs.readFileSync(path.join(__dirname,'..','css','chek.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const fails=[];
// Declarations outside :root (the token block) must not hold raw hex colours.
const blocks=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)];
for(const [,selector,body] of blocks){
 if(/^\s*:root\s*$/.test(selector.split('\n').pop()))continue;
 for(const decl of body.split(';')){const value=decl.split(':').slice(1).join(':');const hex=value.match(/#[0-9a-f]{3,8}\b/i);if(hex)fails.push(`raw hex ${hex[0]} in "${selector.trim().slice(-60)}"`);}
}
// Radii: 0, 4px, 8px, 999px or 50% (also through the --r-1/--r-2/--r-full tokens).
const okRadius=new Set(['0','4px','8px','999px','50%','var(--r-1)','var(--r-2)','var(--r-full)']);
for(const [,value] of css.matchAll(/border-radius:\s*([^;}]+)/g))for(const part of value.replace(/!important/,'').trim().split(/\s+/))if(!okRadius.has(part))fails.push(`radius ${value.trim()}`);
for(const [,name,value] of css.matchAll(/--(r-[\w-]+):\s*([^;]+)/g))if(!['4px','8px','999px'].includes(value.trim()))fails.push(`radius token --${name}: ${value}`);
// Type scale (px): micro 12, small 14, body 16, heading 17/18, title 20/24, display 28/40, hero 48.
const scale=new Set([12,14,16,17,18,20,24,28,40,48]);
for(const [,size] of css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g))if(!scale.has(Number(size)))fails.push(`font-size ${size}px`);
for(const [,size] of css.matchAll(/font:\s*(?:italic\s+)?(?:\d{3}\s+)?(\d+(?:\.\d+)?)px/g))if(!scale.has(Number(size)))fails.push(`font ${size}px`);
for(const m of css.matchAll(/font-size:\s*([\d.]+)(rem|em)/g))fails.push(`font-size in ${m[2]}: ${m[0]}`);
// No endless animations.
for(const [decl] of css.matchAll(/animation(?:-iteration-count)?:[^;}]*infinite[^;}]*/g))fails.push(`infinite animation: ${decl}`);
const kb=(Buffer.byteLength(css)/1024).toFixed(1);
if(fails.length){console.error(fails.join('\n'));}
assert.equal(fails.length,0,`${fails.length} guard-rail violation(s) in css/chek.css`);
console.log(`PASS css guard · chek.css ${kb} KB without comments · ${blocks.length} rule blocks`);
