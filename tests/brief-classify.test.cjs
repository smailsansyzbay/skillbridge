/* Brief assistant classifier and template brief quality on a corpus of realistic client phrasings.
   Run: node tests/brief-classify.test.cjs   (set BRIEF_CORPUS_VERBOSE=1 to print every row) */
const assert=require('node:assert/strict');
const {load}=require('./lib/engine.cjs');
const corpus=require('./brief-corpus.cjs');
const {engine:E,brief:B}=load();

/* Scores one classify() result against the expected label. Exported for the before/after report. */
function judge(result,expected){
 const alternatives=result.alternatives||[];
 if(expected.startsWith('out:'))return result.outside===expected.slice(4);
 if(expected==='none')return !result.outside&&!result.sid&&alternatives.length===0;
 if(expected.startsWith('amb:')){const pair=expected.slice(4).split('|');return !result.outside&&alternatives.length===2&&pair.every(id=>alternatives.includes(id))&&pair.includes(result.sid);}
 return !result.outside&&result.sid===expected&&alternatives.length===0;
}
module.exports={judge};
if(require.main!==module)return;

/* ---------- 1. Classification ---------- */
assert.ok(corpus.length>=60,'at least 60 phrasings');
const failures=[];
for(const [text,expected] of corpus){
 const result=E.classify(text);
 const ok=judge(result,expected);
 if(!ok)failures.push(`${expected.padEnd(18)} got ${result.outside?'out:'+result.outside:result.sid}${result.alternatives?.length?' alt '+result.alternatives.join('|'):''} · ${text}`);
 if(process.env.BRIEF_CORPUS_VERBOSE)console.log(ok?'ok ':'BAD',expected.padEnd(18),JSON.stringify(result.scores),text);
 /* Nothing in the corpus is personal data: the privacy guard must not misfire on ordinary tasks. */
 if(!expected.startsWith('out:access'))assert.equal(E.privacy(text),null,'privacy false positive: '+text);
}
assert.deepEqual(failures,[],'misclassified:\n'+failures.join('\n'));

/* Result shape stays backward compatible: sid, outside, scores; alternatives is new and always an array. */
for(const text of ['Сделать таблицу цен поставщиков','Заполнить 40 карточек товаров для Kaspi','Нужно 5 постов для Instagram','Собрать базу 50 кофеен','Помогите']){
 const r=E.classify(text);
 assert.ok('sid' in r&&'outside' in r&&typeof r.scores==='object'&&Array.isArray(r.alternatives),text);
 assert.ok(['high','low','none'].includes(r.confidence),text);
}
/* A tie is never broken silently: both candidates come back in a stable order. */
const tie=E.classify('Сделать таблицу цен поставщиков');
assert.equal(tie.ambiguous,true);assert.equal(tie.sid,tie.alternatives[0]);
assert.deepEqual(E.classify('Нужно разобраться с ценами').alternatives,E.classify('Нужно разобраться с ценами').alternatives,'deterministic');
/* Mixed request: the in-scope part is kept, the creative part is reported as excluded. */
const mixed=E.classify('Сделать прайс на 40 позиций и баннер для Instagram');
assert.equal(mixed.sid,'excel');assert.deepEqual([...mixed.excluded],['content']);
/* Outside reasons exist in three languages for every key the classifier returns. */
for(const key of ['accounting','legal','access','academic','reviews','onsite','content','design','software'])for(const lang of ['ru','kz','en'])assert.ok(E.outsideReason(key,lang).length>20,key+' '+lang);

/* ---------- 2. Personal data guard stays exactly as strict ---------- */
for(const [text,kind] of [
 ['test@mail.kz','email'],['пишите на aigerim собака mail точка kz','email'],['+7 701 123 45 67','phone'],['8 701 123 45 67','phone'],
 ['8 7 0 1 1 2 3 4 5 6 7','phone'],['телеграм @aigerim_coffee','phone'],['wa.me/77011234567','phone'],['ИИН 870101300123','iin'],
 ['4111 1111 1111 1111','card'],['мой пароль 1234','password'],['логин и пароль от Kaspi','password']
])assert.equal(E.privacy(text),kind,text);

