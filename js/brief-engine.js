/* SkillBridge AI Brief Builder engine.
   Pure logic shared by the browser (Demo Mode, validation, handoff) and the Vercel function (normalisation).
   No DOM, no storage, no network. Prices always come from js/model.js, never from the engine or the AI. */
(function(root){
'use strict';
const model=root.SBModel, brief=root.SBBrief, catalog=root.SBCatalog;
const config=model.config;
const SERVICES=Object.keys(config.packages);
const LEVELS=config.levels;
const FIELD_KEYS=[...new Set(SERVICES.flatMap(id=>brief.fields[id].map(([key])=>key)))];
const LIMITS={text:1000,answer:300,field:300,title:120,brief:1500,line:200,criterion:180};
const LANGS=['ru','kz','en'];
const pick=(lang,ru,kz,en)=>lang==='en'?en:lang==='kz'?kz:ru;
const clean=(value,max)=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim().slice(0,max);
const cleanBlock=(value,max)=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,max);
const fieldDef=(sid,key)=>brief.fields[sid]?.find(([name])=>name===key);
const isNumberField=(sid,key)=>fieldDef(sid,key)?.[4]==='number';
const minNumber=key=>key==='charts'?0:1;

/* ---------- Privacy guard ---------- */
function luhn(digits){let sum=0,alt=false;for(let i=digits.length-1;i>=0;i--){let n=+digits[i];if(alt){n*=2;if(n>9)n-=9;}sum+=n;alt=!alt;}return sum%10===0;}
function privacy(text){
 const value=String(text||'');
 if(/[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/i.test(value))return 'email';
 if(/(?:\+7|\b8)[\s\-()]*7\d{2}[\s\-()]*\d{3}[\s\-]*\d{2}[\s\-]*\d{2}\b/.test(value)||/\+\d[\d\s\-()]{9,16}\d/.test(value))return 'phone';
 if(/(?<!\d)\d{12}(?!\d)/.test(value))return 'iin';
 if(/(?:wa\.me|t\.me|telegram\.me|instagram\.com|api\.whatsapp\.com)\//i.test(value)||/(?:^|[\s(,;:])@[a-z0-9_.]{4,}/i.test(value))return 'phone';
 if(/[a-z0-9._%+\-]+\s*(?:\(at\)|\[at\]|\{at\}|\sat\s|собака)\s*[a-z0-9\-]+\s*(?:\.|\(dot\)|\[dot\]|\sdot\s|точка)\s*[a-z]{2,}/i.test(value))return 'email';
 for(const match of value.matchAll(/(?<!\d)(?:\d[ -]?){13,19}(?!\d)/g)){const digits=match[0].replace(/\D/g,'');if(digits.length>=13&&luhn(digits))return 'card';}
 if(/(?<!\d[ \-]?)(?:\d[ \-]?){11}\d(?![ \-]?\d)/.test(value))return 'iin';
 // A phone number typed one digit at a time ("8 7 0 1 …") or a messenger name with a handle.
 for(const match of value.matchAll(/(?<!\d)(?:\d[\s.\-]{1,2}){9,}\d(?!\d)/g)){const digits=match[0].replace(/\D/g,'');if(digits.length>=10&&digits.length<=12&&/^(?:\+?7|8)/.test(match[0].trim()))return 'phone';}
 if(/(?:телеграм|телега|telegram|ватсап|вотсап|whatsapp|инстаграм|instagram|insta|инста)(?:\s*[:\-—]\s*|\s+)(?:@[a-z0-9_.]{4,}|[a-z][a-z0-9_.]*[0-9_][a-z0-9_.]*)/i.test(value))return 'phone';
 if(/(парол|password|құпиясөз|логин и парол|login and password)/i.test(value))return 'password';
 return null;
}

/* ---------- Classification (Demo Mode) ---------- */
// Categories are named by business result (B-08): prices = price and supplier comparison (procurement side),
// information = competitor analysis (market side), excel = spreadsheets and price lists, catalog = product cards,
// content = sales and ad reports (pilot, NDA and anonymised exports only).
const lexicon={
 prices:['поставщик','закуп','коммерческ','цен','прайс поставщ','стоимост','жеткізуші','баға','бағас','supplier','vendor','price','pricing','quote'],
 information:['конкурент','рынок','рынк','ассортимент','акци','мониторинг','бәсекелес','нарық','competitor','market','assortment','promotion','monitor'],
 excel:['excel','эксель','таблиц','формул','сводн','google sheets','гугл','прайс','кесте','формула','spreadsheet','formula','pivot','csv','xlsx','sheet','price list'],
 content:['отчёт','отчет','выгрузк','дашборд','продаж','реклам','конверси','есеп','сату','жарнама','report','sales','ad spend','campaign','dashboard'],
 catalog:['карточ','каталог','описани товар','описания товар','kaspi','каспи','маркетплейс','sku','артикул','тауар','product card','catalog','catalogue','product description','listing']
};
const outside=[
 {key:'accounting',re:/(бухгалтер|налогов|декларац|бухучёт|бухучет|салық|есеп беру|accounting|tax return|tax filing|bookkeeping)/i},
 {key:'legal',re:/(юрист|юридическ|исков|составить договор|судеб|заң|заңгер|lawyer|legal advice|lawsuit|draft a contract)/i},
 {key:'access',re:/(доступ к (аккаунт|банк|кабинет)|войти в (мой )?(аккаунт|кабинет)|перевести деньги|access to (my )?(account|bank)|transfer money|аккаунтқа кіру)/i},
 {key:'academic',re:/(диплом|курсов(ая|ую)|эссе|реферат|домашн(ее|юю) задани|контрольн|дипломдық|курстық|essay|thesis|homework|coursework|assignment for (my )?(class|university))/i},
 {key:'reviews',re:/(фейков|накрут|написать отзыв|отзывы от имени|спам|рассылк[аи] спам|жалған пікір|fake review|write reviews|spam)/i},
 {key:'onsite',re:/(на месте|в офисе|постоянн(ый|ого|ую) сотрудник|на полный день|вакансия|full[- ]time|on[- ]site|орнында|тұрақты қызметкер)/i},
 {key:'content',re:/((^|[^а-яё])пост(ы|ов|а|ам)?([^а-яё]|$)|instagram|инстаграм|баннер|сторис|smm|контент-план|жарияланым|(^|[^a-z])posts?([^a-z]|$)|banner|stories|ad copy)/i},
 {key:'software',re:/(разработ(ать|ка) (сайт|приложени|бот)|написать (код|программ)|создать сайт|мобильное приложение|сайт жасау|build (a )?(website|app)|develop (a )?(website|app))/i}
];
function outsideReason(key,lang){
 const reasons={
  accounting:['Лицензируемая бухгалтерия и налоговая отчётность не входят в каталог SkillBridge.','Лицензияланатын бухгалтерия мен салық есептілігі SkillBridge каталогына кірмейді.','Licensed accounting and tax filing are outside the SkillBridge catalog.'],
  legal:['Юридические работы требуют лицензированного специалиста и не входят в каталог.','Заң жұмыстары лицензиясы бар маманды қажет етеді, каталогқа кірмейді.','Legal work needs a licensed professional and is outside the catalog.'],
  access:['Мы не берём задачи с доступом к аккаунтам, паролям или деньгам.','Аккаунттарға, құпиясөздерге немесе ақшаға қолжетімділігі бар тапсырмаларды алмаймыз.','We do not take tasks that need access to accounts, passwords or funds.'],
  academic:['Учебные работы за студентов не выполняются.','Студенттердің оқу жұмыстары орындалмайды.','We do not complete academic assignments.'],
  reviews:['Поддельные отзывы, накрутки и спам запрещены правилами платформы.','Жалған пікірлер, жасанды белсенділік және спам платформа ережелерімен тыйым салынған.','Fake reviews, artificial engagement and spam are not allowed.'],
  onsite:['Работа на месте и постоянные должности не входят в формат разовых задач.','Орнында жұмыс пен тұрақты қызметтер бір реттік тапсырмалар форматына кірмейді.','On-site work and ongoing roles are outside the one-off task format.'],
  content:['Создание постов, баннеров и рекламных материалов не входит в каталог: SkillBridge берёт стандартные задачи с данными — цены, таблицы, карточки товаров, анализ конкурентов и отчёты.','Жарияланымдар, баннерлер мен жарнама материалдарын жасау каталогқа кірмейді: SkillBridge деректермен жұмыс істейтін стандартты тапсырмаларды алады — баға, кесте, тауар карточкалары, бәсекелестерді талдау және есептер.','Creating posts, banners and advertising materials is not in the catalogue: SkillBridge takes standard data tasks — prices, spreadsheets, product cards, competitor analysis and reports.'],
  software:['Разработка сайтов, приложений и ботов пока не входит в каталог SkillBridge.','Сайт, қосымша және бот әзірлеу әзірге SkillBridge каталогына кірмейді.','Website, app and bot development is not in the SkillBridge catalog yet.']
 };
 const row=reasons[key]||reasons.software;
 return pick(lang,...row);
}
function classify(text){
 const value=String(text||'').toLowerCase();
 for(const rule of outside)if(rule.re.test(value))return {sid:null,outside:rule.key,scores:{}};
 const scores=Object.fromEntries(SERVICES.map(id=>[id,(lexicon[id]||[]).reduce((sum,stem)=>sum+(value.includes(stem)?1:0),0)]));
 if(/(поставщик|supplier|vendor|жеткізуші|закуп)/.test(value))scores.prices+=1.5;
 if(/(конкурент|competitor|бәсекелес)/.test(value))scores.information+=3;
 if(/(сайт|магазин|маркетплейс|kaspi|каспи|website|store).*(цен|price|баға)|(цен|price|баға).*(сайт|магазин|маркетплейс|website|store)/.test(value))scores.prices+=1.5;
 if(/(график|диаграм|chart|диаграмма)/.test(value))scores.excel+=1;
 const best=Object.entries(scores).sort((a,b)=>b[1]-a[1])[0];
 return {sid:best&&best[1]>0?best[0]:null,outside:null,scores};
}

/* ---------- Extraction ---------- */
const numberNear=(text,nouns)=>{
 const match=String(text).match(new RegExp('(\\d{1,4})\\s*(?:'+nouns+')','i'));
 return match?String(Number(match[1])):'';
};
const regions=[['алмат','Алматы','Алматы','Almaty'],['almaty','Алматы','Алматы','Almaty'],['астан','Астана','Астана','Astana'],['astana','Астана','Астана','Astana'],['шымкент','Шымкент','Шымкент','Shymkent'],['казахстан','Казахстан','Қазақстан','Kazakhstan'],['қазақстан','Казахстан','Қазақстан','Kazakhstan'],['kazakhstan','Казахстан','Қазақстан','Kazakhstan']];
function regionOf(text,lang){const value=String(text).toLowerCase();const row=regions.find(([stem])=>value.includes(stem));return row?pick(lang,row[1],row[2],row[3]):'';}
function topicOf(text){
 let value=clean(text,400).replace(/^(мне |нам |нужно |надо |хочу |помогите |пожалуйста |please |i need (to )?|we need (to )?|маған |бізге |керек )+/i,'');
 value=value.replace(/^(найти и сравнить|найти|найди|собрать|сделать|подготовить|заполнить|составить|создать|написать|сравнить|find|collect|make|prepare|build|create|write|compare|fill in|табу|жинау|дайындау|толтыру)\s+/i,'');
 value=value.replace(/\s+(и|and|және)\s+(сравнить|собрать|составить|сделать|подготовить|оформить|прислать|compare|collect|send|prepare|салыстыру|жинау)(?=[\s,.;:!?]|$).*$/i,'');
 value=value.replace(/\s+(в|во|in)\s+(алматы|астане|астана|шымкенте|казахстане|almaty|astana|shymkent|kazakhstan)(?=[\s,.;:!?]|$)/i,'');
 value=value.replace(/[.!?,;:]+$/,'');
 if(value.length>70){const cut=value.search(/,|\s(и|және|and)\s/);if(cut>=20)value=value.slice(0,cut);}
 if(value.length>110)value=value.slice(0,107).replace(/\s+\S*$/,'')+'…';
 return value.charAt(0).toUpperCase()+value.slice(1);
}
function extract(sid,text,lang){
 const out={};
 const region=regionOf(text,lang);
 const set=(key,value)=>{if(value&&fieldDef(sid,key))out[key]=String(value);};
 switch(sid){
  case 'excel':
   set('sheets',numberNear(text,'лист|sheet|парақ'));
   set('charts',numberNear(text,'график|диаграм|chart'));
   set('purpose',topicOf(text));
   if(/google|гугл/i.test(text))set('output','Google Sheets');else if(/xlsx|excel|эксель/i.test(text))set('output','XLSX');
   break;
  case 'information':
   set('records',numberNear(text,'поставщик|компани|запис|контакт|магазин|клиент|организац|supplier|compan|record|lead|vendor|жеткізуші|компания|дүкен'));
   set('topic',topicOf(text));set('region',region);set('topics','1');
   break;
  case 'prices':
   set('count',numberNear(text,'товар|позици|sku|артикул|наименован|product|item|тауар|атау'));
   set('sources',numberNear(text,'поставщик|сайт|источник|магазин|маркетплейс|supplier|vendor|website|source|store|жеткізуші|дереккөз'));
   set('region',region);
   if(/₸|тенге|теңге|kzt|tenge/i.test(text))set('currency','KZT');
   break;
  case 'content':
   set('count',numberNear(text,'выгруз|файл|отчёт|отчет|месяц|export|file|report|month|жүктеме|есеп'));
   break;
  case 'catalog':
   set('count',numberNear(text,'карточ|товар|позици|sku|артикул|card|product|item|тауар'));
   if(/kaspi|каспи/i.test(text))set('structure',pick(lang,'По шаблону Kaspi','Kaspi үлгісі бойынша','Kaspi template'));
   break;
 }
 return out;
}

/* ---------- Questions ---------- */
const Q=(id,fieldKey,kind,required,ru,kz,en,options)=>({id,fieldKey,kind,required,text:{ru,kz,en},options});
const opt=(ru,kz,en)=>({ru,kz,en});
const templates={
 excel:[
  Q('excel-sheets','sheets','number',true,'Сколько листов должно быть в таблице?','Кестеде неше парақ болуы керек?','How many sheets should the spreadsheet have?'),
  Q('excel-purpose','purpose','text',false,'Для чего нужна таблица и что она должна показывать?','Кесте не үшін керек және нені көрсетуі тиіс?','What is the spreadsheet for and what should it show?'),
  Q('excel-charts','charts','number',false,'Сколько графиков нужно? (0 — без графиков)','Неше диаграмма керек? (0 — диаграммасыз)','How many charts do you need? (0 for none)'),
  Q('excel-output','output','choice',false,'В каком формате сдать результат?','Нәтижені қандай пішімде тапсыру керек?','Which format should the result be in?',[opt('XLSX','XLSX','XLSX'),opt('Google Sheets','Google Sheets','Google Sheets'),opt('CSV','CSV','CSV')])
 ],
 information:[
  Q('info-records','records','number',true,'Сколько позиций у конкурентов (товаров, услуг) нужно сравнить?','Бәсекелестердің неше позициясын (тауар, қызмет) салыстыру керек?','How many competitor items (products, services) should be compared?'),
  Q('info-columns','fields','list',true,'Какие данные нужны по каждой записи? Перечислите через запятую.','Әр жазба бойынша қандай деректер керек? Үтір арқылы жазыңыз.','What data do you need for each record? List them, separated by commas.'),
  Q('info-region','region','text',false,'В каком городе или регионе искать?','Қай қаладан немесе аймақтан іздеу керек?','Which city or region should we search?'),
  Q('info-output','output','choice',false,'В каком формате сдать результат?','Нәтижені қандай пішімде тапсыру керек?','Which format should the result be in?',[opt('XLSX','XLSX','XLSX'),opt('Google Sheets','Google Sheets','Google Sheets')])
 ],
 prices:[
  Q('prices-count','count','number',true,'Сколько товаров или позиций нужно отследить?','Неше тауарды немесе атауды бақылау керек?','How many products or items should be tracked?'),
  Q('prices-sources','sources','number',true,'У какого числа поставщиков, сайтов или магазинов собирать цены?','Бағаларды неше жеткізушіден, сайттан немесе дүкеннен жинау керек?','How many suppliers, websites or stores should prices come from?'),
  Q('prices-category','category','text',false,'Какая категория товаров или услуг?','Қандай тауар немесе қызмет санаты?','Which product or service category?'),
  Q('prices-currency','currency','choice',false,'В какой валюте указать цены?','Бағаларды қай валютада көрсету керек?','Which currency should prices be in?',[opt('KZT','KZT','KZT'),opt('USD','USD','USD'),opt('RUB','RUB','RUB')])
 ],
 content:[
  Q('content-count','count','number',true,'Сколько обезличенных выгрузок (файлов) нужно обработать?','Неше иесіздендірілген жүктемені (файлды) өңдеу керек?','How many anonymised exports (files) should be processed?'),
  Q('content-formats','formats','choice',false,'Какой отчёт нужен?','Қандай есеп керек?','Which report do you need?',[opt('Продажи','Сату','Sales'),opt('Реклама','Жарнама','Advertising'),opt('Продажи и реклама','Сату және жарнама','Sales and advertising')]),
  Q('content-period','period','text',false,'За какой период?','Қай кезең үшін?','For which period?'),
  Q('content-output','output','choice',false,'В каком формате сдать результат?','Нәтижені қандай пішімде тапсыру керек?','Which format should the result be in?',[opt('XLSX','XLSX','XLSX'),opt('Google Sheets','Google Sheets','Google Sheets'),opt('PDF','PDF','PDF')])
 ],
 catalog:[
  Q('catalog-count','count','number',true,'Сколько карточек товаров нужно заполнить?','Неше тауар карточкасын толтыру керек?','How many product cards should be filled in?'),
  Q('catalog-language','language','choice',false,'На каком языке описания?','Сипаттамалар қай тілде болады?','Which language for descriptions?',[opt('Русский','Орыс тілі','Russian'),opt('Казахский','Қазақ тілі','Kazakh'),opt('Русский и казахский','Орыс және қазақ тілдері','Russian and Kazakh')]),
  Q('catalog-length','length','choice',false,'Какой длины описания?','Сипаттамалар қандай ұзындықта?','How long should descriptions be?',[opt('Коротко, до 300 знаков','Қысқа, 300 таңбаға дейін','Short, up to 300 characters'),opt('Средне, 300–800 знаков','Орташа, 300–800 таңба','Medium, 300–800 characters'),opt('Подробно, от 800 знаков','Толық, 800 таңбадан','Detailed, 800+ characters')]),
  Q('catalog-sources','sources','text',false,'Какие исходные данные у вас уже есть (фото, характеристики, ссылки)?','Қандай бастапқы деректер бар (фото, сипаттамалар, сілтемелер)?','Which source data do you already have (photos, specs, links)?')
 ]
};
function localiseQuestion(q,lang){return {...q,text:typeof q.text==='object'?pick(lang,q.text.ru,q.text.kz,q.text.en):q.text,options:(q.options||[]).map(o=>typeof o==='object'?pick(lang,o.ru,o.kz,o.en):o)};}
function levelHints(sid,key){
 const rows=LEVELS.map(level=>[level,brief.limits[sid]?.[level]?.[key]]).filter(([,max])=>max!==undefined);
 return rows.length?rows.map(([level,max])=>level+' ≤'+max).join(' · '):'';
}
/* Code decides the required questions; AI or templates fill the rest. At most four. */
function questions(sid,extracted,lang,aiQuestions=[]){
 if(!SERVICES.includes(sid))return [];
 const list=[];
 const has=key=>extracted&&String(extracted[key]||'').trim();
 const taken=new Set();
 for(const q of templates[sid])if(q.required&&!has(q.fieldKey)){list.push(localiseQuestion(q,lang));taken.add(q.fieldKey);}
 for(const q of aiQuestions||[]){
  if(list.length>=4)break;
  if(q.fieldKey&&(taken.has(q.fieldKey)||has(q.fieldKey)))continue;
  if(q.fieldKey&&!fieldDef(sid,q.fieldKey))continue;
  list.push({...q,required:false});if(q.fieldKey)taken.add(q.fieldKey);
 }
 for(const q of templates[sid]){
  if(list.length>=4)break;
  if(q.required||taken.has(q.fieldKey)||has(q.fieldKey))continue;
  list.push(localiseQuestion(q,lang));taken.add(q.fieldKey);
 }
 return list.map(q=>({...q,hint:q.kind==='number'||q.kind==='list'?levelHints(sid,q.fieldKey):''}));
}
const listCount=value=>String(value||'').split(/[,;\n]+/).map(item=>item.trim()).filter(Boolean).length;
function applyAnswers(sid,base,questionList,answers){
 const fields={...base};const extra=[];const columns=[];
 for(const q of questionList){
  const raw=clean(answers?.[q.id],LIMITS.answer);
  if(!raw)continue;
  if(q.kind==='list'&&q.fieldKey==='fields'){fields.fields=String(Math.max(1,listCount(raw)));columns.push(raw);continue;}
  if(q.fieldKey&&fieldDef(sid,q.fieldKey)){
   if(isNumberField(sid,q.fieldKey)){const digits=raw.replace(/\s/g,'');if(/^\d+$/.test(digits)&&Number(digits)>=minNumber(q.fieldKey))fields[q.fieldKey]=String(Number(digits));}
   else fields[q.fieldKey]=raw;
  }else extra.push({question:q.text,answer:raw});
 }
 return {fields,extra,columns:columns.join(', ')};
}

/* ---------- Levels ---------- */
/* Smallest catalog size that fits the fields: {level} | {incomplete:true} | {exceeds:true}.
   A size whose limit for a field is 0 (Excel S charts) only fits when that field is empty or 0. */
function levelFor(sid,fields){
 if(!SERVICES.includes(sid))return {exceeds:true};
 for(const level of LEVELS){
  const zeroed=Object.entries(brief.limits[sid][level]||{}).some(([key,max])=>max===0&&Number(fields?.[key]||0)>0);
  if(zeroed)continue;
  const check=brief.validate(sid,level,false,fieldsForLevel(sid,level,fields));
  if(check.brief)return {level};
  if(check.error==='structuredBriefRequired')return {incomplete:true};
 }
 return {exceeds:true};
}
function fieldsForLevel(sid,level,fields){
 return Object.fromEntries(brief.fields[sid].map(([key])=>[key,brief.limits[sid]?.[level]?.[key]===0?'':String(fields?.[key]??'')]));
}
function validateFor(sid,level,custom,fields){return brief.validate(sid,level,custom,custom?Object.fromEntries(brief.fields[sid].map(([key])=>[key,String(fields?.[key]??'')])):fieldsForLevel(sid,level,fields));}

/* ---------- Demo compose ---------- */
function composeDemo({sid,text,fields,extra,columns,lang}){
 const f=fields||{};
 const topic=topicOf(text);
 const region=f.region?pick(lang,` (регион: ${f.region})`,` (${f.region})`,` in ${f.region}`):'';
 let title='',body='',deliverable='',criteria=[],assumptions=[];
 switch(sid){
  case 'excel':{
   const sheets=f.sheets||'1',charts=Number(f.charts||0);
   title=pick(lang,'Таблица: ','Кесте: ','Spreadsheet: ')+(f.purpose||topic);
   body=pick(lang,
    `Подготовить таблицу: ${f.purpose||topic}. Листов: ${sheets}.${charts?` Графиков: ${charts}.`:''} Исходные данные предоставляет клиент. Формат результата: ${f.output||'XLSX'}.`,
    `Кесте дайындау: ${f.purpose||topic}. Парақ саны: ${sheets}.${charts?` Диаграмма саны: ${charts}.`:''} Бастапқы деректерді клиент береді. Нәтиже пішімі: ${f.output||'XLSX'}.`,
    `Build a spreadsheet: ${f.purpose||topic}. Sheets: ${sheets}.${charts?` Charts: ${charts}.`:''} The client provides the source data. Output format: ${f.output||'XLSX'}.`);
   deliverable=pick(lang,`${f.output||'XLSX'}, листов: ${sheets}`,`${f.output||'XLSX'}, парақ: ${sheets}`,`${f.output||'XLSX'}, ${sheets} sheet(s)`);
   criteria=[
    pick(lang,'Все формулы считаются без ошибок (#REF!, #DIV/0!, #VALUE!)','Барлық формулалар қатесіз есептеледі (#REF!, #DIV/0!, #VALUE!)','All formulas calculate without errors (#REF!, #DIV/0!, #VALUE!)'),
    pick(lang,`Таблица содержит ${sheets} лист(а) со структурой из брифа`,`Кестеде брифтегі құрылыммен ${sheets} парақ бар`,`The workbook has ${sheets} sheet(s) with the structure from the brief`),
    ...(charts?[pick(lang,`${charts} график(а) с подписями осей и легендой`,`Осьтері мен легендасы бар ${charts} диаграмма`,`${charts} chart(s) with axis labels and a legend`)]:[]),
    pick(lang,'Итоги совпадают с исходными данными при выборочной проверке 10% строк','Жолдардың 10%-ын іріктеп тексергенде қорытынды бастапқы деректерге сай','Totals match the source data on a 10% sample check')];
   assumptions=[pick(lang,'Исходный файл и правила расчёта предоставляет клиент.','Бастапқы файл мен есептеу ережелерін клиент береді.','The client provides the source file and calculation rules.')];
   break;}
  case 'information':{
   const records=f.records||'20',cols=columns||pick(lang,'цена, ассортимент, акции','баға, ассортимент, акциялар','price, range, promotions');
   const subject=f.topic||topic;const lower=subject.charAt(0).toLowerCase()+subject.slice(1);
   title=pick(lang,'Анализ конкурентов: '+lower,'Бәсекелестерді талдау: '+subject,'Competitor analysis: '+subject);
   body=pick(lang,
    `Собрать данные о конкурентах (${lower}): ${records} позиций${region}. По каждой позиции: ${cols}. Использовать только публичные источники и указать ссылку на источник для каждой записи. Дать краткие выводы.`,
    `Бәсекелестер туралы деректер жинау («${f.topic||topic}»): ${records} позиция${region}. Әр позиция бойынша: ${cols}. Тек ашық дереккөздерді пайдаланып, әр жазбаға дереккөз сілтемесін көрсету. Қысқаша қорытынды беру.`,
    `Collect competitor data (“${f.topic||topic}”): ${records} items${region}. For each item: ${cols}. Use public sources only and add a source link to every record. Give short conclusions.`);
   deliverable=pick(lang,`${f.output||'XLSX'}: ${records} записей с источниками`,`${f.output||'XLSX'}: дереккөздері бар ${records} жазба`,`${f.output||'XLSX'}: ${records} records with sources`);
   criteria=[
    pick(lang,`${records} уникальных записей без дубликатов`,`Қайталанбайтын ${records} жазба`,`${records} unique records with no duplicates`),
    pick(lang,`У каждой записи заполнены все ${f.fields||'нужные'} поля или стоит пометка «нет данных»`,`Әр жазбада барлық ${f.fields||'қажетті'} өріс толтырылған немесе «дерек жоқ» белгісі бар`,`Every record has all ${f.fields||'required'} fields filled or marked “no data”`),
    pick(lang,'Для каждой записи указана рабочая ссылка на публичный источник','Әр жазбаға ашық дереккөздің жұмыс істейтін сілтемесі берілген','Each record has a working link to a public source'),
    pick(lang,'Указана дата сбора данных','Деректер жиналған күн көрсетілген','The data collection date is stated'),
    pick(lang,'Есть раздел выводов со ссылками на строки таблицы','Кесте жолдарына сілтемесі бар қорытынды бөлімі бар','There is a conclusions section that refers to rows of the table')];
   assumptions=[pick(lang,'Используются только публичные данные о конкурентах.','Бәсекелестер туралы тек ашық деректер қолданылады.','Only public data about competitors is used.')];
   break;}
  case 'prices':{
   const count=f.count||'50',sources=f.sources||'1',currency=f.currency||'KZT';
   title=pick(lang,'Сравнение цен и поставщиков: ','Бағалар мен жеткізушілерді салыстыру: ','Price and supplier comparison: ')+(f.category||topic);
   body=pick(lang,
    `Собрать цены на ${count} позиций категории «${f.category||topic}» у ${sources} поставщик(ов) или сайт(ов)${region}. Цены указать в ${currency}. Для каждой цены — ссылка на источник и дата сбора.`,
    `«${f.category||topic}» санатындағы ${count} атаудың бағасын ${sources} сайттан жинау${region}. Бағаларды ${currency} валютасында көрсету. Әр бағаға дереккөз сілтемесі мен жиналған күні.`,
    `Collect prices for ${count} items in “${f.category||topic}” from ${sources} website(s)${region}. Show prices in ${currency}. Add a source link and collection date to every price.`);
   deliverable=pick(lang,`Таблица: ${count} позиций × ${sources} источник(ов)`,`Кесте: ${count} атау × ${sources} дереккөз`,`Table: ${count} items × ${sources} source(s)`);
   criteria=[
    pick(lang,`Цены собраны по всем ${count} позициям`,`Барлық ${count} атау бойынша баға жиналған`,`Prices are collected for all ${count} items`),
    pick(lang,'У каждой цены есть ссылка на источник и дата сбора','Әр бағаның дереккөз сілтемесі мен жиналған күні бар','Every price has a source link and a collection date'),
    pick(lang,`Все цены приведены в ${currency}`,`Барлық баға ${currency} валютасында`,`All prices are shown in ${currency}`),
    pick(lang,'Отсутствующие позиции помечены «нет в наличии»','Жоқ атаулар «қолда жоқ» деп белгіленген','Missing items are marked “not available”')];
   assumptions=[pick(lang,'Цены фиксируются на дату сбора и могут измениться позже.','Бағалар жиналған күнгі күйінде тіркеледі және кейін өзгеруі мүмкін.','Prices are recorded on the collection date and may change later.')];
   break;}
  case 'content':{
   const count=f.count||'1',kind=f.formats||pick(lang,'продажи','сату','sales'),period=f.period||pick(lang,'указывает клиент','клиент көрсетеді','set by the customer'),metrics=f.metrics||columns||pick(lang,'показатели из брифа','брифтегі көрсеткіштер','the metrics from the brief');
   title=pick(lang,`Отчёт: ${kind}`,`Есеп: ${kind}`,`Report: ${kind}`);
   body=pick(lang,
    `Подготовить отчёт (${kind}) по ${count} обезличенным выгрузкам. Период: ${period}. Показатели: ${metrics}. Включить анализ и выводы. Работа только с NDA и обезличенными данными.`,
    `${count} иесіздендірілген жүктеме бойынша есеп (${kind}) дайындау. Кезең: ${period}. Көрсеткіштер: ${metrics}. Талдау мен қорытындыны қосу. Жұмыс тек NDA-мен және иесіздендірілген деректермен.`,
    `Prepare a report (${kind}) from ${count} anonymised export(s). Period: ${period}. Metrics: ${metrics}. Include analysis and conclusions. NDA and anonymised data only.`);
   deliverable=pick(lang,`${f.output||'XLSX'}: отчёт с выводами`,`${f.output||'XLSX'}: қорытындысы бар есеп`,`${f.output||'XLSX'}: a report with conclusions`);
   criteria=[
    pick(lang,`Обработаны все ${count} выгрузок`,`Барлық ${count} жүктеме өңделген`,`All ${count} export(s) are processed`),
    pick(lang,'Итоги совпадают с исходными данными при выборочной проверке 10% строк','Жолдардың 10%-ын іріктеп тексергенде қорытынды бастапқы деректерге сай','Totals match the source data on a 10% sample check'),
    pick(lang,'Каждый показатель из брифа посчитан и показан в отчёте','Брифтегі әр көрсеткіш есептеліп, есепте көрсетілген','Every metric from the brief is calculated and shown in the report'),
    pick(lang,'Есть раздел выводов со ссылками на цифры отчёта','Есеп сандарына сілтемесі бар қорытынды бөлімі бар','There is a conclusions section that refers to figures in the report'),
    pick(lang,'В отчёте нет персональных данных и названий клиентов','Есепте жеке деректер мен клиент атаулары жоқ','The report contains no personal data or client names')];
   assumptions=[pick(lang,'Выгрузки обезличивает клиент до передачи; задача выполняется только с NDA.','Жүктемелерді клиент бергенге дейін иесіздендіреді; тапсырма тек NDA-мен орындалады.','The client anonymises the exports before sharing; the task is done under an NDA only.')];
   break;}
  case 'catalog':{
   const count=f.count||'10',language=f.language||pick(lang,'русский','орыс тілі','Russian'),length=f.length||pick(lang,'средняя','орташа','medium');
   title=pick(lang,`Карточки товаров: ${count} шт.`,`Тауар карточкалары: ${count} дана`,`Product cards: ${count}`);
   body=pick(lang,
    `Заполнить ${count} карточек товаров: характеристики и описание. Язык описаний: ${language}; длина: ${length}. Исходные данные: ${f.sources||'предоставляет клиент'}.`,
    `${count} тауар карточкасын толтыру: сипаттамалары мен мәтіні. Сипаттама тілі: ${language}; ұзындығы: ${length}. Бастапқы деректер: ${f.sources||'клиент береді'}.`,
    `Fill in ${count} product cards: specifications and descriptions. Description language: ${language}; length: ${length}. Source data: ${f.sources||'provided by the customer'}.`);
   deliverable=pick(lang,`${count} заполненных карточек`,`Толтырылған ${count} карточка`,`${count} completed product cards`);
   criteria=[
    pick(lang,`Заполнено ${count} карточек`,`${count} карточка толтырылған`,`${count} cards are completed`),
    pick(lang,'В каждой карточке заполнены все обязательные атрибуты','Әр карточкада барлық міндетті атрибуттар толтырылған','Every card has all required attributes'),
    pick(lang,`Описания на языке «${language}», длина — ${length}`,`Сипаттамалар «${language}», ұзындығы — ${length}`,`Descriptions in ${language}, ${length} length`),
    pick(lang,'Характеристики сверены с данными клиента','Сипаттамалар клиент деректерімен салыстырылған','Specifications are checked against the client’s data')];
   assumptions=[pick(lang,'Фото и характеристики товаров предоставляет клиент.','Тауар фотосы мен сипаттамаларын клиент береді.','The client provides product photos and specifications.')];
   break;}
 }
 const notes=(extra||[]).map(item=>`${item.question} — ${item.answer}`);
 return {title:clean(title,LIMITS.title),brief:cleanBlock(body+(notes.length?'\n'+notes.join('\n'):''),LIMITS.brief),deliverable:clean(deliverable,LIMITS.line),goal:'',audience:'',fields:{...fields},criteria:criteria.map(item=>clean(item,LIMITS.criterion)),assumptions};
}

/* ---------- AI output normalisation (server and client) ---------- */
const asArray=value=>Array.isArray(value)?value:[];
function normalizeFields(sid,list){
 const out={};
 if(!SERVICES.includes(sid))return out;
 const items=Array.isArray(list)?list:list&&typeof list==='object'?Object.entries(list).map(([key,value])=>({key,value})):[];
 for(const item of items){
  const key=String(item?.key||'');
  if(!fieldDef(sid,key))continue;
  let value=clean(item?.value,LIMITS.field);
  if(!value)continue;
  if(isNumberField(sid,key)){value=value.replace(/[\s ]/g,'');if(!/^\d{1,6}$/.test(value)||Number(value)<minNumber(key))continue;value=String(Number(value));}
  out[key]=value;
 }
 return out;
}
function normalizeAnalyze(raw){
 const status=['ok','needs_info','custom','out_of_scope'].includes(raw?.status)?raw.status:'needs_info';
 const sidRaw=String(raw?.sid??raw?.service_id??'').toLowerCase();
 const sid=SERVICES.includes(sidRaw)?sidRaw:null;
 const qs=[];
 for(const [index,q] of asArray(raw?.questions).entries()){
  if(qs.length>=3)break;
  const text=clean(q?.text,160);if(text.length<5)continue;
  const kind=['number','text','choice'].includes(String(q?.kind).toLowerCase())?String(q.kind).toLowerCase():'text';
  const keyRaw=String(q?.fieldKey??q?.field_key??'');
  const fieldKey=sid&&fieldDef(sid,keyRaw)?keyRaw:null;
  const options=asArray(q?.options).map(o=>clean(o,60)).filter(Boolean).slice(0,5);
  const finalKind=fieldKey&&isNumberField(sid,fieldKey)?'number':kind==='choice'&&options.length<2?'text':kind;
  qs.push({id:'ai-'+(index+1),text,kind:finalKind,fieldKey,options:finalKind==='choice'?options:[],required:false,source:'ai'});
 }
 return {status:status==='ok'&&!sid?'needs_info':status,sid,reason:clean(raw?.reason,240),fields:normalizeFields(sid,raw?.fields),questions:qs};
}
function normalizeCompose(raw,sid){
 const criteria=asArray(raw?.criteria).map(item=>clean(item,LIMITS.criterion)).filter(item=>item.length>=8).slice(0,5);
 const assumptions=asArray(raw?.assumptions).map(item=>clean(item,LIMITS.line)).filter(item=>item.length>=8).slice(0,3);
 return {title:clean(raw?.title,LIMITS.title),brief:cleanBlock(raw?.brief,LIMITS.brief),deliverable:clean(raw?.deliverable,LIMITS.line),goal:clean(raw?.goal,LIMITS.line),audience:clean(raw?.audience,LIMITS.line),fields:normalizeFields(sid,raw?.fields),criteria,assumptions};
}
function isUsableCompose(result){return result&&result.title.length>=5&&result.brief.length>=25&&result.criteria.length>=1;}

/* ---------- Handoff to the existing order form ---------- */
function draftValues({sid,level,custom,result,criteria,assumptions,lang}){
 const values={title:clean(result.title,130),brief:cleanBlock(result.brief,3500),level:custom?'':level,goal:clean(result.goal,1500),audience:clean(result.audience,1500),deliverables:clean(result.deliverable,1500),materials:''};
 if(values.title.length<5)values.title=clean(values.title+' · brief',130);
 const acceptance=(criteria||[]).map(item=>clean(item.text??item,LIMITS.criterion)).filter(Boolean);
 values.acceptance=acceptance.map(item=>'• '+item).join('\n').slice(0,1500);
 const notes=(assumptions||[]).map(item=>clean(item,LIMITS.line)).filter(Boolean);
 values.notes=notes.length?(pick(lang,'Допущения брифа:','Бриф болжамдары:','Brief assumptions:')+'\n'+notes.map(item=>'• '+item).join('\n')).slice(0,2000):'';
 const fields=custom?result.fields:fieldsForLevel(sid,level,result.fields);
 for(const [key] of brief.fields[sid])values['scope-'+key]=String(fields?.[key]??'');
 for(const key of Object.keys(values))if(values[key]==='')delete values[key];
 return values;
}
function serviceSummary(lang){
 return SERVICES.map(id=>{
  const service=catalog?.departments?.find(item=>item.id===id);
  return {id,title:service?pick(lang,service.title.ru,service.title.kz,service.title.en):id,icon:service?.icon||'package'};
 });
}

root.SBBriefEngine=Object.freeze({SERVICES,LEVELS,FIELD_KEYS,LIMITS,LANGS,privacy,classify,outsideReason,extract,questions,applyAnswers,levelFor,validateFor,fieldsForLevel,composeDemo,normalizeAnalyze,normalizeCompose,isUsableCompose,draftValues,serviceSummary,topicOf,pick});
})(typeof window!=='undefined'?window:globalThis);
