(function(){
'use strict';
const fields={
 excel:[
  ['purpose','Цель таблицы','Кестенің мақсаты','Spreadsheet purpose'],
  ['sheets','Число листов','Парақ саны','Number of sheets','number'],
  ['sources','Число файлов','Файл саны','Number of source files','number'],
  ['input','Исходный формат','Бастапқы пішім','Source format'],
  ['output','Формат результата','Нәтиже пішімі','Output format'],
  ['formulas','Формулы и расчёты','Формулалар мен есептер','Formulas and calculations'],
  ['cleaning','Очистка данных','Деректерді тазалау','Data cleaning'],
  ['charts','Число графиков','Диаграмма саны','Number of charts','number'],
  ['missing','Обработка пропусков','Бос мәндерді өңдеу','Missing data instructions'],
  ['deliverable','Ожидаемый результат','Күтілетін нәтиже','Expected deliverable']
 ],
 information:[
  ['topic','Кого ищем: сфера и тип компаний','Кімді іздейміз: компаниялар саласы мен түрі','Who we look for: sector and type of companies'],
  ['records','Число компаний в базе','Базадағы компания саны','Number of companies in the base','number'],
  ['region','География','География','Geographic scope'],
  ['fields','Данные по каждой компании','Әр компания бойынша деректер','Data for each company'],
  ['segments','Сегменты','Сегменттер','Segments'],
  ['sources','Открытые источники','Ашық дереккөздер','Accepted open sources'],
  ['output','Формат результата','Нәтиже пішімі','Output format'],
  ['exclude','Кого не включать','Кімді қоспау керек','Who to leave out']
 ],
 content:[
  ['kind','Что написать: посты, контент-план или КП','Не жазу керек: жарияланымдар, контент-жоспар немесе КҰ','What to write: posts, a content plan or a proposal'],
  ['posts','Постов или объявлений','Жарияланым не хабарландыру саны','Posts or ads','number'],
  ['topics','Тем в контент-плане','Контент-жоспардағы тақырып саны','Topics in the content plan','number'],
  ['pages','Страниц коммерческого предложения','Коммерциялық ұсыныс беттері','Pages of the commercial proposal','number'],
  ['product','О каком продукте или услуге','Қандай өнім не қызмет туралы','Product or service'],
  ['audience','Для кого','Кімге арналған','Audience'],
  ['channel','Где опубликуют','Қайда жарияланады','Where it is published'],
  ['language','Язык','Тіл','Language'],
  ['output','Формат результата','Нәтиже пішімі','Output format']
 ],
 prices:[
  ['category','Категория товаров или услуг','Тауар немесе қызмет санаты','Product or service category'],
  ['count','Число товаров','Тауар саны','Number of products','number'],
  ['sources','Число источников (поставщиков, сайтов)','Дереккөз саны (жеткізушілер, сайттар)','Number of sources (suppliers, websites)','number'],
  ['region','География','География','Geographic scope'],
  ['currency','Валюта','Валюта','Currency'],
  ['attributes','Поля данных','Дерек өрістері','Required attributes'],
  ['date','Дата сбора','Жинау күні','Collection date','date'],
  ['links','Требования к ссылкам','Сілтемелерге қойылатын талаптар','Source link requirements'],
  ['output','Формат результата','Нәтиже пішімі','Output format']
 ],
 catalog:[
  ['count','Число товаров','Тауар саны','Number of products','number'],
  ['sources','Исходные сведения','Бастапқы мәліметтер','Existing product information'],
  ['attributes','Атрибуты товаров','Тауар атрибуттары','Required product attributes'],
  ['language','Язык описаний','Сипаттама тілі','Description language'],
  ['length','Длина описаний','Сипаттама ұзындығы','Description length'],
  ['output','Формат результата','Нәтиже пішімі','Output format'],
  ['images','Наличие изображений','Суреттердің болуы','Image availability'],
  ['structure','Структура каталога','Каталог құрылымы','Catalog structure'],
  ['verify','Что нужно проверить','Тексерілетін өрістер','Fields to verify']
 ]
};
const limits=Object.fromEntries(Object.entries(window.SBModel.config.packages).map(([id,tiers])=>[
 id,Object.fromEntries(Object.entries(tiers).map(([level,tier])=>[level,tier.limits]))
]));
const required=(id,key)=>({excel:['sheets'],information:['records'],content:['kind'],prices:['count','sources'],catalog:['count']})[id]?.includes(key);
function validate(serviceId,level,custom,values){
 const definitions=fields[serviceId]||[];
 const brief=Object.fromEntries(definitions.map(([key])=>[key,String(values?.[key]??'').trim()]));
 const valid=definitions.every(([key,,,,type])=>{
  const value=brief[key];
  return !value&&!required(serviceId,key)||value.length>0&&value.length<=500&&(type!=='number'||(/^\d+$/.test(value)&&Number.isSafeInteger(Number(value))&&Number(value)>=(key==='charts'?0:1)));
 });
 if(!valid)return {error:'structuredBriefRequired'};
 const serviceLimits=limits[serviceId];
 if(serviceLimits&&!custom){
  const fits=limit=>Object.entries(limit).every(([key,max])=>Number(brief[key])<=max);
  if(!fits(serviceLimits[level])){
   const exceeds=Object.entries(serviceLimits[level]).filter(([key,max])=>Number(brief[key])>max);
   const recommendation=Object.keys(serviceLimits).find(candidate=>fits(serviceLimits[candidate]));
   return {error:'structuredScopeExceeded',recommendation,exceeds};
  }
 }
 return {brief};
}
// B-11 п. 1: acceptance criteria must be checkable. Words of taste without a number or a format are flagged, not blocked.
const vague=/(красив\p{L}*|качественн\p{L}*|современн\p{L}*|удобн\p{L}*|аккуратн\p{L}*|стильн\p{L}*|профессиональн\p{L}*|нормальн\p{L}*|привлекательн\p{L}*|симпатичн\p{L}*|әдемі|сапалы|professional|clean design|приятн\p{L}*|хорош\p{L}*|креативн\p{L}*|жақсы|pretty|clean look|good|creative|әдемі|сапалы|заманауи|ыңғайлы|ұқыпты|nice|beautiful|good[- ]looking|high[- ]quality|modern|professional[- ]looking|stylish|attractive)/giu;
function lint(text){
 const value=String(text||''),found=[...new Set((value.match(vague)||[]).map(word=>word.toLowerCase()))];
 return {vague:found,measurable:/\d/.test(value)||/(xlsx|csv|pdf|docx|pptx|google|таблиц|кесте|ссылк|сілтеме|link|sheet|файл|file)/iu.test(value)};
}
// One criterion per line. Bullets and numbering are removed; empty lines are skipped.
function criteriaLines(text){
 return String(text||'').split(/\r?\n/).map(line=>line.replace(/^\s*(?:[•\-–—*]\s*|\d+[.)]\s+)/,'').trim()).filter(Boolean);
}
// A criterion is not checkable when it has a word of taste and neither a number nor a result format.
function checkCriteria(text){
 const lines=criteriaLines(text);
 return {lines,blocked:lines.filter(line=>{const result=lint(line);// A word of taste is checkable only with a number next to it; naming a file format does not make "a beautiful table" checkable.
  return result.vague.length>0&&!/\d/.test(line);})};
}
window.SBBrief={fields,limits,required,validate,lint,criteriaLines,checkCriteria};
})();