/* ---------- 3. Template briefs keep the client's words and turn requirements into checks ---------- */
function compose(sid,text,lang='ru',extraFields={}){
 const fields={...E.extract(sid,text,lang),...extraFields};
 return E.composeDemo({sid,text,fields,extra:[],columns:'',lang});
}
const vagueFree=list=>B.checkCriteria(list.join('\n')).blocked.length===0;
const norm=value=>String(value).toLowerCase().replace(/[^\p{L}\p{N}%]+/gu,' ').trim();

const headline='Привести в порядок прайс-лист: 120 позиций в Excel, разные форматы цен, добавить наценку 25% и колонку с остатками';
const pr=compose('excel',headline,'ru',{sheets:'1'});
assert.ok(pr.brief.includes(headline),'the client sentence is kept word for word');
assert.ok(!/^Таблица:/.test(pr.title),'no "Таблица:" prefix in the title');
assert.ok(pr.criteria.some(c=>/наценк/i.test(c)&&/25/.test(c)),'markup 25% becomes a criterion: '+pr.criteria.join(' | '));
assert.ok(pr.criteria.some(c=>/остат/i.test(c)),'stock column becomes a criterion');
assert.ok(pr.criteria.some(c=>/120/.test(c)),'120 items becomes a criterion');
assert.ok(pr.criteria.some(c=>/формат/i.test(c)&&/цен/i.test(c)),'one price format becomes a criterion');
assert.ok(!pr.criteria.some(c=>/лист\(а\)|sheet\(s\)|\(а\)|\(ов\)/.test(c)),'no "лист(а)" artefacts');
assert.ok(!pr.criteria.some(c=>/выборк|10%/.test(c)),'the 10% sample is a standard item of the size, not repeated');
assert.ok(pr.criteria.length>=3&&pr.criteria.length<=5,'3 to 5 client criteria');
assert.ok(vagueFree(pr.criteria));
assert.equal((pr.brief.match(/XLSX/g)||[]).length<=1,true,'format is not repeated in the description');

for(const lang of ['ru','kz','en']){
 const r=compose('excel',headline,lang,{sheets:'1'});
 assert.ok(r.brief.includes(headline),lang);
 assert.ok(r.criteria.length>=3&&r.criteria.length<=5,lang);
 assert.equal(new Set(r.criteria.map(norm)).size,r.criteria.length,'no duplicates '+lang);
}

/* Every corpus phrasing that lands in a service gives a usable brief with 3–5 distinct, checkable criteria
   that never repeat a standard item of any size and never describe the scope instead of checking it. */
for(const [text,expected] of corpus){
 const c=E.classify(text);if(!c.sid)continue;
 for(const lang of ['ru','kz','en']){
  const r=compose(c.sid,text,lang);
  assert.ok(E.isUsableCompose(r),text);
  assert.ok(r.brief.includes(text.trim()),'verbatim: '+text);
  assert.ok(r.criteria.length>=3&&r.criteria.length<=5,lang+' '+r.criteria.length+' criteria: '+text);
  assert.equal(new Set(r.criteria.map(norm)).size,r.criteria.length,'duplicates: '+text);
  assert.ok(vagueFree(r.criteria),'vague: '+text);
  for(const level of E.LEVELS){
   const standard=E.standardCriteria(c.sid,level,lang).map(norm);
   assert.ok(standard.length>=2,'standard items of '+c.sid+' '+level);
   for(const item of r.criteria)assert.ok(!standard.includes(norm(item)),'repeats a standard item: '+item);
  }
  /* Against the size the brief fits, not even the same concept (10% sample, duplicates, agreed format) is repeated. */
  const level=E.levelFor(c.sid,r.fields).level;
  if(level)assert.deepEqual([...E.dedupeCriteria(c.sid,level,r.criteria,lang)],[...r.criteria],'already deduplicated against '+level+': '+text);
  for(const item of r.criteria){
   assert.ok(!/\(а\)|\(ов\)|\(s\)|\(и\)/.test(item),'plural artefact: '+item);
   assert.ok(!/^(до|up to|\d+ карточек:|сбор цен:)/i.test(item),'scope line used as a criterion: '+item);
  }
 }
}

