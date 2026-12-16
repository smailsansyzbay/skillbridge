/* SkillBridge Brief Builder engine (template mode in the demo; the provider path is optional and off by default).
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

/* ---------- Classification (template mode) ---------- */
// Categories follow the team's task catalog (18 tasks, five task types from the SME survey): prices = supplier and
// competitor prices, excel = spreadsheets, price lists and report tables, catalog = product cards,
// information = bases of potential clients or suppliers, content = texts: ad copy, a content plan, a commercial proposal.
// Each signal is a word stem with a weight. Stems that name the result ("прайс", "наценка", "карточка", "конкурент",
// "отчёт") weigh more than generic words ("цена"). Context rules below adjust a few known collisions.
const RX=(source,flags='iu')=>new RegExp(source.replace(/\(\?<W\)/g,'(?<![\\p{L}\\d])').replace(/\(\?W>\)/g,'(?![\\p{L}\\d])'),flags);
const MONTHS='январ|феврал|март|апрел|ма[йяе]|июн|июл|август|сентябр|октябр|ноябр|декабр';
const signals={
 excel:[
  [RX('прайс|price ?list|pricelist|прейскурант'),3],
  [RX('наценк|надбавк|markup|үстеме'),3],
  [RX('(?<W)остат(ок|к|ки)|қалдық|(?<W)stock(?W>)|inventory'),3],
  [RX('(?<W)меню(?W>)'),2],
  [RX('склад|қойма|warehouse'),2],
  [RX('таблиц|кесте|spreadsheet|(?<W)sheets?(?W>)'),2],
  [RX('excel|эксель|ексель|xlsx|(?<W)csv(?W>)|google sheets|гугл[- ]?таблиц'),3],
  [RX('формул|formula|пересчита'),2],
  [RX('сводн|pivot|жиынтық'),1.5],
  [RX('себестоим|техкарт|технологическ\\S* карт|өзіндік құн|unit cost'),2.5],
  [RX('(?<W)марж|margin'),2],
  [RX('дубл|пуст\\S* ячейк|един\\S* формат|разн\\S* формат|почистить|привести в порядок|ретке келтір|перебить|clean ?up|tidy'),1.5],
  [RX('(?<W)уч[её]т|есепке ал|tracking|(?<W)track'),1.5],
  [RX('график|диаграм|chart'),1],
  [RX('отч[её]т|(?<W)report|(?<W)есеп(?!ке)'),3],
  [RX('выгрузк|экспорт|(?<W)export|жүктеме'),1.5],
  [RX('выручк|продаж|продава|(?<W)sales(?W>)|revenue|түсім|(?<W)сату(?W>)'),1.5],
  [RX('дашборд|dashboard'),2],
  [RX('(?<W)(за|в) ((\\d+ )?(месяц|недел|квартал|полугоди|год)|прошл|'+MONTHS+')|monthly|per month|за период'),0.5]
 ],
 prices:[
  [RX('конкурент|бәсекелес|competitor|(?<W)rival'),4],
  [RX('у других|други[ех] (продав|магазин|кофейн|салон|кафе|компан|пекар)|other (sellers|shops|stores|bakeries|cafes)|похож\\S* (товар|магазин|кофейн|салон)'),4],
  [RX('соседн|рядом с нами|с нашими|с нашим|чем у нас|nearby (cafes|shops|bakeries|stores)|(?<W)vs (us|our)'),2.5],
  [RX('(?<W)рын(ок|ка|ке|ку)(?W>)|нарық|(?<W)market(?W>)'),1.5],
  [RX('мониторинг|monitor'),1],
  [RX('поставщик|дистрибьют|жеткізуш|supplier|vendor|distributor|wholesaler|оптов\\S* баз'),3],
  [RX('закуп|сатып ал|purchas|procure|sourcing'),3],
  [RX('коммерческ\\S* предложени|(?<W)кп(?W>)|(?<W)quotes?(?W>)|quotation'),3],
  [RX('сравн\\S* (\\S+ )?(цен|стоимост)|бағасын салыстыр|compare (prices|quotes|costs)|price comparison|дешев|выгодн|лучш\\S* (цен|услови)|(?<W)cheap'),2],
  [RX('(?<W)цен|баға|(?<W)price|pricing|стоимост|поч[её]м'),1]
 ],
information:[
  [RX('потенциальн\\S* (клиент|покупател|партн|заказчик)|potential (clients|customers|buyers)|әлеуетті клиент'),4],
  [RX('баз\\S* (\\S+ )?(клиент|контакт|компани|поставщик|покупател)|клиентск\\S* баз|(client|customer|lead|supplier|contact) (base|database|list)|клиенттер базасы'),4],
  [RX('список (\\S+ )?(компани|клиент|поставщик|контакт|организаци|магазин|ресторан|кафе)|list of (\\d+ )?(companies|clients|suppliers|contacts|shops|restaurants)|тізім'),3.5],
  [RX('(?<W)лид(ы|ов|ам)?(?W>)|(?<W)leads?(?W>)'),3],
  [RX('контакт|e-?mail|почт\\S* и телефон|телефон\\S* и почт|байланыс'),2],
  [RX('сегмент|segment'),1.5],
  [RX('(найти|найди|собрать|подобрать|find|collect) (\\d+ )?(\\S+ )?(компани|клиент|покупател|организаци|магазин|ресторан|кафе|оптовик|companies|clients|customers|shops|restaurants)'),2.5]
 ],
  catalog:[
  [RX('карточ|product cards?|(?<W)listings?(?W>)'),4],
  [RX('описани\\S* (для )?(\\d+ )?товар|product descriptions?|тауар сипаттама'),3],
  [RX('kaspi|каспи|wildberries|вайлдберриз|(?<W)wb(?W>)|ozon|озон|маркетплейс|marketplace|satu\\.kz|halyk market|интернет-магазин|online store|сайт\\S* магазин'),2,'marketplace'],
  [RX('характеристик|атрибут|specs|specification'),1.5],
  [RX('артикул|(?<W)sku(?W>)'),1],
  [RX('каталог|catalog'),1],
  [RX('загрузить|выложить|залить|upload|перенести товар'),1],
  [RX('(?<W)назван'),0.5]
 ],
content:[
  [RX('(?<W)пост(ы|ов|а|ам|ами)?(?W>)|(?<W)posts?(?W>)|жарияланым'),3.5],
  [RX('рекламн\\S* (текст|объявлен|пост)|текст\\S* (для|к) (реклам|пост|объявлен)|(?<W)объявлени|ad copy|ad text|(?<W)an ad(?W>)|жарнама мәтін'),4],
  [RX('контент-?план|content plan|контент жоспар'),5],
  [RX('коммерческ\\S* предложени|commercial proposal|коммерциялық ұсыныс'),2],
  [RX('(?<W)текст|мәтін|(?<W)copy(?W>)|написать|написа|жазу'),1.5],
  [RX('instagram|инстаграм|threads|телеграм-канал|соцсет|social media|әлеуметтік желі'),1.5],
  [RX('(?<W)реклам|жарнама|(?<W)ads?(?W>)'),1]
  ]
};
const PRICE_WORD=RX('(?<W)цен|баға|(?<W)price|стоимост|поч[её]м');
const DATA_DELIVERABLE=RX('прайс|таблиц|кесте|spreadsheet|excel|эксель|отч[её]т|(?<W)report|карточ|выгрузк|конкурент|бәсекелес|competitor|поставщик|жеткізуш|supplier|описани\\S* товар|(?<W)пост|(?<W)posts?(?W>)|контент-?план|content plan|текст|коммерческ\\S* предложени|баз\\S* (клиент|контакт)|список');
const contextRules=[
 // "прайс для Instagram-магазина", "наш прайс", "прайс с наценкой": the client's own price list.
 {re:RX('(наш|свой|мой|новый|обновить) прайс|прайс\\S*( |-лист\\S* )(для|с наценк|на \\d)|в прайс|price list (for|with)'),add:{excel:2}},
 // "таблица цен", "таблицу с ценами": a price table, which may also be a comparison (two chips if a supplier is named).
 {re:RX('таблиц\\S* (с )?цен'),add:{excel:1.5}},
 // "прайсы поставщиков": supplier price lists to compare.
 {re:RX('прайс\\S* (\\S+ )?(поставщик|дистрибьют)'),add:{prices:2}},
 // Writing one's own commercial proposal is a text task; collecting suppliers' proposals stays a price comparison.
 {re:RX('(состав|подготов|написа|сделат|оформ|разработ|prepare|write|draft|дайында|жаз)\\S* (\\S+ ){0,2}(коммерческ\\S* предложени|(?<W)кп(?W>)|commercial proposal|коммерциялық ұсыныс)'),add:{content:6}},
 // Counting what ads brought (spend, leads, clicks, reach, payback) is a report table (Excel), not ad copy.
 {re:RX('(реклам|жарнама|(?<W)ads?(?W>)|таргет|google ads|(?<W)пост)[^.]{0,60}(окупаем|(?<W)roi|romi|расход|потрат|заявк|клик|охват|сколько принес|принесла|конверси)|(окупаем|(?<W)roi|romi|потрат|сколько принес|принесла|охват)[^.]{0,60}(реклам|жарнама|(?<W)ads?(?W>)|таргет|(?<W)пост)'),add:{excel:4}},
 // A marketplace sales export (Kaspi orders, sales) is a report table, not product cards.
 {re:RX('(выгрузк|продаж|заказ\\S* kaspi|sales)[^.]{0,40}(kaspi|каспи|wildberries|ozon)|(kaspi|каспи|wildberries|ozon)[^.]{0,40}(выгрузк|продаж|sales)'),add:{excel:2}},
 // A report on sales or ads is a report table (Excel), not ad copy.
 {re:RX('(отч[её]т|(?<W)report|есеп)[^.]{0,40}(реклам|продаж|жарнама|sales|(?<W)ads?(?W>))|(реклам|продаж|жарнама|sales|(?<W)ads?(?W>))[^.]{0,40}(отч[её]т|(?<W)report|есеп)'),add:{excel:3}},
 // Contacts of suppliers without a price word: a supplier base.
 {re:RX('^(?!.*((?<W)цен|баға|(?<W)price|стоимост|прайс)).*(поставщик|жеткізуш|supplier).*(контакт|список|баз|e-?mail|телефон)'),add:{information:2.5}},
 // Uploading goods to a marketplace is a product-card task.
 {re:RX('(загруз|выложи|залить|залей|перенести|размест)\\S*[^.]{0,40}(kaspi|каспи|wildberries|(?<W)wb(?W>)|ozon|озон|маркетплейс|marketplace)'),add:{catalog:2}}
];
const outside=[
// Academic work first: a coursework on accounting is refused as academic work, not as accounting.
 {key:'academic',re:RX('диплом|курсов(ая|ую|ой)(?! разниц)|курсач|эссе|реферат|лабораторн\\S* работ|домашн(ее|юю) задани|контрольн(ая|ую) работ|дипломдық|курстық|essay|thesis|homework|coursework|assignment for (my )?(class|university)')},
 {key:'accounting',re:RX('бухгалтер|налогов|декларац|бухуч[её]т|салық|accounting|tax return|tax filing|bookkeeping|форм\\S*\\s*(910|200|220|300|100|701)(?!\\d)|(?<W)кгд(?W>)|(?<W)эсф(?W>)|зарплатн\\S* ведомост|начисл\\S* зарплат')},
 {key:'legal',re:RX('юрист|юридическ|исков|составить договор|судеб|(?<W)заң|заңгер|lawyer|legal advice|lawsuit|draft a contract')},
 {key:'access',re:RX('доступ к (наш\\S* |мо\\S* )?(аккаунт|банк|кабинет|почт)|(войти|зайти|зайдите|войдите) в (наш\\S* |мо\\S* |ваш\\S* )?(аккаунт|кабинет|почт)|перевести деньги|access to (my |our )?(account|bank)|transfer money|аккаунтқа кіру|парол|(?<W)логин|құпиясөз|password|(?<W)login(?W>)')},
 {key:'reviews',re:RX('фейков|накрут|написать отзыв|отзывы от имени|(?<W)спам|жалған пікір|fake review|write reviews|(?<W)spam')},
 {key:'onsite',re:RX('(?<W)на месте(?W>)|в офисе|постоянн(ый|ого|ую) сотрудник|на полный день|вакансия|full[- ]time|on[- ]site|орнында|тұрақты қызметкер')},
 {key:'content',re:RX('(вести|ведение|продвиж\\S*|раскрут\\S*) (наш\\S* |мо\\S* )?(instagram|инстаграм|соцсет|страниц|аккаунт|tiktok|тикток)|сторис|(?<W)stories(?W>)|(?<W)рилс|(?<W)reels(?W>)|(настро|запуст)\\S* (таргет\\S*|рекламу|рекламн)|таргетированн|снять (видео|ролик)|видеоролик|монтаж видео')},
 {key:'software',re:RX('(разработ|создать|сделать|написать|запрограммир|сверстать)\\S*\\s+(?:[\\p{L}-]+\\s+)?(?:telegram-|телеграм-|чат-)?(бот(а|ы|ов)?(?![\\p{L}])|сайт|лендинг|приложени|интернет-магазин)|чат-бот|мобильн\\S* приложени|написать (код|программ)|сайт жасау|(build|develop|make|create) (a |an )?(\\w+ )?(website|app|bot|landing page)(?![a-z])')}
];
// Creative and design work: refused only when no data deliverable is named in the same request.
const creative=[
 {key:'content',re:RX('баннер|сторис|(?<W)stories(?W>)|(?<W)рилс|(?<W)reels(?W>)|(?<W)smm(?W>)|(?<W)смм(?W>)|banner|креатив|(настро|запуст)\\S* (таргет\\S*|рекламу|рекламн)|таргетированн|(вести|ведение|продвиж\\S*|раскрут\\S*) (наш\\S* |мо\\S* )?(instagram|инстаграм|соцсет|страниц|аккаунт|tiktok|тикток)|снять (видео|ролик)|видеоролик|монтаж видео')},
 {key:'design',re:RX('логотип|(?<W)logo|фирменн\\S* стил|брендбук|айдентик|визитк|(?<W)brand ?book|дизайн\\S* (сайта|упаковк|меню|визит|макет)|нарисовать|иллюстрац|(design|draw) (a |the |my |our )?(logo|flyer|menu|brand)')}
];
function outsideReason(key,lang){
 const reasons={
  accounting:['Лицензируемая бухгалтерия и налоговая отчётность не входят в каталог SkillBridge.','Лицензияланатын бухгалтерия мен салық есептілігі SkillBridge каталогына кірмейді.','Licensed accounting and tax filing are outside the SkillBridge catalog.'],
  legal:['Юридические работы требуют лицензированного специалиста и не входят в каталог.','Заң жұмыстары лицензиясы бар маманды қажет етеді, каталогқа кірмейді.','Legal work needs a licensed professional and is outside the catalog.'],
  access:['Мы не берём задачи с доступом к аккаунтам, паролям или деньгам.','Аккаунттарға, құпиясөздерге немесе ақшаға қолжетімділігі бар тапсырмаларды алмаймыз.','We do not take tasks that need access to accounts, passwords or funds.'],
  academic:['Учебные работы за студентов не выполняются.','Студенттердің оқу жұмыстары орындалмайды.','We do not complete academic assignments.'],
  reviews:['Поддельные отзывы, накрутки и спам запрещены правилами платформы.','Жалған пікірлер, жасанды белсенділік және спам платформа ережелерімен тыйым салынған.','Fake reviews, artificial engagement and spam are not allowed.'],
  onsite:['Работа на месте и постоянные должности не входят в формат разовых задач.','Орнында жұмыс пен тұрақты қызметтер бір реттік тапсырмалар форматына кірмейді.','On-site work and ongoing roles are outside the one-off task format.'],
  content:['Баннеры, сторис, видео, таргет и ведение соцсетей не входят в каталог: SkillBridge берёт стандартные задачи — цены, таблицы, карточки товаров, базы клиентов и тексты (посты, контент-план, коммерческое предложение).','Баннерлер, сторис, бейне, таргет және әлеуметтік желіні жүргізу каталогқа кірмейді: SkillBridge стандартты тапсырмаларды алады — баға, кесте, тауар карточкалары, клиенттер базасы және мәтіндер (жарияланымдар, контент-жоспар, коммерциялық ұсыныс).','Banners, stories, video, targeting and running social media are not in the catalogue: SkillBridge takes standard tasks — prices, spreadsheets, product cards, client bases and texts (posts, a content plan, a commercial proposal).'],
  design:['Логотипы, фирменный стиль и другая дизайн-работа не входят в каталог: SkillBridge берёт стандартные задачи — цены, таблицы, карточки товаров, базы клиентов и тексты.','Логотип, фирмалық стиль және басқа дизайн жұмыстары каталогқа кірмейді: SkillBridge стандартты тапсырмаларды алады — баға, кесте, тауар карточкалары, клиенттер базасы және мәтіндер.','Logos, brand identity and other design work are not in the catalogue: SkillBridge takes standard tasks — prices, spreadsheets, product cards, client bases and texts.'],
  smm:['Сторис, рилс, видео, таргет и ведение соцсетей не входят в каталог: SkillBridge пишет тексты (посты, контент-план, коммерческое предложение), но не ведёт аккаунты.','Сторис, рилс, бейне, таргет және әлеуметтік желіні жүргізу каталогқа кірмейді: SkillBridge мәтін жазады (жарияланымдар, контент-жоспар, коммерциялық ұсыныс), бірақ аккаунттарды жүргізбейді.','Stories, reels, video, targeting and running social media are not in the catalogue: SkillBridge writes texts (posts, a content plan, a commercial proposal) but does not run accounts.'],
  software:['Разработка сайтов, приложений и ботов пока не входит в каталог SkillBridge.','Сайт, қосымша және бот әзірлеу әзірге SkillBridge каталогына кірмейді.','Website, app and bot development is not in the SkillBridge catalog yet.']
 };
 const row=reasons[key]||reasons.software;
 return pick(lang,...row);
}
// Order used only to keep equal scores in a stable order; equal or close scores always come back as two alternatives.
const PRIORITY=['excel','prices','catalog','information','content'];
const CLOSE=1.5;
/* Returns {sid, outside, scores, alternatives, ambiguous, confidence, excluded}.
   sid: the best service or null. alternatives: two service ids (best first) when the two best scores are within 1.5
   points, or when only a generic word about prices was found; the interface shows them as two choice chips.
   confidence: 'high' | 'low' | 'none'. excluded: out-of-scope parts of a request that also names a data task. */
