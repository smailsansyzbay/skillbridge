/* Run using: node tests/assessments.test.cjs. Checks the skill-test bank: content rules, option-length balance, draws and scoring. */
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const entries=new Map();
const localStorage={getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)};
const context={console,Date,URL,Blob,structuredClone,localStorage,crypto:globalThis.crypto};
context.window=context;
vm.createContext(context);
for(const name of ['model','seed','catalog','assessments','storage','messages','brief','brief-engine','data','i18n','ui']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'),context,{filename:name+'.js'});
}
const {SBAssessments:bank,SBStorage:storage,SBData:api,SBSeed:seed}=context;
const langs=['ru','kz','en'];
const services=seed.services.map(service=>service.id);
const all=services.flatMap(sid=>bank.pool(sid).map(question=>({sid,question})));

// 1. Every category has its own pool of at least 10 questions, complete in three languages.
assert.deepEqual([...bank.categories].sort(),[...services].sort());
for(const sid of services)assert.ok(bank.pool(sid).length>=10,sid+' pool size');
const ids=new Set();
for(const {sid,question} of all){
 assert.ok(question.id&&question.id.startsWith(sid+'-')&&!ids.has(question.id),'id '+question.id);ids.add(question.id);
 for(const field of ['scenario','q','explanation'])for(const lang of langs)assert.ok(String(question[field]?.[lang]||'').trim().length>=8,`${question.id} ${field} ${lang}`);
 assert.equal(question.a.length,3,question.id+' three options');
 assert.ok([0,1,2].includes(question.correct),question.id+' correct index');
 for(const lang of langs){
  const texts=question.a.map(option=>String(option[lang]||'').trim());
  assert.ok(texts.every(text=>text.length>=8),`${question.id} option ${lang}`);
  assert.equal(new Set(texts).size,3,`${question.id} options differ ${lang}`);
 }
}
console.log('PASS: '+all.length+' questions, '+services.map(sid=>sid+' '+bank.pool(sid).length).join(', ')+'; all in RU, KZ, EN with three options.');

// 2. No question or option set is repeated across categories.
for(const lang of langs){
 const seen=new Map();
 for(const {sid,question} of all){
  for(const key of [question.q[lang]+'|'+question.scenario[lang],question.a.map(option=>option[lang]).join('|')]){
   assert.ok(!seen.has(key)||seen.get(key)===question.id,`${question.id} repeats ${seen.get(key)} (${lang})`);seen.set(key,question.id);
  }
 }
}
console.log('PASS: no question repeated across categories.');

// 3. Option lengths do not give the answer away: in every language the correct option is the longest
// (ties count) in at most 25% of questions and the shortest in at most 25%; it is also not "never the
// longest" or "never the shortest" (at least 10% each), and no option is under half the longest one.
for(const lang of langs){
 let longest=0,shortest=0;
 for(const {question} of all){
  const lengths=question.a.map(option=>option[lang].length),mine=lengths[question.correct];
  if(mine>=Math.max(...lengths))longest++;
  if(mine<=Math.min(...lengths))shortest++;
  assert.ok(Math.min(...lengths)/Math.max(...lengths)>=0.5,`${question.id} option lengths too uneven (${lang}): ${lengths}`);
 }
 const share=n=>n/all.length;
 assert.ok(share(longest)<=0.25&&share(longest)>=0.10,`${lang}: correct is longest in ${longest}/${all.length}`);
 assert.ok(share(shortest)<=0.25&&share(shortest)>=0.10,`${lang}: correct is shortest in ${shortest}/${all.length}`);
 console.log(`PASS: option lengths ${lang}: correct longest ${longest}/${all.length}, shortest ${shortest}/${all.length}.`);
}
// The stored index of the correct option is spread, and so is its position on screen. app.js orders the
// options with the key (j*7 + i*3 + sid.length) % 5, where j is the option and i the question's place in the attempt.
const byIndex=[0,1,2].map(index=>all.filter(({question})=>question.correct===index).length);
assert.ok(byIndex.every(count=>count>=all.length*0.2),'stored correct index spread '+byIndex);
const onScreen=[0,0,0];
for(const sid of services)for(let user=0;user<40;user++)for(let attempt=0;attempt<3;attempt++){
 bank.draw(sid,'u'+user,attempt).forEach((question,i)=>{
  const order=[0,1,2].sort((x,y)=>((x*7+i*3+sid.length)%5)-((y*7+i*3+sid.length)%5));
  onScreen[order.indexOf(question.correct)]++;
 });
}
const shown=onScreen.reduce((a,b)=>a+b,0);
assert.ok(onScreen.every(count=>count/shown>=0.2&&count/shown<=0.46),'on-screen position of the correct option '+onScreen);
console.log('PASS: correct option index '+byIndex.join('/')+', on-screen position '+onScreen.map(n=>Math.round(100*n/shown)+'%').join('/')+'.');