/* Specific requirements survive into criteria. */
const cases=[
 ['prices','Найти 20 поставщиков упаковки в Алматы и собрать их цены, минимальную партию и доставку',[/минимальн/i,/доставк/i,/Алматы/]],
 ['catalog','Заполнить 25 карточек товаров для интернет-магазина на русском и казахском',[/25/,/русском и казахском|русск.*казах/i]],
 ['catalog','Загрузить 50 товаров на Kaspi: описания, характеристики, фото до 500 знаков',[/Kaspi/,/500/,/фото/i]],
 ['excel','Отчёт по рекламе Instagram Ads: расход, клики, заявки за ноябрь',[/расход.*клики.*заявки/i,/ноябр/i]],
 ['excel','Свести выгрузку заказов Kaspi за 3 месяца и показать динамику продаж',[/динамик/i]],
 ['prices','Сравнить цены и акции на 40 товаров у 3 конкурентов на Kaspi',[/3 конкурент/i,/цена.*акци|цены.*акци/i]],
 ['information','Собрать базу 50 кофеен Алматы с контактами и сегментами',[/50 компани/,/Алматы/,/сегмент/]],
 ['content','Составить контент-план на месяц для салона красоты',[/12 тем/]],
 ['content','Подготовить коммерческое предложение на 2 страницы',[/2 страниц/]],
 ['excel','Перенести меню кафе в таблицу с ценами, 2 листа и 3 графика',[/2 листа/,/3 график/]],
 ['excel','Сделать прайс с наценкой 20% для оптовиков',[/20\s?%/]]
];
for(const [sid,text,patterns] of cases){
 const r=compose(sid,text);
 for(const re of patterns)assert.ok(r.criteria.some(c=>re.test(c)),re+' in '+r.criteria.join(' | '));
}
/* Words of taste in the request never become a criterion. */
const taste=compose('excel','Сделать красивый и качественный прайс на 40 позиций с наценкой 15%');
assert.ok(vagueFree(taste.criteria)&&!taste.criteria.some(c=>/красив|качествен/i.test(c)));
/* A mixed request keeps the in-scope part and states what is left out. */
const mixedBrief=compose('excel','Сделать прайс на 40 позиций и баннер для Instagram');
assert.ok(mixedBrief.assumptions.some(a=>/баннер/i.test(a)),'excluded part is stated');
/* Template mode never claims AI. */
for(const sid of E.SERVICES)for(const lang of ['ru','kz','en']){
 const r=compose(sid,'Тестовая задача для проверки шаблона на 10 позиций',lang);
 const json=JSON.stringify(r);
 assert.ok(!/(?<![\p{L}])(AI|ИИ|ЖИ)(?![\p{L}])/u.test(json)&&!/нейросет|искусственн|жасанды интеллект|artificial intelligence|neural/i.test(json),sid+' '+lang);
}
/* normalizeCompose (provider path) drops vague, duplicate and standard-repeating criteria too. */
const n=E.normalizeCompose({title:'Прайс-лист',brief:'Привести прайс в порядок, 40 позиций, наценка 15%.',deliverable:'XLSX',goal:'',audience:'',fields:[],criteria:['Таблица красивая','Наценка 15% посчитана в каждой строке','Наценка 15 % посчитана в каждой строке','Выборка 10% строк совпадает с исходными данными','Колонка «Остаток» заполнена у каждой позиции'],assumptions:[]},'excel');
eq(n.criteria,['Наценка 15% посчитана в каждой строке','Колонка «Остаток» заполнена у каждой позиции']);
function eq(a,b){assert.deepEqual(JSON.parse(JSON.stringify(a)),b);}

const correct=corpus.filter(([text,expected])=>judge(E.classify(text),expected)).length;
console.log(`PASS: brief classifier ${correct}/${corpus.length} on the corpus, privacy guard, template briefs keep client requirements as checks.`);