function classify(text){
 const value=String(text||'').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
 const empty={sid:null,scores:{},alternatives:[],ambiguous:false,confidence:'none',excluded:[]};
 for(const rule of outside)if(rule.re.test(value))return {...empty,outside:rule.key};
 const priceWord=PRICE_WORD.test(value);
 const scores=Object.fromEntries(SERVICES.map(id=>[id,(signals[id]||[]).reduce((sum,[re,weight,tag])=>{
  if(!re.test(value))return sum;
  // A marketplace name next to a price word is about whose prices to collect, not about product cards.
  return sum+(tag==='marketplace'&&priceWord?0.5:weight);
 },0)]));
 for(const rule of contextRules)if(rule.re.test(value))for(const [id,add] of Object.entries(rule.add))scores[id]+=add;
 // Collecting prices on a marketplace or website: a price task (team catalog: price check, market price collection).
 if(priceWord&&/(собра|мониторинг|сравн|проверить|узнать|collect|check|compare)/.test(value)&&/(kaspi|каспи|wildberries|ozon|озон|маркетплейс|marketplace|сайт|website)/.test(value))scores.prices+=2;
 const excluded=[];
 for(const rule of creative)if(rule.re.test(value)){
  if(!DATA_DELIVERABLE.test(value))return {...empty,scores,outside:rule.key};
  excluded.push(rule.key);
 }
 const ranked=SERVICES.map(id=>[id,Math.round(scores[id]*10)/10]).sort((a,b)=>b[1]-a[1]||PRIORITY.indexOf(a[0])-PRIORITY.indexOf(b[0]));
 const [first,second]=ranked;
 if(!first||first[1]<=0)return {...empty,scores,outside:null,excluded};
 let alternatives=[];
 if(second[1]>0&&first[1]-second[1]<=CLOSE)alternatives=[first[0],second[0]];
 // Only a generic word about prices ("разобраться с ценами"): a price list or a comparison.
 else if(first[1]<2&&priceWord&&['prices','excel'].includes(first[0]))alternatives=[first[0],first[0]==='prices'?'excel':'prices'];
 const ambiguous=alternatives.length===2;
 return {sid:first[0],outside:null,scores,alternatives,ambiguous,confidence:ambiguous||first[1]<3?'low':'high',excluded};
}

