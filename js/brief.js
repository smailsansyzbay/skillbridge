(function(){
'use strict';
const fields={
 excel:[
  ['purpose','Цель таблицы','Кестенің мақсаты','Spreadsheet purpose'],
  ['rows','Число строк','Жол саны','Number of rows','number'],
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
  ['topic','Тема поиска','Іздеу тақырыбы','Research topic'],
  ['records','Число записей','Жазба саны','Number of records','number'],
  ['fields','Обязательные поля','Міндетті өрістер','Required fields'],
  ['region','География','География','Geographic scope'],
  ['sources','Публичные источники','Ашық дереккөздер','Accepted public sources'],
  ['languages','Языки','Тілдер','Languages'],
  ['links','Требования к ссылкам','Сілтемелерге қойылатын талаптар','Source link requirements'],
  ['output','Формат результата','Нәтиже пішімі','Output format'],
  ['exclude','Критерии исключения','Алып тастау шарттары','Exclusion criteria']
 ],
 content:[
  ['industry','Отрасль','Сала','Industry'],
  ['audience','Аудитория','Аудитория','Audience'],
  ['objective','Цель контента','Контент мақсаты','Content objective'],
  ['formats','Форматы','Пішімдер','Content formats'],
  ['brand','Материалы бренда','Бренд материалдары','Brand materials'],
  ['tone','Тон','Мәнер','Tone'],
  ['language','Язык','Тіл','Language'],
  ['count','Число материалов','Материал саны','Number of deliverables','number'],
  ['templates','Шаблоны','Үлгілер','Required templates'],
  ['exclude','Запрещённый контент','Тыйым салынған контент','Prohibited content']
 ],
 prices:[
  ['category','Категория товаров или услуг','Тауар немесе қызмет санаты','Product or service category'],
  ['count','Число товаров','Тауар саны','Number of products','number'],
  ['sources','Число сайтов','Сайт саны','Number of websites','number'],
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
const limits={
 excel:{Mini:{rows:200,sources:1,charts:0},Standard:{rows:1000,sources:1,charts:3},Plus:{rows:3000,sources:3,charts:5}},
 information:{Mini:{records:20},Standard:{records:50},Plus:{records:100}},
 content:{Mini:{count:3},Standard:{count:8},Plus:{count:12}},
 prices:{Mini:{count:10,sources:3},Standard:{count:20,sources:5},Plus:{count:30,sources:10}},
 catalog:{Mini:{count:10},Standard:{count:20},Plus:{count:50}}
};
const required=(serviceId,key)=>serviceId==='excel'?['rows','sources'].includes(key):['records','count'].includes(key)||serviceId==='prices'&&key==='sources';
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
window.SBBrief={fields,limits,required,validate};
})();
