/* Original sample content. Names, orders, ratings and all monetary events are DEMO data. */
(function(){
'use strict';
const date=(hours=0)=>new Date(Date.now()+hours*3600e3).toISOString();
window.SBSeed={
 schemaVersion:8,
 meta:{appName:'SkillBridge',schemaVersion:8,personaSeedVersion:1,demoMode:true,createdAt:date(),lastModified:date()},
 settings:{language:'ru',currency:'KZT',timezone:'Asia/Almaty',// Official public holidays of Kazakhstan inside the pilot window (transfers of days off are not included).
  nonWorkingDates:['2026-12-16','2027-01-01','2027-01-02','2027-01-07','2027-03-08','2027-03-21','2027-03-22','2027-03-23'],model:window.SBModel.config},
 users:[
  {id:'demo-employee',role:'business',name:'DEMO · Employee',company:'DEMO · North Workshop',companyMembership:{companyId:'demo-north',role:'employee'},skills:[],available:true,demo:true},
  {id:'demo-approver',role:'business',name:'DEMO · Manager',company:'DEMO · North Workshop',companyMembership:{companyId:'demo-north',role:'approver'},skills:[],available:true,demo:true},
  {id:'b1',role:'business',name:'Aigerim Zhumabayeva',age:36,company:'Aigerim Coffee',field:{ru:'Кафе и рестораны',kz:'Кафелер мен мейрамханалар',en:'Cafés and restaurants'},legalForm:'ТОО',size:'14',bio:{ru:'Владелица кафе Aigerim Coffee.',kz:'Aigerim Coffee кафесінің иесі.',en:'Owner of Aigerim Coffee.'},skills:[],available:true,demo:true},
  {id:'b2',role:'business',name:'Yerlan Saparov',age:41,company:'Saparov Consulting',field:{ru:'Таможенный и логистический консалтинг',kz:'Кеден және логистика бойынша кеңес беру',en:'Customs and logistics consulting'},legalForm:'ТОО',size:'9',bio:{ru:'Директор фирмы по таможенному и логистическому консалтингу.',kz:'Кеден және логистика бойынша кеңес беретін фирманың директоры.',en:'Director of a customs and logistics consulting firm.'},skills:[],available:true,demo:true},
  {id:'b3',role:'business',name:'Dana Kenzhebekova',age:27,company:'Dana Education',legalForm:'ТОО',size:'20',companyMembership:{companyId:'demo-dana-education',role:'employee'},bio:{ru:'Администратор образовательного центра. Дана оформляет заказы, директор их согласовывает.',kz:'Білім беру орталығының әкімшісі. Дана тапсырыс береді, директор оларды мақұлдайды.',en:'Education centre administrator. Dana places orders and the director approves them.'},field:{ru:'Образование',kz:'Білім',en:'Education'},skills:[],available:true,demo:true},
  {id:'demo-dana-director',role:'business',name:'Dana Education · Director (DEMO)',company:'Dana Education',companyMembership:{companyId:'demo-dana-education',role:'approver'},skills:[],available:true,demo:true},
  {id:'b4',role:'business',name:'Madina',age:29,company:'ИП Мадина',companyLabel:{ru:'ИП Мадина',kz:'ЖК Мадина',en:'Madina · Sole trader'},legalForm:'ИП',size:'1',bio:{ru:'Ведёт магазин в Instagram.',kz:'Instagram дүкенін жүргізеді.',en:'Runs an Instagram shop.'},field:{"ru": "ИП без сотрудников", "kz": "Қызметкерсіз ЖК", "en": "Sole trader without staff"},skills:[],available:true,demo:true},
  {id:'s1',role:'performer',name:'Arman',age:23,studentStatus:'other',company:'',field:{"ru": "Карточки товаров", "kz": "Тауар карточкалары", "en": "Product cards"},bio:{"ru": "Работающий выпускник", "kz": "Жұмыс істейтін түлек", "en": "Employed graduate"},skills:['catalog'],available:true,demo:true},
  {id:'s2',role:'performer',name:'Aruzhan Tulegenova',age:20,university:'KBTU',studentStatus:'student',company:'',field:{"ru": "Таблицы и прайсы", "kz": "Кестелер мен прайстар", "en": "Spreadsheets and price lists"},bio:{"ru": "Студентка 3 курса, финансы, КБТУ. Excel и данные.", "kz": "ҚБТУ-дың қаржы мамандығы бойынша 3-курс студенті. Excel және деректер.", "en": "Third-year Finance student at KBTU. Excel and data."},skills:['excel'],available:true,demo:true},
  {id:'s3',role:'performer',name:'Alikhan Serikbayev',age:19,university:'IITU',studentStatus:'student',company:'',field:{"ru": "Сравнение цен, анализ конкурентов", "kz": "Бағаларды салыстыру, бәсекелестерді талдау", "en": "Price comparison and competitor analysis"},bio:{"ru": "Студент 2 курса, IT, IITU. Сбор цен, сравнение поставщиков и конкурентов.", "kz": "ХАТУ-дың IT мамандығы бойынша 2-курс студенті. Баға жинау, жеткізушілер мен бәсекелестерді салыстыру.", "en": "Second-year IT student at IITU. Price collection, supplier and competitor comparison."},skills:['information','prices'],available:true,demo:true},
  {id:'s4',role:'performer',name:'Ayaulym',age:21,university:'KazNU',studentStatus:'student',company:'',field:{"ru": "Отчёты по продажам и рекламе", "kz": "Сату және жарнама есептері", "en": "Sales and ad reports"},bio:{"ru": "Студентка 4 курса, маркетинг, КазНУ. Отчёты по обезличенным выгрузкам.", "kz": "ҚазҰУ-дың маркетинг мамандығы бойынша 4-курс студенті. Иесіздендірілген жүктемелер бойынша есептер.", "en": "Fourth-year Marketing student at KazNU. Reports from anonymised exports."},skills:['content'],available:true,demo:true},
  {id:'a1',role:'admin',company:'SkillBridge',field:'Operations',bio:'Демо-оператор платформы.',skills:[],available:true,demo:true}
 ],
 services:[],
 orders:[
  {id:'SB-1001',serviceId:'excel',level:'M',businessId:'b2',performerId:'s2',title:{ru:'Обновить прайс-лист магазина',kz:'Дүкен бағалар тізімін жаңарту',en:'Update the shop price list'},brief:'Выровнять 60 демонстрационных строк прайса; отметить пропуски и дубликаты.',notes:'Формат результата: CSV + изменения.',inputFile:null,status:'completed',demoPaymentProvider:'card',demoPayment:true,revisionCount:0,deadline:date(48),createdAt:date(-15),updatedAt:date(-4),delivery:null,qa:null,review:null,demoPayout:true,paidOutAt:date(-4),dispute:null},
  {id:'SB-1002',serviceId:'catalog',level:'M',businessId:'b2',performerId:null,title:{ru:'Подготовить 30 товарных карточек · DEMO',kz:'30 тауар карточкасын дайындау · DEMO',en:'Prepare 30 product cards · DEMO'},brief:'Подготовьте 30 карточек для Kaspi/Wildberries. Заполните все обязательные поля и сверьте каждую карточку с данными клиента.',notes:'Без доступа к реальным системам магазина.',inputFile:null,status:'open_for_performers',demoPaymentProvider:'card',demoPayment:true,revisionCount:0,deadline:date(72),createdAt:date(-7),updatedAt:date(-5),delivery:null,qa:null,review:null,demoPayout:false,dispute:null}
 ],
 applications:[],
 skillTests:[['s1','catalog'],['s2','excel'],['s3','information'],['s3','prices'],['s4','content']].map(([userId,serviceId])=>({id:'test-'+userId+'-'+serviceId,userId,serviceId,score:4,total:4,passed:true,practicalApproved:true,createdAt:date(-25)})),

 messages:[{id:'msg-seed-1',orderId:'SB-1001',authorId:'b2',text:'Пожалуйста, сохраните исходные цены без округления.',createdAt:date(-9),readBy:['b2']},{id:'msg-seed-2',orderId:'SB-1001',authorId:'s3',text:'Принято, отмечу изменения отдельным списком.',createdAt:date(-8),readBy:['s2']},{id:'msg-seed-3',orderId:'SB-1002',authorId:'b1',text:'Здравствуйте! Подскажите, когда исполнитель сможет начать подготовку карточек?',createdAt:date(-5.5),readBy:['b1']},{id:'msg-seed-4',orderId:'SB-1002',authorId:'a1',text:'Здравствуйте! Задача опубликована: исполнители с пройденным тестом присылают отклики с ценой и сроком. Исполнителя выбираете вы.',createdAt:date(-5),readBy:['a1']}],
 reviews:[],
 notifications:[{id:'nt-1',userId:'a1',type:'order',key:'orderAwaitingConfirmation',params:{orderId:'SB-1002'},createdAt:date(-5),read:false}],
 ledger:[],
 activityLog:[{id:'evt-1',orderId:'SB-1001',actorId:'a1',action:'Demo order created',createdAt:date(-15)},{id:'evt-2',orderId:'SB-1001',actorId:'s3',action:'Completed · DEMO',createdAt:date(-4)},{id:'evt-3',orderId:'SB-1002',actorId:'b1',action:'Demo order created',createdAt:date(-7)}],
 profileConsent:[]
};
// P4/P6 — explicitly fictional, consented examples with a verified performer.
for(let index=0;index<5;index++){
 const when=date(-48-index*24),id='SB-DEMO-'+(index+1),serviceId=index%2?'information':'prices';
 window.SBSeed.orders.push({id,serviceId,level:'M',businessId:'b2',performerId:'s3',status:'completed',title:{ru:'Пример работы · DEMO',kz:'Жұмыс үлгісі · DEMO',en:'Work sample · DEMO'},brief:'DEMO',demoPayment:true,demoPaymentProvider:'card',demoPayout:true,customerSignedAt:date(-96-index*24),performerSignedAt:date(-95-index*24),deadline:when,createdAt:date(-96-index*24),updatedAt:when,paidOutAt:when,delivery:{at:when,text:'DEMO'},qa:{passed:true,type:'full',note:'DEMO'}});
 window.SBSeed.reviews.push({orderId:id,authorId:'b2',performerId:'s3',rating:5,publishedConsent:true,demo:true,text:{ru:'Демо-отзыв: источники перечислены, пропуски отмечены.',kz:'Демо пікір: дереккөздер көрсетілді, бос мәндер белгіленді.',en:'Demo review: sources listed and missing values flagged.'}});
}
// Fictional examples for defense walkthroughs. IDs are disjoint from user-created cases.
const defenseOrders=[
 ['EX-1','excel','S','Очистка таблицы','Кестені тазалау','Clean one spreadsheet'],
 ['EX-2','excel','M','Сводка продаж','Сату қорытындысы','Monthly sales summary'],
 ['CAT-1','catalog','S','Карточки товаров','Тауар карточкалары','Product cards'],
 ['PRICE-1','prices','L','Сравнение цен поставщиков','Жеткізушілер бағасын салыстыру','Supplier price comparison'],
 ['PRICE-2','prices','S','Сбор цен у одного поставщика','Бір жеткізушінің бағаларын жинау','Price collection from one supplier'],
 ['CONTENT-1','content','S','Отчёт по продажам за месяц','Айлық сату есебі','Monthly sales report'],
 ['CONTENT-2','content','M','Отчёт по рекламе: 3 выгрузки','Жарнама есебі: 3 жүктеме','Ad report: 3 exports']
];
for(const [key,serviceId,level,ru,kz,en] of defenseOrders){
 window.SBSeed.orders.push({id:'SB-DEF-'+key,serviceId,level,businessId:'b2',performerId:null,status:'open_for_performers',title:{ru:ru+' · DEMO',kz:kz+' · DEMO',en:en+' · DEMO'},brief:'DEMO',demoPayment:true,demoPaymentProvider:'card',customerSignedAt:date(-3),openedAt:date(-26),createdAt:date(-48),deadline:date(48),updatedAt:date(-3),revisionCount:0});
}
{
 const id='SB-DEF-EX-COMPLETE',when=date(-24);
 window.SBSeed.orders.push({id,serviceId:'excel',level:'M',businessId:'b2',performerId:'s2',status:'completed',title:{ru:'Сводка продаж · DEMO',kz:'Сату қорытындысы · DEMO',en:'Sales summary · DEMO'},brief:'DEMO',demoPayment:true,demoPaymentProvider:'card',demoPayout:true,customerSignedAt:date(-96),deadline:when,createdAt:date(-96),updatedAt:when,paidOutAt:when,delivery:{version:1,at:date(-48),by:'s2',customerVisible:true,text:'DEMO · XLSX'},qa:{passed:true,type:'full',note:'DEMO'}});
 window.SBSeed.reviews.push({orderId:id,authorId:'b2',performerId:'s2',rating:4.8,publishedConsent:true,demo:true,text:{ru:'DEMO: строки сверены, пропуски отмечены.',kz:'DEMO: жолдар тексеріліп, бос мәндер белгіленген.',en:'DEMO: rows were checked and missing values flagged.'}});
}
for(const account of window.SBSeed.users)if(account.role==='performer')account.selfEmployed=true;
// Demo access levels (B-07): level 1 opens S, level 2 opens S and M, level 3 opens S, M and L.
for(const test of window.SBSeed.skillTests){
 const account=window.SBSeed.users.find(item=>item.id===test.userId);
 (account.accessLevels??={})[test.serviceId]=test.serviceId==='content'?2:3;
}
// Arman also passed the spreadsheet test and stands at level 1 there: the demo shows a locked M task and the way to open it (T-09).
window.SBSeed.skillTests.push({id:'test-s1-excel',userId:'s1',serviceId:'excel',score:3,total:4,passed:true,practicalApproved:true,createdAt:date(-6)});
window.SBSeed.users.find(item=>item.id==='s1').accessLevels.excel=1;
window.SBSeed.users.find(item=>item.id==='s1').skills.push('excel');
for(const order of window.SBSeed.orders){
 order.demoSeed=true;
 // Open tasks wait for offers: payment comes after the client chooses a performer (B-10).
 if(order.status==='open_for_performers'){order.demoPayment=false;delete order.demoPaymentProvider;delete order.deadline;delete order.customerSignedAt;order.openedAt??=order.createdAt;}
 if(!order.demoPayment)continue;
 order.price??=window.SBModel.config.packages[order.serviceId][order.level].price;
 order.chosenAt??=order.createdAt;
 const {config,calculate}=window.SBModel;
 const amounts=calculate(config.packages[order.serviceId][order.level].price);
 order.financialSnapshot={version:config.modelVersion,provider:order.demoPaymentProvider,amounts};
 const entries={held:amounts.clientTotal,provider_card_fee:amounts.cardFee};
 if(order.demoPayout)Object.assign(entries,{
  split_performer_gross:amounts.performerGross,social_payment:amounts.socialPayment,
  platform_commission:amounts.commission,provider_payout_fee:amounts.payoutFee,
  simplified_tax:amounts.tax,platform_contribution:amounts.contribution,performer_net_payout:amounts.performerNet
 });
 for(const [type,amount] of Object.entries(entries))window.SBSeed.ledger.push({
  id:'txn-'+order.id+'-'+type,orderId:order.id,type,amount,createdAt:order.updatedAt,demo:true
 });
}

window.SBTestBank={
 excel:[{q:{ru:'Как найти дубликаты?',kz:'Қайталанатын мәндерді қалай табуға болады?'},a:[{ru:'Условное форматирование или COUNTIF',kz:'Шартты пішімдеу немесе COUNTIF'},{ru:'Изменить цвет всей таблицы',kz:'Бүкіл кесте түсін өзгерту'},{ru:'Удалить все строки',kz:'Барлық жолды жою'}],correct:0},{q:{ru:'В ячейке пустое значение. Как поступить?',kz:'Ұяшықта бос мән бар. Не істейсіз?'},a:[{ru:'Придумать значение',kz:'Мәнді ойдан шығару'},{ru:'Отметить пропуск и уточнить',kz:'Бос орынды белгілеп, нақтылау'},{ru:'Скрыть строку',kz:'Жолды жасыру'}],correct:1},{q:{ru:'Как сохранить таблицу для импорта?',kz:'Импорт үшін кестені қалай сақтау керек?'},a:[{ru:'В формате CSV при согласовании',kz:'Келісілген CSV пішімінде'},{ru:'Только скриншотом',kz:'Тек скриншот түрінде'},{ru:'Только устно',kz:'Тек ауызша'}],correct:0},{q:{ru:'Можно ли молча удалить подозрительные строки?',kz:'Күмәнді жолдарды ескертусіз жоюға бола ма?'},a:[{ru:'Да, всегда',kz:'Иә, әрқашан'},{ru:'Только при дедлайне',kz:'Тек мерзім қысқанда'},{ru:'Нет, нужны пометки и журнал',kz:'Жоқ, белгі мен журнал қажет'}],correct:2}],
 catalog:[{q:{ru:'Что делать, если цена не указана?',kz:'Баға көрсетілмесе не істеу керек?'},a:[{ru:'Угадать ее',kz:'Болжап жазу'},{ru:'Отметить и запросить уточнение',kz:'Белгілеп, нақтылау сұрау'},{ru:'Скопировать у конкурента',kz:'Бәсекелестен алу'}],correct:1},{q:{ru:'Зачем нужен SKU?',kz:'SKU не үшін қажет?'},a:[{ru:'Для идентификации товара',kz:'Тауарды сәйкестендіру үшін'},{ru:'Только для дизайна',kz:'Тек дизайн үшін'},{ru:'Это название компании',kz:'Бұл компания атауы'}],correct:0},{q:{ru:'Что проверить перед сдачей каталога?',kz:'Каталогты тапсырар алдында не тексеру керек?'},a:[{ru:'Только цвет таблицы',kz:'Тек кесте түсін'},{ru:'Только количество файлов',kz:'Тек файл санын'},{ru:'Обязательные поля и цены',kz:'Міндетті өрістер мен бағаларды'}],correct:2},{q:{ru:'Исходные данные содержат 20 товаров. Можно добавить случайные товары?',kz:'20 тауар берілсе, кездейсоқ тауарларды қосуға бола ма?'},a:[{ru:'Нет, строго по брифу',kz:'Жоқ, тек бриф бойынша'},{ru:'Да, чтобы казалось больше',kz:'Иә, көбірек көрінуі үшін'},{ru:'Да, без согласования',kz:'Иә, келісімсіз'}],correct:0}],
 research:[{q:{ru:'Какие источники предпочтительны?',kz:'Қандай дереккөздер маңызды?'},a:[{ru:'Проверяемые публичные ссылки',kz:'Тексерілетін ашық сілтемелер'},{ru:'Слухи',kz:'Өсек-аяң'},{ru:'Несуществующие страницы',kz:'Болмаған парақтар'}],correct:0},{q:{ru:'Можно ли выдумывать цены конкурентов?',kz:'Бәсекелестер бағасын ойдан жазуға бола ма?'},a:[{ru:'Да',kz:'Иә'},{ru:'Нет, нужно проверить или указать отсутствие',kz:'Жоқ, тексеру не белгілеу керек'},{ru:'Если красиво выглядит',kz:'Әдемі көрінсе'}],correct:1},{q:{ru:'Сколько компаний в базовом анализе конкурентов?',kz:'Базалық бәсекелестер талдауында қанша компания бар?'},a:[{ru:'1',kz:'1'},{ru:'20',kz:'20'},{ru:'5',kz:'5'}],correct:2},{q:{ru:'Что делать с несопоставимыми предложениями?',kz:'Салыстыруға келмейтін ұсыныстармен не істеу керек?'},a:[{ru:'Отметить различия и ограничения',kz:'Айырмашылықтар мен шектеулерді көрсету'},{ru:'Приравнять всё без объяснений',kz:'Түсіндірмей теңестіру'},{ru:'Удалить все ссылки',kz:'Барлық сілтемені жою'}],correct:0}]
};
})();