/* Brief assistant engine (template mode): classification, privacy check, levels, questions, composed brief and the values
   handed to the order. No network. Run: node tests/brief-builder.test.cjs */
const assert=require('node:assert/strict');
const {load}=require('./lib/engine.cjs');
const {engine:E,brief}=load();

/* ---------- Engine ---------- */
const plain=value=>JSON.parse(JSON.stringify(value));
const eq=(actual,expected,message)=>assert.deepEqual(plain(actual),plain(expected),message);
const cls=text=>E.classify(text);
assert.equal(cls('Собрать цены на 120 товаров у 3 конкурентов на Kaspi').sid,'prices');
assert.equal(cls('Собрать базу 50 потенциальных клиентов с контактами').sid,'information');
assert.equal(cls('Найти 20 поставщиков упаковки в Алматы').sid,'prices');
assert.equal(cls('Отчёт по продажам и рекламе по 3 обезличенным выгрузкам').sid,'excel');
assert.equal(cls('Сводная таблица продаж в Excel с графиками').sid,'excel');
assert.equal(cls('Нужно 5 постов для Instagram').sid,'content');
assert.equal(cls('Сделать сторис и рилс для кофейни').outside,'content');
assert.equal(cls('Заполнить 40 карточек товаров для Kaspi').sid,'catalog');
assert.equal(cls('Подготовить налоговую декларацию').outside,'accounting');
assert.equal(cls('Разработать сайт для магазина').outside,'software');
assert.equal(cls('Помогите').sid,null);
/* Product review 15 Dec 2026, item 1: the headline price-list tasks. Full corpus: tests/brief-classify.test.cjs. */
assert.equal(cls('Привести в порядок прайс-лист на 120 позиций, добавить наценку').sid,'excel');
assert.equal(cls('Нужен прайс для Instagram-магазина, 60 позиций').sid,'excel');
assert.equal(cls('Нужен прайс для Instagram-магазина, 60 позиций').outside,null);
assert.equal(cls('Сделать прайс с наценкой 20% для оптовиков').sid,'excel');
assert.deepEqual([...cls('Сделать таблицу цен поставщиков').alternatives].sort(),['excel','prices'],'a close call returns two chips');
for(const [text,kind] of [['test@mail.kz','email'],['+7 701 123 45 67','phone'],['ИИН 870101300123','iin'],['4111 1111 1111 1111','card'],['мой пароль 1234','password']])assert.equal(E.privacy(text),kind,text);
assert.equal(E.privacy('Собрать 15 поставщиков за 2026 год, бюджет 150000'),null);
eq(E.levelFor('information',{records:'15'}),{level:'S'});
eq(E.levelFor('information',{records:'40'}),{level:'M'});
eq(E.levelFor('information',{records:'150'}),{level:'L'});
eq(E.levelFor('information',{records:'200'}),{exceeds:true});
eq(E.levelFor('information',{}),{incomplete:true});
eq(E.levelFor('content',{kind:'Посты или объявление'}),{level:'S'});
eq(E.levelFor('content',{kind:'Контент-план на месяц'}),{level:'M'});
eq(E.levelFor('content',{kind:'Коммерческое предложение'}),{level:'M'});
eq(E.levelFor('content',{kind:'Посты или объявление',posts:'20'}),{exceeds:true},'no L text task in the team catalog');
eq(E.levelFor('catalog',{count:'300'}),{exceeds:true});
eq(E.levelFor('excel',{sheets:'1',charts:'2'}),{level:'M'},'Excel S allows no charts');
const qs=E.questions('information',{},'en');
assert.ok(qs.length<=4&&qs.filter(q=>q.required).map(q=>q.fieldKey).join()==='records');
const merged=E.questions('prices',{count:'10',sources:'2'},'ru',[{id:'ai-1',text:'Нужны ли акционные цены?',kind:'text',fieldKey:null,options:[]},{id:'ai-2',text:'Сколько?',kind:'number',fieldKey:'count',options:[]}]);
assert.ok(merged.some(q=>q.id==='ai-1')&&!merged.some(q=>q.id==='ai-2'),'AI questions never repeat known fields');
const answered=E.applyAnswers('information',{},qs,{[qs[0].id]:'15',[qs.find(q=>q.fieldKey==='fields').id]:'name, phone, site'});
assert.equal(answered.fields.records,'15');assert.equal(answered.fields.fields,'3');

const analyzed=E.normalizeAnalyze({status:'ok',service_id:'PRICES',reason:'x'.repeat(500),fields:[{key:'count',value:' 1 200 '},{key:'evil',value:'x'},{key:'sources',value:'abc'},{key:'charts',value:'3'}],questions:[{text:'Какая валюта?',kind:'choice',field_key:'currency',options:['KZT']},{text:'Q2 вопрос?',kind:'text',field_key:'none',options:[]},{text:'Q3 вопрос?',kind:'text',field_key:'none',options:[]},{text:'Q4 вопрос?',kind:'text',field_key:'none',options:[]}]});
assert.equal(analyzed.sid,'prices');eq(analyzed.fields,{count:'1200'});
assert.equal(analyzed.reason.length,240);assert.equal(analyzed.questions.length,3);
assert.equal(analyzed.questions[0].kind,'text','choice needs two options');
eq(E.normalizeAnalyze(analyzed),analyzed,'normalisation is idempotent');
assert.equal(E.normalizeAnalyze({status:'ok',service_id:'none'}).status,'needs_info');
const composed=E.normalizeCompose({title:'T'.repeat(300),brief:'Сделать таблицу. '.repeat(200),deliverable:'XLSX',goal:'',audience:'',fields:[{key:'sheets',value:'2'},{key:'sheets',value:'-1'}],criteria:['ok','Все формулы без ошибок',...Array.from({length:8},(_,i)=>'Критерий номер '+(i+1)+': колонка заполнена')],assumptions:[]},'excel');
assert.equal(composed.title.length,120);assert.ok(composed.brief.length<=1500);assert.equal(composed.criteria.length,5);assert.equal(composed.fields.sheets,'2');
assert.equal(E.normalizeCompose({criteria:Array(8).fill('Критерий номер один')},'excel').criteria.length,1,'repeated criteria collapse to one');
const demo=E.composeDemo({sid:'information',text:'Найти поставщиков кофе в Алматы',fields:{records:'15',region:'Алматы'},columns:'телефон, сайт',lang:'ru'});
assert.ok(E.isUsableCompose(demo));
const values=E.draftValues({sid:'information',level:'S',custom:false,result:demo,criteria:demo.criteria,assumptions:demo.assumptions,lang:'ru'});
assert.equal(values['scope-records'],'15');assert.ok(values.acceptance.startsWith('• '));assert.ok(!('price' in values));
for(const key of Object.keys(values))assert.ok(['title','brief','level','goal','audience','deliverables','materials','acceptance','notes'].includes(key)||key.startsWith('scope-'),key);
for(const lang of ['ru','kz','en'])for(const sid of E.SERVICES){const r=E.composeDemo({sid,text:'Тестовая задача для проверки шаблона',fields:{},lang});assert.ok(E.isUsableCompose(r),sid+' '+lang);}
console.log('PASS: brief assistant engine (template mode): classification, privacy, levels, questions, composed brief.');
