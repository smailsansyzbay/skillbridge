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
// Titles and scope lines follow the team's task catalog (sheet «Task catalog»: 18 tasks in S, M and L), grouped by the five
// task types of the SME survey. The team has no L text task: content L is shown as not offered.
const cards=[
 ['prices','chart',tr('Цены поставщиков и конкурентов','Жеткізушілер мен бәсекелестердің бағалары','Supplier and competitor prices'),{
  S:tr(`Сверка цен ${n('prices','S','sources')} поставщиков или конкурентов: таблица до ${n('prices','S','count')} позиций — цена, наличие, ссылка на источник`,`${n('prices','S','sources')} жеткізушінің не бәсекелестің бағаларын салыстыру: ${n('prices','S','count')} позицияға дейінгі кесте — баға, бар-жоғы, дереккөз сілтемесі`,`Price check of ${n('prices','S','sources')} suppliers or competitors: a table of up to ${n('prices','S','count')} items with price, stock and source link`),
  M:tr(`Сравнение предложений ${n('prices','M','sources')} поставщиков (цены, условия, сроки поставки и рекомендация) или таблица цен 5 конкурентов — только данные, выводы делает бизнес`,`${n('prices','M','sources')} жеткізушінің ұсыныстарын салыстыру (бағалар, шарттар, жеткізу мерзімі және ұсыным) немесе 5 бәсекелестің баға кестесі — тек деректер, қорытындыны бизнес жасайды`,`Comparison of quotes from ${n('prices','M','sources')} suppliers (prices, terms, delivery times and a recommendation) or a price table of 5 competitors: data only, the business draws the conclusions`),
  L:tr('Сбор рыночных цен: 10+ конкурентов × 50+ позиций в одной таблице, обновление один раз','Нарықтық бағаларды жинау: бір кестеде 10+ бәсекелес × 50+ позиция, бір рет жаңарту','Market price collection: 10+ competitors × 50+ items in one table, updated once')
 }],
 ['excel','table',tr('Таблицы и прайсы','Кестелер мен прайстар','Spreadsheets and price lists'),{
  S:tr(`Простая таблица Excel или Google Sheets (${n('excel','S','sheets')} лист), розничный прайс с наценкой до 200 строк или график смен на месяц`,`Қарапайым Excel немесе Google Sheets кестесі (${n('excel','S','sheets')} парақ), 200 жолға дейінгі үстеме бағасы бар бөлшек прайс немесе айлық ауысым кестесі`,`A simple Excel or Google Sheets table (${n('excel','S','sheets')} sheet), a retail price list with markup of up to 200 rows or a monthly shift schedule`),
  M:tr(`Отчётная таблица до ${n('excel','M','sheets')} листов: формулы, сводная, итоговый отчёт (например, отчёт по акции в Wolt)`,`${n('excel','M','sheets')} параққа дейінгі есеп кестесі: формулалар, жиынтық кесте, қорытынды есеп (мысалы, Wolt акциясы бойынша есеп)`,`A report table of up to ${n('excel','M','sheets')} sheets: formulas, a pivot table, a summary report (for example, a Wolt promotion report)`),
  L:tr('Связанные отчётные таблицы: связанные листы, сводные таблицы, диаграммы, инструкция (работа в Excel, не бухгалтерия)','Байланысқан есеп кестелері: байланысқан парақтар, жиынтық кестелер, диаграммалар, нұсқаулық (Excel-дегі жұмыс, бухгалтерия емес)','Linked report tables: linked sheets, pivot tables, charts and instructions (Excel work, not bookkeeping)')
 }],
 ['catalog','package',tr('Карточки товаров','Тауар карточкалары','Product cards'),{
  S:tr(`${n('catalog','S','count')} карточек товара: характеристики и описание, готовы к загрузке на Kaspi или сайт`,`${n('catalog','S','count')} тауар карточкасы: сипаттамалары мен мәтіні, Kaspi-ге немесе сайтқа жүктеуге дайын`,`${n('catalog','S','count')} product cards: specifications and a description, ready to upload to Kaspi or a website`),
  M:tr(`${n('catalog','M','count')} карточек товара: характеристики, описания, фото по брифу, файл для загрузки`,`${n('catalog','M','count')} тауар карточкасы: сипаттамалары, мәтіндері, бриф бойынша фото, жүктеу файлы`,`${n('catalog','M','count')} product cards: specifications, descriptions, photos as in the brief, an upload file`),
  L:tr(`Каталог из ${n('catalog','L','count')} карточек для Kaspi или сайта`,`Kaspi немесе сайт үшін ${n('catalog','L','count')} карточкадан тұратын каталог`,`A catalogue of ${n('catalog','L','count')} product cards for Kaspi or a website`)
 }],
 ['information','search',tr('Базы клиентов и поставщиков','Клиенттер мен жеткізушілер базасы','Client and supplier bases'),{
  S:tr(`Список ${n('information','S','records')} потенциальных клиентов или поставщиков: таблица с контактами из открытых источников`,`${n('information','S','records')} әлеуетті клиенттің не жеткізушінің тізімі: ашық дереккөздерден алынған байланыс деректері бар кесте`,`A list of ${n('information','S','records')} potential clients or suppliers: a table with contacts from open sources`),
  M:tr(`База ${n('information','M','records')} потенциальных клиентов: контакты, сегмент, комментарий по каждой`,`${n('information','M','records')} әлеуетті клиент базасы: әрқайсысы бойынша байланыс, сегмент, түсініктеме`,`A base of ${n('information','M','records')} potential clients: contacts, segment and a comment for each`),
  L:tr(`База ${n('information','L','records')} потенциальных клиентов с сегментами: контакты, сегмент, размер и комментарий по каждой компании из открытых источников`,`Сегменттері бар ${n('information','L','records')} әлеуетті клиент базасы: ашық дереккөздерден әр компания бойынша байланыс, сегмент, көлем және түсініктеме`,`A base of ${n('information','L','records')} potential clients with segments: contacts, segment, size and a comment for each company, from open sources`)
 }],
 ['content','file',tr('Тексты: реклама, контент-план, КП','Мәтіндер: жарнама, контент-жоспар, КҰ','Texts: ads, content plan, proposal'),{
  S:tr(`Рекламный текст: ${n('content','S','posts')} поста или 1 объявление`,`Жарнама мәтіні: ${n('content','S','posts')} жарияланым немесе 1 хабарландыру`,`Ad copy: ${n('content','S','posts')} posts or 1 ad`),
  M:tr(`Контент-план на месяц: ${n('content','M','topics')} тем постов с текстами и ТЗ для дизайнера — или коммерческое предложение на 1–${n('content','M','pages')} страницы с ценами и условиями в стиле компании`,`Айлық контент-жоспар: мәтіндері мен дизайнерге тапсырмасы бар ${n('content','M','topics')} жарияланым тақырыбы — немесе компания стиліндегі бағалары мен шарттары бар 1–${n('content','M','pages')} беттік коммерциялық ұсыныс`,`A monthly content plan: ${n('content','M','topics')} post topics with texts and a brief for the designer, or a 1–${n('content','M','pages')} page commercial proposal with prices and terms in the company's style`),
  L:tr('Нет в каталоге команды: текст больше пакета M — нестандартный заказ','Команда каталогында жоқ: M пакетінен үлкен мәтін — стандартты емес тапсырыс','Not in the team catalog: a text larger than package M is a custom order')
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
 content:[tr('Тексты в редактируемом файле (DOCX или Google Docs) открываются без ошибок','Мәтіндер өңделетін файлда (DOCX немесе Google Docs) қатесіз ашылады','The texts open without errors in an editable file (DOCX or Google Docs)'),linkOpens]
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
