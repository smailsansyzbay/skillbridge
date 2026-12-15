/* Demo world of SkillBridge: one month of a fictional marketplace in Almaty. Every person, company, order, message,
   rating and monetary event here is invented and DEMO. Amounts are never written by hand: each price is a point inside
   the size range of model v10 and every split comes from SBModel.calculate. Dates are counted back and forward from the
   moment the page loads, in working days of Almaty, so the demo never looks stale. */
(function(){
'use strict';
const {config,calculate}=window.SBModel;
const NOW=Date.now(),HOUR=3600e3;
const TZ='Asia/Almaty';
// Official public holidays of Kazakhstan inside the demo window and the pilot window (transfers of days off are not included).
const nonWorkingDates=['2026-10-25','2026-12-16','2027-01-01','2027-01-02','2027-01-07','2027-03-08','2027-03-21','2027-03-22','2027-03-23'];
const holidays=new Set(nonWorkingDates);

/* ---- Calendar: the same working-day rules as SBData.workingDeadline ---- */
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const partsOf=ms=>Object.fromEntries(formatter.formatToParts(new Date(ms)).map(part=>[part.type,part.value]));
const keyOf=ms=>{const p=partsOf(ms);return p.year+'-'+p.month+'-'+p.day;};
const working=key=>{const day=new Date(key+'T00:00:00Z').getUTCDay();return day!==0&&day!==6&&!holidays.has(key);};
const shiftKey=(key,days)=>{const cursor=new Date(key+'T00:00:00Z');cursor.setUTCDate(cursor.getUTCDate()+days);return cursor.toISOString().slice(0,10);};
// Local time of Almaty on a calendar day, whatever the offset of the zone is on that day.
function local(key,hour,minute=0){
 const guess=Date.parse(key+'T00:00:00Z')+(hour*60+minute)*60000;
 const p=partsOf(guess),seen=Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
 return guess-(seen-guess);
}
// n working days before (n<0) or after (n>0) today, at a local hour; day(0,…) is today.
function day(n,hour,minute=0){
 let key=keyOf(NOW);
 for(let step=0;step<Math.abs(n);){key=shiftKey(key,Math.sign(n));if(working(key))step++;}
 return local(key,hour,minute);
}
const ago=hours=>NOW-hours*HOUR;
// Port of SBData.workingDeadline: the same clock time `days` working days later.
function after(from,days){
 const dt=new Date(from);
 if(days>0&&!working(keyOf(dt.getTime()))){
  do dt.setUTCDate(dt.getUTCDate()+1);while(!working(keyOf(dt.getTime())));
  dt.setTime(local(keyOf(dt.getTime()),9));
 }
 for(let n=0;n<days;){dt.setUTCDate(dt.getUTCDate()+1);if(working(keyOf(dt.getTime())))n++;}
 return dt.getTime();
}
const iso=ms=>new Date(ms).toISOString();

/* ---- Money: a point inside the size range, rounded to 500 ₸; the split is the model's ---- */
const priceAt=(level,share)=>{const [low,high]=config.ranges[level];return Math.max(config.minOrderPrice,Math.round((low+share*(high-low))/500)*500);};
// Number of standard checklist items of a size, as SBCatalog builds them (Excel S has three, every other size two).
// The client's own items of a seed order follow them; SBCatalog merges both lists when the demo loads.
const standardCount=(serviceId,level)=>serviceId==='excel'&&level==='S'?3:2;
const checklistLength=standardCount;
const ownItem=(serviceId,level,index)=>standardCount(serviceId,level)+index;

/* ---- People and companies (fictional) ---- */
const tr=(ru,kz,en)=>({ru,kz,en});
const users=[
 {id:'demo-employee',role:'business',name:'Erbol Sadykov',company:'North Workshop',companyMembership:{companyId:'demo-north',role:'employee'},field:tr('Мебельная мастерская','Жиһаз шеберханасы','Furniture workshop'),skills:[],available:true,demo:true},
 {id:'demo-approver',role:'business',name:'Saule Nurlanova',company:'North Workshop',companyMembership:{companyId:'demo-north',role:'approver'},field:tr('Мебельная мастерская','Жиһаз шеберханасы','Furniture workshop'),skills:[],available:true,demo:true},
 {id:'b1',role:'business',name:'Aigerim Zhumabayeva',age:36,company:'Aigerim Coffee',field:tr('Кафе и рестораны','Кафелер мен мейрамханалар','Cafés and restaurants'),legalForm:'ТОО',size:'14',bio:tr('Владелица кафе Aigerim Coffee. На SkillBridge с прошлой недели.','Aigerim Coffee кафесінің иесі. SkillBridge-те өткен аптадан бері.','Owner of Aigerim Coffee. On SkillBridge since last week.'),skills:[],available:true,demo:true},
 {id:'b2',role:'business',name:'Yerlan Saparov',age:41,company:'Saparov Consulting',field:tr('Таможенный и логистический консалтинг','Кеден және логистика бойынша кеңес беру','Customs and logistics consulting'),legalForm:'ТОО',size:'9',bio:tr('Директор фирмы по таможенному и логистическому консалтингу.','Кеден және логистика бойынша кеңес беретін фирманың директоры.','Director of a customs and logistics consulting firm.'),skills:[],available:true,demo:true},
 {id:'b3',role:'business',name:'Dana Kenzhebekova',age:27,company:'Dana Education',legalForm:'ТОО',size:'20',companyMembership:{companyId:'demo-dana-education',role:'employee'},bio:tr('Администратор образовательного центра. Дана оформляет заказы, директор их согласовывает.','Білім беру орталығының әкімшісі. Дана тапсырыс береді, директор оларды мақұлдайды.','Education centre administrator. Dana places orders and the director approves them.'),field:tr('Образование','Білім','Education'),skills:[],available:true,demo:true},
 {id:'demo-dana-director',role:'business',name:'Dana Akhmetova',company:'Dana Education',companyMembership:{companyId:'demo-dana-education',role:'approver'},skills:[],available:true,demo:true},
 {id:'b4',role:'business',name:'Madina',age:29,company:'ИП Мадина',companyLabel:tr('ИП Мадина','ЖК Мадина','Madina · Sole trader'),legalForm:'ИП',size:'1',bio:tr('Ведёт магазин в Instagram.','Instagram дүкенін жүргізеді.','Runs an Instagram shop.'),field:tr('ИП без сотрудников','Қызметкерсіз ЖК','Sole trader without staff'),skills:[],available:true,demo:true},
 {id:'b5',role:'business',name:'Bolat Ismailov',age:44,company:'Bolat Auto Parts',field:tr('Автозапчасти: магазин и продажи на Kaspi','Автобөлшектер: дүкен және Kaspi-дегі сауда','Auto parts: a shop and sales on Kaspi'),legalForm:'ТОО',size:'7',bio:tr('Магазин автозапчастей и масел. Каталог и прайсы обновляет каждый месяц.','Автобөлшек және май дүкені. Каталог пен прайсты ай сайын жаңартады.','An auto parts and oils shop. Updates its catalogue and price lists every month.'),skills:[],available:true,demo:true},
 {id:'b6',role:'business',name:'Zhanna Ospanova',age:33,company:'Zhanna Flowers',field:tr('Цветочные магазины','Гүл дүкендері','Flower shops'),legalForm:'ИП',size:'5',bio:tr('Два цветочных магазина и доставка по городу.','Екі гүл дүкені және қала ішінде жеткізу.','Two flower shops and delivery across the city.'),skills:[],available:true,demo:true},
 {id:'s1',role:'performer',name:'Arman',age:23,studentStatus:'other',company:'',field:tr('Карточки товаров','Тауар карточкалары','Product cards'),bio:tr('Работающий выпускник. Карточки для маркетплейсов и сайтов.','Жұмыс істейтін түлек. Маркетплейстер мен сайттарға арналған карточкалар.','Employed graduate. Product cards for marketplaces and websites.'),skills:[],available:true,demo:true},
 {id:'s2',role:'performer',name:'Aruzhan Tulegenova',age:20,university:'KBTU',studentStatus:'student',company:'',field:tr('Таблицы и прайсы','Кестелер мен прайстар','Spreadsheets and price lists'),bio:tr('Студентка 3 курса, финансы, КБТУ. Excel и данные.','ҚБТУ-дың қаржы мамандығы бойынша 3-курс студенті. Excel және деректер.','Third-year Finance student at KBTU. Excel and data.'),skills:[],available:true,demo:true},
 {id:'s3',role:'performer',name:'Alikhan Serikbayev',age:19,university:'IITU',studentStatus:'student',company:'',field:tr('Сравнение цен, анализ конкурентов','Бағаларды салыстыру, бәсекелестерді талдау','Price comparison and competitor analysis'),bio:tr('Студент 2 курса, IT, IITU. Сбор цен, сравнение поставщиков и конкурентов.','ХАТУ-дың IT мамандығы бойынша 2-курс студенті. Баға жинау, жеткізушілер мен бәсекелестерді салыстыру.','Second-year IT student at IITU. Price collection, supplier and competitor comparison.'),skills:[],available:true,demo:true},
 {id:'s4',role:'performer',name:'Ayaulym',age:21,university:'KazNU',studentStatus:'student',company:'',field:tr('Отчёты по продажам и рекламе','Сату және жарнама есептері','Sales and ad reports'),bio:tr('Студентка 4 курса, маркетинг, КазНУ. Отчёты по обезличенным выгрузкам.','ҚазҰУ-дың маркетинг мамандығы бойынша 4-курс студенті. Иесіздендірілген жүктемелер бойынша есептер.','Fourth-year Marketing student at KazNU. Reports from anonymised exports.'),skills:[],available:true,demo:true},
 {id:'s5',role:'performer',name:'Dias Omarov',age:22,university:'Satbayev University',studentStatus:'student',company:'',field:tr('Карточки товаров','Тауар карточкалары','Product cards'),bio:tr('Студент 4 курса, Satbayev University. Описания и карточки товаров.','Satbayev University 4-курс студенті. Тауар сипаттамалары мен карточкалары.','Fourth-year student at Satbayev University. Product descriptions and cards.'),skills:[],available:true,demo:true},
 {id:'s6',role:'performer',name:'Kamila Abenova',age:19,university:'Narxoz',studentStatus:'student',company:'',field:tr('Таблицы и прайсы','Кестелер мен прайстар','Spreadsheets and price lists'),bio:tr('Студентка 2 курса, учёт и аудит, Narxoz. Новичок на SkillBridge.','Narxoz университетінің есеп және аудит мамандығы бойынша 2-курс студенті. SkillBridge-те жаңадан.','Second-year Accounting and Audit student at Narxoz. New on SkillBridge.'),skills:[],available:true,demo:true},
 {id:'a1',role:'admin',company:'SkillBridge',field:'Operations',bio:'Демо-оператор платформы.',skills:[],available:true,demo:true}
];
const user=id=>users.find(item=>item.id===id);
for(const account of users)if(account.role==='performer'){account.selfEmployed=true;account.accessLevels={};}
// Purchases of a company employee are approved by the company's approver.
const approverOf={'demo-employee':'demo-approver',b3:'demo-dana-director'};

/* ---- Collections ---- */
const orders=[],applications=[],skillTests=[],messages=[],reviews=[],notifications=[],ledger=[],activityLog=[],levelAssignments=[];
let counter=0;const uid=prefix=>prefix+'-seed-'+(++counter);
function note(userId,key,params,at,read=true,type='info'){notifications.push({id:uid('nt'),userId,type,key,params,createdAt:iso(at),read});}
// The admin moderates every thread and has read the seeded ones; a company approver has read its company's threads.
function chat(o,authorId,text,at,readers=[]){
 messages.push({id:'msg-seed-'+(++counter),orderId:o.id,authorId,text,createdAt:iso(at),readBy:[...new Set([authorId,...readers,'a1',...(o.status==='approval_pending'?[]:[approverOf[o.businessId]].filter(Boolean))])]});
 activityLog.push({id:uid('evt'),orderId:o.id,actorId:authorId,actorRole:user(authorId).role,type:'message_sent',action:'Sent a message',previousStatus:o.status,newStatus:o.status,visibility:'participants',createdAt:iso(at)});
}
// The same event shape and type as SBData's log().
function log(o,actorId,action,at,previous,reason){
 const next=o.status;
 const type=next==='client_review'&&previous!==next&&previous!=='disputed'?'delivery_submitted':previous!==next?'stage_changed':action.startsWith('Rated ')?'review_left':'order_updated';
 activityLog.push({id:uid('evt'),orderId:o.id,actorId,actorRole:user(actorId)?.role||'system',type,action,previousStatus:previous??null,newStatus:next,reason,visibility:'participants',createdAt:iso(at)});
 o.lastEventStatus=next;o.updatedAt=iso(at);
}
function book(o,type,amount,at){ledger.push({id:'txn-'+o.id+'-'+type,orderId:o.id,type,amount,createdAt:iso(at),demo:true});}

/* ---- The client's own checklist items: concrete, checkable yes/no, as the brief assistant writes them ---- */
const C=(ru,kz,en)=>({ru,kz,en});
const clientChecks={
 h01:[C('Одна строка на артикул, итог по каждому из 2 складов','Әр артикулға бір жол, 2 қойманың әрқайсысы бойынша қорытынды','One row per SKU with a total for each of the 2 warehouses'),C('Итоги сходятся с двумя выгрузками учётной программы','Қорытындылар есеп бағдарламасының екі жүктемесімен сәйкес','Totals match both exports from the accounting program')],
 h02:[C('25 карточек по шаблону Kaspi: название, характеристики, описание','Kaspi үлгісі бойынша 25 карточка: атауы, сипаттамалары, мәтіні','25 cards in the Kaspi template: title, specifications, description'),C('Характеристики взяты из заметок клиента, пропуски помечены «нет данных»','Сипаттамалар клиент жазбаларынан алынған, жоқтары «дерек жоқ» деп белгіленген','Specifications come from the client’s notes; gaps are marked “no data”')],
 h03:[C('Все 40 позиций из списка клиента есть в таблице','Клиент тізіміндегі 40 позицияның бәрі кестеде бар','All 40 items from the client’s list are in the table'),C('У каждой цены ссылка на прайс поставщика и дата','Әр бағада жеткізуші прайсына сілтеме және күні бар','Every price has a link to the supplier’s price list and a date')],
 h04:[C('Столбцы: ученик, группа, сумма, дата, долг на 31 октября','Бағандар: оқушы, топ, сома, күні, 31 қазандағы қарыз','Columns: student, group, amount, date, debt on 31 October'),C('Сумма оплат сходится с тремя исходными файлами','Төлемдер сомасы үш бастапқы файлмен сәйкес','The payment total matches the three source files')],
 h05:[C('30 карточек с артикулом производителя','Өндіруші артикулы бар 30 карточка','30 cards with the manufacturer’s part number'),C('Применимость (марка, модель, годы) указана в каждой карточке','Әр карточкада қолданылу аясы (маркасы, моделі, жылдары) көрсетілген','Fitment (make, model, years) is given in every card')],
 h06:[C('Цена за одну штуку по всем 30 сортам','30 сорттың бәріне бір данаға баға','A price per stem for all 30 varieties'),C('Цены на текущую неделю, дата сбора указана','Ағымдағы аптаның бағалары, жинау күні көрсетілген','Prices for the current week, with the collection date')],
 h07:[C('Столбцы: дата, товар, сумма, статус оплаты','Бағандар: күні, тауар, сома, төлем мәртебесі','Columns: date, product, amount, payment status'),C('Итог продаж за октябрь посчитан формулой','Қазандағы сату қорытындысы формуламен есептелген','The October sales total is calculated with a formula')],
 h08:[C('10 описаний по 300–400 знаков','300–400 таңбадан 10 сипаттама','10 descriptions of 300–400 characters'),C('В каждом описании есть состав, размер и повод','Әр сипаттамада құрамы, өлшемі және себебі бар','Every description gives the composition, size and occasion')],
 h09:[C('Все 45 позиций из списка есть в таблице','Тізімдегі 45 позицияның бәрі кестеде бар','All 45 items from the list are in the table'),C('Цены указаны за литр и за канистру','Бағалар литрге және канистрге көрсетілген','Prices are given per litre and per canister')],
 h10:[C('Дубли по артикулу удалены, их список — на отдельном листе','Артикул бойынша қайталанғандар жойылды, тізімі бөлек парақта','Duplicates by SKU are removed and listed on a separate sheet'),C('Розничная цена считается формулой от закупочной и ячейки наценки','Бөлшек баға сатып алу бағасы мен үстеме ұяшығынан формуламен есептеледі','The retail price is a formula of the purchase price and the markup cell')],
 h11:[C('В каждой карточке размеры (Д×Ш×В, см) и порода дерева','Әр карточкада өлшемдер (Ұ×Е×Б, см) және ағаш түрі','Every card gives dimensions (L×W×H, cm) and the wood species'),C('20 карточек, по одной на изделие','Әр бұйымға бір карточкадан, барлығы 20','20 cards, one per product')],
 h12:[C('Выручка по 4 неделям октября и по группам товаров','Қазанның 4 аптасы және тауар топтары бойынша түсім','Revenue for the 4 weeks of October and by product group'),C('Отчёт заполнен по готовому шаблону клиента','Есеп клиенттің дайын үлгісі бойынша толтырылған','The report follows the client’s ready template')],
 h13:[C('Сводная по неделям: сорт, количество, сумма, списания','Апталар бойынша жиынтық: сорт, саны, сомасы, есептен шығару','A weekly summary: variety, quantity, amount, write-offs'),C('Списания учтены в каждой неделе, как в накладных','Есептен шығару әр аптада жүкқұжаттардағыдай ескерілген','Write-offs are included in every week, as in the delivery notes')],
 h14:[C('8 описаний до 300 знаков','300 таңбаға дейін 8 сипаттама','8 descriptions of up to 300 characters'),C('В каждом описании материал, размер и уход','Әр сипаттамада материал, өлшем және күтім','Every description gives the material, size and care')],
 h15:[C('Таблица расхождений по артикулам: склад, Kaspi, разница','Артикулдар бойынша айырма кестесі: қойма, Kaspi, айырма','A table of mismatches by SKU: warehouse, Kaspi, difference'),C('Итог расхождений в штуках и в тенге','Айырмалардың қорытындысы данамен және теңгемен','The mismatch total in units and in tenge')],
 h16:[C('В каждой карточке артикул, объём и допуски','Әр карточкада артикул, көлем және рұқсаттамалар','Every card gives the SKU, volume and approvals'),C('Применимость указана для всех 30 товаров','Қолданылу аясы 30 тауардың бәріне көрсетілген','Fitment is given for all 30 products')],
 h17:[C('10 карточек с размерами и материалом','Өлшемі мен материалы бар 10 карточка','10 cards with dimensions and material'),C('Короткое описание каждого изделия — до 300 знаков','Әр бұйымның қысқа сипаттамасы — 300 таңбаға дейін','A short description of each product, up to 300 characters')],
 h18:[C('Расход, заявки и стоимость заявки по каждому из 3 кабинетов','3 кабинеттің әрқайсысы бойынша шығын, лидтер және бір лидтің құны','Spend, leads and cost per lead for each of the 3 ad accounts'),C('3 вывода с цифрами из отчёта','Есептегі сандары бар 3 қорытынды','3 conclusions with figures from the report')],
 h19:[C('Акции и цены на популярные букеты у всех 5 магазинов','5 дүкеннің бәрінде танымал гүл шоқтарының акциялары мен бағалары','Promotions and prices of popular bouquets at all 5 shops'),C('У каждой строки ссылка на сайт или страницу магазина','Әр жолда дүкен сайтына не парақшасына сілтеме бар','Every row links to the shop’s website or page')],
 h20:[C('Изменения цен к прошлому месяцу отмечены цветом и в процентах','Өткен аймен салыстырғандағы баға өзгерістері түспен және пайызбен белгіленген','Price changes against last month are highlighted and shown in percent'),C('Все 50 строк сверены','50 жолдың бәрі салыстырылған','All 50 rows are checked')],
 h21:[C('18 карточек: для кого курс, длительность, расписание, результат','18 карточка: курс кімге арналған, ұзақтығы, сабақ уақыты, нәтижесі','18 cards: who the course is for, duration, schedule, outcome'),C('Возраст учеников указан в каждой карточке','Әр карточкада оқушылардың жасы көрсетілген','The students’ age is given in every card')],
 h22:[C('Тарифы всех 3 перевозчиков по всем 12 направлениям','3 тасымалдаушының 12 бағыттың бәрі бойынша тарифтері','Rates of all 3 carriers for all 12 routes'),C('По каждому направлению отмечен самый низкий тариф','Әр бағыт бойынша ең төмен тариф белгіленген','The lowest rate is marked for every route')],
 h23:[C('Связанные листы: оплаты, сводная по группам, долги','Байланысқан парақтар: төлемдер, топтар бойынша жиынтық, қарыздар','Linked sheets: payments, a summary by group, debts'),C('3 графика: оплаты по месяцам, по группам и долги','3 диаграмма: айлар мен топтар бойынша төлемдер және қарыздар','3 charts: payments by month, by group, and debts')],
 h24:[C('8 брокеров: услуги, цены с сайтов, сроки, условия','8 брокер: қызметтер, сайттағы бағалар, мерзімдер, шарттар','8 brokers: services, prices from their websites, lead times, terms'),C('К каждой строке ссылка на сайт брокера','Әр жолда брокер сайтына сілтеме бар','Every row links to the broker’s website')],
 h25:[C('24 карточки: состав, размер, цена из прайса, повод','24 карточка: құрамы, өлшемі, прайстағы баға, себебі','24 cards: composition, size, price from the price list, occasion'),C('Цены совпадают с прайсом клиента','Бағалар клиент прайсымен сәйкес','Prices match the client’s price list')],
 h26:[C('Стоимость заявки по каждому из 3 каналов (поиск, соцсети, 2ГИС) посчитана за весь ноябрь','Лид құны 3 арнаның әрқайсысы бойынша (іздеу, әлеуметтік желілер, 2ГИС) бүкіл қараша үшін есептелген','Cost per lead for each of the 3 channels (search, social, 2GIS) is calculated for the whole of November'),C('3 вывода по каналам с цифрами из отчёта','Есептегі сандары бар арналар бойынша 3 қорытынды','3 conclusions by channel with figures from the report')],
 h27:[C('Выручка по неделям ноября и по группам товаров','Қараша апталары және тауар топтары бойынша түсім','Revenue by week of November and by product group'),C('Отчёт по тому же шаблону, что в октябре','Есеп қазандағы үлгі бойынша','The report uses the same template as in October')],
 h28:[C('Размеры во всех 25 карточках, как во второй вкладке файла','Барлық 25 карточкада өлшемдер файлдың екінші қойындысындағыдай','Dimensions in all 25 cards, as in the second tab of the file'),C('Шаблон Kaspi тот же, что в прошлом заказе','Kaspi үлгісі алдыңғы тапсырыстағыдай','The same Kaspi template as in the previous order')],
 h29:[C('Цены по всем 40 позициям у 3 поставщиков, с НДС','3 жеткізушіден 40 позицияның бәрі бойынша ҚҚС-пен бағалар','Prices for all 40 items from the 3 suppliers, VAT included'),C('Цены приведены к цене за кг или литр','Бағалар кг немесе литр бағасына келтірілген','Prices are converted to a price per kg or litre'),C('По каждой позиции отмечен самый выгодный поставщик','Әр позиция бойынша ең тиімді жеткізуші белгіленген','The best-value supplier is marked for every item')],
 h30:[C('Одна таблица: ученик, группа, даты, пропуски','Бір кесте: оқушы, топ, күндер, жіберілген сабақтар','One table: student, group, dates, absences'),C('Данные всех 6 групп на одном листе','6 топтың бәрінің деректері бір парақта','Data of all 6 groups on one sheet')],
 h31:[C('Тарифы 3 складов по всем 120 позициям услуг','3 қойманың 120 қызмет позициясының бәрі бойынша тарифтері','Rates of the 3 warehouses for all 120 service items'),C('Тарифы приведены к одной единице: за 1 м³ в сутки','Тарифтер бір өлшем бірлігіне келтірілген: тәулігіне 1 м³ үшін','Rates converted to one unit: per 1 m³ per day')],
 h32:[C('Цены — числа без пробелов и текста','Бағалар — бос орынсыз және мәтінсіз сандар','Prices are numbers, with no spaces or text'),C('Артикулы как у поставщика, все 48 строк','Артикулдар жеткізушідегідей, 48 жолдың бәрі','SKUs as the supplier writes them, all 48 rows')],
 h33:[C('3 листа: справочник, расчёт, итог','3 парақ: анықтамалық, есеп, қорытынды','3 sheets: reference, calculation, summary'),C('Себестоимость 15 букетов считается формулой из справочника','15 гүл шоғының өзіндік құны анықтамалықтан формуламен есептеледі','The cost price of 15 bouquets is a formula from the reference sheet')],
 h34:[C('10 описаний до 300 знаков','300 таңбаға дейін 10 сипаттама','10 descriptions of up to 300 characters'),C('В каждом описании материал, размер и уход','Әр сипаттамада материал, өлшем және күтім','Every description gives the material, size and care')],
 h35:[C('16 карточек: размеры, порода дерева, покрытие','16 карточка: өлшемдер, ағаш түрі, жабын','16 cards: dimensions, wood species, finish'),C('Шаблон тот же, что в ноябрьском заказе','Үлгі қарашадағы тапсырыстағыдай','The same template as in the November order')]
};
/* ---- Materials the client passed with the brief: a link to the source file, a DEMO file name, or "after the choice" ---- */
const M=(kind,value,note)=>({kind,value,note:note||null});
const seedMaterials={
 h01:M('file','ostatki_sklad1_sklad2_DEMO.xlsx'),h02:M('link','https://example.com/skillbridge-demo/handmade-photos',C('Фото и заметки по 25 изделиям','25 бұйымның фотосы мен жазбалары','Photos and notes for 25 products')),
 h03:M('file','spisok_upakovki_40_DEMO.xlsx'),h04:M('file','oplaty_gruppy_1-3_DEMO.xlsx'),h05:M('link','https://example.com/skillbridge-demo/autoparts-price'),
 h06:M('file','sorta_cvetov_30_DEMO.xlsx'),h07:M('file','zakazy_oktyabr_zametki_DEMO.txt'),h08:M('link','https://example.com/skillbridge-demo/bouquets-photos'),
 h09:M('file','masla_45_pozicij_DEMO.xlsx'),h10:M('file','prais_postavshchika_600_DEMO.xlsx'),h11:M('link','https://example.com/skillbridge-demo/workshop-items'),
 h12:M('file','kaspi_prodazhi_oktyabr_obezlich_DEMO.xlsx'),h13:M('file','nakladnye_sentyabr-oktyabr_DEMO.xlsx'),h14:M('link','https://example.com/skillbridge-demo/instagram-items'),
 h15:M('file','ostatki_i_kaspi_DEMO.xlsx'),h16:M('link','https://example.com/skillbridge-demo/filters-oils'),h17:M('later'),
 h18:M('file','reklama_oktyabr_3_vygruzki_DEMO.zip'),h19:M('later'),h20:M('file','prais_masla_50_strok_DEMO.xlsx'),
 h21:M('link','https://example.com/skillbridge-demo/courses'),h22:M('file','napravleniya_12_DEMO.xlsx'),h23:M('file','oplaty_sentyabr-noyabr_DEMO.xlsx'),
 h24:M('later'),h25:M('link','https://example.com/skillbridge-demo/bouquets-price'),
 h26:M('file','reklama_noyabr_poisk_socseti_2gis_DEMO.zip',C('В выгрузке 2ГИС — только 15–30 ноября','2ГИС жүктемесінде — тек 15–30 қараша','The 2GIS export covers only 15–30 November')),
 h27:M('file','kaspi_prodazhi_noyabr_obezlich_DEMO.xlsx'),h28:M('file','novinki_25_razmery_DEMO.xlsx',C('Размеры — во второй вкладке','Өлшемдер — екінші қойындыда','Dimensions are in the second tab')),
 h29:M('file','prajsy_molochka_3_postavshchika_DEMO.xlsx'),h30:M('later'),h31:M('link','https://example.com/skillbridge-demo/warehouse-rates'),
 h32:M('file','prais_filtry_48_DEMO.xlsx'),h33:M('file','ceny_cvetov_i_upakovki_DEMO.xlsx'),h34:M('later'),h35:M('link','https://example.com/skillbridge-demo/collection-nov')
};

/* ---- Orders: each one walks the same six steps as in the product ---- */
function story(key,{client,service,level,title,brief,scope,created,notes=''}){
 const o={id:key,serviceId:service,custom:false,level,reviewWarning:false,materialsReady:true,clientCriteria:[],seedCriteria:clientChecks[key]||[],materials:seedMaterials[key]||null,
  acceptances:[{doc:'materials',version:1,at:iso(created)},{doc:'case-rules',version:1,at:iso(created)}],
  price:null,targetWorkingDays:null,businessId:client,performerId:null,title,brief,briefDetails:{},structuredBrief:scope,notes,inputFile:null,
  status:'open_for_performers',demoPayment:false,internalCorrectionCount:0,customerRevisionCount:0,qaAttemptCount:0,deliveryVersion:0,deliveryVersions:[],
  deadline:null,createdAt:iso(created),updatedAt:iso(created),delivery:null,qa:null,review:null,demoPayout:false,dispute:null,
  openedAt:iso(created),offersUntil:iso(after(created,config.stepWindows.offersDays[level])),noOffersNotified:false,chooseReminded:false};
 orders.push(o);
 log(o,client,'Created draft order',created,null);
 const step={o,
  offer(performerId,share,days,at){
   const price=priceAt(level,share);
   applications.push({id:uid('app'),orderId:o.id,performerId,price,days,signedAt:iso(at),createdAt:iso(at)});
   const previous=o.status;o.status='accepted_by_performer';log(o,performerId,'Performer sent an offer',at,previous);
   return step;
  },
  choose(performerId,at){
   const offer=applications.find(item=>item.orderId===o.id&&item.performerId===performerId);
   Object.assign(o,{performerId,price:offer.price,targetWorkingDays:offer.days,performerSignedAt:offer.signedAt,chosenAt:iso(at),payUntil:iso(after(at,config.stepWindows.payDays))});
   const previous=o.status,approver=approverOf[client];
   if(approver){
    o.status='approval_pending';
    o.approval={companyId:user(client).companyMembership.companyId,requestedAt:iso(at),decision:'pending',amount:calculate(o.price).clientTotal};
   }else o.status='awaiting_payment';
   log(o,client,`Client chose ${user(performerId).name}`,at,previous);
   return step;
  },
  approve(at){
   const previous=o.status;
   Object.assign(o.approval,{decision:'approved',decidedAt:iso(at),approverId:approverOf[client]});
   o.status='awaiting_payment';log(o,approverOf[client],'Corporate approval decision',at,previous);
   return step;
  },
  pay(at,provider='card'){
   const amounts=calculate(o.price),deadline=after(at,o.targetWorkingDays),previous=o.status;
   Object.assign(o,{demoPaymentProvider:provider,demoPayment:true,customerSignedAt:iso(at),paidAt:iso(at),confirmedAt:iso(at),status:'in_progress',startedAt:iso(at),
    deadline:iso(deadline),originalDeadline:iso(deadline),representativeAppointedAt:iso(at),payerId:o.approval?o.approval.approverId:client,
    financialSnapshot:{version:config.modelVersion,provider,amounts}});
   delete o.payUntil;
   if(provider==='invoice')o.demoInvoice='DEMO-INV-'+o.id;
   book(o,'held',amounts.clientTotal,at);book(o,'provider_card_fee',amounts.cardFee,at);
   log(o,o.payerId,provider==='invoice'?'Invoice DEMO: payment held':'Card DEMO: payment held',at,previous);
   return step;
  },
  deliver(at,text,link){
   if(o.delivery)o.delivery.superseded=true;
   o.deliveryVersion+=1;
   o.delivery={text,link:link||'',file:null,at:iso(at),by:o.performerId,version:o.deliveryVersion,changeSummary:'',customerVisible:true,superseded:false};
   o.deliveryVersions.push(o.delivery);o.qa=null;
   const previous=o.status;o.status='client_review';
   o.autoAcceptAt=iso(after(at,config.autoAcceptWorkingDays));o.reminderAt=iso(after(at,config.autoAcceptWorkingDays-1));o.reminded=false;
   log(o,o.performerId,`Submitted version ${o.deliveryVersion} for acceptance`,at,previous);
   return step;
  },
  revise(at,criterion,reason,expected){
   const previous=o.status;
   o.customerRevisionCount=1;o.correctionKind='customer';
   o.customerRevision={classification:'in_scope',criterion,reason,expected,at:iso(at),by:client};
   o.status='revision_requested';
   const fixBy=after(at,config.revisionWorkingDays);
   if(Date.parse(o.deadline)<fixBy){o.deadline=iso(fixBy);o.deadlineNotified=false;o.failureNotified=false;}
   o.qa={clientRevisionReason:reason};
   log(o,client,'Client requested in-scope revision',at,previous,reason);
   return step;
  },
  accept(at){
   const previous=o.status;
   o.acceptance={checks:Array(checklistLength(service,level)).fill(true),at:iso(at),by:client};
   Object.assign(o,{status:'approved',acceptedAt:iso(at),payoutDueAt:iso(after(at,config.payoutWorkingDays))});
   log(o,client,'SME accepted deliverable',at,previous);
   return step;
  },
  settle(at){
   const q=o.financialSnapshot.amounts;
   for(const [type,amount] of Object.entries({split_performer_gross:q.performerGross,social_payment:q.socialPayment,platform_commission:q.commission,provider_payout_fee:q.payoutFee,simplified_tax:q.tax,platform_contribution:q.contribution}))book(o,type,amount,at);
   let previous=o.status;o.status='split_done';log(o,'a1','Split DEMO',at,previous);
   previous=o.status;o.status='payout_pending';log(o,'a1','Demo payout scheduled',at+60000,previous);
   return step;
  },
  payout(at){
   const previous=o.status;
   Object.assign(o,{demoPayout:true,status:'completed',paidOutAt:iso(at)});
   book(o,'performer_net_payout',o.financialSnapshot.amounts.performerNet,at);
   log(o,'a1','DEMO payout complete',at,previous);
   return step;
  },
  rate(at,rating,text){
   reviews.push({id:uid('rev'),orderId:o.id,authorId:client,performerId:o.performerId,rating,text,publishedConsent:true,createdAt:iso(at),demo:true});
   o.review=true;log(o,client,`Rated ${rating}/5`,at,o.status);
   return step;
  },
  dispute(at,kind,reason){
   const previous=o.status;
   o.dispute={kind,reason,by:client,createdAt:iso(at),resolved:false,dueAt:iso(after(at,config.disputeDecisionWorkingDays)),criterion:o.customerRevision.criterion};
   o.status='disputed';log(o,client,'SME opened dispute',at,previous);
   return step;
  },
  respond(at,text){o.dispute.response={text,performerId:o.performerId,at:iso(at)};log(o,o.performerId,'Performer responded to dispute',at,o.status);return step;},
  refuse(at,reason){o.refusal={performerId:o.performerId,reason,at:iso(at)};log(o,o.performerId,'Performer refused the task',at,o.status,reason);return step;},
  refund(at){
   const previous=o.status,kind=o.refusal?'refusal':'deadline';
   o.status='refunded';o.deadlineOutcome={choice:'refund',at:iso(at),performerId:o.performerId,kind,auto:false};
   book(o,'demo_refund',o.financialSnapshot.amounts.clientTotal,at);
   log(o,client,'Deadline missed: full refund chosen by the client',at,previous);
   return step;
  }
 };
 return step;
}
// An accepted and paid-out task: offer, choice, payment, delivery before the deadline, acceptance, payout, review.
// `start` is how many working days ago the brief was posted; rivals are other offers that were not chosen.
function done(key,spec,{performer,share,days,start,rating,review,result,rivals=[],revision}){
 const created=day(-start,9+start%4,(start*13)%60),s=story(key,{...spec,created});
 rivals.forEach(([id,rivalShare,rivalDays],index)=>s.offer(id,rivalShare,rivalDays,created+(1.5+index)*HOUR));
 s.offer(performer,share,days,created+HOUR);
 let at=created+4*HOUR;s.choose(performer,at);
 if(approverOf[spec.client]){at+=1.5*HOUR;s.approve(at);}
 at+=HOUR;s.pay(at,spec.client==='b2'?'invoice':'card');
 const deadline=Date.parse(s.o.deadline);
 let delivered=deadline-3*HOUR;s.deliver(delivered,result[0],result[1]);
 if(revision){
  const asked=delivered+2*HOUR;s.revise(asked,revision.criterion,revision.reason,revision.expected);
  delivered=after(asked,1)-4*HOUR;s.deliver(delivered,revision.answer,result[1]);
 }
 const accepted=delivered+5*HOUR;s.accept(accepted);
 s.rate(accepted+HOUR,rating,review);
 s.settle(accepted+2*HOUR);s.payout(after(accepted,1));
 return s;
}

/* ---- Category tests, levels and level assignments: the passport of every performer follows from this history ---- */
const checklistOf=(serviceId,size)=>Array(checklistLength(serviceId,size)).fill(true);
function test(userId,serviceId,at,score,practical,approved=true){
 const entry={id:'test-'+userId+'-'+serviceId,userId,serviceId,score,total:6,passed:true,practical,practicalApproved:approved,createdAt:iso(at)};
 if(approved){Object.assign(entry,{practicalReviewedAt:iso(at+20*HOUR),practicalReviewerId:'a1',practicalReviewReason:''});user(userId).skills.push(serviceId);user(userId).accessLevels[serviceId]=1;}
 skillTests.push(entry);
 note(userId,'testPassed',{serviceId,score,total:6},at);
 if(approved)note(userId,'practicalApproved',{serviceId},at+20*HOUR);
}
function grant(userId,serviceId,level,by,at){
 const account=user(userId);
 account.accessLevels[serviceId]=level;
 (account.levelLog??=[]).push({serviceId,level,by,actorId:by==='assignment'?'a1':null,at:iso(at)});
 note(userId,'levelUp',{serviceId,level},at);
}
function assignment(userId,serviceId,level,answer,submitted,reviewed){
 const size=config.levels[level-1],item={id:uid('lvl'),userId,serviceId,level,size,answer,link:'',status:reviewed?'approved':'pending',createdAt:iso(submitted)};
 if(reviewed){Object.assign(item,{checks:checklistOf(serviceId,size),reason:'',reviewerId:'a1',reviewedAt:iso(reviewed)});grant(userId,serviceId,level,'assignment',reviewed);}
 else note('a1','levelAssignmentSubmitted',{serviceId,userId},submitted,false);
 levelAssignments.push(item);
}
test('s2','excel',day(-36,15),6,'Сначала уберу дубликаты по артикулу, пропуски отмечу цветом и спрошу у клиента, итоги проверю формулой.');
assignment('s2','excel',2,'Свела три листа продаж в одну таблицу, добавила итоговый блок по месяцам и три вывода с цифрами.',day(-34,18),day(-33,12));
test('s1','catalog',day(-35,11),6,'Сверю каждую карточку с прайсом клиента, пустые поля отмечу и запрошу, лишних товаров не добавлю.');
assignment('s1','catalog',2,'Подготовил 30 карточек по образцу: название, характеристики, описание, отметил 4 товара без цены.',day(-33,19),day(-32,11));
test('s3','prices',day(-33,16),6,'Соберу цены по ссылкам с датой сбора, несопоставимые позиции отмечу отдельно.');
test('s3','information',day(-33,17),5,'Возьму только публичные источники, к каждой строке приложу ссылку, пропуски отмечу.');
test('s4','content',day(-29,12),6,'Работаю только с обезличенной выгрузкой, проверю периоды и единицы, итог сведу по шаблону.');
assignment('s4','content',2,'По трём обезличенным выгрузкам сделала отчёт по рекламе: расходы, клики, заявки по неделям и три вывода.',day(-27,20),day(-26,11));
test('s5','catalog',day(-24,14),5,'Описания буду писать по данным клиента, без выдуманных характеристик, пустое отмечу.');
assignment('s3','information',2,'Собрал 40 позиций у 5 конкурентов: цены, акции, условия доставки, к каждой строке ссылка и дата.',day(-20,19),day(-19,12));
test('s5','excel',day(-18,13),5,'Проверю формат дат и сумм, дубликаты отмечу, итог сверю с исходной суммой.');
assignment('s5','catalog',2,'Подготовил 20 карточек мебели: размеры, материал, описание до 300 знаков, отметил 2 позиции без фото.',day(-17,21),day(-16,12));
test('s6','excel',day(-9,15),6,'Сначала сделаю копию исходного файла, дубликаты отмечу, а не удалю, итоговые суммы сверю.');
test('s1','excel',day(-6,18),5,'Приведу даты и суммы к одному формату, дубликаты отмечу, итог сверю с исходным файлом.');

/* ---- The month: accepted and paid-out tasks ---- */
const R=(ru,kz,en)=>tr(ru,kz,en);
const excel=(purpose,sheets,extra={})=>({purpose,sheets:String(sheets),sources:'1',input:'XLSX',output:'XLSX',...extra});
const prices=(category,count,sources,extra={})=>({category,count:String(count),sources:String(sources),region:'Алматы',currency:'KZT',...extra});
const catalog=(count,extra={})=>({count:String(count),language:'русский',output:'XLSX для загрузки',...extra});
const content=(objective,count,extra={})=>({objective,count:String(count),output:'XLSX и 1 страница выводов',exclude:'ФИО и телефоны покупателей',...extra});
const information=(topic,records,fields,extra={})=>({topic,records:String(records),fields:String(fields),region:'Алматы',output:'XLSX со ссылками',...extra});
const result={
 excel:['Таблица готова: дубликаты отмечены, итоги сверены с исходными файлами.','https://example.com/skillbridge-demo/table'],
 prices:['Цены собраны с датой и ссылкой по каждой позиции, несопоставимые отмечены.','https://example.com/skillbridge-demo/prices'],
 catalog:['Карточки готовы в шаблоне для загрузки, пустые поля отмечены отдельным списком.','https://example.com/skillbridge-demo/cards'],
 content:['Отчёт готов: сводная по неделям и выводы на одной странице. Выгрузки обезличены.','https://example.com/skillbridge-demo/report'],
 information:['Таблица конкурентов готова: у каждой строки ссылка и дата проверки.','https://example.com/skillbridge-demo/competitors']
};

done('h01',{client:'demo-employee',service:'excel',level:'M',title:R('Свести остатки фурнитуры с двух складов','Екі қоймадағы фурнитура қалдықтарын біріктіру','Combine hardware stock from two warehouses'),
 brief:'Две выгрузки остатков фурнитуры из учётной программы. Нужна одна таблица по артикулам с итогом по каждому складу.',scope:excel('Остатки фурнитуры по двум складам',2,{sources:'2',formulas:'Итоги по артикулу и складу',cleaning:'Дубликаты артикулов',missing:'Отметить цветом'})},
 {performer:'s2',share:0.3,days:3,start:31,rating:5,result:result.excel,review:R('Таблица сошлась с учётной программой с первого раза.','Кесте есеп бағдарламасымен бірден сәйкес келді.','The table matched our accounting system on the first try.')});
done('h02',{client:'b4',service:'catalog',level:'M',title:R('Карточки 25 товаров ручной работы для Kaspi','Kaspi үшін қолдан жасалған 25 тауардың карточкасы','Kaspi cards for 25 handmade products'),
 brief:'Есть фото и короткие описания 25 изделий. Нужны карточки по шаблону Kaspi: название, характеристики, описание.',scope:catalog(25,{sources:'Фото и заметки владельца',attributes:'Размер, материал, цвет'})},
 {performer:'s1',share:0.2,days:3,start:30,rating:5,result:result.catalog,review:R('Все 25 карточек загрузились без ошибок.','25 карточканың бәрі қатесіз жүктелді.','All 25 cards uploaded without errors.')});
done('h03',{client:'b2',service:'prices',level:'S',title:R('Цены на 40 позиций упаковки у одного поставщика','Бір жеткізушідегі 40 қаптама түрінің бағасы','Prices for 40 packaging items from one supplier'),
 brief:'Нужны текущие цены поставщика на 40 позиций упаковки для грузов. Список позиций приложен.',scope:prices('Упаковка для грузов',40,1)},
 {performer:'s3',share:0.4,days:1,start:29,rating:5,result:result.prices,review:R('Быстро и с датой по каждой цене.','Жылдам және әр бағаның күні көрсетілген.','Fast, with a date for every price.')});
done('h04',{client:'b3',service:'excel',level:'M',title:R('Одна таблица оплат учеников за октябрь','Қазан айындағы оқушылар төлемдерінің бір кестесі','One table of student payments for October'),
 brief:'Оплаты учеников лежат в трёх файлах по группам. Нужна одна таблица: ученик, группа, сумма, дата, долг на конец месяца.',scope:excel('Оплаты учеников',3,{sources:'3',formulas:'Долг на конец месяца',missing:'Отметить и спросить'})},
 {performer:'s2',share:0.5,days:3,start:28,rating:5,result:result.excel,review:R('Долги видно сразу, директор доволен.','Қарыздар бірден көрінеді, директор риза.','Debts are visible at once; the director is pleased.')});
done('h05',{client:'b5',service:'catalog',level:'M',title:R('Карточки 30 автозапчастей для Kaspi','Kaspi үшін 30 автобөлшек карточкасы','Kaspi cards for 30 auto parts'),
 brief:'30 позиций из прайса: колодки, свечи, фильтры. Нужны карточки для Kaspi с артикулами и применимостью.',scope:catalog(30,{sources:'Прайс и каталог производителя',attributes:'Артикул, марка авто, применимость'})},
 {performer:'s1',share:0.4,days:3,start:27,rating:4,result:result.catalog,review:R('Хорошо, но применимость пришлось уточнять в переписке.','Жақсы, бірақ қолданылу аясын хат арқылы нақтылауға тура келді.','Good, though we had to clarify the fitment in the chat.')});
done('h06',{client:'b6',service:'prices',level:'S',title:R('Оптовые цены на 30 сортов цветов','30 гүл сортының көтерме бағасы','Wholesale prices for 30 flower varieties'),
 brief:'Нужны цены одного оптового поставщика на 30 сортов срезанных цветов на эту неделю.',scope:prices('Срезанные цветы',30,1)},
 {performer:'s3',share:0.2,days:1,start:26,rating:4,result:result.prices,review:R('После доработки всё верно.','Түзетуден кейін бәрі дұрыс.','All correct after the revision.'),
  revision:{criterion:ownItem('prices','S',0),reason:'Для 4 сортов указана цена за пачку, а нужна за штуку.',expected:'Цена за одну штуку для всех 30 сортов.',answer:'Пересчитал 4 сорта на цену за штуку, остальные проверил.'}});
done('h07',{client:'b4',service:'excel',level:'S',title:R('Таблица заказов из Instagram за октябрь','Instagram-нан түскен қазан айындағы тапсырыстар кестесі','October Instagram orders in one table'),
 brief:'Заказы за октябрь записаны в заметках вразнобой. Нужна одна таблица: дата, товар, сумма, статус оплаты.',scope:excel('Заказы за октябрь',1,{input:'Текст заметок',missing:'Отметить'})},
 {performer:'s2',share:0.3,days:1,start:25,rating:5,result:result.excel,review:R('Наконец вижу, сколько продала за месяц.','Ақыры бір айда қанша сатқанымды көрдім.','At last I can see how much I sold in a month.')});
done('h08',{client:'b6',service:'catalog',level:'S',title:R('Описания 10 букетов для сайта','Сайтқа арналған 10 гүл шоғының сипаттамасы','Descriptions of 10 bouquets for the website'),
 brief:'Нужны описания 10 букетов для сайта: состав, размер, повод. По 300–400 знаков.',scope:catalog(10,{length:'300–400 знаков',output:'DOCX'})},
 {performer:'s1',share:0.5,days:1,start:24,rating:5,result:result.catalog,review:R('Тексты живые и по составу всё точно.','Мәтіндер жанды, құрамы бәрі дәл.','Lively texts, and the composition is exact.')});
done('h09',{client:'b5',service:'prices',level:'S',title:R('Цены на 45 позиций масел у дистрибьютора','Дистрибьютордағы 45 май түрінің бағасы','Distributor prices for 45 oil items'),
 brief:'Нужны цены одного дистрибьютора на 45 позиций моторных и трансмиссионных масел.',scope:prices('Моторные масла',45,1)},
 {performer:'s3',share:0.5,days:1,start:23,rating:5,result:result.prices,review:R('Всё по списку, со ссылками.','Бәрі тізім бойынша, сілтемелерімен.','Everything on the list, with links.')});
done('h10',{client:'b5',service:'excel',level:'M',title:R('Прайс на 600 позиций: очистка и наценка','600 позициялық прайс: тазалау және үстеме баға','600-item price list: cleanup and markup'),
 brief:'Прайс поставщика на 600 строк с дублями и пустыми ценами. Нужна очистка и колонка розничной цены с нашей наценкой.',scope:excel('Розничный прайс',2,{formulas:'Наценка по группам',cleaning:'Дубли и пустые цены'})},
 {performer:'s2',share:0.6,days:3,start:22,rating:5,result:result.excel,review:R('Дубли убраны, наценка считается сама.','Қайталанғандар алынды, үстеме баға өзі есептеледі.','Duplicates gone; the markup calculates itself.')});
done('h11',{client:'demo-employee',service:'catalog',level:'M',title:R('Карточки 20 изделий из дерева для сайта','Сайтқа арналған 20 ағаш бұйымның карточкасы','Website cards for 20 wooden products'),
 brief:'20 изделий мастерской: столы, полки, табуреты. Нужны карточки для сайта с размерами и материалом.',scope:catalog(20,{attributes:'Размеры, порода дерева, покрытие'})},
 {performer:'s1',share:0.3,days:3,start:21,rating:5,result:result.catalog,review:R('Размеры и материалы сверены, без ошибок.','Өлшемдер мен материалдар тексерілген, қатесіз.','Sizes and materials checked, no errors.')});
done('h12',{client:'b5',service:'content',level:'S',title:R('Отчёт по продажам за октябрь из выгрузки Kaspi','Kaspi жүктемесі бойынша қазан айының сату есебі','October sales report from a Kaspi export'),
 brief:'Одна обезличенная выгрузка продаж за октябрь. Нужен сводный отчёт по готовому шаблону: выручка по неделям и по группам товаров.',scope:content('Как шли продажи в октябре',1,{period:'Октябрь',source:'Выгрузка Kaspi без данных покупателей'})},
 {performer:'s4',share:0.4,days:1,start:20,rating:5,result:result.content,review:R('Понятный отчёт, сразу видно лучшие недели.','Түсінікті есеп, ең жақсы апталар бірден көрінеді.','A clear report; the best weeks stand out.')});
done('h13',{client:'b6',service:'excel',level:'M',title:R('Учёт поставок цветов: сводная по неделям','Гүл жеткізілімдерінің есебі: апталар бойынша жиынтық','Flower deliveries: a weekly summary'),
 brief:'Накладные поставок за два месяца в одном файле. Нужна сводная по неделям: сорт, количество, сумма, списания.',scope:excel('Поставки и списания',3,{formulas:'Сводная по неделям',charts:'1'})},
 {performer:'s2',share:0.4,days:3,start:19,rating:4,result:result.excel,review:R('Хорошо, одну неделю пришлось пересобрать.','Жақсы, бір аптаны қайта жинауға тура келді.','Good; one week had to be rebuilt.'),
  revision:{criterion:ownItem('excel','M',1),reason:'В неделе с 6 октября не учтены списания.',expected:'Списания в каждой неделе, как в накладных.',answer:'Добавила списания за неделю с 6 октября, итоги пересчитаны.'}});
done('h14',{client:'b4',service:'catalog',level:'S',title:R('Описания 8 товаров для Instagram','Instagram үшін 8 тауардың сипаттамасы','Descriptions of 8 products for Instagram'),
 brief:'Нужны короткие описания 8 новых изделий для постов: материал, размер, уход.',scope:catalog(8,{length:'до 300 знаков',output:'DOCX'})},
 {performer:'s5',share:0.2,days:1,start:18,rating:4,result:result.catalog,review:R('Нормально, пару описаний сократила сама.','Жарайды, екі сипаттаманы өзім қысқарттым.','Fine; I shortened a couple of descriptions myself.')});
done('h15',{client:'b5',service:'excel',level:'M',title:R('Сверить остатки склада с выгрузкой Kaspi','Қойма қалдықтарын Kaspi жүктемесімен салыстыру','Reconcile warehouse stock with a Kaspi export'),
 brief:'Остатки склада и выгрузка Kaspi расходятся. Нужна таблица расхождений по артикулам с итогом.',scope:excel('Расхождения остатков',2,{sources:'2',formulas:'Разница по артикулу'})},
 {performer:'s2',share:0.5,days:2,start:17,rating:5,result:result.excel,review:R('Нашли 14 расхождений, которые искали месяц.','Бір ай іздеген 14 айырмашылықты таптық.','We found 14 mismatches we had been hunting for a month.')});
done('h16',{client:'b5',service:'catalog',level:'M',title:R('Карточки 30 товаров: фильтры и масла','30 тауар карточкасы: сүзгілер мен майлар','Cards for 30 products: filters and oils'),
 brief:'30 позиций фильтров и масел. Нужны карточки для Kaspi с артикулом, объёмом и применимостью.',scope:catalog(30,{attributes:'Артикул, объём, допуски'})},
 {performer:'s1',share:0.5,days:3,start:16,rating:5,result:result.catalog,review:R('В этот раз применимость сразу правильная.','Бұл жолы қолданылу аясы бірден дұрыс.','This time the fitment was right straight away.')});
done('h17',{client:'demo-employee',service:'catalog',level:'S',title:R('Карточки 10 табуретов и полок','10 орындық пен сөренің карточкасы','Cards for 10 stools and shelves'),
 brief:'10 простых изделий. Нужны карточки для сайта: размеры, материал, короткое описание.',scope:catalog(10,{attributes:'Размеры, материал'})},
 {performer:'s5',share:0.4,days:1,start:15,rating:5,result:result.catalog,review:R('Аккуратно и в срок.','Ұқыпты және мерзімінде.','Neat and on time.')});
done('h18',{client:'b3',service:'content',level:'M',title:R('Отчёт по рекламе курсов за октябрь: 3 выгрузки','Курстар жарнамасы бойынша қазан есебі: 3 жүктеме','October course ads report: 3 exports'),
 brief:'Три обезличенные выгрузки рекламных кабинетов за октябрь. Нужен отчёт: расходы, заявки, стоимость заявки и выводы.',scope:content('Какая реклама приводит учеников',3,{period:'Октябрь',metrics:'Расход, клики, заявки'})},
 {performer:'s4',share:0.3,days:3,start:14,rating:4,result:result.content,review:R('Полезные выводы, графики можно было проще.','Пайдалы қорытындылар, графиктерді қарапайымдау жасауға болатын еді.','Useful conclusions; the charts could have been simpler.')});
done('h19',{client:'b6',service:'information',level:'S',title:R('Акции 5 цветочных магазинов района','Аудандағы 5 гүл дүкенінің акциялары','Promotions of 5 flower shops nearby'),
 brief:'Нужны текущие акции и цены на популярные букеты у 5 цветочных магазинов района по их сайтам и страницам.',scope:information('Акции цветочных магазинов',20,5,{topics:'1'})},
 {performer:'s3',share:0.4,days:1,start:13,rating:5,result:result.information,review:R('Теперь понятно, где мы дороже.','Енді қай жерде қымбатырақ екеніміз түсінікті.','Now we can see where we are pricier.')});
done('h21',{client:'b3',service:'catalog',level:'M',title:R('Карточки 18 курсов для сайта центра','Орталық сайтына 18 курстың карточкасы','Cards for 18 courses on the centre\'s website'),
 brief:'18 курсов центра. Нужны карточки для сайта: для кого курс, длительность, расписание, результат.',scope:catalog(18,{attributes:'Возраст, длительность, расписание'})},
 {performer:'s1',share:0.3,days:3,start:11,rating:5,result:result.catalog,review:R('Родители перестали спрашивать одно и то же.','Ата-аналар бір нәрсені қайта-қайта сұрауды қойды.','Parents stopped asking the same questions.')});
done('h22',{client:'b2',service:'prices',level:'M',title:R('Сравнить тарифы 3 перевозчиков по 12 направлениям','3 тасымалдаушының 12 бағыт бойынша тарифтерін салыстыру','Compare 3 carriers\' rates on 12 routes'),
 brief:'Нужно сравнить тарифы трёх перевозчиков на 12 направлениях и показать, у кого ниже тариф на каждом.',scope:prices('Грузоперевозки',36,3,{attributes:'Тариф за кг, срок, минимальный вес'})},
 {performer:'s3',share:0.3,days:2,start:10,rating:5,result:result.prices,review:R('Чёткая таблица, пользуемся каждый день.','Нақты кесте, күн сайын қолданамыз.','A clear table; we use it every day.')});
done('h23',{client:'b3',service:'excel',level:'L',title:R('Сводный отчёт по оплатам за семестр','Семестр бойынша төлемдердің жиынтық есебі','Semester payments summary'),
 brief:'Оплаты за сентябрь–ноябрь по всем группам. Нужен управленческий отчёт: связанные листы, сводная по группам, долги, три графика.',scope:excel('Оплаты за семестр',6,{sources:'3',formulas:'Сводные по группам и месяцам',charts:'3'})},
 {performer:'s2',share:0.3,days:5,start:9,rating:5,result:result.excel,review:R('Отчёт показали учредителям без правок.','Есепті құрылтайшыларға түзетусіз көрсеттік.','We showed the report to the founders without edits.')});

/* ---- Refused after payment: the client chose a full refund (one of the two refund cases) ---- */
{
 const created=day(-12,11),s=story('h20',{client:'b5',service:'excel',level:'S',title:R('Сверить прайс поставщика масел: 50 строк','Май жеткізушісінің прайсын тексеру: 50 жол','Check an oil supplier\'s price list: 50 rows'),
  brief:'Прайс поставщика масел на 50 строк. Нужно сверить цены с прошлым месяцем и отметить изменения.',scope:excel('Изменения цен поставщика',1,{sources:'2'}),created});
 s.offer('s5',0.3,1,created+HOUR).choose('s5',created+3*HOUR).pay(created+4*HOUR);
 s.refuse(day(-11,10),'Заболел и не успею сдать в срок, извините.');
 s.refund(day(-11,12));
 note('b5','performerRefused',{orderId:s.o.id},day(-11,10));
 note('a1','performerRefused',{orderId:s.o.id},day(-11,10));
 note('s5','deadlineRefund',{orderId:s.o.id},day(-11,12));
}

/* ---- In the admin's payout queue: accepted yesterday ---- */
const payoutDue=story('h24',{client:'b2',service:'information',level:'M',title:R('Конкуренты: 8 таможенных брокеров Алматы','Бәсекелестер: Алматыдағы 8 кеден брокері','Competitors: 8 customs brokers in Almaty'),
 brief:'Нужна таблица 8 таможенных брокеров Алматы: услуги, цены с сайтов, сроки, условия. К каждой строке ссылка.',scope:information('Таможенные брокеры',40,8),created:day(-6,10)});
payoutDue.offer('s3',0.4,3,day(-6,12)).choose('s3',day(-6,15)).pay(day(-6,16),'invoice');
payoutDue.deliver(day(-3,12),result.information[0],result.information[1]).accept(day(-1,11)).rate(day(-1,12),5,R('Полная картина рынка за три дня.','Үш күнде нарықтың толық көрінісі.','The full market picture in three days.'));
note('a1','readyForPayout',{orderId:payoutDue.o.id},day(-1,11),false);
note('s3','clientAccepted',{orderId:payoutDue.o.id},day(-1,11));
note('s3','reviewReceived',{orderId:payoutDue.o.id},day(-1,12));

/* ---- Missed deadline: the client chooses a refund or passing the task to another performer ---- */
const missed=story('h25',{client:'b6',service:'catalog',level:'M',title:R('Карточки 24 букетов для сайта','Сайтқа арналған 24 гүл шоғының карточкасы','Website cards for 24 bouquets'),
 brief:'24 букета новой коллекции. Нужны карточки для сайта: состав, размер, цена из прайса, повод.',scope:catalog(24,{attributes:'Состав, размер, повод'}),created:day(-5,10)});
missed.offer('s5',0.3,3,day(-5,12)).choose('s5',day(-4,15)).pay(day(-4,18));
missed.o.failureNotified=true;missed.o.deadlineNotified=true;
note('s5','deadlineApproaching',{orderId:missed.o.id},Date.parse(missed.o.deadline)-2*HOUR,false);
note('b6','performerFailed',{orderId:missed.o.id},Date.parse(missed.o.deadline)+60000,false);

/* ---- Dispute after the free revision: waiting for the admin ---- */
const argued=story('h26',{client:'b2',service:'content',level:'M',title:R('Отчёт по рекламе за ноябрь: 3 выгрузки','Қараша айының жарнама есебі: 3 жүктеме','November ads report: 3 exports'),
 brief:'Три обезличенные выгрузки рекламы за ноябрь (поиск, соцсети, 2ГИС). Нужен отчёт: расход, заявки, стоимость заявки по каналам и выводы.',scope:content('У какого канала ниже стоимость заявки',3,{period:'Ноябрь',metrics:'Расход, заявки, стоимость заявки'}),created:day(-5,11)});
argued.offer('s4',0.4,2,day(-5,14)).choose('s4',day(-4,10)).pay(day(-4,12),'invoice');
argued.deliver(day(-2,10),result.content[0],result.content[1]);
argued.revise(day(-2,16),ownItem('content','M',0),'Нет стоимости заявки по 2ГИС, хотя выгрузка была.','Стоимость заявки по всем трём каналам.');
argued.deliver(day(-1,11),'Добавила 2ГИС: в выгрузке нет заявок за 2 недели, посчитала по оставшимся.',result.content[1]);
argued.dispute(day(-1,16),'incomplete','По 2ГИС посчитано только за половину месяца, вывод по каналу неверный.');
argued.respond(day(-1,18),'В выгрузке 2ГИС нет данных за 1–14 ноября, это отмечено в отчёте. Посчитала по тому, что передано.');
note('a1','disputeOpened',{orderId:argued.o.id},day(-1,16),false);
note('s4','disputeOpenedPerformer',{orderId:argued.o.id},day(-1,16));
note('s4','clientCorrection',{orderId:argued.o.id,reason:argued.o.customerRevision.reason},day(-2,16));

/* ---- Result waiting for acceptance by the client ---- */
const review=story('h27',{client:'b5',service:'content',level:'S',title:R('Отчёт по продажам за ноябрь из выгрузки Kaspi','Kaspi жүктемесі бойынша қараша айының сату есебі','November sales report from a Kaspi export'),
 brief:'Обезличенная выгрузка продаж за ноябрь. Отчёт по тому же шаблону, что в октябре: выручка по неделям и по группам товаров.',scope:content('Как шли продажи в ноябре',1,{period:'Ноябрь',source:'Выгрузка Kaspi без данных покупателей'}),created:day(-3,10)});
review.offer('s4',0.4,1,day(-3,12)).choose('s4',day(-3,15)).pay(day(-2,10)).deliver(day(-1,9),result.content[0],result.content[1]);
note('b5','deliverySubmitted',{orderId:review.o.id},day(-1,9),false);

/* ---- Free revision by one checklist item: the performer fixes it ---- */
const revised=story('h28',{client:'b4',service:'catalog',level:'M',title:R('Карточки 25 новых товаров для Kaspi','Kaspi үшін 25 жаңа тауардың карточкасы','Kaspi cards for 25 new products'),
 brief:'25 новых изделий к Новому году. Карточки по тому же шаблону Kaspi, что в прошлый раз, размеры — во второй вкладке файла.',scope:catalog(25,{attributes:'Размер, материал, цвет'}),created:day(-4,10)});
revised.offer('s1',0.2,3,day(-4,12)).choose('s1',day(-3,13)).pay(day(-3,15)).deliver(day(-1,12),result.catalog[0],result.catalog[1]);
revised.revise(day(-1,18),ownItem('catalog','M',0),'В 6 карточках нет размеров, а они были в файле.','Размеры во всех 25 карточках, как во второй вкладке файла.');
note('s1','clientCorrection',{orderId:revised.o.id,reason:revised.o.customerRevision.reason},day(-1,18),false);

/* ---- The first order of a new client, in work ---- */
const dairy=story('h29',{client:'b1',service:'prices',level:'M',title:R('Сверить прайсы 3 поставщиков молочки','Сүт өнімдерінің 3 жеткізушісінің прайстарын салыстыру','Compare price lists of 3 dairy suppliers'),
 brief:'Молоко, сливки, сыр и масло у трёх поставщиков кафе. Нужно сравнить цены по 40 позициям и показать, где выгоднее брать каждую.',scope:prices('Молочные продукты для кафе',40,3,{attributes:'Цена с НДС, фасовка, минимальная партия'}),created:day(-2,9,30)});
dairy.offer('s3',0.3,3,day(-2,11)).choose('s3',day(-2,15)).pay(day(-2,16));
note('b1','paymentConfirmed',{orderId:dairy.o.id},day(-2,16));
note('s3','offerChosen',{orderId:dairy.o.id},day(-2,15));
note('s3','assignmentConfirmed',{orderId:dairy.o.id,userId:'b1'},day(-2,16));

/* ---- A newcomer chosen for her first task; the company director has to approve the purchase ---- */
const approval=story('h30',{client:'b3',service:'excel',level:'S',title:R('Журнал посещаемости за декабрь: одна таблица','Желтоқсандағы сабаққа қатысу журналы: бір кесте','December attendance log in one table'),
 brief:'Посещаемость шести групп ведётся в разных файлах. Нужна одна таблица на декабрь: ученик, группа, даты, пропуски.',scope:excel('Посещаемость за декабрь',1,{sources:'6',missing:'Отметить'}),created:day(-1,10)});
approval.offer('s6',0.2,2,day(-1,12)).offer('s5',0.5,1,day(-1,14)).choose('s6',ago(2.5));
note('s6','offerChosen',{orderId:approval.o.id},ago(2.5),false);
note('demo-dana-director','approvalRequested',{orderId:approval.o.id},ago(2.5),false);

/* ---- The market today: briefs with offers and one waiting for its first offer ---- */
const rates=story('h31',{client:'b2',service:'prices',level:'M',title:R('Тарифы 3 складов временного хранения','3 уақытша сақтау қоймасының тарифтері','Rates of 3 temporary storage warehouses'),
 brief:'Нужно собрать тарифы трёх складов временного хранения по 120 позициям услуг и свести их в одну таблицу для клиентов.',scope:prices('Складские услуги',120,3),created:day(-1,11)});
rates.offer('s3',0.2,2,day(-1,15));
note('b2','offerReceived',{orderId:rates.o.id},day(-1,15),false);
const cleanup=story('h32',{client:'b5',service:'excel',level:'S',title:R('Очистить прайс поставщика: 48 строк','Жеткізуші прайсын тазалау: 48 жол','Clean a supplier price list: 48 rows'),
 brief:'Прайс нового поставщика фильтров: 48 строк, цены текстом и с пробелами. Нужна чистая таблица с числами и артикулами.',scope:excel('Чистый прайс поставщика',1,{cleaning:'Цены в числа, лишние пробелы'}),created:ago(5)});
cleanup.offer('s6',0.3,1,ago(3.5)).offer('s1',0.6,1,ago(2));
note('b5','offerReceived',{orderId:cleanup.o.id},ago(3.5),false);
note('b5','offerReceived',{orderId:cleanup.o.id},ago(2),false);
const bouquets=story('h33',{client:'b6',service:'excel',level:'M',title:R('Себестоимость букетов: таблица на 3 листа','Гүл шоқтарының өзіндік құны: 3 парақтық кесте','Bouquet cost price: a 3-sheet table'),
 brief:'Нужна таблица себестоимости 15 букетов: цены цветов, упаковка, работа флориста, наценка. Три листа: справочник, расчёт, итог.',scope:excel('Себестоимость букетов',3,{formulas:'Себестоимость и наценка'}),created:ago(4)});
bouquets.offer('s2',0.4,3,ago(1));
note('b6','offerReceived',{orderId:bouquets.o.id},ago(1),false);
const novelties=story('h34',{client:'b4',service:'catalog',level:'S',title:R('Описания 10 новинок для Instagram-магазина','Instagram-дүкен үшін 10 жаңа тауардың сипаттамасы','Descriptions of 10 new items for the Instagram shop'),
 brief:'10 новых изделий к праздникам. Нужны описания для постов: материал, размер, уход, по 300 знаков.',scope:catalog(10,{length:'до 300 знаков',output:'DOCX'}),created:ago(1.5)});
const collection=story('h35',{client:'demo-employee',service:'catalog',level:'M',title:R('Карточки 16 изделий новой коллекции','Жаңа коллекциядағы 16 бұйымның карточкасы','Cards for 16 items of the new collection'),
 brief:'Новая коллекция: 16 столов и стеллажей. Нужны карточки для сайта по тому же шаблону, что в ноябре: размеры, порода дерева, покрытие.',scope:catalog(16,{attributes:'Размеры, порода дерева, покрытие'}),created:ago(6)});
for(const o of [rates.o,cleanup.o,bouquets.o,novelties.o,collection.o])for(const performer of users.filter(account=>account.role==='performer'))
 if(user(performer.id).accessLevels[o.serviceId]>=Math.max(config.categoryMinAccessLevel[o.serviceId]||1,config.levels.indexOf(o.level)+1))note(performer.id,'eligibleCase',{orderId:o.id},Date.parse(o.openedAt),!['s5','s6'].includes(performer.id));

/* ---- Levels earned by history, at the moment the rule was met ---- */
const acceptedAt=key=>Date.parse(orders.find(o=>o.id===key).acceptedAt);
grant('s3','prices',2,'history',acceptedAt('h09'));
grant('s2','excel',3,'history',acceptedAt('h15'));
grant('s1','catalog',3,'history',acceptedAt('h21'));
// Alikhan asked for level 3 in prices by a practical assignment; the admin has not checked it yet.
assignment('s3','prices',3,'Сравнил 300 позиций канцтоваров у 4 поставщиков: цены на одну дату, несопоставимые отмечены, рекомендации по закупке с экономией в процентах.',day(-1,20));
// Kamila passed the price-comparison quiz; her practical answer waits for the admin.
test('s6','prices',ago(6),6,'Возьму цены на одну дату, к каждой строке приложу ссылку, разные фасовки приведу к цене за единицу и отмечу.',false);

/* ---- Conversations inside orders: short, practical, no contacts ---- */
chat(dairy.o,'b1','Здравствуйте! Цены нужны с НДС, как в накладных.',day(-2,16,20),['s3']);
chat(dairy.o,'s3','Хорошо, сведу всё с НДС. У третьего поставщика прайс действует до 1 декабря, отмечу это в таблице.',day(-2,17,5),['b1']);
chat(dairy.o,'b1','Да, отметьте, пожалуйста. Сыр берём только в брусках.',day(-1,9,40),['s3']);
chat(dairy.o,'s3','Два поставщика готовы, третьего доделаю завтра до обеда.',ago(1.5));
note('b1','chatReceived',{orderId:dairy.o.id},ago(1.5),false,'message');
chat(revised.o,'b4','Арман, в 6 карточках нет размеров, а в брифе они были в чек-листе.',day(-1,18,5),['s1']);
chat(revised.o,'s1','Вижу, размеры были во второй вкладке файла. Исправлю до завтрашнего вечера.',day(-1,19,30),['b4']);
chat(argued.o,'b2','Почему по 2ГИС только половина месяца?',day(-1,12),['s4']);
chat(argued.o,'s4','В выгрузке нет данных за 1–14 ноября. Если есть полная, пришлите, пересчитаю.',day(-1,12,40),['b2']);
chat(argued.o,'b2','Полной нет. Значит, вывод по 2ГИС делать нельзя.',day(-1,15,50),['s4']);
chat(argued.o,'a1','Спор принят. Решение по пункту чек-листа — в течение 2 рабочих дней.',day(-1,16,30),['b2','s4']);
chat(missed.o,'b6','Дияс, срок по карточкам уже прошёл. Когда они будут готовы?',Date.parse(missed.o.deadline)+14*HOUR<NOW?Date.parse(missed.o.deadline)+14*HOUR:ago(0.5),[]);
chat(cleanup.o,'s6','Здравствуйте! В прайсе есть цены в рублях или все в тенге?',ago(3.4),['b5','s1']);
chat(cleanup.o,'b5','Все в тенге. Артикулы оставьте как у поставщика.',ago(3),['s6','s1']);
chat(approval.o,'b3','Камила, ждём согласования директора, обычно это до конца дня.',ago(2),['s6']);
chat(orders.find(o=>o.id==='h23'),'b3','Спасибо, отчёт показали учредителям.',Date.parse(orders.find(o=>o.id==='h23').acceptedAt)+2*HOUR,['s2']);
chat(review.o,'s4','Отчёт загрузила. Неделя 18–24 ноября самая сильная, это в выводах.',day(-1,9,5),[]);

/* ---- Ids in the order the briefs were posted; the newest first, as the product stores them ---- */
orders.sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
const ids=new Map(orders.map((o,index)=>[o.id,'SB-'+(1001+index)]));
const rename=value=>ids.get(value)??value;
for(const o of orders)o.id=rename(o.id);
for(const list of [applications,messages,ledger,activityLog])for(const item of list)item.orderId=rename(item.orderId);
for(const item of reviews)item.orderId=rename(item.orderId);
for(const item of notifications)if(item.params?.orderId)item.params.orderId=rename(item.params.orderId);
for(const row of ledger)row.id=row.id.replace(/^txn-h\d+/,'txn-'+row.orderId);
const newest=(a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt);
orders.sort(newest);applications.sort(newest);reviews.sort(newest);notifications.sort(newest);ledger.sort(newest);activityLog.sort(newest);levelAssignments.sort(newest);skillTests.sort(newest);
messages.sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
// Notices older than today are read: a returning visitor sees only today's news as new.
for(const item of notifications)if(!item.read&&Date.parse(item.createdAt)<day(-1,0)&&item.userId!=='a1')item.read=true;

window.SBSeed={
 schemaVersion:9,
 meta:{appName:'SkillBridge',schemaVersion:9,personaSeedVersion:2,demoMode:true,createdAt:iso(NOW),lastModified:iso(NOW)},
 settings:{language:'ru',currency:'KZT',timezone:TZ,nonWorkingDates,model:config},
 users,services:[],orders,applications,skillTests,messages,reviews,notifications,ledger,activityLog,levelAssignments,drafts:[],profileConsent:[]
};

window.SBTestBank={
 excel:[{q:{ru:'Как найти дубликаты?',kz:'Қайталанатын мәндерді қалай табуға болады?'},a:[{ru:'Условное форматирование или COUNTIF',kz:'Шартты пішімдеу немесе COUNTIF'},{ru:'Изменить цвет всей таблицы',kz:'Бүкіл кесте түсін өзгерту'},{ru:'Удалить все строки',kz:'Барлық жолды жою'}],correct:0},{q:{ru:'В ячейке пустое значение. Как поступить?',kz:'Ұяшықта бос мән бар. Не істейсіз?'},a:[{ru:'Придумать значение',kz:'Мәнді ойдан шығару'},{ru:'Отметить пропуск и уточнить',kz:'Бос орынды белгілеп, нақтылау'},{ru:'Скрыть строку',kz:'Жолды жасыру'}],correct:1},{q:{ru:'Как сохранить таблицу для импорта?',kz:'Импорт үшін кестені қалай сақтау керек?'},a:[{ru:'В формате CSV при согласовании',kz:'Келісілген CSV пішімінде'},{ru:'Только скриншотом',kz:'Тек скриншот түрінде'},{ru:'Только устно',kz:'Тек ауызша'}],correct:0},{q:{ru:'Можно ли молча удалить подозрительные строки?',kz:'Күмәнді жолдарды ескертусіз жоюға бола ма?'},a:[{ru:'Да, всегда',kz:'Иә, әрқашан'},{ru:'Только при дедлайне',kz:'Тек мерзім қысқанда'},{ru:'Нет, нужны пометки и журнал',kz:'Жоқ, белгі мен журнал қажет'}],correct:2}],
 catalog:[{q:{ru:'Что делать, если цена не указана?',kz:'Баға көрсетілмесе не істеу керек?'},a:[{ru:'Угадать ее',kz:'Болжап жазу'},{ru:'Отметить и запросить уточнение',kz:'Белгілеп, нақтылау сұрау'},{ru:'Скопировать у конкурента',kz:'Бәсекелестен алу'}],correct:1},{q:{ru:'Зачем нужен SKU?',kz:'SKU не үшін қажет?'},a:[{ru:'Для идентификации товара',kz:'Тауарды сәйкестендіру үшін'},{ru:'Только для дизайна',kz:'Тек дизайн үшін'},{ru:'Это название компании',kz:'Бұл компания атауы'}],correct:0},{q:{ru:'Что проверить перед сдачей каталога?',kz:'Каталогты тапсырар алдында не тексеру керек?'},a:[{ru:'Только цвет таблицы',kz:'Тек кесте түсін'},{ru:'Только количество файлов',kz:'Тек файл санын'},{ru:'Обязательные поля и цены',kz:'Міндетті өрістер мен бағаларды'}],correct:2},{q:{ru:'Исходные данные содержат 20 товаров. Можно добавить случайные товары?',kz:'20 тауар берілсе, кездейсоқ тауарларды қосуға бола ма?'},a:[{ru:'Нет, строго по брифу',kz:'Жоқ, тек бриф бойынша'},{ru:'Да, чтобы казалось больше',kz:'Иә, көбірек көрінуі үшін'},{ru:'Да, без согласования',kz:'Иә, келісімсіз'}],correct:0}],
 research:[{q:{ru:'Какие источники предпочтительны?',kz:'Қандай дереккөздер маңызды?'},a:[{ru:'Проверяемые публичные ссылки',kz:'Тексерілетін ашық сілтемелер'},{ru:'Слухи',kz:'Өсек-аяң'},{ru:'Несуществующие страницы',kz:'Болмаған парақтар'}],correct:0},{q:{ru:'Можно ли выдумывать цены конкурентов?',kz:'Бәсекелестер бағасын ойдан жазуға бола ма?'},a:[{ru:'Да',kz:'Иә'},{ru:'Нет, нужно проверить или указать отсутствие',kz:'Жоқ, тексеру не белгілеу керек'},{ru:'Если красиво выглядит',kz:'Әдемі көрінсе'}],correct:1},{q:{ru:'Сколько компаний в базовом анализе конкурентов?',kz:'Базалық бәсекелестер талдауында қанша компания бар?'},a:[{ru:'1',kz:'1'},{ru:'20',kz:'20'},{ru:'5',kz:'5'}],correct:2},{q:{ru:'Что делать с несопоставимыми предложениями?',kz:'Салыстыруға келмейтін ұсыныстармен не істеу керек?'},a:[{ru:'Отметить различия и ограничения',kz:'Айырмашылықтар мен шектеулерді көрсету'},{ru:'Приравнять всё без объяснений',kz:'Түсіндірмей теңестіру'},{ru:'Удалить все ссылки',kz:'Барлық сілтемені жою'}],correct:0}]
};

})();
