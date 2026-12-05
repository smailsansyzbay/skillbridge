(function(){
'use strict';

const {config}=window.SBModel;
const tr=(ru,kz,en)=>({ru,kz,en});
const percent=rate=>Math.round(rate*100)+'%';
const limit=(id,level,key)=>config.packages[id][level].limits[key];
const n=(id,level,key)=>limit(id,level,key);
const launch={
 excel:{S:{number:'01',checks:[
  tr(config.acceptance.duplicates+' дубликатов (автоматическая проверка)',config.acceptance.duplicates+' қайталанған жол (автоматты тексеріледі)',config.acceptance.duplicates+' duplicates (automatic check)'),
  tr(percent(config.acceptance.formatRate)+' строк в согласованном формате','Келісілген пішімге сай жолдардың үлесі: '+percent(config.acceptance.formatRate),percent(config.acceptance.formatRate)+' of rows follow the agreed format'),
  tr('Проверяющий сверяет выборку '+percent(config.acceptance.sampleRate),'Тексеруші жолдардың '+percent(config.acceptance.sampleRate)+'-ын іріктеп тексереді','Reviewer checks a '+percent(config.acceptance.sampleRate)+' sample')
 ]}},
 catalog:{M:{number:'02',checks:[
  tr('Заполнены все обязательные поля','Барлық міндетті өріс толтырылған','All required fields are complete'),
  tr('Каждая карточка сверена с данными заказчика','Әр тауар карточкасы тапсырыс беруші берген деректерге сай','Every card is checked against the customer’s data')
 ]}},
 content:{M:{number:'03',checks:[
  tr('Соответствует брифу и тону','Брифке және келісілген мәнерге сай','Matches the brief and tone'),
  tr('Проверено на плагиат','Мәтіннің түпнұсқалығы тексерілген','Checked for plagiarism'),
  tr(config.acceptance.grammarErrors+' грамматических ошибок',config.acceptance.grammarErrors+' грамматикалық қате',config.acceptance.grammarErrors+' grammar errors')
 ]}}
};
const cards=[
 ['excel','table',tr('Excel-таблицы','Excel кестелері','Excel spreadsheets'),{
  S:tr(`Простая таблица или правка формул, ${n('excel','S','sheets')} лист`,`Қарапайым кесте немесе формулаларды түзету, ${n('excel','S','sheets')} парақ`,`A simple table or formula fix, ${n('excel','S','sheets')} sheet`),
  M:tr(`Таблица до ${n('excel','M','sheets')} листов: формулы, фильтры, итоговый блок, инструкция`,`${n('excel','M','sheets')} параққа дейін: формулалар, сүзгілер, қорытынды және нұсқаулық`,`Up to ${n('excel','M','sheets')} sheets: formulas, filters, totals and instructions`),
  L:tr('Управленческая таблица или отчёт: связанные листы, сводные, диаграммы','Басқару кестесі немесе есеп: өзара байланысқан парақтар, жиынтық кестелер мен диаграммалар','Management spreadsheet or report: linked sheets, pivot tables and charts')
 }],
 ['information','search',tr('Поиск и систематизация информации','Ақпарат іздеу және жүйелеу','Information search and organisation'),{
  S:tr(`До ${n('information','S','records')} записей, до ${n('information','S','fields')} полей, ${n('information','S','topics')} тема`,`${n('information','S','records')} жазбаға және ${n('information','S','fields')} өріске дейін, ${n('information','S','topics')} тақырып`,`Up to ${n('information','S','records')} records and ${n('information','S','fields')} fields, ${n('information','S','topics')} topic`),
  M:tr(`До ${n('information','M','records')} записей, до ${n('information','M','fields')} полей, таблица и ссылки на источники`,`${n('information','M','records')} жазбаға және ${n('information','M','fields')} өріске дейін, кесте және дереккөздерге сілтемелер`,`Up to ${n('information','M','records')} records and ${n('information','M','fields')} fields, a table and source links`),
  L:tr(`До ${n('information','L','records')} записей и краткая сводка выводов`,`${n('information','L','records')} жазбаға дейін және қысқаша қорытынды`,`Up to ${n('information','L','records')} records and a short summary of findings`)
 }],
 ['content','file',tr('Рекламные материалы и контент','Жарнама материалдары мен контент','Advertising materials and content'),{
  S:tr(`${n('content','S','count')} пост или баннер: дизайн и текст`,`${n('content','S','count')} жарияланым немесе баннер: безендіру және мәтін`,`${n('content','S','count')} post or banner: design and copy`),
  M:tr(`${n('content','M','count')} постов: дизайн и тексты`,`${n('content','M','count')} жарияланым: безендіру және мәтін`,`${n('content','M','count')} posts: design and copy`),
  L:tr(`${n('content','L','count')} постов, обложки сторис и хэштеги`,`${n('content','L','count')} жарияланым, сторис мұқабалары мен хэштегтер`,`${n('content','L','count')} posts, story covers and hashtags`)
 }],
 ['prices','chart',tr('Сбор цен и данных из открытых источников','Ашық дереккөздерден баға мен дерек жинау','Public price and data collection'),{
  S:tr(`До ${n('prices','S','count')} позиций, ${n('prices','S','sources')} источник`,`${n('prices','S','count')} атауға дейін, ${n('prices','S','sources')} дереккөз`,`Up to ${n('prices','S','count')} items, ${n('prices','S','sources')} source`),
  M:tr(`До ${n('prices','M','count')} позиций, до ${n('prices','M','sources')} источников`,`${n('prices','M','count')} атауға және ${n('prices','M','sources')} дереккөзге дейін`,`Up to ${n('prices','M','count')} items and ${n('prices','M','sources')} sources`),
  L:tr(`До ${n('prices','L','count')} позиций, несколько источников`,`${n('prices','L','count')} атауға дейін, бірнеше дереккөз`,`Up to ${n('prices','L','count')} items from multiple sources`)
 }],
 ['catalog','package',tr('Каталоги и описания товаров','Тауар каталогтары мен сипаттамалары','Product catalogs and descriptions'),{
  S:tr(`${n('catalog','S','count')} карточек: характеристики и описание`,`${n('catalog','S','count')} тауар карточкасы: сипаттамалары мен мәтіні`,`${n('catalog','S','count')} product cards: specifications and descriptions`),
  M:tr(`${n('catalog','M','count')} карточек`,`${n('catalog','M','count')} тауар карточкасы`,`${n('catalog','M','count')} product cards`),
  L:tr(`${n('catalog','L','count')} карточек`,`${n('catalog','L','count')} тауар карточкасы`,`${n('catalog','L','count')} product cards`)
 }]
];
const common=[
 tr('Результат соответствует согласованному формату','Нәтиже келісілген пішімге сай','Output follows the agreed format'),
 tr('Файлы или ссылки доступны заказчику','Файлдар немесе сілтемелер тапсырыс берушіге қолжетімді','Files or links are accessible to the customer')
];
const services=cards.map(([id,icon,title,scopes])=>{
 const levels=Object.fromEntries(config.levels.map(level=>{
  const sample=launch[id]?.[level];
  const checks=sample?.checks||common;
  const criteria=[scopes[level],...checks];
  return [level,{...config.packages[id][level],deliverable:scopes[level],pilotCase:sample?.number,
   criteria:tr(...['ru','kz','en'].map(lang=>criteria.map(item=>item[lang]))),
   criteriaMeta:criteria.map((_,index)=>({index,key:index===0||index===1}))}];
 }));
 return {id,department:id,icon,title,detail:scopes.M,deliverable:scopes.M,criteria:levels.M.criteria,price:levels.M.price,levels};
});
const departments=services.map(({id,icon,title,detail})=>({id,icon,title,description:detail}));
function enrich(data){data.services=JSON.parse(JSON.stringify(services));return data;}
enrich(window.SBSeed);
window.SBCatalog={departments,enrich};
})();