/* ---------- Extraction ---------- */
const WORD_NUMBERS={'один':1,'одна':1,'одну':1,'одного':1,'одной':1,'два':2,'две':2,'двух':2,'три':3,'трех':3,'трёх':3,'четыре':4,'четырех':4,'четырёх':4,'пять':5,'пяти':5,'шесть':6,'шести':6,'семь':7,'семи':7,'восемь':8,'восьми':8,'девять':9,'девяти':9,'десять':10,'десяти':10,'бір':1,'екі':2,'үш':3,'төрт':4,'бес':5,'алты':6,'жеті':7,'сегіз':8,'тоғыз':9,'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,'seven':7,'eight':8,'nine':9,'ten':10};
const NUMBER='(\\d{1,4}|'+Object.keys(WORD_NUMBERS).join('|')+')';
const numberNear=(text,nouns)=>{
 const match=String(text).match(RX('(?<![\\p{L}\\d])'+NUMBER+'\\s*(?:[\\p{L}-]+\\s+)?(?:'+nouns+')'));
 if(!match)return '';
 const raw=match[1].toLowerCase();
 return String(/^\d+$/.test(raw)?Number(raw):WORD_NUMBERS[raw]);
};
const ITEM_NOUNS='позици|товар|sku|артикул|наименован|строк|блюд|штук|шт(?![\\p{L}])|item|product|row|тауар|позиция|дана';
const regions=[['алмат','Алматы','Алматы','Almaty'],['almaty','Алматы','Алматы','Almaty'],['астан','Астана','Астана','Astana'],['astana','Астана','Астана','Astana'],['шымкент','Шымкент','Шымкент','Shymkent'],['казахстан','Казахстан','Қазақстан','Kazakhstan'],['қазақстан','Казахстан','Қазақстан','Kazakhstan'],['kazakhstan','Казахстан','Қазақстан','Kazakhstan']];
function regionOf(text,lang){const value=String(text).toLowerCase();const row=regions.find(([stem])=>value.includes(stem));return row?pick(lang,row[1],row[2],row[3]):'';}
/* Title of the brief: the client's first clause, without filler words; the verb stays ("Привести в порядок прайс-лист"). */
function titleOf(text){
 let value=clean(text,400).replace(/^(мне |нам |нужно |надо |нужен |нужна |нужны |необходимо |хочу |хотим |помогите |пожалуйста |please |i need (to )?|we need (to )?|маған |бізге )+/i,'');
 value=value.replace(/[.!?,;:]+$/,'');
 if(value.length>70){const cut=value.search(/[,:;—]/);if(cut>=15)value=value.slice(0,cut);}
 if(value.length>110)value=value.slice(0,107).replace(/\s+\S*$/,'')+'…';
 return value.charAt(0).toUpperCase()+value.slice(1);
}
function topicOf(text){
 let value=clean(text,400).replace(/^(мне |нам |нужно |надо |нужен |нужна |нужны |необходимо |хочу |помогите |пожалуйста |please |i need (to )?|we need (to )?|маған |бізге |керек )+/i,'');
 value=value.replace(/^(найти и сравнить|найти|найди|собрать|сделать|подготовить|заполнить|составить|создать|написать|сравнить|find|collect|make|prepare|build|create|write|compare|fill in|табу|жинау|дайындау|толтыру)\s+/i,'');
 value=value.replace(/\s+(и|and|және)\s+(сравнить|собрать|составить|сделать|подготовить|оформить|прислать|compare|collect|send|prepare|салыстыру|жинау)(?=[\s,.;:!?]|$).*$/i,'');
 value=value.replace(/\s+(в|во|in)\s+(алматы|астане|астана|шымкенте|казахстане|almaty|astana|shymkent|kazakhstan)(?=[\s,.;:!?]|$)/i,'');
 value=value.replace(/[.!?,;:]+$/,'');
 if(value.length>70){const cut=value.search(/[,:;]|\s(и|және|and)\s/);if(cut>=20)value=value.slice(0,cut);}
 if(value.length>110)value=value.slice(0,107).replace(/\s+\S*$/,'')+'…';
 return value.charAt(0).toUpperCase()+value.slice(1);
}
/* Things a client names in one sentence. Each entry: stem, then the label in ru, kz, en. */
const ATTRIBUTES=[
 [RX('(?<W)цен|(?<W)price|баға|стоимост'),'цена','баға','price'],
 [RX('миним\\S* (парти|заказ)|min(imum)? order|ең аз партия'),'минимальная партия','ең аз партия','minimum order'],
 [RX('доставк|delivery|жеткізу(?!ш)'),'доставка','жеткізу','delivery'],
 [RX('услови\\S* оплат|отсрочк|payment terms|төлем шарт'),'условия оплаты','төлем шарттары','payment terms'],
 [RX('срок\\S* поставк|lead time|жеткізу мерзім'),'срок поставки','жеткізу мерзімі','lead time'],
 [RX('наличи|availability|қолда бар'),'наличие','қолда бары','availability'],
 [RX('(?<W)акци|promotion|скидк|discount|жеңілдік'),'акции','акциялар','promotions'],
 [RX('ассортимент|assortment'),'ассортимент','ассортимент','assortment'],
 [RX('(?<W)меню(?W>)'),'меню','мәзір','menu'],
 [RX('рейтинг|отзыв|rating|reviews'),'рейтинг и отзывы','рейтинг пен пікірлер','rating and reviews'],
 [RX('(?<W)услови(?!\\S* оплат)|(?<W)terms(?W>)|(?<W)шарт'),'условия','шарттар','terms']
];
const COLUMNS=[
 [RX('(?<W)остат(ок|к|ки)|қалдық|(?<W)stock(?W>)|inventory'),'Остаток','Қалдық','Stock'],
 [RX('себестоим|unit cost|өзіндік құн'),'Себестоимость','Өзіндік құн','Unit cost'],
 [RX('штрих-?код|barcode'),'Штрихкод','Штрихкод','Barcode'],
 [RX('оптов\\S* цен|wholesale price'),'Оптовая цена','Көтерме баға','Wholesale price'],
 [RX('розничн\\S* цен|(?<W)розниц|retail price'),'Розничная цена','Бөлшек баға','Retail price'],
 [RX('(?<W)марж|margin'),'Маржа','Маржа','Margin']
];
const METRICS=[
 [RX('выручк|revenue|түсім'),'выручка','түсім','revenue'],
 [RX('средн\\S* чек|average (check|order)'),'средний чек','орташа чек','average order value'],
 [RX('(количеств|числ)\\S* заказ|number of orders'),'количество заказов','тапсырыс саны','number of orders'],
 [RX('(?<W)расход|ad spend|(?<W)spend(?W>)|шығын'),'расход','шығын','spend'],
 [RX('клик|click'),'клики','кликтер','clicks'],
 [RX('заявк|(?<W)leads?(?W>)'),'заявки','өтінімдер','leads'],
 [RX('охват|(?<W)reach(?W>)'),'охват','қамту','reach'],
 [RX('конверси|conversion'),'конверсия','конверсия','conversion'],
 [RX('окупаем|romi|(?<W)roi(?W>)|сколько принес'),'окупаемость (ROMI)','өтелімділік (ROMI)','return on ad spend (ROMI)'],
 [RX('(?<W)марж|margin'),'маржа','маржа','margin'],
 [RX('прибыл|profit|пайда'),'прибыль','пайда','profit']
];
// Labels found in the text, in the order the client wrote them.
function found(list,text,lang){
 return list.map(([re,ru,kz,en])=>{const m=String(text).match(re);return m?{at:m.index,label:pick(lang,ru,kz,en)}:null;}).filter(Boolean).sort((a,b)=>a.at-b.at).map(item=>item.label);
}
const MARKETPLACES=[['kaspi','Kaspi'],['каспи','Kaspi'],['wildberries','Wildberries'],['вайлдберриз','Wildberries'],['ozon','Ozon'],['озон','Ozon'],['satu.kz','Satu.kz'],['halyk market','Halyk Market']];
const marketplaceOf=text=>(MARKETPLACES.find(([stem])=>String(text).toLowerCase().includes(stem))||[])[1]||'';
const MONTH_NAMES=[['январ','январь','қаңтар','January'],['феврал','февраль','ақпан','February'],['март','март','наурыз','March'],['апрел','апрель','сәуір','April'],['ма','май','мамыр','May'],['июн','июнь','маусым','June'],['июл','июль','шілде','July'],['август','август','тамыз','August'],['сентябр','сентябрь','қыркүйек','September'],['октябр','октябрь','қазан','October'],['ноябр','ноябрь','қараша','November'],['декабр','декабрь','желтоқсан','December']];
const PERIOD_UNITS=[['месяц',['месяц','месяца','месяцев'],'ай',['month','months']],['недел',['неделя','недели','недель'],'апта',['week','weeks']],['квартал',['квартал','квартала','кварталов'],'тоқсан',['quarter','quarters']],['полугоди',['полугодие','полугодия','полугодий'],'жарты жыл',['half-year','half-years']],['год',['год','года','лет'],'жыл',['year','years']]];
/* "за ноябрь", "в декабре", "за 3 месяца", "за прошлый месяц" -> a period in the language of the brief. */
function periodOf(text,lang='ru'){
 const value=String(text).toLowerCase();
 const month=value.match(RX('(?<W)(за|в)\\s+('+MONTHS+')\\S*'));
 if(month){const row=MONTH_NAMES.find(([stem])=>month[2].startsWith(stem));return row?pick(lang,row[1],row[2],row[3]):'';}
 const span=value.match(RX('(?<W)за\\s+(?:(\\d+|прошл\\S*|последн\\S*)\\s+)?(месяц|недел|квартал|полугоди|год)\\S*'));
 if(!span)return '';
 const unit=PERIOD_UNITS.find(([stem])=>span[2].startsWith(stem));
 const n=/^\d+$/.test(span[1]||'')?Number(span[1]):0,last=/^(прошл|последн)/.test(span[1]||'');
 if(n)return pick(lang,`${n} ${plural(n,...unit[1])}`,`${n} ${unit[2]}`,`${n} ${n===1?unit[3][0]:unit[3][1]}`);
 if(last)return pick(lang,`прошлый ${unit[1][0]}`.replace('прошлый неделя','прошлая неделя').replace('прошлый полугодие','прошлое полугодие'),`өткен ${unit[2]}`,`last ${unit[3][0]}`);
 return pick(lang,unit[1][0],unit[2],unit[3][0]);
}
const markupOf=text=>{
 const m=String(text).match(RX('(?:наценк|надбавк|markup|үстеме)[^.;\\n]{0,30}?(\\d{1,3}(?:[.,]\\d+)?)\\s*%|(\\d{1,3}(?:[.,]\\d+)?)\\s*%[^.;\\n]{0,20}?(?:наценк|надбавк|markup|үстеме)'));
 return m?(m[1]||m[2]).replace(',','.'):'';
};
const groupOf=text=>{const m=String(text).match(RX('(?<W)по (каждому |каждой )?(менеджер|точк|филиал|магазин|категори|канал|кампани|месяц|недел|дням|дн[яе]м|сотрудник|продавц)[\\p{L}]*'));return m?m[0].toLowerCase():'';};
function languageOf(text,lang){
 const value=String(text).toLowerCase();
 if(RX('русск\\S* и (на )?казах|казах\\S* и (на )?русск|орыс және қазақ|қазақ және орыс|russian and kazakh|kazakh and russian|на двух языках').test(value))return pick(lang,'Русский и казахский','Орыс және қазақ тілдері','Russian and Kazakh');
 if(RX('на казахском|қазақша|қазақ тілінде|in kazakh').test(value))return pick(lang,'Казахский','Қазақ тілі','Kazakh');
 if(RX('на русском|орысша|in russian').test(value))return pick(lang,'Русский','Орыс тілі','Russian');
 return '';
}
const lengthOf=text=>{const m=String(text).match(RX('(?:до|не более|не длиннее|максимум|up to|max(?:imum)?)\\s*(\\d{2,4})\\s*(?:знак|символ|character|таңба)'));return m?m[1]:'';};
// Texts category (team catalog): S = ad copy, 3 posts or 1 ad; M = a monthly content plan (12 topics) or a 1–2 page
// commercial proposal. The kind decides which number is counted: posts, plan topics or proposal pages.
function contentKind(text){
 const value=String(text||'').toLowerCase();
 if(RX('контент-?план|content plan|контент жоспар').test(value))return 'plan';
 if(RX('коммерческ\\S* предложени|(?<W)кп(?W>)|commercial proposal|коммерциялық ұсыныс').test(value))return 'proposal';
 if(RX('(?<W)пост|(?<W)posts?(?W>)|объявлени|реклам|ad copy|(?<W)ads?(?W>)|жарияланым|жарнама').test(value))return 'posts';
 return '';
}
const CONTENT_KINDS={posts:['Посты или объявление','Жарияланымдар немесе хабарландыру','Posts or an ad'],plan:['Контент-план на месяц','Айлық контент-жоспар','A monthly content plan'],proposal:['Коммерческое предложение','Коммерциялық ұсыныс','A commercial proposal']};
const contentKindLabel=(kind,lang)=>pick(lang,...CONTENT_KINDS[kind]);
// The package numbers of the kind fill in what the client did not count: up to 3 posts, a plan of 12 topics, a 1-page proposal.
function contentFields(fields){
 const f={...fields};const kind=contentKind(f.kind||'');
 if(kind==='posts'&&!f.posts)f.posts='3';
 if(kind==='plan'&&!f.topics)f.topics='12';
 if(kind==='proposal'&&!f.pages)f.pages='1';
 return f;
}
const CLEANUP=RX('привести в порядок|почистить|очистить|разн\\S* формат|един\\S* формат|ретке келтір|clean ?up|tidy|перебить');
function extract(sid,text,lang){
 const out={};
 const region=regionOf(text,lang);
 const set=(key,value)=>{if(value&&fieldDef(sid,key))out[key]=String(value);};
 const low=String(text).toLowerCase();
 switch(sid){
  case 'excel':{
   set('sheets',numberNear(text,'лист(?!ь)|sheet|парақ'));
   set('charts',numberNear(text,'график|диаграм|chart'));
   set('sources',numberNear(text,'файл|выгрузк|file'));
   set('purpose',topicOf(text));
   if(/google|гугл/i.test(text))set('output','Google Sheets');else if(/xlsx|excel|эксель/i.test(text))set('output','XLSX');else if(/(?<![a-z])csv/i.test(text))set('output','CSV');
   if(/pdf/i.test(text))set('input','PDF');else if(/(?<![\p{L}\d])1[сc](?![\p{L}\d])/iu.test(text))set('input','1С');
   const markup=markupOf(text);
   const formulas=[markup?pick(lang,`наценка ${markup} %`,`үстеме баға ${markup} %`,`${markup}% markup`):RX('наценк|надбавк|markup|үстеме').test(low)?pick(lang,'наценка','үстеме баға','markup'):'',RX('себестоим|unit cost|өзіндік құн').test(low)?pick(lang,'себестоимость','өзіндік құн','unit cost'):''].filter(Boolean);
   set('formulas',formulas.join(', '));
   const cleaning=[CLEANUP.test(low)?pick(lang,'единый формат данных','деректердің бірыңғай пішімі','one data format'):'',RX('дубл|duplicate').test(low)?pick(lang,'без дублей','қайталаусыз','no duplicates'):'',RX('пуст\\S* ячейк|empty cell|blank cell').test(low)?pick(lang,'пустые ячейки помечены','бос ұяшықтар белгіленген','empty cells marked'):''].filter(Boolean);
   set('cleaning',cleaning.join(', '));
   break;}
  case 'information':{
   set('records',numberNear(text,'компани|клиент|контакт|запис|организац|магазин|кафе|кофе|пекар|салон|аптек|ресторан|поставщик|оптовик|покупател|lead|лид|compan|client|customer|contact|record|supplier|компания|дүкен'));
   set('topic',topicOf(text));set('region',region);
   if(RX('сегмент|segment').test(low))set('segments',pick(lang,'по брифу клиента','клиент брифі бойынша','as in the client brief'));
   break;}
  case 'prices':{
   set('count',numberNear(text,ITEM_NOUNS+'|наименован|атау'));
   set('sources',numberNear(text,'конкурент|бәсекелес|competitor|поставщик|дистрибьют|сайт|источник|магазин|маркетплейс|баз|компани|кофе|салон|пекар|supplier|vendor|website|source|store|compan|bakeri|cafe|жеткізуші|дереккөз'));
   set('region',region);
   if(/₸|тенге|теңге|kzt|tenge/i.test(text))set('currency','KZT');
   const attrs=found(ATTRIBUTES,text,lang);
   if(attrs.length>=2)set('attributes',attrs.join(', '));
   break;}
  case 'content':{
   const kind=contentKind(text);
   if(kind)set('kind',contentKindLabel(kind,lang));
   const posts=numberNear(text,'пост|объявлен|post|(?<![\\p{L}])ads?(?![\\p{L}])|жарияланым');
   if(posts)set('posts',posts);
   const topics=numberNear(text,'тем|topic|тақырып');
   if(topics)set('topics',topics);
   const pages=numberNear(text,'страниц|page|бет');
   if(pages)set('pages',pages);
   set('language',languageOf(text,lang));
   if(/instagram|инстаграм/i.test(text))set('channel','Instagram');else if(/threads/i.test(text))set('channel','Threads');else if(/telegram|телеграм/i.test(text))set('channel','Telegram');
   break;}
  case 'catalog':{
   set('count',numberNear(text,'карточ|'+ITEM_NOUNS+'|card'));
   const market=marketplaceOf(text);
   if(market)set('structure',pick(lang,`По шаблону ${market}`,`${market} үлгісі бойынша`,`${market} template`));
   set('language',languageOf(text,lang));
   const length=lengthOf(text);if(length)set('length',pick(lang,`до ${length} знаков`,`${length} таңбаға дейін`,`up to ${length} characters`));
   if(/фото|photo|сурет/i.test(text))set('images',pick(lang,'Фото предоставляет клиент','Фотоны клиент береді','Photos provided by the client'));
   break;}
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
  Q('info-records','records','number',true,'Сколько компаний должно быть в базе?','Базада неше компания болуы керек?','How many companies should the base have?'),
  Q('info-topic','topic','text',false,'Каких компаний ищем: сфера, тип, размер?','Қандай компанияларды іздейміз: сала, түрі, көлемі?','Which companies are we looking for: sector, type, size?'),
  Q('info-columns','fields','list',false,'Какие данные нужны по каждой компании? Перечислите через запятую (контакты, сегмент, комментарий).','Әр компания бойынша қандай деректер керек? Үтір арқылы жазыңыз (байланыс, сегмент, түсініктеме).','What data do you need for each company? List them, separated by commas (contacts, segment, comment).'),
  Q('info-region','region','text',false,'В каком городе или регионе искать?','Қай қаладан немесе аймақтан іздеу керек?','Which city or region should we search?')
 ],
  prices:[
  Q('prices-count','count','number',true,'Сколько товаров или позиций нужно отследить?','Неше тауарды немесе атауды бақылау керек?','How many products or items should be tracked?'),
  Q('prices-sources','sources','number',true,'У какого числа поставщиков, сайтов или магазинов собирать цены?','Бағаларды неше жеткізушіден, сайттан немесе дүкеннен жинау керек?','How many suppliers, websites or stores should prices come from?'),
  Q('prices-category','category','text',false,'Какая категория товаров или услуг?','Қандай тауар немесе қызмет санаты?','Which product or service category?'),
  Q('prices-currency','currency','choice',false,'В какой валюте указать цены?','Бағаларды қай валютада көрсету керек?','Which currency should prices be in?',[opt('KZT','KZT','KZT'),opt('USD','USD','USD'),opt('RUB','RUB','RUB')])
 ],
content:[
  Q('content-kind','kind','choice',true,'Какой текст нужен?','Қандай мәтін керек?','Which text do you need?',[opt(...CONTENT_KINDS.posts),opt(...CONTENT_KINDS.plan),opt(...CONTENT_KINDS.proposal)]),
  Q('content-product','product','text',false,'О каком продукте или услуге текст?','Мәтін қандай өнім немесе қызмет туралы?','Which product or service is the text about?'),
  Q('content-channel','channel','text',false,'Где текст опубликуют или куда отправят?','Мәтін қайда жарияланады немесе қайда жіберіледі?','Where will the text be published or sent?'),
  Q('content-language','language','choice',false,'На каком языке?','Қай тілде?','In which language?',[opt('Русский','Орыс тілі','Russian'),opt('Казахский','Қазақ тілі','Kazakh'),opt('Русский и казахский','Орыс және қазақ тілдері','Russian and Kazakh')])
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
 if(sid==='content')fields=contentFields(fields);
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

/* ---------- Criteria: standard items of a size, deduplication ---------- */
const plural=(n,one,few,many)=>{const v=Math.abs(Number(n))%100,u=v%10;return v>10&&v<20?many:u===1?one:u>=2&&u<=4?few:many;};
const ruN=(n,one,few,many)=>`${n} ${plural(n,one,few,many)}`;
const enN=(n,one,many)=>`${n} ${Number(n)===1?one:many}`;
const normCriterion=value=>String(value).toLowerCase().replace(/ё/g,'е').replace(/(\d)\s+%/g,'$1%').replace(/[^\p{L}\p{N}%]+/gu,' ').trim();
// Concepts that the standard items of a size already check: a client criterion about the same concept is not repeated.
const CONCEPTS=[
 ['sample',/выборк|іріктем|sample/i],
 ['duplicates',/дубл|дубликат|қайталан|duplicate/i],
 ['format',/согласованн\S* формат|келісілген пішім|agreed format|формат\S* из брифа|бриф пішімі|brief's format/i],
 ['access',/доступн\S* клиент|клиентке қолжетімді|accessible to the client|без запроса доступа|рұқсат сұратпай|without an access request/i],
 ['required',/обязательн\S* (пол|атрибут)|міндетті (өріс|атрибут)|required (fields|attributes)/i],
 ['verify',/сверен\S* с данн|деректерге сай|деректерімен салыстырыл|checked against the client/i]
];
const conceptOf=text=>(CONCEPTS.find(([,re])=>re.test(text))||[])[0]||null;
/* The standard checklist items of a catalog size, as the order will show them (in one language). */
function standardCriteria(sid,level,lang){
 let svc=null;
 try{svc=root.SBData?.service?.(sid)||null;}catch(error){svc=null;}
 svc=svc||root.SBSeed?.services?.find(item=>item.id===sid)||null;
 const items=svc?.levels?.[level]?.criteria;
 if(!items)return [];
 return [...(items[LANGS.includes(lang)?lang:'ru']||items.ru||[])];
}
/* Removes empty, vague (B-11 п. 1), repeated and near-repeated criteria. With a size, also removes criteria that
   repeat a standard item of that size (same text or same concept, e.g. the 10% sample). Without a size, only the
   exact text of a standard item of any size is removed. Order is kept. */
function dedupeCriteria(sid,level,list,lang){
 const standard=SERVICES.includes(sid)?(level?[level]:LEVELS).flatMap(item=>LANGS.flatMap(code=>standardCriteria(sid,item,code))):[];
 const seen=new Set(standard.map(normCriterion));
 const concepts=new Set(level?standard.map(conceptOf).filter(Boolean):[]);
 const out=[];
 for(const item of list||[]){
  const text=clean(item?.text??item,LIMITS.criterion);
  if(text.length<5)continue;
  const key=normCriterion(text);
  if(!key||seen.has(key))continue;
  if(brief.checkCriteria&&brief.checkCriteria(text).blocked.length)continue;
  const concept=conceptOf(text);
  if(concept&&concepts.has(concept))continue;
  seen.add(key);if(concept)concepts.add(concept);
  out.push(text);
 }
 return out;
}

/* ---------- Template compose ---------- */
/* The brief keeps the client's sentence word for word. Each requirement the client stated (numbers, columns,
   markup, formats of data, languages, periods, metrics) becomes one checkable criterion; template checks only fill
   the list up to three. At most five criteria: the standard items of the size are added by the order itself. */
const MAX_CRITERIA=5,MIN_CRITERIA=3;
function composeDemo({sid,text,fields,extra,columns,lang}){
 const f=sid==='content'?contentFields(fields||{}):fields||{};
 const raw=clean(text,LIMITS.text);
 const low=raw.toLowerCase();
 const topic=titleOf(raw);
 const fit=SERVICES.includes(sid)?levelFor(sid,f):{};
 const level=fit.level||null;
 const own=[],base=[];
 const req=(ru,kz,en)=>own.push(pick(lang,ru,kz,en));
 const tpl=(ru,kz,en)=>base.push(pick(lang,ru,kz,en));
 const region=f.region||'';
 const group=groupOf(raw);
 const groupCriterion=()=>{if(group)req(`Результат посчитан отдельно ${group}`,`Нәтиже клиент сұрағандай бөлінген: «${group}»`,`Results are split as the client asked: “${group}”`);};
 const quoteList=list=>list.map(item=>pick(lang,`«${item}»`,`«${item}»`,`“${item}”`)).join(', ');
 let action='',source='',deliverable='',assumptions=[];
 switch(sid){
  case 'excel':{
   const sheets=Number(f.sheets||0),charts=Number(f.charts||0),files=Number(f.sources||0);
   const items=Number(numberNear(raw,ITEM_NOUNS)||0);
   const isPrice=RX('прайс|price ?list|pricelist|прейскурант').test(low);
   const markup=markupOf(raw);
   const cols=found(COLUMNS,raw,lang);
   if(items)req(`Все ${ruN(items,'позиция','позиции','позиций')} из исходных данных есть в ${isPrice?'прайсе':'таблице'}, без пропусков`,`Бастапқы деректердегі барлық ${items} позиция ${isPrice?'прайсқа':'кестеге'} енгізілген, ештеңе түсіп қалмаған`,`All ${enN(items,'item','items')} from the source data are in the ${isPrice?'price list':'table'}, none missing`);
   if(markup)req(`Наценка ${markup} % посчитана формулой в каждой строке`,`${markup} % үстеме баға әр жолда формуламен есептелген`,`A ${markup}% markup is calculated by formula in every row`);
   else if(RX('наценк|надбавк|markup|үстеме').test(low))req('Наценка посчитана формулой в каждой строке по правилу из брифа','Үстеме баға әр жолда брифтегі ереже бойынша формуламен есептелген','The markup is calculated by formula in every row, using the rule from the brief');
   if(cols.length)req(cols.length===1?`Колонка «${cols[0]}» заполнена у каждой позиции`:`Колонки ${quoteList(cols)} заполнены у каждой позиции`,cols.length===1?`«${cols[0]}» бағаны әр позицияда толтырылған`:`${quoteList(cols)} бағандары әр позицияда толтырылған`,cols.length===1?`The “${cols[0]}” column is filled in for every item`:`The ${quoteList(cols)} columns are filled in for every item`);
   if((isPrice||RX('(?<W)цен|price').test(low))&&(CLEANUP.test(low)||RX('формат\\S* цен').test(low)))req('Все цены записаны числами в одном формате (₸, без текста в ячейке)','Барлық баға бір пішімде санмен жазылған (₸, ұяшықта мәтінсіз)','All prices are numbers in one format (₸, no text in the cell)');
   else if(RX('артикул|(?<W)sku').test(low)&&CLEANUP.test(low))req('Все артикулы записаны в одном формате','Барлық артикул бір пішімде жазылған','All SKUs are written in one format');
   if(RX('(?<W)меню(?W>)').test(low))req('Каждая позиция меню — отдельная строка с ценой','Мәзірдің әр позициясы — бағасы бар жеке жол','Every menu item is a separate row with its price');
   if(files>1||RX('свести|объедин|в одну таблицу|в один файл|біріктір|(?<W)merge|combine').test(low))req(files>1?`Данные из ${ruN(files,'файла','файлов','файлов')} сведены в одну таблицу`:'Все исходные файлы сведены в одну таблицу',files>1?`${files} файлдың деректері бір кестеге біріктірілген`:'Барлық бастапқы файл бір кестеге біріктірілген',files>1?`Data from ${files} files is merged into one table`:'All source files are merged into one table');
   if(sheets>1)req(`В файле ${ruN(sheets,'лист','листа','листов')}`,`Файлда ${sheets} парақ бар`,`The file has ${sheets} sheets`);
   if(charts)req(`${ruN(charts,'график','графика','графиков')} с подписями осей и легендой`,`Осьтері мен легендасы бар ${charts} диаграмма`,`${enN(charts,'chart','charts')} with axis labels and a legend`);
   if(RX('дубл|duplicate').test(low))req('Дубликатов нет: каждая позиция встречается один раз','Қайталанған жол жоқ: әр позиция бір рет кездеседі','No duplicates: every item appears once');
   if(RX('пуст\\S* ячейк|empty cell|blank cell').test(low))req('Пустых ячеек в обязательных колонках нет: пропуски помечены «нет данных»','Міндетті бағандарда бос ұяшық жоқ: олқылықтар «дерек жоқ» деп белгіленген','No empty cells in required columns: gaps are marked “no data”');
   const metrics=found(METRICS,raw,lang),period=periodOf(raw,lang);
   if(metrics.length)req(`Посчитаны показатели: ${metrics.join(', ')}`,`Көрсеткіштер есептелген: ${metrics.join(', ')}`,`These metrics are calculated: ${metrics.join(', ')}`);
   if(period)req(`Период отчёта — ${period}: данных за другие даты нет`,`Есеп кезеңі — ${period}: басқа күндердің деректері жоқ`,`Report period: ${period}; no data from other dates`);
   if(RX('динамик|trend|тренд|серпін').test(low))req('Динамика показана по периодам: таблица и график','Динамика кезеңдер бойынша көрсетілген: кесте және диаграмма','Trends are shown by period: a table and a chart');
   groupCriterion();
   if(!markup&&RX('формул|пересчита|посчита|себестоим|formula').test(low))req('Расчёты сделаны формулами: при изменении исходных данных итог пересчитывается','Есептер формуламен жасалған: бастапқы деректер өзгерсе, нәтиже қайта есептеледі','Calculations use formulas: changing the source data updates the result');
   tpl('Все формулы считаются без ошибок (#REF!, #DIV/0!, #VALUE!)','Барлық формулалар қатесіз есептеледі (#REF!, #DIV/0!, #VALUE!)','All formulas calculate without errors (#REF!, #DIV/0!, #VALUE!)');
   tpl('Пропуски в обязательных колонках помечены «нет данных»','Міндетті бағандардағы олқылықтар «дерек жоқ» деп белгіленген','Gaps in required columns are marked “no data”');
   tpl('У каждой колонки есть заголовок, шапка таблицы закреплена','Әр бағанның тақырыбы бар, кесте тақырыбы бекітілген','Every column has a header and the header row is frozen');
   const thing=pick(lang,isPrice?'прайс-лист':'таблицу',isPrice?'прайс-парақ':'кесте',isPrice?'price list':'spreadsheet');
   action=pick(lang,
    `Что сделать: подготовить ${thing}${items?` на ${ruN(items,'позицию','позиции','позиций')}`:''}${sheets?`, ${ruN(sheets,'лист','листа','листов')}`:''}${charts?`, ${ruN(charts,'график','графика','графиков')}`:''}.`,
    `Не істеу керек: ${items?items+' позициялық ':''}${thing} дайындау${sheets?`, ${sheets} парақ`:''}${charts?`, ${charts} диаграмма`:''}.`,
    `What to do: prepare a ${thing}${items?` of ${enN(items,'item','items')}`:''}${sheets?`, ${enN(sheets,'sheet','sheets')}`:''}${charts?`, ${enN(charts,'chart','charts')}`:''}.`);
   source=pick(lang,`Исходные данные${f.input?` (${f.input})`:''} предоставляет клиент.`,`Бастапқы деректерді${f.input?` (${f.input})`:''} клиент береді.`,`The client provides the source data${f.input?` (${f.input})`:''}.`);
   deliverable=pick(lang,`${f.output||'XLSX'}${sheets?`, ${ruN(sheets,'лист','листа','листов')}`:''}`,`${f.output||'XLSX'}${sheets?`, ${sheets} парақ`:''}`,`${f.output||'XLSX'}${sheets?`, ${enN(sheets,'sheet','sheets')}`:''}`);
   assumptions=[pick(lang,'Исходный файл и правила расчёта предоставляет клиент.','Бастапқы файл мен есептеу ережелерін клиент береді.','The client provides the source file and calculation rules.')];
   break;}
  case 'prices':{
   const count=Number(f.count||0),sources=Number(f.sources||0),currency=f.currency||'KZT';
   const who=RX('конкурент|бәсекелес|competitor').test(low)?'competitor':RX('поставщик|дистрибьют|жеткізуш|supplier|vendor|distributor|оптов\\S* баз').test(low)?'supplier':RX('компани|compan').test(low)?'company':RX('магазин|(?<W)store|(?<W)shop|дүкен').test(low)?'store':RX('сайт|website').test(low)?'site':'source';
   const W={competitor:['конкурента','конкурентов','конкуренту','конкуренты','конкурент','бәсекелестен','бәсекелес','competitor','competitors'],supplier:['поставщика','поставщиков','поставщику','поставщики','поставщик','жеткізушіден','жеткізуші','supplier','suppliers'],company:['компании','компаний','компании','компании','компания','компаниядан','компания','company','companies'],store:['магазина','магазинов','магазину','магазины','магазин','дүкеннен','дүкен','store','stores'],site:['сайта','сайтов','сайту','сайты','сайт','сайттан','сайт','website','websites'],source:['источника','источников','источнику','источники','источник','дереккөзден','дереккөз','source','sources']}[who];
   const gen=n=>plural(n,W[0],W[1],W[1]);
   const attrs=found(ATTRIBUTES,raw,lang);
   if(count||sources)req(
    count?`Цены собраны ${count===1?'по 1 позиции':`по всем ${count} позициям`}${sources?` у ${sources} ${gen(sources)}`:''}`:`Цены собраны у всех ${sources} ${gen(sources)}`,
    `${count?`${count} позицияның`:'Барлық позицияның'} бағасы ${sources?`${sources} ${W[5]}`:''} жиналған`.replace(/\s+/g,' '),
    count?`Prices are collected for all ${enN(count,'item','items')}${sources?` from ${enN(sources,W[7],W[8])}`:''}`:`Prices are collected from all ${enN(sources,W[7],W[8])}`);
   if(attrs.length>=2)req(`По каждому ${W[2]} указаны: ${attrs.join(', ')} (или «нет данных»)`,`Әр ${W[6]} бойынша көрсетілген: ${attrs.join(', ')} (немесе «дерек жоқ»)`,`For every ${W[7]}: ${attrs.join(', ')} (or “no data”)`);
   if(region&&(who==='supplier'||who==='store'))req(`Все ${W[3]} — из региона: ${region}`,`Барлық ${W[6]} — ${region} аймағынан`,`All ${W[8]} are in ${region}`);
   if(RX('сравн|дешев|выгодн|лучш|compare|cheap|(?<W)best|салыстыр').test(low))req(`Для каждой позиции отмечена самая низкая цена и её ${W[4]}`,`Әр позиция бойынша ең төмен баға мен оның ${W[6]} атауы белгіленген`,`The lowest price and its ${W[7]} are marked for every item`);
   if(RX('минимальн\\S* парти|min(imum)? order|ең аз партия').test(low)&&attrs.length<2)req(`По каждому ${W[2]} указана минимальная партия`,`Әр ${W[6]} бойынша ең аз партия көрсетілген`,`The minimum order is stated for every ${W[7]}`);
   groupCriterion();
   tpl('У каждой цены есть ссылка на источник и дата сбора','Әр бағаның дереккөз сілтемесі мен жиналған күні бар','Every price has a source link and a collection date');
   tpl(`Все цены приведены в ${currency}`,`Барлық баға ${currency} валютасында`,`All prices are shown in ${currency}`);
   tpl('Отсутствующие позиции помечены «нет в наличии»','Жоқ атаулар «қолда жоқ» деп белгіленген','Missing items are marked “not available”');
   action=pick(lang,
    `Что сделать: собрать и сравнить цены${count?` на ${ruN(count,'позицию','позиции','позиций')}`:''}${sources?` у ${sources} ${gen(sources)}`:''}${region?` (регион: ${region})`:''}${f.category?`, категория «${f.category}»`:''}. Цены — в ${currency}, у каждой цены ссылка на источник и дата сбора.`,
    `Не істеу керек: ${count?`${count} позицияның бағасын `:'бағаларды '}${sources?`${sources} ${W[5]} `:''}жинап, салыстыру${region?` (${region})`:''}${f.category?`, санаты «${f.category}»`:''}. Бағалар ${currency} валютасында, әр бағаға дереккөз сілтемесі мен жиналған күні.`,
    `What to do: collect and compare prices${count?` for ${enN(count,'item','items')}`:''}${sources?` from ${enN(sources,W[7],W[8])}`:''}${region?` in ${region}`:''}${f.category?`, category “${f.category}”`:''}. Prices in ${currency}, each with a source link and collection date.`);
   deliverable=count&&sources?pick(lang,`Таблица: ${ruN(count,'позиция','позиции','позиций')} × ${ruN(sources,'источник','источника','источников')}`,`Кесте: ${count} позиция × ${sources} дереккөз`,`Table: ${enN(count,'item','items')} × ${enN(sources,'source','sources')}`):pick(lang,'Таблица цен со ссылками на источники','Дереккөз сілтемелері бар баға кестесі','A price table with source links');
   assumptions=[pick(lang,'Цены фиксируются на дату сбора и могут измениться позже.','Бағалар жиналған күнгі күйінде тіркеледі және кейін өзгеруі мүмкін.','Prices are recorded on the collection date and may change later.')];
   break;}
  case 'information':{
   const records=Number(f.records||0);
   const cols=columns||'';
   const supplier=RX('поставщик|оптовик|дистрибьют|жеткізуш|supplier|wholesaler').test(low);
   const who=pick(lang,supplier?'поставщик':'компания',supplier?'жеткізуші':'компания',supplier?'supplier':'company');
   if(records)req(`В базе ${ruN(records,supplier?'поставщик':'компания',supplier?'поставщика':'компании',supplier?'поставщиков':'компаний')}, без повторов`,`Базада ${records} ${who}, қайталаусыз`,`The base has ${enN(records,supplier?'supplier':'company',supplier?'suppliers':'companies')}, without repeats`);
   if(cols)req(`По каждой компании заполнено: ${cols} (или «нет данных»)`,`Әр компания бойынша толтырылған: ${cols} (немесе «дерек жоқ»)`,`For every company: ${cols} (or “no data”)`);
   if(region)req(`Все компании — из региона: ${region}`,`Барлық компания — ${region} аймағынан`,`All companies are in ${region}`);
   if(f.segments||RX('сегмент|segment').test(low))req('У каждой компании указан сегмент из брифа','Әр компанияның брифтегі сегменті көрсетілген','Every company has a segment from the brief');
   groupCriterion();
   tpl('Контакты взяты из открытых источников, у каждой компании есть ссылка на источник','Байланыс деректері ашық дереккөздерден алынған, әр компанияның дереккөз сілтемесі бар','Contacts come from open sources and every company has a source link');
   tpl('Только контакты компаний: личных данных частных лиц в базе нет','Тек компаниялардың байланыстары: базада жеке тұлғалардың дербес деректері жоқ','Company contacts only: the base holds no personal data of private individuals');
   tpl('Указана дата сбора базы','База жиналған күн көрсетілген','The collection date of the base is stated');
   action=pick(lang,
    `Что сделать: собрать базу ${supplier?'поставщиков':'потенциальных клиентов'}${records?` — ${ruN(records,'компания','компании','компаний')}`:''}${f.topic?`: ${f.topic}`:''}${region?`, регион: ${region}`:''}. По каждой компании: ${cols||'контакты из открытых источников'}.`,
    `Не істеу керек: ${supplier?'жеткізушілер':'әлеуетті клиенттер'} базасын жинау${records?` — ${records} компания`:''}${f.topic?`: ${f.topic}`:''}${region?`, аймақ: ${region}`:''}. Әр компания бойынша: ${cols||'ашық дереккөздерден байланыс деректері'}.`,
    `What to do: build a base of ${supplier?'suppliers':'potential clients'}${records?`, ${enN(records,'company','companies')}`:''}${f.topic?`: ${f.topic}`:''}${region?`, region: ${region}`:''}. For every company: ${cols||'contacts from open sources'}.`);
   deliverable=pick(lang,`${f.output||'XLSX'}: ${records?ruN(records,'компания','компании','компаний')+' ':''}с источниками`,`${f.output||'XLSX'}: ${records?records+' компания, ':''}дереккөздерімен`,`${f.output||'XLSX'}: ${records?enN(records,'company','companies')+' ':''}with sources`);
   assumptions=[pick(lang,'Используются только открытые данные о компаниях.','Компаниялар туралы тек ашық деректер қолданылады.','Only open data about companies is used.')];
   break;}
  case 'catalog':{
   const count=Number(f.count||0);
   const market=marketplaceOf(raw);
   const language=f.language||languageOf(raw,lang);
   const both=RX('русск\\S* и (на )?казах|казах\\S* и (на )?русск|орыс және қазақ|қазақ және орыс|russian and kazakh|kazakh and russian|на двух языках').test(low)||/(русск|russian|орыс)/i.test(language)&&/(казах|kazakh|қазақ)/i.test(language);
   const length=lengthOf(raw);
   const specs=RX('характеристик|атрибут|specs|specification|сипаттамалар').test(low);
   if(count)req(count===1?'Заполнена 1 карточка товара':`Заполнены все ${ruN(count,'карточка','карточки','карточек')}`,`${count} карточканың барлығы толтырылған`,count===1?'The product card is filled in':`All ${count} cards are filled in`);
   if(market)req(`Файл соответствует шаблону загрузки ${market}`,`Файл ${market} жүктеу үлгісіне сай`,`The file follows the ${market} upload template`);
   if(both)req('Описание каждой карточки есть на русском и на казахском','Әр карточканың сипаттамасы орыс және қазақ тілдерінде бар','Every card has a description in Russian and in Kazakh');
   else if(language)req(`Все описания — на языке: ${language}`,`Барлық сипаттама тілі: ${language}`,`All descriptions are in ${language}`);
   if(length)req(`Описание каждой карточки — не длиннее ${length} знаков`,`Әр сипаттама ${length} таңбадан аспайды`,`Every description is at most ${length} characters`);
   else if(f.length)req(`Длина описаний: ${f.length}`,`Сипаттама ұзындығы: ${f.length}`,`Description length: ${f.length}`);
   if(/фото|photo|сурет/i.test(raw))req('К каждой карточке приложены фото из материалов клиента','Әр карточкаға клиент материалдарындағы фото тіркелген','Every card has photos from the client’s materials');
   if(specs)req('Характеристики заполнены у каждого товара; неизвестные помечены «нет данных»','Әр тауардың сипаттамалары толтырылған; белгісіздері «дерек жоқ» деп белгіленген','Every product has its specifications filled in; unknown ones are marked “no data”');
   if(RX('(?<W)назван|(?<W)titles?(?W>)|атау').test(low))req('Названия всех товаров записаны по одной схеме','Барлық тауар атауы бір үлгімен жазылған','All product titles follow one pattern');
   groupCriterion();
   tpl('Описания не скопированы с сайтов других продавцов','Сипаттамалар басқа сатушылардың сайттарынан көшірілмеген','Descriptions are not copied from other sellers’ websites');
   tpl('В названиях и описаниях нет орфографических ошибок','Атаулар мен сипаттамаларда емле қатесі жоқ','Titles and descriptions have no spelling mistakes');
   if(!specs)tpl('Неизвестные характеристики помечены «нет данных», а не придуманы','Белгісіз сипаттамалар ойдан қосылмай, «дерек жоқ» деп белгіленген','Unknown specifications are marked “no data”, not invented');
   const languageText=language?(lang==='en'?language:language.charAt(0).toLowerCase()+language.slice(1)):pick(lang,'русский','орыс тілі','Russian');
   action=pick(lang,
    `Что сделать: заполнить ${count?ruN(count,'карточку','карточки','карточек')+' товаров':'карточки товаров'}${market?` по шаблону ${market}`:''}: характеристики и описание. Язык описаний: ${languageText}${length?`; длина — до ${length} знаков`:f.length?`; длина: ${f.length}`:''}.`,
    `Не істеу керек: ${count?count+' ':''}тауар карточкасын${market?` ${market} үлгісі бойынша`:''} толтыру: сипаттамалары мен мәтіні. Сипаттама тілі: ${languageText}${length?`; ұзындығы — ${length} таңбаға дейін`:f.length?`; ұзындығы: ${f.length}`:''}.`,
    `What to do: fill in ${count?enN(count,'product card','product cards'):'product cards'}${market?` using the ${market} template`:''}: specifications and descriptions. Description language: ${languageText}${length?`; up to ${length} characters`:f.length?`; length: ${f.length}`:''}.`);
   source=pick(lang,`Исходные данные: ${f.sources||'предоставляет клиент'}.`,`Бастапқы деректер: ${f.sources||'клиент береді'}.`,`Source data: ${f.sources||'provided by the client'}.`);
   deliverable=count?pick(lang,`${ruN(count,'заполненная карточка','заполненные карточки','заполненных карточек')}`,`Толтырылған ${count} карточка`,`${enN(count,'completed product card','completed product cards')}`):pick(lang,'Заполненные карточки товаров','Толтырылған тауар карточкалары','Completed product cards');
   assumptions=[pick(lang,'Фото и характеристики товаров предоставляет клиент.','Тауар фотосы мен сипаттамаларын клиент береді.','The client provides product photos and specifications.')];
   break;}
  case 'content':{
   const kind=contentKind(f.kind||raw);
   const posts=Number(f.posts||0),topics=Number(f.topics||0),pages=Number(f.pages||0);
   if(kind==='plan'){
    req(`В контент-плане ${ruN(topics||12,'тема','темы','тем')} постов, у каждой — текст`,`Контент-жоспарда ${topics||12} тақырып, әрқайсысының мәтіні бар`,`The content plan has ${enN(topics||12,'post topic','post topics')}, each with a text`);
    req('К каждой теме есть короткое ТЗ для дизайнера','Әр тақырыпқа дизайнерге арналған қысқа тапсырма бар','Every topic has a short brief for the designer');
   }else if(kind==='proposal'){
    req(`Коммерческое предложение — ${pages>1?ruN(pages,'страница','страницы','страниц'):'1–2 страницы'}, с ценами и условиями`,`Коммерциялық ұсыныс — ${pages>1?pages+' бет':'1–2 бет'}, бағалары мен шарттарымен`,`The commercial proposal is ${pages>1?enN(pages,'page','pages'):'1–2 pages'}, with prices and terms`);
    req('Оформление — в стиле компании из брифа','Рәсімдеу — брифтегі компания стилінде','The layout follows the company style from the brief');
   }else{
    req(posts?`Готово ${ruN(posts,'текст','текста','текстов')} для постов или объявления`:'Готовы тексты для постов или объявления',`${posts?posts+' ':''}жарияланым немесе хабарландыру мәтіні дайын`,posts?`${enN(posts,'text','texts')} for posts or an ad are ready`:'The texts for posts or an ad are ready');
   }
   if(f.language)req(`Язык текстов — ${f.language}`,`Мәтіндер тілі — ${f.language}`,`The texts are in ${f.language}`);
   if(f.channel)req(`Тексты подходят для публикации в ${f.channel}`,`Мәтіндер ${f.channel} желісінде жариялауға жарайды`,`The texts fit for publication on ${f.channel}`);
   tpl('Цены, адреса и факты о продукте — только из брифа клиента','Бағалар, мекенжайлар мен өнім туралы деректер — тек клиент брифінен','Prices, addresses and product facts come only from the client brief');
   tpl('В текстах нет орфографических ошибок','Мәтіндерде емле қатесі жоқ','The texts have no spelling errors');
   tpl('Тексты сданы в редактируемом файле (DOCX или Google Docs)','Мәтіндер өңделетін файлда тапсырылды (DOCX немесе Google Docs)','The texts are delivered in an editable file (DOCX or Google Docs)');
   const what=kind==='plan'?pick(lang,`контент-план на месяц (${topics||12} тем)`,`айлық контент-жоспар (${topics||12} тақырып)`,`a monthly content plan (${topics||12} topics)`):kind==='proposal'?pick(lang,'коммерческое предложение','коммерциялық ұсыныс','a commercial proposal'):pick(lang,`тексты для ${posts?ruN(posts,'поста','постов','постов'):'постов'} или объявления`,`${posts?posts+' ':''}жарияланым немесе хабарландыру мәтіндері`,`texts for ${posts?enN(posts,'post','posts'):'posts'} or an ad`);
   action=pick(lang,`Что сделать: написать ${what}${f.product?` о продукте: ${f.product}`:''}.`,`Не істеу керек: ${what} жазу${f.product?`, өнім: ${f.product}`:''}.`,`What to do: write ${what}${f.product?` about: ${f.product}`:''}.`);
   deliverable=pick(lang,'DOCX или Google Docs','DOCX немесе Google Docs','DOCX or Google Docs');
   assumptions=[pick(lang,'Факты о продукте, цены и условия даёт клиент; дизайн и публикация в задачу не входят.','Өнім туралы деректерді, бағалар мен шарттарды клиент береді; дизайн мен жариялау тапсырмаға кірмейді.','The client provides the product facts, prices and terms; design and publishing are not part of the task.')];
   break;}
 }
 // A request that also asks for posts, banners or design keeps only the data task and says what is left out.
 const value=low.replace(/ё/g,'е');
 if(creative[0].re.test(value))assumptions.push(pick(lang,'Баннеры, сторис и ведение соцсетей в задачу не входят.','Баннерлер, сторис және әлеуметтік желіні жүргізу тапсырмаға кірмейді.','Banners, stories and running social media are not part of this task.'));
 if(creative[1].re.test(value))assumptions.push(pick(lang,'Логотипы и дизайн в задачу не входят.','Логотип пен дизайн тапсырмаға кірмейді.','Logos and design are not part of this task.'));
 const clientItems=dedupeCriteria(sid,level,own,lang).slice(0,MAX_CRITERIA);
 const criteria=[...clientItems];
 for(const item of dedupeCriteria(sid,level,[...clientItems,...base],lang).slice(clientItems.length)){if(criteria.length>=MIN_CRITERIA)break;criteria.push(item);}
 const lead=pick(lang,`Со слов клиента: «${raw}»`,`Клиенттің сөзімен: «${raw}»`,`In the client’s words: “${raw}”`);
 const notes=(extra||[]).map(item=>`${item.question} — ${item.answer}`);
 const body=[lead,action,source,...notes].filter(Boolean).join('\n');
 const serviceTitle=(serviceSummary(lang).find(item=>item.id===sid)||{}).title||'';
 const short=shortTitle(sid,fields,raw,lang);
 const title=short||(topic.length>=5?topic:serviceTitle+(topic?': '+topic:''));
 return {title:clean(title,LIMITS.title),brief:cleanBlock(body,LIMITS.brief),deliverable:clean(deliverable,LIMITS.line),goal:'',audience:'',fields:{...fields},criteria:criteria.map(item=>clean(item,LIMITS.criterion)),criteriaSource:criteria.map((_,index)=>index<clientItems.length?'client':'template'),assumptions};
}

/* A short order title from the brief, not the client's first sentence: "Прайс-лист: сантехника, 150 позиций, наценка 30 %". */
function shortTitle(sid,fields,raw,lang){
 const text=String(raw||'').replace(/\s+/g,' ').trim(),low=text.toLowerCase().replace(/ё/g,'е');
 const num=re=>{const m=low.match(re);return m?Number(m[1]):null;};
 const count=Number(fields?.count||fields?.records)||num(/(\d{1,5})\s*(?:позиц|строк|товар|наименован|sku|артикул|items?\b|rows?\b|products?\b|тауар|жол)/i);
 const markupM=low.match(/(?:наценк\S*|markup|үстеме\S*)\D{0,12}(\d{1,3})\s*(?:%|процент|percent|пайыз)|(\d{1,3})\s*(?:%|процент\S*|percent|пайыз)\s*(?:наценк|markup|үстеме)/i);
 const markup=markupM?Number(markupM[1]||markupM[2]):null;
 const stock=/остат|қалдық|\bstock\b/i.test(low);
 const n=(value,one,few,many)=>`${value} ${plural(value,one,few,many)}`;
 let subject='';
 if(lang==='ru'){const m=low.match(/(?:прайс(?:-лист)?|таблиц\S*|карточк\S*|цен[уыа]?|описани\S*)\s+(на|для|по)\s+([а-яa-z][а-яa-z\- ]{2,40})/i);
  if(m){const words=m[2].split(/\s+(?:для|в|во|около|примерно|из|с|у|на|по|и)\s+/)[0].trim().split(/\s+/).slice(0,2).join(' ');if(!/^(наш|нашу|наши|мой|мою|меня|нас)$/i.test(words))subject=`${m[1]} ${words}`;}}
 else if(lang==='en'){const m=low.match(/(?:price list|table|cards|prices|descriptions)\s+(for|of|on)\s+([a-z][a-z\- ]{2,30})/i);
  if(m){const words=m[2].split(/\s+(?:for|in|from|with|at|about|and)\s+/)[0].trim().split(/\s+/).slice(0,2).join(' ');if(!/^(the|a|an|our|my|\d+.*)$/i.test(words)&&!/^\d/.test(words))subject=`${m[1]} ${words}`;}}
 const parts=[];
 const items=(ru,kz,en)=>count?pick(lang,n(count,...ru),`${count} ${kz}`,`${count} ${count===1?en[0]:en[1]}`):'';
 let head='';
 if(sid==='excel'){
  head=/прайс|price|баға/i.test(low)?pick(lang,'Прайс-лист','Прайс-парақ','Price list'):pick(lang,'Таблица','Кесте','Spreadsheet');
  parts.push(items(['позиция','позиции','позиций'],'позиция',['item','items']));
  if(markup)parts.push(pick(lang,`наценка ${markup} %`,`үстеме ${markup} %`,`${markup}% markup`));
  if(stock)parts.push(pick(lang,'остатки','қалдықтар','stock'));
 }else if(sid==='prices'){
  head=pick(lang,'Сравнение цен','Бағаларды салыстыру','Price comparison');
  parts.push(items(['позиция','позиции','позиций'],'позиция',['item','items']));
  const src=Number(fields?.sources)||null;if(src)parts.push(pick(lang,n(src,'поставщик','поставщика','поставщиков'),`${src} жеткізуші`,`${src} ${src===1?'supplier':'suppliers'}`));
 }else if(sid==='catalog'){
  const market=(low.match(/kaspi|wildberries|ozon|instagram/i)||[])[0],site=/сайт|website|сайтқа/i.test(low);
  const where=market?market[0].toUpperCase()+market.slice(1):'';
  head=market?pick(lang,`Карточки товаров для ${where}`,`${where} үшін тауар карточкалары`,`${where} product cards`):site?pick(lang,'Карточки товаров для сайта','Сайтқа арналған тауар карточкалары','Product cards for the website'):pick(lang,'Карточки товаров','Тауар карточкалары','Product cards');
  if(market||site)subject='';
  parts.push(items(['товар','товара','товаров'],'тауар',['product','products']));
 }else if(sid==='information'){
  head=pick(lang,'База компаний','Компаниялар базасы','Company base');
  const rec=Number(fields?.records)||null;
  if(rec)parts.push(pick(lang,n(rec,'компания','компании','компаний'),`${rec} компания`,`${rec} ${rec===1?'company':'companies'}`));
 }else if(sid==='content'){
  const kind=contentKind(fields?.kind||low);
  head=kind==='plan'?pick(lang,'Контент-план на месяц','Айлық контент-жоспар','Monthly content plan'):kind==='proposal'?pick(lang,'Коммерческое предложение','Коммерциялық ұсыныс','Commercial proposal'):pick(lang,'Тексты для постов','Жарияланым мәтіндері','Post texts');
 }
 if(subject)head+=' '+subject;
 const tail=[...new Set(parts.filter(Boolean))];
 if(!head||!tail.length&&!subject)return '';
 return clean(tail.length?`${head}: ${tail.join(', ')}`:head,70);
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
/* level is optional: with it, criteria that repeat a standard item of that size are removed as well. */
function normalizeCompose(raw,sid,level){
 const criteria=dedupeCriteria(sid,level||null,asArray(raw?.criteria).map(item=>clean(item,LIMITS.criterion)).filter(item=>item.length>=8)).slice(0,5);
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

root.SBBriefEngine=Object.freeze({SERVICES,LEVELS,FIELD_KEYS,LIMITS,LANGS,privacy,classify,outsideReason,extract,questions,applyAnswers,levelFor,validateFor,fieldsForLevel,composeDemo,normalizeAnalyze,normalizeCompose,isUsableCompose,draftValues,serviceSummary,topicOf,pick,standardCriteria,dedupeCriteria});
})(typeof window!=='undefined'?window:globalThis);