// 4. Forbidden and legacy words never appear in the bank.
const text=JSON.stringify(all.map(({question})=>question));
for(const banned of [/бестселлер|bestseller/i,/эскроу|escrow/i,/AI[- ]?(platform|powered)|ИИ-платформ/i,/дешевле|cheaper|арзанырақ/i,/15\s?% \+ 5\s?%/,/we pay your taxes|data security guarantee/i,/самозанят/i,/скидк|discount|жеңілдік/i,/Halyk|Freedom/i])assert.doesNotMatch(text,banned);
console.log('PASS: no forbidden words in the bank.');

// 5. An attempt draws DRAW different questions; the same attempt is reproducible, the next one mostly new,
// and a few attempts walk through the whole pool.
assert.equal(bank.DRAW,6);assert.equal(bank.PASS,5);
for(const sid of services){
 const pool=bank.pool(sid);
 const first=bank.draw(sid,'s2',0),again=bank.draw(sid,'s2',0),second=bank.draw(sid,'s2',1);
 assert.equal(first.length,6);assert.equal(new Set(first).size,6);
 assert.deepEqual(first.map(q=>q.id),again.map(q=>q.id));
 const overlap=second.filter(q=>first.includes(q)).length;
 assert.ok(overlap<=Math.max(0,12-pool.length),sid+' overlap '+overlap);
 const covered=new Set();for(let n=0;n<Math.ceil(pool.length/6);n++)bank.draw(sid,'s2',n).forEach(q=>covered.add(q.id));
 assert.equal(covered.size,pool.length,sid+' coverage');
 assert.notDeepEqual(bank.draw(sid,'s1',0).map(q=>q.id),first.map(q=>q.id),sid+' order differs by performer');
}
console.log('PASS: draws — 6 different questions, reproducible, a retry mostly new, the pool covered in '+Math.ceil(Math.max(...services.map(s=>bank.pool(s).length))/6)+' attempts.');

// 6. Scoring: 5 of 6 passes, 4 of 6 does not; old 4-question records keep their 3-of-4 rule.
assert.equal(bank.passMark(6),5);assert.equal(bank.passMark(4),3);
const set=bank.draw('excel','s2',0),right=set.map(q=>q.correct),wrong=set.map(q=>(q.correct+1)%3);
assert.equal(bank.score(set,right).passed,true);
assert.equal(bank.score(set,[...wrong.slice(0,1),...right.slice(1)]).passed,true);
assert.equal(bank.score(set,[...wrong.slice(0,2),...right.slice(2)]).passed,false);
assert.deepEqual([...bank.introText(6)],['6 ситуаций из работы. Нужно 5 верных ответов; объяснения — после отправки.','Жұмыстан 6 жағдай. Кемінде 5 дұрыс жауап керек; түсіндірмелер — жібергеннен кейін.','6 work situations. 5 correct answers pass; explanations follow.']);
assert.match(bank.retryText(6)[0],/5 верных ответов из 6/);

// 7. Through SBData.test: the attempt in progress is what the form shows and what is scored.
storage.load();
context.SBApp={uid:()=>'s2'};
assert.equal(api.qualification('s2','excel'),true,'seeded s2 spreadsheet test (4 questions) still counts');
const practical='I would check every price against the source before delivery.';
const attempt=context.SBTestBank.excel;
assert.equal(attempt,context.SBTestBank.excel,'one attempt stays the same between reads');
assert.equal(attempt.length,6);
const fail=api.test('s2','excel',attempt.map((q,i)=>i<2?(q.correct+1)%3:q.correct),practical);
assert.deepEqual({score:fail.score,total:fail.total,passed:fail.passed},{score:4,total:6,passed:false});
assert.ok(Date.parse(fail.retryAt)>Date.now(),'a failed attempt sets the next try on the next working day');
assert.throws(()=>api.test('s2','excel',attempt.map(q=>q.correct),practical),/следующий рабочий день|келесі жұмыс күні|next working day/,'no instant retry after a failed attempt');
storage.state().skillTests.find(t=>t.userId==='s2'&&t.serviceId==='excel'&&!t.passed).retryAt=new Date(Date.now()-60000).toISOString();
assert.equal(context.SBTestBank.excel,attempt,'the result screen shows the scored questions');
const retry=bank.begin('excel','s2');
assert.notEqual(retry,attempt);
assert.ok(retry.filter(q=>attempt.includes(q)).length<=1,'a retry mostly shows new questions');
const pass=api.test('s2','excel',context.SBTestBank.excel.map((q,i)=>i===0?(q.correct+1)%3:q.correct),practical);
assert.deepEqual({score:pass.score,total:pass.total,passed:pass.passed,retryAt:pass.retryAt},{score:5,total:6,passed:true,retryAt:null});
const record=storage.state().skillTests[0];
assert.equal(record.total,6);assert.equal(record.passed,true);assert.equal(record.practicalApproved,false);
console.log('PASS: SBData.test scores the drawn attempt — 4/6 fails and waits until the next working day, 5/6 passes and waits for the practical review; seeded records still count.');
