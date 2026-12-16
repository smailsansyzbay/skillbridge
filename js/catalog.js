(function(){
'use strict';

const {config}=window.SBModel;
const tr=(ru,kz,en)=>({ru,kz,en});
const percent=rate=>Math.round(rate*100)+'%';
const limit=(id,level,key)=>config.packages[id][level].limits[key];
const n=(id,level,key)=>limit(id,level,key);
const launch={
 excel:{S:{number:'01',checks:[
  tr('Дубликатов нет: проверка по ключевому столбцу','Қайталанған жол жоқ: негізгі баған бойынша тексеріледі','No duplicates: checked by the key column'),
  tr(percent(config.acceptance.formatRate)+' строк в формате из брифа: столбцы, даты, числа','Жолдардың '+percent(config.acceptance.formatRate)+' бриф пішімінде: бағандар, күндер, сандар',percent(config.acceptance.formatRate)+' of rows follow the brief\'s format: columns, dates, numbers'),
  tr('Выборка '+percent(config.acceptance.sampleRate)+' строк совпадает с исходными данными','Жолдардың '+percent(config.acceptance.sampleRate)+' іріктемесі бастапқы деректерге сәйкес','A '+percent(config.acceptance.sampleRate)+' sample of rows matches the source data')
 ]}},
 catalog:{M:{number:'02',checks:[
  tr('Заполнены все обязательные поля шаблона площадки из брифа','Брифте көрсетілген алаң үлгісінің барлық міндетті өрісі толтырылған','Every required field of the marketplace template named in the brief is filled in'),
  tr('Каждая карточка сверена с данными клиента: цена, артикул, размеры','Әр карточка клиент деректерімен салыстырылған: баға, артикул, өлшемдер','Every card is checked against the client’s data: price, SKU, dimensions')
 ]}}
};
// Titles follow decision B-08 (named by business result). Scope lines are working proposals for the demo.
const cards=[
 ['prices','chart',tr('Сравнение цен и поставщиков','Бағалар мен жеткізушілерді салыстыру','Price and supplier comparison'),{
  S:tr(`Сбор цен: до ${n('prices','S','count')} позиций, ${n('prices','S','sources')} источник — таблица со ссылками, без анализа`,`Баға жинау: ${n('prices','S','count')} атауға дейін, ${n('prices','S','sources')} дереккөз — сілтемелері бар кесте, талдаусыз`,`Price collection: up to ${n('prices','S','count')} items, ${n('prices','S','sources')} source — a table with links, no analysis`),
  M:tr(`До ${n('prices','M','count')} позиций и ${n('prices','M','sources')} источников: сравнение поставщиков, анализ и выводы`,`${n('prices','M','count')} атауға және ${n('prices','M','sources')} дереккөзге дейін: жеткізушілерді салыстыру, талдау және қорытынды`,`Up to ${n('prices','M','count')} items and ${n('prices','M','sources')} sources: supplier comparison, analysis and conclusions`),
  L:tr(`До ${n('prices','L','count')} позиций, несколько источников: сравнение, анализ и рекомендации по закупке`,`${n('prices','L','count')} атауға дейін, бірнеше дереккөз: салыстыру, талдау және сатып алу бойынша ұсыныстар`,`Up to ${n('prices','L','count')} items from several sources: comparison, analysis and purchasing recommendations`)
 }],
 ['excel','table',tr('Таблицы и прайсы','Кестелер мен прайстар','Spreadsheets and price lists'),{
  S:tr(`Простая таблица или прайс: ${n('excel','S','sheets')} лист, очистка и формулы, без анализа`,`Қарапайым кесте немесе прайс: ${n('excel','S','sheets')} парақ, тазалау және формулалар, талдаусыз`,`A simple spreadsheet or price list: ${n('excel','S','sheets')} sheet, cleanup and formulas, no analysis`),
  M:tr(`Таблица или прайс до ${n('excel','M','sheets')} листов: формулы, итоговый блок, анализ данных и выводы`,`${n('excel','M','sheets')} параққа дейінгі кесте немесе прайс: формулалар, қорытынды блок, деректерді талдау және қорытынды`,`A spreadsheet or price list of up to ${n('excel','M','sheets')} sheets: formulas, totals, data analysis and conclusions`),
  L:tr('Управленческая таблица: связанные листы, сводные таблицы, диаграммы, анализ и выводы','Басқару кестесі: өзара байланысқан парақтар, жиынтық кестелер, диаграммалар, талдау және қорытынды','Management spreadsheet: linked sheets, pivot tables, charts, analysis and conclusions')
 }],
 ['catalog','package',tr('Карточки товаров','Тауар карточкалары','Product cards'),{
  S:tr(`${n('catalog','S','count')} карточек: характеристики и описание, без анализа`,`${n('catalog','S','count')} тауар карточкасы: сипаттамалары мен мәтіні, талдаусыз`,`${n('catalog','S','count')} product cards: specifications and descriptions, no analysis`),
  M:tr(`${n('catalog','M','count')} карточек, анализ каталога и выводы: каких данных не хватает и что исправить`,`${n('catalog','M','count')} тауар карточкасы, каталогты талдау және қорытынды: қандай дерек жетіспейді, нені түзету керек`,`${n('catalog','M','count')} product cards with a catalogue analysis and conclusions: what data is missing and what to fix`),
  L:tr(`${n('catalog','L','count')} карточек, единая структура каталога, анализ и выводы`,`${n('catalog','L','count')} тауар карточкасы, каталогтың бірыңғай құрылымы, талдау және қорытынды`,`${n('catalog','L','count')} product cards, one catalogue structure, analysis and conclusions`)
 }],
 ['information','search',tr('Анализ конкурентов','Бәсекелестерді талдау','Competitor analysis'),{
  S:tr(`До ${n('information','S','records')} позиций у конкурентов, до ${n('information','S','fields')} полей (цены, ассортимент или акции): таблица и краткие выводы`,`Бәсекелестердің ${n('information','S','records')} позициясына дейін, ${n('information','S','fields')} өріске дейін (баға, ассортимент немесе акциялар): кесте және қысқаша қорытынды`,`Up to ${n('information','S','records')} competitor items and ${n('information','S','fields')} fields (prices, range or promotions): a table and short conclusions`),
  M:tr(`До ${n('information','M','records')} позиций, до ${n('information','M','fields')} полей: сравнение с вашими данными, анализ и выводы`,`${n('information','M','records')} позицияға дейін, ${n('information','M','fields')} өріске дейін: сіздің деректеріңізбен салыстыру, талдау және қорытынды`,`Up to ${n('information','M','records')} items and ${n('information','M','fields')} fields: comparison with your data, analysis and conclusions`),
  L:tr(`До ${n('information','L','records')} позиций: сводка по рынку, анализ и рекомендации`,`${n('information','L','records')} позицияға дейін: нарық бойынша жиынтық, талдау және ұсыныстар`,`Up to ${n('information','L','records')} items: a market summary, analysis and recommendations`)
 }],
 ['content','file',tr('Отчёты по продажам и рекламе · пилот','Сату және жарнама есептері · пилот','Sales and ad reports · pilot'),{
  S:tr(`${n('content','S','count')} обезличенная выгрузка: сводный отчёт по готовому шаблону, без анализа. Только с NDA`,`${n('content','S','count')} иесіздендірілген дерек жүктемесі: дайын үлгі бойынша жиынтық есеп, талдаусыз. Тек NDA-мен`,`${n('content','S','count')} anonymised export: a summary report from a ready template, without analysis. NDA required`),
  M:tr(`До ${n('content','M','count')} обезличенных выгрузок: отчёт по продажам или рекламе, анализ и выводы. Только с NDA`,`${n('content','M','count')} иесіздендірілген жүктемеге дейін: сату немесе жарнама есебі, талдау және қорытынды. Тек NDA-мен`,`Up to ${n('content','M','count')} anonymised exports: a sales or ad report, analysis and conclusions. NDA required`),
  L:tr(`До ${n('content','L','count')} обезличенных выгрузок: отчёт с динамикой, анализ и рекомендации. Только с NDA`,`${n('content','L','count')} иесіздендірілген жүктемеге дейін: динамикасы бар есеп, талдау және ұсыныстар. Тек NDA-мен`,`Up to ${n('content','L','count')} anonymised exports: a report with trends, analysis and recommendations. NDA required`)
 }]
];
// Standard items of a size: each one is checked yes/no against the brief, never "the agreed format" in general.
const linkOpens=tr('Ссылка на результат открывается без запроса доступа','Нәтиже сілтемесі рұқсат сұратпай ашылады','The result link opens without an access request');
const fileOpens=tr('Файл в формате из брифа (XLSX или Google Sheets) открывается без ошибок','Бриф пішіміндегі файл (XLSX не Google Sheets) қатесіз ашылады','The file in the brief\'s format (XLSX or Google Sheets) opens without errors');
const standard={
 prices:[fileOpens,linkOpens],
 excel:[fileOpens,linkOpens],
 catalog:[tr('Файл в шаблоне площадки из брифа загружается без ошибок','Брифтегі алаң үлгісіндегі файл қатесіз жүктеледі','The file in the marketplace template named in the brief uploads without errors'),linkOpens],
 information:[fileOpens,linkOpens],
 content:[tr('Отчёт в формате из брифа (XLSX и страница выводов) открывается без ошибок','Бриф пішіміндегі есеп (XLSX және қорытынды беті) қатесіз ашылады','The report in the brief\'s format (XLSX and a page of conclusions) opens without errors'),linkOpens]
};
const services=cards.map(([id,icon,title,scopes])=>{
 const levels=Object.fromEntries(config.levels.map(level=>{
  const sample=launch[id]?.[level];
  const checks=sample?.checks||standard[id];
  // The scope line describes the size (deliverable); the checklist holds only items that can be ticked.
  const criteria=[...checks];
  return [level,{...config.packages[id][level],deliverable:scopes[level],pilotCase:sample?.number,
   criteria:tr(...['ru','kz','en'].map(lang=>criteria.map(item=>item[lang]))),
   criteriaMeta:criteria.map((_,index)=>({index,key:index===0||index===1}))}];
 }));
 return {id,department:id,icon,title,detail:scopes.M,deliverable:scopes.M,criteria:levels.M.criteria,price:levels.M.price,levels};
});
const departments=services.map(({id,icon,title,detail})=>({id,icon,title,description:detail}));
// Seed orders carry only the client's own checklist items; the standard items of the size come from here,
// and an accepted seed order has one tick per item.
function seedChecklist(o){
 if(!Array.isArray(o.seedCriteria)||o.criteria)return;
 const level=services.find(item=>item.id===o.serviceId)?.levels[o.level];if(!level)return;
 o.criteria=Object.fromEntries(['ru','kz','en'].map(lang=>[lang,[...level.criteria[lang],...o.seedCriteria.map(item=>item[lang]||item.ru)]]));
 o.keyCriteria=[...level.criteriaMeta,...o.seedCriteria.map((_,index)=>({index:level.criteriaMeta.length+index,key:false,client:true}))];
 if(o.acceptance?.checks)o.acceptance.checks=Array(o.criteria.ru.length).fill(true);
}
function enrich(data){data.services=JSON.parse(JSON.stringify(services));(data.orders||[]).forEach(seedChecklist);return data;}
enrich(window.SBSeed);
window.SBCatalog={departments,enrich};
})();
