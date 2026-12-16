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
// Titles follow decision B-08 (named by business result). Scope lines follow the team's task catalog (18 tasks in S, M, L).
// content (sales and ad reports) is a pilot category of the site that the team catalog does not have; its lines stay.
const cards=[
 ['prices','chart',tr('Сравнение цен и поставщиков','Бағалар мен жеткізушілерді салыстыру','Price and supplier comparison'),{
  S:tr(`Сверка цен ${n('prices','S','sources')} поставщиков: таблица до ${n('prices','S','count')} позиций — цена, наличие, ссылка на источник`,`${n('prices','S','sources')} жеткізушінің бағаларын салыстыру: ${n('prices','S','count')} атауға дейінгі кесте — баға, бар-жоғы, дереккөз сілтемесі`,`Price check of ${n('prices','S','sources')} suppliers: a table of up to ${n('prices','S','count')} items with price, stock and source link`),
  M:tr(`Сравнение предложений ${n('prices','M','sources')} поставщиков: таблица цен, условий и сроков поставки и рекомендация`,`${n('prices','M','sources')} жеткізушінің ұсыныстарын салыстыру: бағалар, шарттар және жеткізу мерзімдері кестесі және ұсыным`,`Comparison of quotes from ${n('prices','M','sources')} suppliers: a table of prices, terms and delivery times with a recommendation`),
  L:tr('Сбор рыночных цен: 10+ поставщиков или конкурентов × 50+ позиций в одной таблице','Нарықтық бағаларды жинау: бір кестеде 10+ жеткізуші немесе бәсекелес × 50+ позиция','Market price collection: 10+ suppliers or competitors × 50+ items in one table')
 }],
 ['excel','table',tr('Таблицы и прайсы','Кестелер мен прайстар','Spreadsheets and price lists'),{
  S:tr(`Простая таблица Excel или Google Sheets (${n('excel','S','sheets')} лист), розничный прайс с наценкой до 200 строк или график смен на месяц`,`Қарапайым Excel немесе Google Sheets кестесі (${n('excel','S','sheets')} парақ), 200 жолға дейінгі үстеме бағасы бар бөлшек прайс немесе айлық ауысым кестесі`,`A simple Excel or Google Sheets table (${n('excel','S','sheets')} sheet), a retail price list with a markup of up to 200 rows, or a monthly shift schedule`),
  M:tr(`Отчётная таблица до ${n('excel','M','sheets')} листов: формулы, сводная, итоговый отчёт`,`${n('excel','M','sheets')} параққа дейінгі есеп кестесі: формулалар, жиынтық кесте, қорытынды есеп`,`A report table of up to ${n('excel','M','sheets')} sheets: formulas, a pivot table, a summary report`),
  L:tr('Связанные отчётные таблицы: связанные листы, сводные таблицы, диаграммы, инструкция (работа в Excel, не бухгалтерия)','Байланысқан есеп кестелері: байланысқан парақтар, жиынтық кестелер, диаграммалар, нұсқаулық (Excel-дегі жұмыс, бухгалтерия емес)','Linked report tables: linked sheets, pivot tables, charts and instructions (Excel work, not bookkeeping)')
 }],
 ['catalog','package',tr('Карточки товаров','Тауар карточкалары','Product cards'),{
  S:tr(`${n('catalog','S','count')} карточек товара: характеристики и описание, готовы к загрузке на Kaspi или сайт`,`${n('catalog','S','count')} тауар карточкасы: сипаттамалары мен мәтіні, Kaspi-ге немесе сайтқа жүктеуге дайын`,`${n('catalog','S','count')} product cards: specifications and descriptions, ready to upload to Kaspi or a website`),
  M:tr(`${n('catalog','M','count')} карточек товара: характеристики, описания, фото по брифу, файл для загрузки`,`${n('catalog','M','count')} тауар карточкасы: сипаттамалары, мәтіндері, бриф бойынша фото, жүктеу файлы`,`${n('catalog','M','count')} product cards: specifications, descriptions, photos by brief, an upload file`),
  L:tr(`Каталог из ${n('catalog','L','count')} карточек для Kaspi или сайта`,`Kaspi немесе сайт үшін ${n('catalog','L','count')} карточкадан тұратын каталог`,`A catalogue of ${n('catalog','L','count')} product cards for Kaspi or a website`)
 }],
 ['information','search',tr('Цены и предложения конкурентов','Бәсекелестердің бағалары мен ұсыныстары','Competitor prices and offers'),{
  S:tr(`Сверка цен 5 конкурентов: таблица до ${n('information','S','records')} позиций со ссылками на источник`,`5 бәсекелестің бағаларын салыстыру: дереккөз сілтемелері бар ${n('information','S','records')} позицияға дейінгі кесте`,`Price check of 5 competitors: a table of up to ${n('information','S','records')} items with source links`),
  M:tr('Таблица цен 5 конкурентов: цены, предложения и условия в одной таблице — только данные, без выводов','5 бәсекелестің баға кестесі: бағалар, ұсыныстар мен шарттар бір кестеде — тек деректер, қорытындысыз','Price table of 5 competitors: prices, offers and terms in one table — data only, no conclusions'),
  L:tr('Сбор рыночных цен: 10+ конкурентов × 50+ позиций в одной таблице, обновление один раз','Нарықтық бағаларды жинау: бір кестеде 10+ бәсекелес × 50+ позиция, бір рет жаңарту','Market price collection: 10+ competitors × 50+ items in one table, updated once')
 }],
 ['content','file',tr('Отчёты по продажам и рекламе · пилот','Сату және жарнама есептері · пилот','Sales and ad reports · pilot'),{
  S:tr(`${n('content','S','count')} обезличенная выгрузка: сводный отчёт по готовому шаблону. Только с NDA`,`${n('content','S','count')} иесіздендірілген дерек жүктемесі: дайын үлгі бойынша жиынтық есеп. Тек NDA-мен`,`${n('content','S','count')} anonymised export: a summary report from a ready template. NDA required`),
  M:tr(`До ${n('content','M','count')} обезличенных выгрузок: отчёт по продажам или рекламе. Только с NDA`,`${n('content','M','count')} иесіздендірілген жүктемеге дейін: сату немесе жарнама есебі. Тек NDA-мен`,`Up to ${n('content','M','count')} anonymised exports: a sales or ad report. NDA required`),
  L:tr(`До ${n('content','L','count')} обезличенных выгрузок: отчёт с динамикой. Только с NDA`,`${n('content','L','count')} иесіздендірілген жүктемеге дейін: динамикасы бар есеп. Тек NDA-мен`,`Up to ${n('content','L','count')} anonymised exports: a report with trends. NDA required`)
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
