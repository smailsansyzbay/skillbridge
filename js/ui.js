(function(){
'use strict';
const d=()=>SBStorage.state(),lang=()=>d().settings.language,me=()=>SBData.user(SBApp.uid()),h=(x)=>String(x===null||x===undefined?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={
 ru:{customerFinance:'Финансы',home:'Главная',dashboard:'Обзор',catalog:'Каталог услуг',orders:'Мои заказы',opportunities:'Найти задания',mytasks:'Мои задания',screening:'Тесты навыков',portfolio:'Портфолио',earnings:'Вознаграждения',messages:'Сообщения',profile:'Профиль',notifications:'Уведомления',faq:'Вопросы и ответы',about:'О платформе',adminOrders:'Управление заказами',performers:'Исполнители',qa:'Контроль качества',disputes:'Споры',finance:'DEMO финансы',data:'JSON и данные',demo:'ДЕМО-РЕЖИМ',roleBusiness:'Заказчик',rolePerformer:'Исполнитель',roleAdmin:'Администратор',startBusiness:'Я заказчик',startPerformer:'Я исполнитель',openAdmin:'Открыть администратора',explore:'Посмотреть услуги',how:'Как работает',why:'Преимущества',forPerformers:'Исполнителям',forBusiness:'Бизнесу',choose:'Выбрать',orderNow:'Заказать',learnMore:'Подробнее',newOrder:'Новый заказ',save:'Сохранить',cancel:'Отмена',close:'Закрыть',continue:'Продолжить',confirm:'Подтвердить',search:'Поиск',filter:'Фильтр',all:'Все',active:'Активные',completed:'Завершенные',pending:'На проверке',price:'Цена',deadline:'Срок',status:'Статус',updated:'Обновлено',created:'Создано',description:'Описание',requirements:'Критерии приемки',quickActions:'Быстрые действия',recentOrders:'Последние заказы',noOrders:'Пока нет заказов',noResults:'Ничего не найдено',details:'Открыть заказ',client:'Заказчик',performer:'Исполнитель',noPerformer:'Исполнитель не выбран',service:'Услуга',title:'Название',brief:'Техническое задание',notes:'Дополнительные требования',file:'Файл',submit:'Отправить',create:'Создать',payDemo:'Оплатить (ДЕМО)',demoPayment:'Демонстрационная оплата',apply:'Откликнуться',assign:'Подтвердить',startWork:'Начать работу',submitWork:'Сдать результат',runQa:'Провести QA',approveQa:'Принять по QA',rejectQa:'Вернуть по QA',clientApprove:'Принять результат',requestRevision:'Запросить доработку',openDispute:'Открыть спор',resolveDispute:'Решить спор',releasePayout:'Провести DEMO выплату',review:'Оставить отзыв',chat:'Чат заказа',send:'Отправить',activity:'История событий',payment:'Оплата',performerShare:'Доля исполнителя',platformShare:'Комиссия SkillBridge',choosePerformer:'Выберите исполнителя',passTest:'Пройти тест',retryTest:'Повторить тест',qualified:'Тест пройден',notQualified:'Нужен тест навыка',testResult:'Результат теста',notificationsEmpty:'Пока нет уведомлений',readAll:'Прочитать все',import:'Импорт JSON',export:'Экспорт JSON',saveJson:'Сохранить в JSON-файл',reset:'Сбросить демо',restore:'Восстановить снимок',backup:'Создать резервную копию',dataStorage:'Локальное хранение',demoDisclaimer:'Только демонстрация. Реальные деньги не переводятся, банковских интеграций нет.',register:'Создать демо-профиль',switch:'Переключить',settings:'Настройки',skills:'Навыки',availability:'Доступность',available:'Доступен для заданий',edit:'Редактировать',rating:'Оценка',noReviews:'Отзывов пока нет',submitReview:'Опубликовать отзыв',downloadCertificate:'Скачать DEMO сертификат',markRead:'Прочитано',faqHeading:'Частые вопросы',specialty:'Направление работы',company:'Компания',name:'Имя',bio:'О себе',balance:'Демо-история',total:'Всего',backToSite:'На сайт',login:'Выбрать профиль',lastEvents:'Последние события',noCases:'Заданий пока нет',openTask:'Смотреть задание',viewPortfolio:'Посмотреть портфолио',noPortfolio:'Пока нет завершенных работ',newPerformer:'Новый исполнитель',newBusiness:'Новая компания',createProfile:'Создать профиль',companyRequired:'Название компании',inputPlaceholder:'Опишите материалы и ожидаемый результат...',more:'Подробнее',startDemo:'Начать демонстрацию',demoTour:'Покажите полный путь заказа',twoSided:'Две стороны. Одна платформа.',role:'Роль',sendMessage:'Напишите сообщение...',receipt:'DEMO транзакции',roleSwitch:'Роль демо',findOrder:'Найти заказ',demoTags:'Вымышленные примеры',consent:'Разрешить публикацию отзыва и примера работы в демо-портфолио',lastSave:'Последнее изменение',space:'Размер JSON',actors:'Участники',noChats:'Нет активных обсуждений',saveAndClose:'Сохранить изменения'},
 kz:{customerFinance:'Қаржы',home:'Басты бет',dashboard:'Шолу',catalog:'Қызметтер каталогы',orders:'Менің тапсырыстарым',opportunities:'Тапсырмалар табу',mytasks:'Менің тапсырмаларым',screening:'Дағды тестілері',portfolio:'Портфолио',earnings:'Төлемдер',messages:'Хабарламалар',profile:'Профиль',notifications:'Хабарландырулар',faq:'Сұрақтар мен жауаптар',about:'Платформа туралы',adminOrders:'Тапсырыстарды басқару',performers:'Орындаушылар',qa:'Сапаны бақылау',disputes:'Даулар',finance:'DEMO қаржы',data:'JSON және деректер',demo:'ДЕМО РЕЖИМ',roleBusiness:'Тапсырыс беруші',rolePerformer:'Орындаушы',roleAdmin:'Әкімші',startBusiness:'Мен тапсырыс берушімін',startPerformer:'Мен орындаушымын',openAdmin:'Әкімшіні ашу',explore:'Қызметтерді көру',how:'Қалай жұмыс істейді',why:'Артықшылықтары',forPerformers:'Орындаушыларға',forBusiness:'Бизнеске',choose:'Таңдау',orderNow:'Тапсырыс беру',learnMore:'Толығырақ',newOrder:'Жаңа тапсырыс',save:'Сақтау',cancel:'Бас тарту',close:'Жабу',continue:'Жалғастыру',confirm:'Растау',search:'Іздеу',filter:'Сүзгі',all:'Барлығы',active:'Белсенді',completed:'Аяқталды',pending:'Тексерісте',price:'Бағасы',deadline:'Мерзімі',status:'Мәртебесі',updated:'Жаңартылды',created:'Жасалды',description:'Сипаттама',requirements:'Қабылдау талаптары',quickActions:'Жылдам әрекеттер',recentOrders:'Соңғы тапсырыстар',noOrders:'Әзірге тапсырыс жоқ',noResults:'Ештеңе табылмады',details:'Тапсырысты ашу',client:'Тапсырыс беруші',performer:'Орындаушы',noPerformer:'Орындаушы таңдалмаған',service:'Қызмет',title:'Атауы',brief:'Техникалық тапсырма',notes:'Қосымша талаптар',file:'Файл',submit:'Жіберу',create:'Жасау',payDemo:'Төлеу (DEMO)',demoPayment:'Демонстрациялық төлем',apply:'Өтінім беру',assign:'Растау',startWork:'Жұмысты бастау',submitWork:'Нәтижені тапсыру',runQa:'QA тексеру',approveQa:'QA қабылдау',rejectQa:'QA қайтару',clientApprove:'Нәтижені қабылдау',requestRevision:'Түзету сұрау',openDispute:'Дау ашу',resolveDispute:'Дауды шешу',releasePayout:'DEMO төлем жасау',review:'Пікір қалдыру',chat:'Тапсырыс чаты',send:'Жіберу',activity:'Оқиғалар тарихы',payment:'Төлем',performerShare:'Орындаушы үлесі',platformShare:'SkillBridge комиссиясы',choosePerformer:'Орындаушыны таңдаңыз',passTest:'Тест тапсыру',retryTest:'Тестті қайта тапсыру',qualified:'Тесттен өтті',notQualified:'Дағды тесті қажет',testResult:'Тест нәтижесі',notificationsEmpty:'Хабарламалар жоқ',readAll:'Барлығын оқылды деп белгілеу',import:'JSON импорттау',export:'JSON экспорттау',saveJson:'JSON файлына сақтау',reset:'Демоны қалпына келтіру',restore:'Сақтық көшірмені қайтару',backup:'Сақтық көшірме жасау',dataStorage:'Жергілікті сақтау',demoDisclaimer:'Тек демонстрация. Нақты ақша аударылмайды, банкпен байланыс жоқ.',register:'Демо-профиль ашу',switch:'Ауыстыру',settings:'Параметрлер',skills:'Дағдылар',availability:'Қолжетімділік',available:'Тапсырмаға дайын',edit:'Өңдеу',rating:'Баға',noReviews:'Пікірлер жоқ',submitReview:'Пікірді жариялау',downloadCertificate:'DEMO сертификатты жүктеу',markRead:'Оқылды',faqHeading:'Жиі қойылатын сұрақтар',specialty:'Жұмыс бағыты',company:'Компания',name:'Аты',bio:'Өзі туралы',balance:'Демо тарихы',total:'Барлығы',backToSite:'Сайтқа',login:'Профильді таңдау',lastEvents:'Соңғы оқиғалар',noCases:'Тапсырмалар жоқ',openTask:'Тапсырманы көру',viewPortfolio:'Портфолионы көру',noPortfolio:'Аяқталған жұмыстар жоқ',newPerformer:'Жаңа орындаушы',newBusiness:'Жаңа компания',createProfile:'Профиль жасау',companyRequired:'Компания атауы',inputPlaceholder:'Қажетті нәтижені және материалдарды сипаттаңыз...',more:'Толығырақ',startDemo:'Демоны бастау',demoTour:'Тапсырыстың толық жолын көріңіз',twoSided:'Екі тарап. Бір платформа.',role:'Рөл',sendMessage:'Хабарлама жазыңыз...',receipt:'DEMO операциялар',roleSwitch:'Демо рөлі',findOrder:'Тапсырысты табу',demoTags:'Ойдан жасалған мысалдар',consent:'Пікір мен жұмыс үлгісін демо-портфолиода жариялауға рұқсат',lastSave:'Соңғы өзгеріс',space:'JSON көлемі',actors:'Қатысушылар',noChats:'Талқылаулар жоқ',saveAndClose:'Өзгерістерді сақтау'}
};
labels.en={"customerFinance":"Finances","home": "Home", "dashboard": "Overview", "catalog": "Service catalog", "orders": "My orders", "opportunities": "Find tasks", "mytasks": "My tasks", "screening": "Skills tests", "portfolio": "Portfolio", "earnings": "Earnings", "messages": "Messages", "profile": "Profile", "notifications": "Notifications", "faq": "Questions & answers", "about": "About", "adminOrders": "Manage orders", "performers": "Specialists", "qa": "Quality review", "disputes": "Disputes", "finance": "Demo finances", "data": "JSON & data", "demo": "DEMO MODE", "roleBusiness": "Customer", "rolePerformer": "Specialist", "roleAdmin": "Administrator", "startBusiness": "I have a task", "startPerformer": "I offer my skills", "openAdmin": "Open administrator", "explore": "Browse services", "how": "How it works", "why": "Why SkillBridge", "forPerformers": "For specialists", "forBusiness": "For businesses", "choose": "Select", "orderNow": "Order now", "learnMore": "Learn more", "newOrder": "New order", "save": "Save", "cancel": "Cancel", "close": "Close", "continue": "Continue", "confirm": "Confirm", "search": "Search", "filter": "Filter", "all": "All", "active": "Active", "completed": "Completed", "pending": "Under review", "price": "Price", "deadline": "Deadline", "status": "Status", "updated": "Updated", "created": "Created", "description": "Description", "requirements": "Acceptance criteria", "quickActions": "Quick actions", "recentOrders": "Recent orders", "noOrders": "No orders yet", "noResults": "No results", "details": "Open order", "client": "Customer", "performer": "Specialist", "noPerformer": "No performer yet", "service": "Service", "title": "Title", "brief": "Task brief", "notes": "Additional requirements", "file": "File", "submit": "Submit", "create": "Create", "payDemo": "Pay (demo)", "demoPayment": "Demo payment", "apply": "Apply", "assign": "Assign", "startWork": "Start work", "submitWork": "Submit work", "runQa": "Review quality", "approveQa": "Approve review", "rejectQa": "Return for revision", "clientApprove": "Accept result", "requestRevision": "Request revision", "openDispute": "Open dispute", "resolveDispute": "Resolve dispute", "releasePayout": "Record demo payout", "review": "Leave a review", "chat": "Order conversation", "send": "Send", "activity": "Activity", "payment": "Payment", "performerShare": "Specialist share", "platformShare": "SkillBridge commission", "choosePerformer": "Select a specialist", "passTest": "Take the test", "retryTest": "Retry test", "qualified": "Test passed", "notQualified": "Skills test required", "testResult": "Test result", "notificationsEmpty": "No notifications yet", "readAll": "Mark all as read", "import": "Import JSON", "export": "Export JSON", "saveJson": "Save JSON file", "reset": "Reset demo", "restore": "Restore snapshot", "backup": "Back up", "dataStorage": "Local storage", "demoDisclaimer": "Demonstration only. No real money is transferred and no bank is connected.", "register": "Create demo profile", "switch": "Switch", "settings": "Settings", "skills": "Skills", "availability": "Availability", "available": "Available for tasks", "edit": "Edit", "rating": "Rating", "noReviews": "No reviews yet", "submitReview": "Publish review", "downloadCertificate": "Download demo certificate", "markRead": "Read", "faqHeading": "Frequently asked questions", "specialty": "Area of work", "company": "Company", "name": "Name", "bio": "About you", "balance": "Demo history", "total": "Total", "backToSite": "Back to site", "login": "Choose a profile", "lastEvents": "Recent activity", "noCases": "No tasks yet", "openTask": "View task", "viewPortfolio": "View portfolio", "noPortfolio": "No completed work yet", "newPerformer": "New specialist", "newBusiness": "New customer", "createProfile": "Create profile", "companyRequired": "Company name", "inputPlaceholder": "Describe your materials and expected outcome…", "more": "More", "startDemo": "Start demonstration", "demoTour": "Explore the full order journey", "twoSided": "Two sides. One platform.", "role": "Role", "sendMessage": "Write a message…", "receipt": "Demo transactions", "roleSwitch": "Demo role", "findOrder": "Find order", "demoTags": "Fictional examples", "consent": "Allow the review and work sample to appear in the demo portfolio", "lastSave": "Last modified", "space": "JSON size", "actors": "Participants", "noChats": "No conversations yet", "saveAndClose": "Save changes"};
const statuses={ru:{awaiting_payment:'Ожидает DEMO оплату',open_for_performers:'Поиск исполнителя',confirmed:'Подтверждён координатором',in_progress:'В работе',qa_review:'QA проверка',client_review:'На проверке заказчика',revision_requested:'Доработка',approved:'Принят заказчиком',completed:'Завершён',disputed:'Спор',refunded:'DEMO возврат',cancelled:'Отменён'},kz:{awaiting_payment:'DEMO төлем күтілуде',open_for_performers:'Орындаушы ізделуде',confirmed:'Үйлестіруші растады',in_progress:'Орындалуда',qa_review:'QA тексеру',client_review:'Тапсырыс беруші тексеруде',revision_requested:'Түзету',approved:'Тапсырыс беруші қабылдады',completed:'Аяқталды',disputed:'Дау',refunded:'DEMO қайтарым',cancelled:'Болдырылмады'}};
statuses.en={awaiting_payment:'Awaiting demo payment',open_for_performers:'Finding a specialist',confirmed:'Coordinator confirmed',in_progress:'In progress',qa_review:'Quality review',client_review:'Customer review',revision_requested:'Revision requested',approved:'Accepted',completed:'Completed',disputed:'In dispute',refunded:'Demo refund',cancelled:'Cancelled'};
const {config,calculate,range}=window.SBModel;
const L=(ru,kz,en)=>window.SBI18n.text(ru,kz,en);
const displayName=u=>window.SBI18n.displayName(u);
function loginNotice(account){
 const name=displayName(account);
 const demoName=account.id==='a1'?name:name+' '+L('(DEMO)','(DEMO)','(demo)');
 return L(`Вы вошли как ${demoName}`,`Сіз ${demoName} ретінде кірдіңіз`,`Selected ${demoName}`);
}
const sampleLabel=()=>L('(пример)','(үлгі)','(sample)');
const orderTitle=o=>loc(o.title)+(SBData.isSample(o)?' '+sampleLabel():'');
function orderDisplayId(id){
 const value=String(id||''), sample=value.match(/^SB-(?:DEMO|DEF)-(\d+)/i), numeric=value.match(/^SB-(\d+)/i);
 const number=sample?Number(sample[1]):numeric?Math.max(1,Number(numeric[1])-1000):null;
 if(number!==null)return `${L(sample?'Пример':'Заказ',sample?'Үлгі':'Тапсырыс',sample?'Sample':'Order')} ${String(number).padStart(2,'0')}`;
 return `${L('Заказ','Тапсырыс','Order')} · ${value.replace(/^SB-/i,'')}`;
}
const clientCopy=(value,sample)=>sample&&lang()!=='ru'&&/\p{Script=Cyrillic}/u.test(value)?'<q lang="ru" data-client-quote>'+h(value)+'</q>':h(value);
const workSamplesTitle=()=>L('Примеры работ · вымышленные','Жұмыс үлгілері · ойдан алынған','Work samples · fictional');
const sessionScope=o=>SBData.inPilotSession(o,SBApp.pilotSession());
// Use a comma for Kazakh even in browsers whose Kazakh number data uses a dot.
const numericLocale=()=>lang()==='kz'?'ru-RU':window.SBI18n.locale();
const rate=value=>new Intl.NumberFormat(numericLocale(),{style:'percent',maximumFractionDigits:2}).format(value).replace(/[\u00a0\u202f]/g,' ');
const pct=value=>new Intl.NumberFormat(numericLocale(),{style:'percent',maximumFractionDigits:2}).format(value).replace(/[\u00a0\u202f]/g,' ');
const socialLabel=()=>L(`Удержания по договору ГПХ · ${pct(config.withholding.total)} (ставки уточняются)`,`Азаматтық-құқықтық шарт бойынша ұстап қалулар · ${pct(config.withholding.total)} (мөлшерлемелер нақтылануда)`,`Civil-law contract withholdings · ${pct(config.withholding.total)} (rates to be verified)`);
const cardLabel=()=>L('На карту (после удержаний)','Картаға (ұстап қалулардан кейін)','On card (after withholdings)');
const timing=days=>L(`${days} рабочих дня`,`${days} жұмыс күні`,`${days} working days`);
const ranges=()=>config.levels.map(level=>{
 const [min,max]=range(level);
 return `${level} ${money(min).replace(/ ₸$/,'')}–${money(max)}`;
}).join(' · ');
const fullPrice=()=>L(
 'Диапазон — полная сумма для клиента: сервисный сбор SkillBridge уже внутри цены. Цену внутри диапазона предлагает исполнитель. Диапазоны предварительные, до пилота.',
 'Диапазон — клиент төлейтін толық сома: SkillBridge сервистік алымы бағаның ішінде. Диапазон ішіндегі бағаны орындаушы ұсынады. Диапазондар алдын ала, пилотқа дейін.',
 'The range is the full amount the client pays: the SkillBridge service fee is already inside the price. The performer offers a price inside the range. Ranges are preliminary until the pilot.');
const deadlineGuide=level=>{
 const [min,max]=config.deadlineGuide[level];
 if(max===1)return L('ориентир срока: сутки','мерзім бағдары: бір тәулік','deadline guide: one day');
 return min===1?L(`ориентир срока: до ${max} дней`,`мерзім бағдары: ${max} күнге дейін`,`deadline guide: up to ${max} days`):L(`ориентир срока: ${min}–${max} дней`,`мерзім бағдары: ${min}–${max} күн`,`deadline guide: ${min}–${max} days`);
};
const urgentNote=()=>L(
 `Минимальный заказ — ${money(config.minOrderPrice)}. Задача M всегда включает анализ и выводы. Ориентиры сроков предварительные; срок считается с момента оплаты.`,
 `Ең төменгі тапсырыс — ${money(config.minOrderPrice)}. M тапсырмасына әрдайым талдау мен қорытынды кіреді. Мерзім бағдарлары алдын ала; мерзім төлем сәтінен бастап есептеледі.`,
 `The minimum order is ${money(config.minOrderPrice)}. An M task always includes analysis and conclusions. Deadline guides are preliminary; the deadline runs from payment.`);
const payoutTiming=()=>L(
 'Выплата исполнителю — после приёмки работы (этап платформы).',
 'Орындаушыға төлем — жұмыс қабылданғаннан кейін (платформа кезеңі).',
 'The performer is paid after the work is accepted (platform stage).');
const reviewPolicy=()=>L(
 `Результат принимает клиент — по чек-листу из брифа. Включена ${config.freeRevisions} бесплатная доработка в рамках брифа. Без ответа результат считается принятым через ${timing(config.autoAcceptWorkingDays)}.`,
 `Нәтижені клиент брифтегі чек-лист бойынша қабылдайды. Бриф аясында ${config.freeRevisions} тегін түзету кіреді. Жауап болмаса, нәтиже ${timing(config.autoAcceptWorkingDays)} өткен соң қабылданған болып саналады.`,
 `The client accepts the result against the brief checklist. Includes ${config.freeRevisions} free revision within the brief. Without a response the result counts as accepted after ${timing(config.autoAcceptWorkingDays)}.`);
const performerTerms=()=>L(
 `Исполнитель работает по договору ГПХ с клиентом. SkillBridge — посредник: готовит договор, акт и расчёт удержаний (${pct(config.withholding.total)}, ставки уточняются). Налоговым агентом остаётся клиент.`,
 `Орындаушы клиентпен азаматтық-құқықтық шарт бойынша жұмыс істейді. SkillBridge — делдал: шартты, актіні және ұстап қалулар есебін дайындайды (${pct(config.withholding.total)}, мөлшерлемелер нақтылануда). Салық агенті клиент болып қалады.`,
 `The performer works under a civil-law contract with the client. SkillBridge is an intermediary: it prepares the contract, the act and the withholding calculation (${pct(config.withholding.total)}, rates to be verified). The client remains the tax agent.`);
const paymentFlow=()=>L(
 `Клиент платит после выбора исполнителя; срок считается с момента оплаты. В демо оплата — симуляция. Резерв оплаты до приёмки и разделение платежа — этап платформы, платёжным провайдером пока не подтверждены. Сервисный сбор SkillBridge — ${pct(config.serviceFeeRate)} внутри цены клиента; с исполнителя комиссия не берётся.`,
 `Клиент орындаушыны таңдағаннан кейін төлейді; мерзім төлем сәтінен бастап есептеледі. Демода төлем — симуляция. Қабылдауға дейін төлемді резервтеу және төлемді бөлу — платформа кезеңі, төлем провайдері әзірге растаған жоқ. SkillBridge сервистік алымы — клиент бағасының ішіндегі ${pct(config.serviceFeeRate)}; орындаушыдан комиссия алынбайды.`,
 `The client pays after choosing a performer; the deadline runs from payment. In the demo the payment is simulated. Reserving the payment until acceptance and splitting it are planned for the platform stage and are not yet confirmed by a payment provider. The SkillBridge service fee is ${pct(config.serviceFeeRate)} inside the client price; no commission is taken from the performer.`)+' '+payoutTiming();
const netExample=()=>{
 const q=calculate(15000),w=q.withholdings,n=value=>money(value).replace(/ ₸$/,'');
 return L(
  `Пример для задачи M за ${money(q.clientTotal)}: цена исполнителя по договору ${money(q.performerGross)} − пенсионный взнос ${n(w.pension)} − медстрахование ${n(w.medical)} − соцотчисления ${n(w.social)} − подоходный налог ${n(w.incomeTax)} = ${money(q.performerNet)} на карту (ставки уточняются по тексту закона).`,
  `${money(q.clientTotal)} тұратын M тапсырмасының мысалы: шарт бойынша орындаушы бағасы ${money(q.performerGross)} − зейнетақы жарнасы ${n(w.pension)} − медициналық сақтандыру ${n(w.medical)} − әлеуметтік аударымдар ${n(w.social)} − табыс салығы ${n(w.incomeTax)} = картаға ${money(q.performerNet)} (мөлшерлемелер заң мәтіні бойынша нақтылануда).`,
  `Example for an M task at ${money(q.clientTotal)}: contract price ${money(q.performerGross)} − pension ${n(w.pension)} − medical insurance ${n(w.medical)} − social contributions ${n(w.social)} − income tax ${n(w.incomeTax)} = ${money(q.performerNet)} on your card (rates to be verified against the law).`);
};

const briefReviewStatus=()=>L('Координатор проверяет бриф','Үйлестіруші брифті тексереді','Coordinator reviews the brief');
const corporateStatus=()=>L('Ожидает согласования компании','Компания мақұлдауын күтуде','Waiting for company approval');

const addedStatuses={
 quote_pending:['Ожидает оценки','Бағалауды күтуде','Awaiting quote'],quote_sent:['Оценка отправлена','Баға жіберілді','Quote sent'],
 paid_held:['Оплата удерживается · DEMO','Төлем ұсталды · DEMO','Payment held · DEMO'],
 accepted_by_performer:['Кейс принят исполнителем','Кейсті орындаушы қабылдады','Case accepted by specialist'],split_done:['Сплит проведён · DEMO','Төлем бөлінді · DEMO','Split recorded · DEMO'],payout_pending:['Ожидает выплаты · DEMO','Төлемді күтуде · DEMO','Payout pending · DEMO']};
for(const [i,locale] of ['ru','kz','en'].entries()){
 for(const [status,labels] of Object.entries(addedStatuses))statuses[locale][status]=labels[i];
 statuses[locale].confirmed=['Исполнитель подтверждён координатором','Орындаушыны үйлестіруші растады','Specialist confirmed by coordinator'][i];
}
const icons={bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',layers:'<path d="m12 2 9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5"/>',briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',package:'<path d="m12 2 9 5-9 5-9-5zM3 7v10l9 5 9-5V7M12 12v10"/>',table:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 10h18M3 15h18M9 3v18"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',plus:'<path d="M12 5v14M5 12h14"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',check:'<path d="M5 12l5 5L20 7"/>',shield:'<path d="m12 2 9 4v6c0 5-3.5 8.5-9 10-5.5-1.5-9-5-9-10V6zM9 12l2 2 4-4"/>',wallet:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M16 15h3"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-2c0-3 3-5 7-5s7 2 7 5v2M17 5c3 0 4 4 2 6M18 14c3 0 4 2 4 5v1"/>',message:'<path d="M21 12a9 9 0 0 1-9 9c-1.3 0-2.5-.2-3.7-.7L3 21l.7-5.2A9 9 0 1 1 21 12z"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',settings:'<path d="M4 6h16M7 3v6M4 18h16M16 15v6M4 12h16M12 9v6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',upload:'<path d="M12 21V9m-5 5 5-5 5 5M4 7V3h16v4"/>',trash:'<path d="M4 7h16M10 4h4M7 7l1 14h8l1-14M10 11v6M14 11v6"/>',refresh:'<path d="M21 12a9 9 0 1 1-3-7M21 3v6h-6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',x:'<path d="M5 5l14 14M19 5 5 19"/>',chevron:'<path d="m9 18 6-6-6-6"/>',star:'<path d="m12 2 3 6 7 .8-5 4.8 1.2 7-6.2-3.3-6.2 3.3 1.2-7L2 8.8 9 8z"/>',alert:'<path d="m12 2 10 18H2zM12 9v4M12 17h.01"/>',file:'<path d="M6 2h8l5 5v15H6zM14 2v5h5M9 13h7M9 17h7"/>',chart:'<path d="M4 20h16M5 17V9M10 17V4M15 17v-6M20 17V7"/>',filter:'<path d="M3 5h18l-7 8v6l-4 3v-9z"/>',award:'<circle cx="12" cy="8" r="6"/><path d="M8 13 6 22l6-3 6 3-2-9"/>',lock:'<rect x="5" y="10" width="14" height="12" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 22c0-5 3-8 8-8s8 3 8 8"/>',send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',book:'<path d="M4 4h15v17H5a3 3 0 0 1-1-6V4zM4 15h15M9 8h6"/>',edit:'<path d="m4 17 12-12 3 3-12 12-4 1zM14 7l3 3"/>',logout:'<path d="M10 4H4v16h6M13 7l5 5-5 5M18 12H8"/>',spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>'};
const ico=(name,cl='')=>`<svg class="ic ${cl}" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.layers}</svg>`;
function t(key){return labels[lang()]?.[key]||labels.ru[key]||key;}
function loc(value){return typeof value==='object'&&value!==null?(value[lang()]||(lang()==='en'?window.SBI18n.english(value.ru):value.ru)||''):value||'';}
const money=(n)=>new Intl.NumberFormat(window.SBI18n.locale(),{maximumFractionDigits:0}).format(n).replace(/[\u00a0\u202f]/g,' ').replace(/-/g,'−')+' ₸';
const date=(v)=>v?new Intl.DateTimeFormat(window.SBI18n.locale(),{timeZone:d().settings.timezone,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(v)):'—';
const initials=(v)=>String(v||'SB').split(/\s+/).slice(0,2).map(w=>w.charAt(0)).join('').toUpperCase();
const routeHref=(route,id)=>'#/'+(route==='landing'?'':route==='order-detail'?'orders/'+encodeURIComponent(id):route);
const btn=(label,action,opt={})=>{
 const args=opt.args||'';
 const attr=name=>args.match(new RegExp('data-'+name+'="([^"]*)"'))?.[1];
 const href=action==='navigate'&&attr('route')?routeHref(attr('route')):action==='open-order'&&attr('oid')?routeHref('order-detail',attr('oid')):action==='open-department'?'#/catalog'+(attr('department')?'/'+encodeURIComponent(attr('department')):''):'';
 const common=`class="btn ${opt.cl||'btn-primary'} ${opt.small?'btn-sm':''}" data-action="${h(action)}" ${args}`;
 const body=(opt.icon?ico(opt.icon):'')+h(label);
 return href&&!opt.disabled?`<a href="${h(href)}" ${common}>${body}</a>`:`<button type="button" ${common} ${opt.disabled?'disabled':''}>${body}</button>`;
};
const status=(s)=>`<span class="tag ${s==='disputed'||s==='refunded'?'danger':['qa_review','client_review','approved'].includes(s)?'blue':['awaiting_payment','revision_requested'].includes(s)?'demo':['completed'].includes(s)?'':'neutral'}">${h(s==='approval_pending'?corporateStatus():s==='brief_review'?briefReviewStatus():s==='clarification_pending'?L('Ожидает ответа заказчика','Тапсырыс беруші жауабы күтілуде','Waiting for customer clarification'):statuses[lang()]?.[s]||s)}</span>`;
const block=(children,extra='')=>`<div class="surface ${extra}">${children}</div>`;
const pageTitle=(head,desc='',action='')=>`<div class="page-top"><div><span class="eyebrow">SKILLBRIDGE</span><h1>${h(head)}</h1>${desc?`<p>${h(desc)}</p>`:''}</div>${action}</div>`;
const empty=(text=t('noResults'),icon='package',action='')=>`<div class="empty">${ico(icon)}<strong>${h(text)}</strong>${action}</div>`;
const emptyNav=(message,icon,label,route)=>empty(message,icon,btn(label,'navigate',{cl:'btn-line',args:`data-route="${route}"`}));

function navItem(route,key,icon,count=0){
 const active=SBApp.route()===route;
 return `<a href="${routeHref(route)}" class="nav-item ${active?'active':''}" data-action="navigate" data-route="${h(route)}"${active?' aria-current="page"':''}>${ico(icon)}<span>${h(t(key))}</span>${count?`<small class="nav-count">${count}</small>`:''}</a>`;
}
function sidebar(){const u=me(),role=u?.role||'business';const menus={business:[['dashboard','dashboard','home'],['catalog','catalog','package'],['orders','orders','briefcase'],['customer-finance','customerFinance','wallet'],['messages','messages','message'],['notifications','notifications','bell'],['profile','profile','user']],performer:[['dashboard','dashboard','home'],['opportunities','opportunities','search'],['mytasks','mytasks','briefcase'],['screening','screening','shield'],['portfolio','portfolio','award'],['earnings','earnings','wallet'],['messages','messages','message'],['notifications','notifications','bell'],['profile','profile','user']],admin:[['dashboard','dashboard','home'],['admin-orders','adminOrders','briefcase'],['admin-performers','performers','users'],['admin-screening','screening','shield'],['qa','qa','shield'],['disputes','disputes','alert'],['finance','finance','chart'],['messages','messages','message'],['notifications','notifications','bell'],['data','data','download'],['profile','profile','user']]};const unread=SBData.stats(SBApp.uid()).unread;return `<aside class="sidebar ${SBApp.mobileOpen()?'open':''}" id="sidebar"><div class="brand"> <img class="brand-mark" src="assets/favicon.svg" alt=""> SkillBridge</div><div class="side-meta">${h(role==='business'?t('roleBusiness'):role==='performer'?t('rolePerformer'):t('roleAdmin'))} / ${L('Рабочая область','Жұмыс кеңістігі','Workspace')}</div><div class="nav-list">${(menus[role]||[]).map(([route,key,icon])=>navItem(route,key,icon,key==='notifications'?unread:key==='messages'?SBData.unreadMessages(SBApp.uid()):0)).join('')}</div><div class="sidebar-bottom"><div class="side-meta" style="margin-left:0">${h(L('ДОПОЛНИТЕЛЬНО','ҚОСЫМША'))}</div>${navItem('faq','faq','info')}${navItem('about','about','book')}${navItem('landing','backToSite','logout')}<div class="side-user"><span class="avatar">${h(initials(displayName(u)))}</span><div><strong style="font-size:12px">${h(displayName(u))}</strong><small style="display:block">${h(u.company||loc(u.field)||'ДЕМО')}</small></div></div></div></aside>`;}
function historyControls(){
 const back=L('Назад','Артқа','Back'),forward=L('Вперёд','Алға','Forward');
 return `<nav class="history-controls" aria-label="${L('История переходов','Өту тарихы','Navigation history')}"><button type="button" class="history-button history-back" data-action="history-back" aria-label="${back}" title="${back}" ${SBApp.canGoBack()?'':'disabled'}>${ico('arrow')}<span>${back}</span></button><button type="button" class="history-button" data-action="history-forward" aria-label="${forward}" title="${forward}" ${SBApp.canGoForward()?'':'disabled'}>${ico('arrow')}<span>${forward}</span></button></nav>`;
}
function languagePicker(){
 const names={ru:L('Русский','Орысша','Russian'),kz:L('Казахский','Қазақша','Kazakh'),en:L('Английский','Ағылшынша','English')},codes={ru:'RU',kz:'ҚАЗ',en:'EN'};
 return `<details class="language-picker"><summary class="lang-switch" aria-label="${h(L('Язык интерфейса','Интерфейс тілі','Interface language'))}">${codes[lang()]}</summary><div class="language-options">${Object.keys(names).map(code=>`<button type="button" data-action="language" data-language="${code}" aria-pressed="${code===lang()}">${names[code]}</button>`).join('')}</div></details>`;
}
function freedomBrand(){
 const name=window.SBVersion?.freedomLogo;
 return ['freedom-logo.svg','freedom-logo.png'].includes(name)?`<span class="payment-brand-badge" hidden><img class="payment-brand-logo" src="public/brand/${name}" alt="DEMO"></span>`:'';
}
function header(){const role=me()?.role;const r=SBApp.route();const n={'order-detail':L('Заказ','Тапсырыс','Order'),'customer-finance':t('customerFinance'),dashboard:t('dashboard'),catalog:t('catalog'),orders:t('orders'),opportunities:t('opportunities'),mytasks:t('mytasks'),screening:t('screening'),portfolio:t('portfolio'),earnings:t('earnings'),messages:t('messages'),profile:t('profile'),notifications:t('notifications'),'admin-orders':t('adminOrders'),'admin-performers':t('performers'),qa:t('qa'),disputes:t('disputes'),finance:t('finance'),data:t('data'),faq:t('faq'),about:t('about')};return `<header class="app-header"><div class="header-left">${historyControls()}<button class="btn btn-line btn-icon mobile-menu" data-action="menu" aria-label="${h(L('Меню','Мәзір','Menu'))}">${ico('menu')}</button><h3>${h(n[r]||'SkillBridge')}</h3></div><div class="header-right"><span class="header-demo">DEMO</span>${languagePicker()}<a href="#/notifications" class="btn btn-line btn-icon" data-action="navigate" data-route="notifications" aria-label="${h(t('notifications'))}">${ico('bell')}${SBData.stats(SBApp.uid()).unread?`<span style="color:#e47b57;position:absolute;top:12px;right:113px;font-size:11px">●</span>`:''}</a>${profileMenu()}</div></header>`;}
function profileMenu(){
 return `<details class="profile-menu"><summary class="btn btn-line btn-icon" aria-label="${h(L('Меню профиля','Профиль мәзірі','Profile menu'))}">${ico('user')}</summary><div class="profile-menu-actions"><button type="button" data-action="reset-defense">${h(restartLabel())}</button>
 ${btn(t('profile'),'navigate',{cl:'btn-ghost',args:'data-route="profile"'})}
 ${btn(t('saveJson'),'save-json',{cl:'btn-ghost'})}
 ${btn(L('Выйти','Шығу','Sign out'),'logout',{cl:'btn-ghost'})}
 </div></details>`;
}
function shell(body){return `<div class="app-shell">${sidebar()}<div class="main-area">${header()}<main class="content" id="content">${body}</main></div></div>${SBApp.mobileOpen()?`<button class="mobile-overlay" data-action="menu" aria-label="${h(t('close'))}" style="position:fixed;inset:0;background:#0b182c60;z-index:35;border:0"></button>`:''}`;}
function topNav(){return `<header class="topnav"><div class="container inner"><a href="#/" class="brand btn-ghost" data-action="navigate" data-route="landing" style="border:0;background:transparent;color:white;padding:0"><img class="brand-mark" src="assets/favicon.svg" alt="">SkillBridge</a><details class="landing-menu"><summary class="btn btn-line btn-icon" aria-label="${h(L('Меню','Мәзір','Menu'))}">${ico('menu')}</summary><div class="language-options"><button data-action="scroll-to" data-target="how">${h(t('how'))}</button><button data-action="scroll-to" data-target="faq-land">FAQ</button><button data-action="account-picker">${h(t('login'))}</button></div></details><nav class="toplinks"><button data-action="scroll-to" data-target="how">${h(t('how'))}</button><button data-action="scroll-to" data-target="faq-land">FAQ</button></nav><div class="nav-actions"><span class="header-demo">DEMO</span>${SBApp.canGoBack()||SBApp.canGoForward()?historyControls():''}${languagePicker()}${btn(t('login'),'account-picker',{cl:'btn-line',small:true})}</div></div></header>`;}
function landingArtwork(){
 return `<div class="landing-bridge" aria-hidden="true"><img src="assets/presentation-bridge.svg" width="1600" height="410" alt="" fetchpriority="high"></div>`;
}
const restartLabel=()=>L('Начать показ заново','Көрсетілімді басынан бастау','Restart the demo');
function presenterBar(){
 const user=me();
 if(!user)return '';
 const name=displayName(user).replace(/\s*\(demo\)\s*$/i,'');
 return `<div class="container presenter-bar"><span>${h(L(`Вы вошли как ${name} (DEMO)`,`Сіз ${name} профилімен кірдіңіз (DEMO)`,`Signed in as ${name} (DEMO)`))}</span>${btn(L('Открыть кабинет','Кабинетті ашу','Open dashboard'),'navigate',{cl:'btn-line',small:true,args:'data-route="dashboard"'})}${btn(L('Выйти','Шығу','Sign out'),'logout',{cl:'btn-ghost',small:true})}</div>`;
}
function landingPackages(){
 const active=SBApp.landingCategory();
 const service=SBData.service(active);
 // B-08: the first page shows three popular tasks without analysis; the full catalogue has 4 core categories and 1 pilot category.
 const departments=window.SBCatalog.departments.filter(item=>config.popularCategories.includes(item.id));
 const filters=departments.map(({id,title})=>`<button type="button" class="btn btn-line" aria-pressed="${id===active}" data-action="landing-category" data-sid="${h(id)}">${h(loc(title))}</button>`).join('');
 return `<p class="muted">${L('Три популярные задачи. В полном каталоге — 4 основные категории и 1 пилотная: «Анализ конкурентов» и «Отчёты по продажам и рекламе» открыты исполнителям с уровнем доступа 2 и выше.','Үш танымал тапсырма. Толық каталогта — 4 негізгі және 1 пилоттық санат: «Бәсекелестерді талдау» және «Сату және жарнама есептері» 2 және одан жоғары рұқсат деңгейіндегі орындаушыларға ашық.','Three popular tasks. The full catalogue has 4 core categories and 1 pilot category: Competitor analysis and Sales and ad reports are open to performers with access level 2 or higher.')}</p><div class="landing-categories-rail"><div class="landing-categories" role="group" aria-label="${h(L('Категории услуг','Қызмет санаттары','Service categories'))}">${filters}</div></div>${tierCards(service,'landing')}${workExamples(service,true)}`;
}
function landing(){
 const copy=(ru,kz,en)=>L(ru,kz,en);

 return `${topNav()}<main class="landing-editorial">${presenterBar()}<section class="landing-hero"><div class="container hero-grid"><div class="hero-left"><p class="hero-kicker">${copy('Цифровые задачи · Алматы','Цифрлық тапсырмалар · Алматы','Digital work · Almaty')}</p><h1>${copy('Две стороны.<br><em>Один мост.</em>','Екі тарап.<br><em>Бір көпір.</em>','Two sides.<br><em>One bridge.</em>')}</h1><p class="hero-desc">${copy('Опишите стандартную цифровую задачу своими словами, выберите исполнителя, прошедшего тест, и получите результат, проверенный по вашему брифу.','Стандартты цифрлық тапсырманы өз сөзіңізбен сипаттаңыз, тесттен өткен орындаушыны таңдаңыз және брифіңіз бойынша тексерілген нәтиже алыңыз.','Describe a standard digital task in your own words, choose a tested performer and get a result checked against your brief.')}</p></div><div class="role-entry"><h2 class="role-heading">${copy('Выберите роль','Рөліңізді таңдаңыз','Choose your role')}</h2><div class="role-entry-grid">${[
 ['performer','users',copy('Я исполнитель','Мен орындаушымын','I offer my skills'),copy('Оплачиваемые цифровые задачи онлайн в удобное вам время: пройдите тест навыка, выбирайте задачи и работайте по официальному договору.','Өзіңізге ыңғайлы уақытта онлайн орындалатын ақылы цифрлық тапсырмалар: дағды тестінен өтіңіз, тапсырмаларды өзіңіз таңдаңыз және ресми шарт бойынша жұмыс істеңіз.','Paid digital tasks online on your own schedule: pass a skill test, choose your tasks and work under an official contract.')],
 ['business','briefcase',copy('Я заказчик','Мен тапсырыс берушімін','I have a task'),copy(`Небольшая цифровая задача от ${money(config.minOrderPrice)} по цене, которую вы видите заранее: договор, акт и расчёт удержаний готовим мы, вы подтверждаете.`,`${money(config.minOrderPrice)}-ден басталатын шағын цифрлық тапсырма, бағасы алдын ала көрінеді: шартты, актіні және ұстап қалулар есебін біз дайындаймыз, сіз растайсыз.`,`A small digital task from ${money(config.minOrderPrice)} at a price you see in advance: we prepare the contract, the act and the tax calculation; you confirm.`)]
 ].map(([role,icon,title,subtitle])=>`<button class="role-entry-card" data-action="begin-demo" data-role="${role}"><span class="role-entry-icon">${ico(icon)}</span><strong>${title}</strong><span>${subtitle}</span><span class="role-entry-arrow">↗</span></button>`).join('')}</div><button type="button" class="bb-landing-link" data-bb-open><span>${ico('spark')}</span><span><strong>${copy('Помощник по брифу · режим шаблонов','Бриф көмекшісі · үлгі режимі','Brief assistant · template mode')}</strong>${copy('Опишите задачу своими словами — получите бриф с проверяемыми критериями приёмки','Тапсырманы өз сөзіңізбен жазыңыз — қабылдау критерийлері тексерілетін бриф аласыз','Describe your task in plain words and get a brief with checkable acceptance criteria')}</span><span aria-hidden="true">→</span></button></div></div>${landingArtwork()}</section>

 <div class="container hero-facts"><ul>
 ${[
 ['wallet',copy(`От ${money(config.minOrderPrice)} · сервисный сбор внутри цены`,`${money(config.minOrderPrice)}-ден бастап · сервистік алым бағаның ішінде`,`From ${money(config.minOrderPrice)} · service fee included in the price`)],
 ['clock',copy(`Приёмка по чек-листу за ${config.autoAcceptWorkingDays} рабочих дня`,`Чек-лист бойынша қабылдау — ${config.autoAcceptWorkingDays} жұмыс күні ішінде`,`Acceptance by checklist within ${config.autoAcceptWorkingDays} working days`)],
 ['check',copy(`${config.freeRevisions} бесплатная доработка`,`${config.freeRevisions} тегін түзету`,`${config.freeRevisions} free revision`)],
 ['shield',copy('Демо-прототип. Резерв оплаты и гарантированная выплата — этап платформы, платёжным провайдером пока не подтверждены','Демо-прототип. Төлемді резервтеу және кепілді төлем — платформа кезеңі, төлем провайдері әзірге растаған жоқ','Demo prototype. Payment reserve and guaranteed payout are planned for the platform stage and are not yet confirmed by a payment provider')]
 ].map(([icon,label])=>`<li${icon==='shield'?' class="hero-facts-payment"':''}>${ico(icon)}<span>${h(label)}</span></li>`).join('')}
 </ul></div>
 <section class="section landing-how" id="how"><div class="container editorial-how-grid"><div><p class="section-kicker">SkillBridge</p><h2>${copy('От идеи<br>к сделанному.','Ойдан<br>нәтижеге.','From “what if”<br>to “all done”.')}</h2><p class="editorial-intro">${copy('Исполнителем может стать любой человек от 18 лет из любого города Казахстана: допуск — по тесту навыка в категории задач, а не по диплому и стажу.','Қазақстанның кез келген қаласынан 18 жастан асқан кез келген адам орындаушы бола алады: рұқсат диплом мен өтілге емес, тапсырма санаты бойынша дағды тестіне негізделеді.','Anyone 18+ anywhere in Kazakhstan can become a performer: access is by a skill test in a task category, not by degree or work record.')}</p></div><div class="editorial-steps">${[
 [copy('Расскажите о задаче','Тапсырманы сипаттаңыз','Share the task'),copy('Опишите ожидаемый результат, материалы и срок. Чем яснее запрос, тем проще начать.','Қажетті нәтиже, материалдар мен мерзімді көрсетіңіз. Нақты өтінім жұмысты бастауды жеңілдетеді.','Describe the outcome, the materials and the timeline. A clear brief makes it easier to get started.')],
 [copy('Найдите общий язык','Ортақ тіл табыңыз','Make the connection'),copy('Исполнители, прошедшие тест в категории, откликаются с ценой и сроком. Вопросы до найма — внутри платформы; исполнителя выбираете вы.','Санат бойынша тесттен өткен орындаушылар бағасы мен мерзімін көрсетіп өтінім береді. Жалдауға дейінгі сұрақтар — платформа ішінде; орындаушыны өзіңіз таңдайсыз.','Performers who passed the category test send offers with a price and a deadline. Questions before hiring stay inside the platform; you choose the performer.')],
 [copy('Доведите до результата','Нәтижеге жеткізіңіз','Bring it across the finish line'),copy(`Исполнитель сдаёт работу, вы принимаете её по чек-листу из брифа в течение ${config.autoAcceptWorkingDays} рабочих дней. Одна доработка в рамках брифа бесплатна.`,`Орындаушы жұмысты тапсырады, сіз оны брифтегі чек-лист бойынша ${config.autoAcceptWorkingDays} жұмыс күні ішінде қабылдайсыз. Бриф аясындағы бір түзету тегін.`,`The performer submits the work and you accept it against the brief checklist within ${config.autoAcceptWorkingDays} working days. One revision within the brief is free.`)]
 ].map(([title,text],index)=>`<article><span class="route-stop" aria-hidden="true">${ico(['file','users','check'][index])}</span><div><h3>${title}</h3><p>${text}</p></div></article>`).join('')}</div></div></section>
 <section class="section landing-pricing"><div class="container"><h2>${copy('Популярные задачи и цены','Танымал тапсырмалар мен бағалар','Popular tasks and prices')}</h2>${landingPackages()}<p>${h(ranges())} · ${h(preliminary())}</p><p>${h(fullPrice())}</p><p>${h(urgentNote())}</p></div></section>
 <section class="section landing-audience"><div class="container"><h2>${copy('Для кого','Кімге арналған','Who it’s for')}</h2><p>${h(audience())}</p><div class="audience-desktop">${exclusions()}</div><details class="audience-mobile"><summary>${copy('Что мы не берём','Қабылдамайтын жұмыстар','Work we do not take')}</summary>${exclusions(false)}</details></div></section>
 <section class="section landing-faq" id="faq-land"><div class="container faq-editorial"><div><p class="section-kicker">${copy('Разберёмся вместе','Бірге анықтайық','Let’s clear things up')}</p><h2>${h(t('faqHeading'))}</h2><p>${copy('Всё, что стоит знать перед первым заданием.','Алғашқы тапсырмаға дейін білу қажет мәліметтер.','A few things to know before your first task.')}</p></div><div class="faq">${faqItems()}</div></div></section>
 <section class="section"><div class="container"><div class="landing-cta"><div><h2>${copy('Давайте знакомиться.','Танысайық.','Let’s meet.')}</h2><p>${copy('Посмотрите на платформу со стороны заказчика или исполнителя.','Платформаны тапсырыс беруші немесе орындаушы ретінде көріңіз.','Explore the platform as a customer or a specialist.')}</p></div>${btn(t('login'),'account-picker',{icon:'arrow'})}</div></div></section></main><footer class="footer"><div class="container">${btn(restartLabel(),'reset-defense',{cl:'btn-line'})}</div><div class="container inner"><span>© SkillBridge · 2026</span>${SBApp.quickDemoEnabled?.()?btn(copy('Тестовый сценарий','Сынақ сценарийі','Test scenario'),'quick-demo',{cl:'btn-line'}):''}<button class="footer-admin" data-action="admin-entry">${copy('Администратор','Әкімші','Administrator')}</button></div><div class="container actions">${['offer','agreement','privacy','nda','case-rules','exclusions'].map(key=>btn(documentTitle(key),'show-policy',{cl:'btn-ghost',args:`data-policy="${key}"`})).join('')}</div></footer>`;
}
const specialistAudience=()=>L(
 'Исполнители: от 18 лет, из любого города Казахстана, допуск по тесту навыка в категории задач.',
 'Орындаушылар: 18 жастан бастап, Қазақстанның кез келген қаласынан, рұқсат — тапсырма санаты бойынша дағды тесті арқылы.',
 'Performers: 18+, anywhere in Kazakhstan, access by a skill test in a task category.');
const audience=()=>L(
 `Компании Алматы с ${config.targetStaff.join('–')} сотрудниками.`,
 `${config.targetStaff.join('–')} қызметкері бар Алматы компаниялары.`,
 `Almaty SMEs with ${config.targetStaff.join('–')} staff.`)+' '+specialistAudience();
const pricingNote=()=>L(
 `Фиксированная цена за результат, одинаковая для любого исполнителя. Включена ${config.freeRevisions} бесплатная доработка. Свой заказ от ${money(config.minOrderPrice)}, оценка за ${config.customQuoteHours} часа.`,
 `Нәтиженің белгіленген бағасы кез келген орындаушы үшін бірдей. ${config.freeRevisions} тегін түзету кіреді. Жеке тапсырыс ${money(config.minOrderPrice)} бастап, баға ${config.customQuoteHours} сағатта.`,
 `A fixed price for the result, whoever performs the case. Includes ${config.freeRevisions} free revision. Custom quotes within ${config.customQuoteHours} hours, from ${money(config.minOrderPrice)}.`);
const refundPolicy=()=>L(
 'Возврат — в двух случаях: сорван срок или результат не соответствует чек-листу после доработки. Решение принимает администратор по чек-листу. Возврат идёт из зарезервированных средств клиента (этап платформы; в демо — симуляция). Ответственность SkillBridge за собственные ошибки ограничена полной стоимостью заказа; вкус и бизнес-результат не гарантируются.',
 'Қайтару — екі жағдайда: мерзім бұзылса немесе түзетуден кейін нәтиже чек-листке сай келмесе. Шешімді әкімші чек-лист бойынша қабылдайды. Қаражат клиенттің резервтелген қаражатынан қайтарылады (платформа кезеңі; демода — симуляция). SkillBridge өз қателері үшін жауапкершілігі тапсырыстың толық құнымен шектеледі; талғам мен бизнес-нәтижеге кепілдік берілмейді.',
 'A refund is made in two cases: the deadline is missed, or the result does not meet the checklist after the revision. An admin decides against the checklist. The refund comes from the client\'s reserved funds (platform stage; simulated in the demo). SkillBridge\'s liability for its own errors is limited to the full order price; taste and business results are not guaranteed.');
const failureRoutes=()=>[
 L(`Результат не соответствует чек-листу из брифа → ${config.freeRevisions} бесплатная доработка в рамках брифа.`,`Нәтиже брифтегі чек-листке сай келмесе → бриф аясында ${config.freeRevisions} тегін түзету.`,`Result does not meet the brief checklist → ${config.freeRevisions} free revision within the brief.`),
 L('Сорван срок → клиент выбирает: полный возврат или повторная публикация задачи с приоритетом.','Мерзім бұзылса → клиент таңдайды: толық қайтару немесе тапсырманы басымдықпен қайта жариялау.','Deadline missed → the client chooses a full refund or re-posting the task with priority.'),
 L('Новые пожелания вне брифа → новый заказ.','Брифтен тыс жаңа талап → жаңа тапсырыс.','New requirements outside the brief → a new order.'),
 L('После доработки результат всё ещё не соответствует чек-листу → возврат; спор решает администратор по чек-листу.','Түзетуден кейін де нәтиже чек-листке сай келмесе → қайтару; дауды әкімші чек-лист бойынша шешеді.','Result still does not meet the checklist after the revision → refund; an admin settles the dispute against the checklist.')
];
const failureRules=()=>`<ol>${failureRoutes().map(text=>`<li>${h(text)}</li>`).join('')}</ol>`;
function faqItems(){
 const entries=[
  [L('Кто может стать исполнителем?','Кім орындаушы бола алады?','Who can become a performer?'),L(
   `${config.minimumAge}+, любой город Казахстана, свой ноутбук и интернет, тест навыка в категории задач. Верхней границы возраста нет, задачи только онлайн. Уровни доступа: уровень 1 открывает задачи S, уровень 2 — S и M, уровень 3 — S, M и L. Уровень получают тестом или сданными задачами с оценкой; пороги уточняются в пилоте.`,
   `${config.minimumAge}+, Қазақстанның кез келген қаласы, жеке ноутбук пен интернет, тапсырма санаты бойынша дағды тесті. Жастың жоғарғы шегі жоқ, тапсырмалар тек онлайн. Рұқсат деңгейлері: 1-деңгей S тапсырмаларын, 2-деңгей S және M, 3-деңгей S, M және L тапсырмаларын ашады. Деңгей тест немесе бағаланған тапсырмалар арқылы беріледі; шектер пилотта нақтыланады.`,
   `${config.minimumAge}+, anywhere in Kazakhstan, own laptop and internet, a skill test in a task category. No upper age limit; tasks are online only. Access levels: level 1 opens S tasks, level 2 opens S and M, level 3 opens S, M and L. A level is earned by the test or by completed, rated tasks; thresholds are set in the pilot.`)],
  [L('Как получить задачу?','Тапсырманы қалай алуға болады?','How do I get a task?'),L('Пройдите тест в категории и откликайтесь на задачи своего уровня: предложите цену внутри диапазона и срок. До отклика вы видите сумму на карту и каждое удержание. Исполнителя выбирает клиент. Регистрация бесплатна, комиссия с исполнителя не берётся.','Санат бойынша тесттен өтіп, өз деңгейіңіздегі тапсырмаларға өтінім беріңіз: диапазон ішінде баға мен мерзім ұсыныңыз. Өтінімге дейін картаға түсетін соманы және әр ұстап қалуды көресіз. Орындаушыны клиент таңдайды. Тіркелу тегін, орындаушыдан комиссия алынбайды.','Pass the category test and apply to tasks of your level: offer a price inside the range and a deadline. Before you apply you see the amount on your card and every withholding. The client chooses the performer. Sign-up is free and no commission is taken from the performer.')],
  [L('Как разместить заказ?','Тапсырыс қалай беріледі?','How do I place an order?'),L('Опишите задачу и подтвердите бриф с критериями приёмки — платформа покажет размер S, M или L и диапазон цены. Исполнители откликаются с ценой и сроком; вопросы до найма — внутри платформы. Выберите исполнителя и оплатите.','Тапсырманы сипаттап, қабылдау критерийлері бар брифті растаңыз — платформа S, M немесе L өлшемін және баға диапазонын көрсетеді. Орындаушылар бағасы мен мерзімін көрсетіп өтінім береді; жалдауға дейінгі сұрақтар — платформа ішінде. Орындаушыны таңдап, төлеңіз.','Describe the task and confirm the brief with acceptance criteria — the platform shows the size S, M or L and the price range. Performers send offers with a price and a deadline; questions before hiring stay inside the platform. Choose a performer and pay.')+' '+urgentNote()],
  [L('Сколько это стоит?','Бағасы қанша?','What does it cost?'),ranges()+'. '+fullPrice()],
  [L('Как устроены оплата и выплата?','Төлемдер қалай жүреді?','How do payment and payout work?'),paymentFlow()],
  [L('Сколько получит исполнитель на карту?','Орындаушы картаға қанша алады?','How much does the performer receive on the card?'),netExample()],
  [L('Какие документы готовит SkillBridge?','SkillBridge қандай құжаттарды дайындайды?','Which documents does SkillBridge prepare?'),L('Договор между клиентом и исполнителем, акт, расчёт удержаний и данные для формы 200.00. Клиент подтверждает и подписывает; форму подаёт клиент или его бухгалтер. На свой сбор SkillBridge выставляет отдельный акт. В демо документы — образцы: ИИН, договоры и акты на сайте не собираются, это этап платформы.','Клиент пен орындаушы арасындағы шарт, акт, ұстап қалулар есебі және 200.00 нысанына арналған деректер. Клиент растайды және қол қояды; нысанды клиент немесе оның бухгалтері тапсырады. SkillBridge өз алымына бөлек акт береді. Демода құжаттар — үлгілер: ЖСН, шарттар мен актілер сайтта жиналмайды, бұл платформа кезеңі.','The contract between the client and the performer, the act, the withholding calculation and the data for form 200.00. The client confirms and signs; the client or their accountant files the form. SkillBridge issues a separate act for its own fee. In the demo the documents are samples: IINs, contracts and acts are not collected on the site — that is the platform stage.')],
  [L('Кто отвечает за налоги?','Салыққа кім жауапты?','Who is responsible for taxes?'),performerTerms()+' '+L('Клиент один раз назначает SkillBridge уполномоченным представителем — после этого расчёты готовит платформа, а клиент подтверждает.','Клиент SkillBridge-ті бір рет уәкілетті өкіл етіп тағайындайды — содан кейін есептерді платформа дайындайды, ал клиент растайды.','The client appoints SkillBridge as authorised representative once — after that the platform prepares the calculations and the client confirms.')],
  [L('Можно ли попросить доработку?','Түзету сұрауға бола ма?','Can I request a revision?'),failureRoutes()[0]+' '+failureRoutes()[2]],
  [L('Кто проверяет результат?','Нәтижені кім тексереді?','Who checks the result?'),reviewPolicy()+' '+L('Спор решает администратор по тому же чек-листу.','Дауды әкімші сол чек-лист бойынша шешеді.','An admin settles disputes against the same checklist.')],
  [L('Что если исполнитель не успел?','Орындаушы үлгермесе не болады?','What if the performer misses the deadline?'),failureRoutes()[1]],
  [L('Возвраты и ответственность','Қайтару және жауапкершілік','Refunds and liability'),refundPolicy(),'failure'],
  [L('Можно ли нанять того же исполнителя снова?','Сол орындаушыны қайта жалдауға бола ма?','Can I hire the same performer again?'),L(`Да. Каждый заказ оформляется отдельно: свой бриф, приёмка и акт, без графика и абонентских условий. Лимит: не более ${config.repeatLimit.orders} заказов одной пары клиент — исполнитель в одной категории за ${config.repeatLimit.days} дней, затем пауза или другой исполнитель. Значение лимита проверяется в пилоте.`,`Иә. Әр тапсырыс бөлек рәсімделеді: өз брифі, қабылдауы және актісі бар, кестесіз және абоненттік шарттарсыз. Шек: бір клиент — орындаушы жұбы бір санатта ${config.repeatLimit.days} күн ішінде ${config.repeatLimit.orders} тапсырыстан артық жасамайды, содан кейін үзіліс немесе басқа орындаушы. Шек мәні пилотта тексеріледі.`,`Yes. Every order is separate: its own brief, acceptance and act, with no schedule or subscription terms. Limit: no more than ${config.repeatLimit.orders} orders of the same client–performer pair in one category within ${config.repeatLimit.days} days, then a pause or another performer. The limit is tested in the pilot.`)],
  [L('Что вы не берёте?','Қандай жұмыстар қабылданбайды?','What work is out of scope?'),'', 'exclusions'],
  [L('Конфиденциальность и NDA','Құпиялылық және NDA','Privacy and NDA'),privacyNotice()],
  [L('Как попробовать демо?','Демоны қалай көруге болады?','How can I try the demo?'),L('Выберите вымышленный профиль или добавьте свой с вымышленными данными. Оплата и документы демонстрационные.','Ойдан алынған профильді таңдаңыз немесе сондай профиль қосыңыз. Төлем мен құжаттар демо.','Choose a fictional profile or add one. Payments and documents are simulated.')]
 ];
 return entries.map(([question,answer,extra])=>`<details><summary>${h(question)}</summary><div><p>${h(answer)}</p>${extra==='failure'?failureRules():extra==='exclusions'?exclusions(false):''}</div></details>`).join('');
}
function statCard(val,label,icon,note=''){return `<div class="stat"><div class="topline"><span>${h(label)}</span>${ico(icon)}</div><div class="value">${h(val)}</div><div class="bottomline">${h(note)}</div></div>`;}
function orderRow(o){const s=SBData.service(o.serviceId),stu=SBData.user(o.performerId),b=SBData.user(o.businessId);return `<div class="order-row"><span class="feature-icon" style="margin:0;width:44px;height:44px;flex-shrink:0">${ico(s?.icon||'package')}</span><div class="order-main"><div class="order-id">${h(orderDisplayId(o.id))} · ${h(date(o.createdAt))}</div><h4>${h(orderTitle(o))}</h4><p>${h(loc(s?.title))} · ${h((me()?.role==='business'?stu?.name:(loc(b?.companyLabel)||b?.company))||t('noPerformer'))}</p></div>${orderStatus(o)}<strong class="order-price">${me()?.role==='performer'?money(SBData.share(o))+' · '+cardLabel():money(me()?.role==='business'?SBData.chargeQuote(o).clientTotal:SBData.priceFor(o))}</strong><div class="row-actions">${performerEffort(o)?`<small>${h(performerEffort(o))}</small>`:''}${btn(t('details'),'open-order',{cl:'btn-line',small:true,args:`data-oid="${h(o.id)}"`,icon:'chevron'})}</div></div>`;}
function eventLabel(event){
 if(event.type==='delivery_submitted'||event.newStatus==='qa_review'&&event.type==='stage_changed')return h(L('Результат передан на проверку','Нәтиже тексеруге жіберілді','Result submitted for review'));
 if(event.action==='Demo order created')return h(L('Создан демо-заказ','Демо тапсырыс жасалды','Demo order created'));
 if(event.action==='In progress')return status('in_progress');

 if(event.type==='stage_changed')return status(event.newStatus);
 if(event.type==='message_sent')return h(L('Отправлено сообщение','Хабарлама жіберілді','Message sent'));
 if(event.type==='review_left')return h(L('Оставлен отзыв','Пікір қалдырылды','Review submitted'));
 return h(event.action||L('Заказ обновлён','Тапсырыс жаңартылды','Order updated'));
}
const eventActor=event=>displayName(SBData.user(event.actorId))||L('Система','Жүйе','System');
function miniFeed(limit=5){const uid=SBApp.uid();const events=d().activityLog.filter(e=>d().orders.some(o=>o.id===e.orderId&&!SBData.isWorkSample(o)&&(me()?.role==='admin'||SBData.visible(o,uid)))).slice(0,limit);return events.length?`<div class="timeline">${events.map(e=>`<div class="timeline-row"><strong>${eventLabel(e)}</strong><small>${h(orderDisplayId(e.orderId))}${SBData.isSample(d().orders.find(o=>o.id===e.orderId))?' · '+h(sampleLabel()):''} · ${h(date(e.createdAt))}</small></div>`).join('')}</div>`:emptyNav(L('Пока нет новых событий.','Әзірге жаңа оқиға жоқ.','No activity yet.'),'clock',t('notifications'),'notifications');}
function dashboardSkills(account){
 return d().services.map(service=>{
  const passed=SBData.qualification(account.id,service.id);
  return `<div class="metric-line"><span>${h(loc(service.title))}</span>${passed?`<span class="tag">${h(t('qualified'))}</span>`:btn(t('passTest'),'open-test',{cl:'btn-soft',small:true,args:`data-sid="${h(service.id)}"`})}</div>`;
 }).join('');
}
function dashboard(){const u=me(),role=u?.role,ss=SBData.stats(SBApp.uid());const orders=d().orders.filter(o=>!SBData.isWorkSample(o)).filter(o=>role==='admin'||o.businessId===u.id||o.performerId===u.id);const isB=role==='business',isS=role==='performer';const toplabel=isB?(L('Управление заказами бизнеса','Компания тапсырыстарын басқару')):isS?(L('Ваши профессиональные возможности','Орындаушы кабинеті','Your professional opportunities')):(L('Операционный центр SkillBridge','Платформаны басқару'));const addAction=isB?`<div class="actions">${btn(t('newOrder'),'navigate',{cl:'btn-line',args:'data-route="catalog"',icon:'plus'})}<button type="button" class="btn btn-primary" data-bb-open>${ico('spark')}${h(L('Описать задачу','Тапсырманы сипаттау','Describe a task'))}</button></div>`:isS?btn(t('opportunities'),'navigate',{args:'data-route="opportunities"',icon:'search'}):btn(t('adminOrders'),'navigate',{args:'data-route="admin-orders"',icon:'arrow'});const tiles=[statCard(ss.all,t('total'),'briefcase',isS?t('mytasks'):isB?t('orders'):L('Все заказы','Барлық тапсырыстар','All orders')),statCard(ss.active,t('active'),'clock',L('В процессе','Орындалуда')),statCard(ss.pending,t('pending'),'shield',L('Проверка / споры','Тексеру және даулар','QA / disputes')),statCard(ss.complete,t('completed'),'check')];const info=isB?`${t('quickActions')}: ${t('catalog')}`:isS?`${t('quickActions')}: ${t('screening')}`:`${t('quickActions')}: ${t('qa')}`;return `${pageTitle(L('С возвращением, ','Қош келдіңіз')+displayName(u).split(' ')[0]+'!',toplabel,addAction)}${isB&&window.SBBriefAssistant?window.SBBriefAssistant.entryCard('dashboard'):''}<div class="card-grid dashboard-stats">${tiles.join('')}</div><div class="split"><div>${block(`<div class="surface-head"><h3>${h(t('recentOrders'))}</h3>${btn(t('all'),'navigate',{cl:'btn-line',small:true,args:`data-route="${role==='admin'?'admin-orders':isB?'orders':'mytasks'}"`})}</div><div class="order-list">${orders.length?orders.slice(0,5).map(orderRow).join(''):empty(t('noOrders'),'briefcase',btn(L('Сбросить фильтры','Сүзгілерді тазалау','Clear filters'),'clear-filter',{cl:'btn-line'}))}</div>`)}${block(`<div class="surface-head"><h3>${h(t('lastEvents'))}</h3></div>${miniFeed(5)}`)}</div><div>${block(`<h3 style="margin:11px 0 8px">${h(info)}</h3><div class="actions" style="margin-top:22px">${isB?btn(t('catalog'),'navigate',{cl:'btn-dark',args:'data-route="catalog"',icon:'package'}):isS?btn(t('screening'),'navigate',{cl:'btn-dark',args:'data-route="screening"',icon:'shield'}):btn(t('qa'),'navigate',{cl:'btn-dark',args:'data-route="qa"',icon:'check'})}</div>`)}${role==='performer'?block(`<h3>${h(t('skills'))}</h3>${dashboardSkills(u)}`):''}</div></div>`;}
function specialistLink(uid){
 const specialist=SBData.user(uid);
 return specialist?btn(specialist.name,'specialist-profile',{cl:'btn-line',small:true,args:`data-user="${h(uid)}"`}):'';
}
function workExamples(service,landing=false){
 const example=window.SBExamples.render(service);
 if(landing)return example;
 const reviews=d().reviews.filter(review=>review.publishedConsent&&d().orders.some(o=>o.id===review.orderId&&!SBData.isSample(o)&&o.serviceId===service.id)).slice(0,4);
 return example+(reviews.length?block(`<h3>${L('Отзывы · DEMO','Пікірлер · DEMO','Reviews · DEMO')}</h3>${reviews.map(review=>`<div class="metric-line"><span>DEMO · ★ ${review.rating} · ${h(loc(review.text))}</span>${specialistLink(review.performerId)}</div>`).join('')}`):'');
}
function specialistProfile(uid){
 const user=SBData.user(uid),standing=SBData.performerStanding(uid);
 const portfolio=SBData.getPortfolio(uid).filter(item=>item.review?.publishedConsent);
 const reviews=portfolio.filter(item=>!SBData.isSample(item.order));
 const skills=d().services.filter(service=>SBData.qualification(uid,service.id));
 return `<p class="tag demo">${L('Вымышленный демо-профиль','Ойдан алынған демо-профиль','Fictional demo profile')}</p><p>${h(loc(user.bio))}</p><p>★ ${standing.rating?.toFixed(1)??'—'} · ${reviews.length} ${L('отзывов','пікір','reviews')} · ${standing.completed} ${t('completed')}</p>${standing.verified?`<span class="tag">${L('Проверенный исполнитель','Тексерілген орындаушы','Verified specialist')}</span>`:''}<h3>${t('skills')}</h3><p>${skills.map(service=>h(loc(service.title))).join(' · ')||'—'}</p><h3>${t('portfolio')}</h3>${portfolio.map(({order,review})=>`<p>${SBData.isSample(order)?'<strong>'+h(workSamplesTitle())+'</strong><br>':''}<strong>${h(loc(SBData.service(order.serviceId)?.title))}</strong><br>DEMO · ★ ${review.rating} · ${h(loc(review.text))}</p>`).join('')||'—'}${me()?.role==='business'&&skills.length?btn(L('Заказать снова у этого исполнителя','Осы орындаушыға қайта тапсырыс беру','Order again with this specialist'),'preferred-order',{args:`data-user="${h(uid)}" data-sid="${h(skills[0].id)}"`}):''}`;
}
const russianCount=new Intl.PluralRules('ru');
const exclusionUnits={
 sheets:['листа','листов','парақтан','sheet','sheets'],
 records:['записи','записей','жазбадан','record','records'],
 fields:['поля','полей','өрістен','field','fields'],
 topics:['темы','тем','тақырыптан','topic','topics'],
 sources:['источника','источников','дереккөзден','source','sources'],
 banner:['поста или баннера','постов или баннеров','жарияланымнан немесе баннерден','post or banner','posts or banners'],
 content:['поста','постов','жарияланымнан','post','posts'],
 prices:['позиции','позиций','атаудан','item','items'],
 catalog:['карточки','карточек','карточкадан','product card','product cards']
};
function tierExclusions(id,level){
 const limits=config.packages[id][level].limits;
 const over=Object.entries(limits).map(([key,max])=>{
  if(max===0&&key==='charts')return L('диаграммы','диаграммалар','charts');
  const unit=key==='count'?(id==='content'&&level==='S'?'banner':id):key;
  const [ruOne,ruMany,kk,enOne,enMany]=exclusionUnits[unit];
  return L(`больше ${max} ${russianCount.select(max)==='one'?ruOne:ruMany}`,`${max} ${kk} артық`,`more than ${max} ${max===1?enOne:enMany}`);
 });
 const restricted={
  excel:L('лицензируемая бухгалтерия','лицензияланатын бухгалтерия','licensed accounting'),
  information:L('закрытые источники и персональные данные','жабық дереккөздер және жеке деректер','private sources and personal data'),
  content:L('публикация и доступ к аккаунтам','жариялау және аккаунттарға кіру','publication and account access'),
  prices:L('доступ к закрытым источникам','жабық дереккөздерге кіру','access to non-public sources'),
  catalog:L('доступ к аккаунтам и публикация','аккаунттарға кіру және жариялау','account access and publication')
 };
 const phrase=[...over,restricted[id]].join(' · ');
 return phrase[0].toLocaleUpperCase(window.SBI18n.locale())+phrase.slice(1);
}
function marketLine(){return '';}
const rangeLabel=level=>{const [min,max]=range(level);return `${money(min).replace(/ ₸$/,'')}–${money(max)}`;};
const preliminary=()=>L('предварительно','алдын ала','preliminary');
// Promise 19: the performer sees the net amount and every withholding before applying.
function netBreakdown(price){
 const q=calculate(price),w=q.withholdings,n=value=>money(value).replace(/ ₸$/,'');
 return L(
  `На карту ${money(q.performerNet)} при цене клиента ${money(q.clientTotal)}: цена по договору ${money(q.performerGross)} − пенсионный взнос ${n(w.pension)} − медстрахование ${n(w.medical)} − соцотчисления ${n(w.social)} − подоходный налог ${n(w.incomeTax)}. Ставки уточняются.`,
  `Клиент бағасы ${money(q.clientTotal)} болғанда картаға ${money(q.performerNet)}: шарт бойынша баға ${money(q.performerGross)} − зейнетақы жарнасы ${n(w.pension)} − медициналық сақтандыру ${n(w.medical)} − әлеуметтік аударымдар ${n(w.social)} − табыс салығы ${n(w.incomeTax)}. Мөлшерлемелер нақтылануда.`,
  `${money(q.performerNet)} on your card at a client price of ${money(q.clientTotal)}: contract price ${money(q.performerGross)} − pension ${n(w.pension)} − medical insurance ${n(w.medical)} − social contributions ${n(w.social)} − income tax ${n(w.incomeTax)}. Rates to be verified.`);
}
function performerEffort(){return '';}
function tierCards(service,interactive){
 const sizes={S:L('Малая задача','Шағын тапсырма','Small task'),M:L('Обычная задача','Қалыпты тапсырма','Regular task'),L:L('Большая задача','Үлкен тапсырма','Large task')};
 return `<div class="service-grid tier-grid">${Object.entries(service.levels).map(([level,tier])=>
  `<article class="catalog-task-card tier-card"><div class="tier-heading"><h3 class="tag tier-pill">${level}</h3></div><p class="tier-price"><strong>${rangeLabel(level)}</strong></p><p class="tier-total">${h(sizes[level])} · ${h(deadlineGuide(level))} · ${h(preliminary())}</p><h4>${L('Что вы получите','Не аласыз','What you get')}</h4><ul><li>${h(loc(tier.deliverable))}</li></ul><h4>${L('Что не входит','Не кірмейді','What is excluded')}</h4><ul><li>${h(tierExclusions(service.id,level))}</li></ul>${interactive?btn(interactive==='landing'?t('orderNow'):L('Выбрать','Таңдау','Choose')+' '+level,interactive==='landing'?'landing-order':'start-order',{args:`data-sid="${h(service.id)}" data-level="${level}"`}):''}</article>`).join('')}</div>`;
}
function catalogCount(categories,packages,selected=false){
 const count=packages+' '+L(packages%10===1&&packages%100!==11?'пакет':packages%10>=2&&packages%10<=4&&(packages%100<12||packages%100>14)?'пакета':'пакетов','пакет',packages===1?'package':'packages');
 return selected?count:categories+' '+L(categories===1?'категория':'категорий','санат',categories===1?'category':'categories')+' · '+count;
}
function catalog(){
 const departments=window.SBCatalog.departments,selected=departments.find(item=>item.id===SBApp.catalogDepartment()),query=SBApp.filters().query.trim().toLocaleLowerCase();
 const all=d().services.filter(service=>!selected||service.department===selected.id);
 const services=all.filter(service=>!query||[loc(service.title),loc(service.detail),loc(service.deliverable),loc(departments.find(dept=>dept.id===service.department)?.title),...Object.entries(service.levels).flatMap(([level,tier])=>[level,loc(tier.deliverable)])].join(' ').toLocaleLowerCase().includes(query));
 const copy=(ru,kz,en)=>L(ru,kz,en);
 const packageCount=d().services.reduce((sum,service)=>sum+Object.keys(service.levels).length,0);
 const heading=selected?loc(selected.title):copy('Найдите помощь для своей задачи','Тапсырмаңызды орындауға көмек табыңыз','Find the right help for your task');
 const intro=selected?loc(selected.description):copy('Пять направлений. Выберите отдел, изучите услуги и расскажите, какой результат нужен вашему бизнесу.','Бес бағыт. Бөлімді таңдап, қызметтермен танысыңыз және бизнесіңізге қажетті нәтижені сипаттаңыз.','Five disciplines. Explore a department, choose a service and describe the result your business needs.');
 const search=`<form class="catalog-search" data-form="filter"><label for="catalog-query">${ico('search')}<span class="sr-only">${t('search')}</span></label><input id="catalog-query" name="query" value="${h(SBApp.filters().query)}" placeholder="${copy('Найти услугу, например «таблица»','Қызмет табу, мысалы «кесте»','Find a service, for example “spreadsheet”')}"><button class="btn btn-primary" type="submit">${t('search')}</button></form>`;
 const cards=selected?services.map(service=>tierCards(service,true)).join(''):services.map(service=>`<article class="catalog-task-card"><span class="feature-icon">${ico(service.icon)}</span><h3>${h(loc(service.title))}</h3><p>${h(loc(service.deliverable))}</p><div class="catalog-task-footer"><span>${L('от','бастап:','from')} ${money(config.minOrderPrice)}</span>${btn(copy('Подробнее','Толығырақ','View details'),'service-info',{cl:'btn-line',args:`data-sid="${service.id}"`,icon:'arrow'})}</div></article>`).join('');
 return `<div class="catalog-breadcrumb">${btn(t('catalog'),'open-department',{cl:'btn-ghost',args:'data-department=""'})}${selected?`<span>/</span><strong>${h(loc(selected.title))}</strong>`:''}</div>${pageTitle(heading,intro,`<div class="actions">${btn(copy('Свой заказ','Жеке тапсырыс','Custom order'),'start-order',{cl:'btn-line',args:'data-sid="custom"',icon:'plus'})}<button type="button" class="btn btn-primary" data-bb-open ${selected?`data-bb-sid="${h(selected.id)}"`:''}>${ico('spark')}${h(copy('Описать задачу','Тапсырманы сипаттау','Describe a task'))}</button></div>`)}${!selected&&window.SBBriefAssistant?window.SBBriefAssistant.entryCard('catalog'):''}${!selected?`<p>${catalogCount(departments.length,packageCount)} · ${copy(`от ${money(config.minOrderPrice)} · без сбора сверху`,`${money(config.minOrderPrice)} бастап · үстеме алымсыз`,`from ${money(config.minOrderPrice)} · no extra fee`)}</p>`:''}${search}${!selected&&!query?`<div class="department-grid">${departments.map(department=>{return `<a href="#/catalog/${h(department.id)}" class="department-card department-${department.id}" data-action="open-department" data-department="${department.id}"><span class="department-card-icon">${ico(department.icon)}</span><h2>${h(loc(department.title))}</h2><p>${h(loc(department.description))}</p><div><span>${copy(`${config.levels.length} размера, от ${money(config.minOrderPrice)}`,`${config.levels.length} көлем, ${money(config.minOrderPrice)} бастап`,`${config.levels.length} sizes, from ${money(config.minOrderPrice)}`)}</span> ${ico('arrow')}</div></a>`;}).join('')}</div>`:''}${selected?`<nav class="department-tabs" aria-label="${copy('Направления','Бағыттар','Departments')}">${departments.map(department=>`<a href="#/catalog/${h(department.id)}" class="${selected.id===department.id?'selected':''}" data-action="open-department" data-department="${department.id}">${h(loc(department.title))}</a>`).join('')}</nav>`:''}${selected||query?`<div class="catalog-results-head"><h3>${copy('Выберите задачу','Тапсырманы таңдаңыз','Choose a task')}</h3><span>${catalogCount(0,services.reduce((sum,service)=>sum+Object.keys(service.levels).length,0),true)}</span></div><div class="catalog-task-grid">${cards||empty(t('noResults'),'search',btn(L('Сбросить поиск','Іздеуді тазалау','Clear search'),'clear-filter',{cl:'btn-line'}))}</div>`:''} ${selected&&all[0]?workExamples(all[0]):''}<details><summary>${copy('Что мы не берём','Қабылдамайтын жұмыстар','Work we do not take')}</summary>${exclusions()}</details><div class="catalog-custom-strip"><div><h3>${copy('Не нашли подходящий вариант?','Қолайлы нұсқа табылмады ма?','Have something else in mind?')}</h3><p>${urgentNote()}</p></div>${btn(copy('Добавить свой заказ','Жеке тапсырыс қосу','Create a custom task'),'start-order',{args:'data-sid="custom"',icon:'plus'})}</div>`;
}
function briefDetails(order,expanded=window.innerWidth>700){
 const fields=[
  ['goal',L('Цель','Мақсат','Goal'),'goal'],
  ['audience',L('Аудитория','Аудитория','Audience'),'goal'],
  ['deliverables',L('Формат и объём','Пішім мен көлем','Format and scope'),'output'],
  ['materials',L('Материалы','Материалдар','Materials'),'scope'],
  ['acceptance',L('Критерии готовности','Дайындық өлшемдері','Acceptance criteria'),'output']
 ];
 for(const [key,ru,kz,en] of window.SBBrief.fields[order.serviceId]||[]){
  if(order.structuredBrief?.[key])fields.push([key,L(ru,kz,en),['output','deliverable','format'].includes(key)?'output':key==='purpose'?'goal':'scope',order.structuredBrief[key]]);
 }
 const sections=[
  ['goal',L('Контекст','Мәнмәтін','Context')],
  ['scope',L('Объём','Көлем','Scope')],
  ['output',L('Результат','Нәтиже','Output')]
 ];
 const content=sections.map(([group,title])=>{
  const items=fields.filter(([key,,category,value])=>category===group&&(value||order.briefDetails?.[key]));
  if(!items.length)return '';
  return `<section class="brief-group"><h4>${h(title)}</h4><dl>${items.map(([key,label,,value])=>`<div><dt>${h(label)}</dt><dd>${h(value||order.briefDetails[key])}</dd></div>`).join('')}</dl></section>`;
 }).join('');
 if(!content)return '';
 const assist=order.briefAssist?`<p class="bb-provenance">${ico('spark')}${h(order.briefAssist.mode==='ai'?L('Бриф составлен с AI Brief Builder и проверен заказчиком','Бриф AI Brief Builder арқылы құрастырылып, тапсырыс берушімен тексерілді','Brief drafted with AI Brief Builder and reviewed by the customer'):L('Бриф составлен в AI Brief Builder (DEMO-шаблон, без ИИ) и проверен заказчиком','Бриф AI Brief Builder-де құрастырылды (DEMO үлгісі, ЖИ-сіз) және тапсырыс берушімен тексерілді','Brief drafted in AI Brief Builder (DEMO template, no AI) and reviewed by the customer'))}</p>`:'';
 return `<details class="brief-disclosure"${expanded?' open':''}><summary>${L('Детали','Мәліметтер','Details')}</summary>${assist}${content}</details>`;
}
function orderSearchBar(admin){const filters=SBApp.filters();return `<form class="toolbar order-filter-toolbar" data-form="filter"><div class="field"><label for="filterSearch">${h(t('search'))}</label><input id="filterSearch" name="query" value="${h(filters.query)}" placeholder="${h(t('findOrder'))}"></div><div class="field"><label for="filterStatus">${h(t('status'))}</label><select id="filterStatus" name="status"><option value="">${h(t('all'))}</option>${admin?`<option value="overdue" ${filters.status==='overdue'?'selected':''}>${L('Просрочено','Мерзімі өтті','Overdue')}</option>`:''}${[...Object.keys(statuses.ru),'approval_pending','brief_review'].map(x=>`<option value="${x}" ${filters.status===x?'selected':''}>${h(x==='approval_pending'?corporateStatus():x==='brief_review'?briefReviewStatus():statuses[lang()][x])}</option>`).join('')}</select></div><button class="btn btn-dark" type="submit">${ico('filter')} ${h(t('filter'))}</button><button class="btn btn-line" type="button" data-action="clear-filter">${h(t('reset'))}</button></form>`;}
function savedDrafts(uid){
 const items=SBData.drafts(uid);
 if(!items.length)return '';
 return block(`<h3>${L('Черновики','Нобайлар','Saved drafts')}</h3>${items.map(item=>{
  const args=`data-draft="${h(item.id)}"`;
  return `<div class="metric-line"><div><strong>${h(item.values.title||loc(SBData.service(item.serviceId).title))}</strong><p>${h(date(item.updatedAt))}</p></div><div class="actions">${btn(L('Продолжить','Жалғастыру','Resume'),'resume-draft',{args})}${btn(L('Дублировать','Көшірмелеу','Duplicate'),'duplicate-draft',{args,cl:'btn-line'})}${btn(L('Удалить','Жою','Delete'),'delete-draft',{args,cl:'btn-line'})}</div></div>`;
 }).join('')}`);
}
function operationsCenter(){
 const at=Date.now(),queues=SBData.operations(at),filters=SBApp.filters();
 const names={
  briefs:L('Новые брифы','Жаңа брифтер','New briefs'),clarifications:L('Уточнения','Нақтылаулар','Clarification requests'),
  quotes:L('Оценки своих кейсов','Жеке кейстер бағасы','Custom quotes'),
  matching:L('Поиск исполнителя','Орындаушы іздеу','Paid cases awaiting specialists'),confirmation:L('Подтверждение исполнителя','Орындаушыны растау','Specialist confirmation'),
  active:L('Активные кейсы','Белсенді кейстер','Active cases'),qa:L('Очередь QA','QA кезегі','Pending QA'),
  internal:L('Внутренние исправления','Ішкі түзетулер','Internal corrections'),revisions:L('Доработки заказчика','Тапсырыс беруші түзетулері','Customer revisions'),
  approaching:L('Срок приближается','Мерзім жақындады','Approaching deadlines'),overdue:L('Просроченные кейсы','Мерзімі өткен кейстер','Overdue cases'),
  replacements:L('Запросы на замену','Ауыстыру сұраулары','Replacement requests'),extensions:L('Продления срока','Мерзімді ұзарту','Deadline extensions'),
  disputes:L('Открытые споры','Ашық даулар','Open disputes'),payouts:L('Ожидаемые демо-выплаты','Күтілетін демо төлемдер','Pending demo payouts'),
  overduePayouts:L('Просроченные демо-выплаты','Мерзімі өткен демо төлемдер','Overdue demo payouts')
 };
 const option=(value,label,selected)=>`<option value="${h(value)}" ${value===selected?'selected':''}>${h(label)}</option>`;
 const search=filters.query.trim().toLowerCase();
 const countCases=orders=>{
  const samples=orders.filter(SBData.isSample).length;
  return (orders.length-samples)+(samples?' + '+samples+' '+sampleLabel():'');
 };
 const rows=(queues[filters.queue]||d().orders).filter(o=>!SBData.isWorkSample(o)).filter(o=>(!filters.status||o.status===filters.status)&&(!filters.category||o.serviceId===filters.category)&&(!search||[o.id,loc(o.title),SBData.user(o.businessId)?.company,SBData.user(o.performerId)?.name].join(' ').toLowerCase().includes(search)));
 const deadline=o=>SBData.sla(o,at)?.minutes??Infinity;
 rows.sort(filters.sort==='recent'?(a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt):(a,b)=>deadline(a)-deadline(b));
 const roles={coordinator:L('Координатор','Үйлестіруші','Coordinator'),customer:t('client'),performer:t('performer')};
 return pageTitle(L('Операции координатора','Үйлестіруші операциялары','Coordinator operations'),'DEMO')+block(`<form class="toolbar" data-form="filter"><label class="field">${t('search')}<input name="query" value="${h(filters.query)}"></label><label class="field">${L('Очередь','Кезек','Queue')}<select name="queue">${option('',t('all'),filters.queue)}${Object.entries(names).map(([key,name])=>option(key,name+' · '+countCases(queues[key]),filters.queue)).join('')}</select></label><label class="field">${t('status')}<select name="status">${option('',t('all'),filters.status)}${[...new Set(d().orders.map(o=>o.status))].map(key=>option(key,statuses[lang()]?.[key]||(key==='clarification_pending'?names.clarifications:key==='brief_review'?briefReviewStatus():corporateStatus()),filters.status)).join('')}</select></label><label class="field">${t('service')}<select name="category">${option('',t('all'),filters.category)}${d().services.map(s=>option(s.id,loc(s.title),filters.category)).join('')}</select></label><label class="field">${L('Сортировка','Сұрыптау','Sort')}<select name="sort">${option('deadline',t('deadline'),filters.sort)}${option('recent',t('created'),filters.sort)}</select></label><button class="btn btn-primary">${t('filter')}</button></form><p>${h(names[filters.queue]||t('all'))} · ${countCases(rows)}</p><div class="order-list">${rows.map(o=>{
  const sla=SBData.sla(o,at),assignee=SBData.responsible(o);
  const urgent=o.status==='disputed'||sla?.state==='overdue'||sla?.state==='approaching';
  const remaining=sla?new Intl.NumberFormat(lang()==='kz'?'kk':lang(),{style:'unit',unit:'minute'}).format(sla.minutes):'—';
  const person=assignee==='customer'?SBData.user(o.businessId)?.name:assignee==='performer'?SBData.user(o.performerId)?.name:null;
  return `<section class="operations-row"><div class="actions"><span class="tag ${urgent?'danger':'neutral'}">${urgent?L('Высокий приоритет','Жоғары басымдық','High priority'):L('Обычный приоритет','Қалыпты басымдық','Normal priority')}</span><span>${h(roles[assignee])}${person?' · '+h(person):''}</span><span>${L('До срока','Мерзімге дейін','Time remaining')} · ${h(remaining)}</span></div>${statusProgress(o)}${orderRow(o)}</section>`;
 }).join('')||emptyNav(t('noOrders'),'briefcase',mytasks?t('opportunities'):t('catalog'),mytasks?'opportunities':'catalog')}</div>`);
}
function ordersPage(admin=false,mytasks=false){if(admin)return operationsCenter();const uid=SBApp.uid(),r=me()?.role;const title=admin?t('adminOrders'):mytasks?t('mytasks'):t('orders');const list=d().orders.filter(o=>!SBData.isWorkSample(o)).filter(o=>admin||mytasks&&o.performerId===uid||!admin&&!mytasks&&(o.businessId===uid||o.approval&&SBData.canApprove(o,uid)));const q=SBApp.filters().query.toLowerCase(),s=SBApp.filters().status;const filtered=list.filter(o=>(!s||s==='overdue'&&SBData.sla(o)?.state==='overdue'||o.status===s)&&(!q||`${o.title} ${o.id} ${SBData.user(o.businessId)?.company}`.toLowerCase().includes(q)));return `${pageTitle(title,L('Все изменения статусов сохраняются в локальном JSON.','Мәртебелер мен мерзімдерді бақылаңыз.'),!admin&&!mytasks?btn(t('newOrder'),'navigate',{args:'data-route="catalog"',icon:'plus'}):'')}${!admin&&!mytasks?savedDrafts(uid):''}${block(`${orderSearchBar(admin)}<div class="order-list">${filtered.length?(admin?filtered.sort((a,b)=>(SBData.sla(a)?.minutes??Infinity)-(SBData.sla(b)?.minutes??Infinity)):filtered).map(orderRow).join(''):emptyNav(t('noOrders'),'briefcase',mytasks?t('opportunities'):t('catalog'),mytasks?'opportunities':'catalog')}</div>`)} `;}
function accessNote(uid){
 const standing=SBData.performerStanding(uid);
 const number=new Intl.NumberFormat(window.SBI18n.locale());
 const threshold=number.format(config.secondActiveCase.minRating);
 return L(`Доступно активных кейсов: ${standing.limit}. Лимит ${config.verifiedCaseLimit} открывается при рейтинге от ${threshold}.`,`Белсенді кейс шегі: ${standing.limit}. Рейтинг ${threshold} болса, шек ${config.verifiedCaseLimit} болады.`,`Active case limit: ${standing.limit}. It rises to ${config.verifiedCaseLimit} at ${threshold}.`);
}
function opportunities(){const list=d().orders.filter(o=>SBData.canSeeCase(o,SBApp.uid())),q=SBApp.filters().query.toLowerCase(),s=SBApp.filters().category;const filtered=list.filter(o=>(!s||o.serviceId===s)&&(!q||`${o.title} ${o.brief}`.toLowerCase().includes(q)));return `${pageTitle(t('opportunities'),L('Откликнуться можно только после сдачи теста по соответствующему навыку.','Тапсырысқа өтінім беру үшін тиісті дағды тестінен өтіңіз.'),btn(t('screening'),'navigate',{cl:'btn-line',args:'data-route="screening"',icon:'shield'}))}<p class="info">${accessNote(SBApp.uid())}</p><div class="surface"><form class="toolbar task-filter-toolbar" data-form="filter"><div class="field"><label>${h(t('search'))}</label><input name="query" value="${h(SBApp.filters().query)}" placeholder="${h(t('search'))}"></div><div class="field"><label>${h(t('service'))}</label><select name="category"><option value="">${h(t('all'))}</option>${d().services.map(a=>`<option value="${a.id}" ${s===a.id?'selected':''}>${h(loc(a.title))}</option>`).join('')}</select></div><button class="btn btn-dark" type="submit">${h(t('filter'))}</button></form><div class="order-list">${filtered.length?filtered.map(o=>{const eligible=SBData.qualification(SBApp.uid(),o.serviceId),applied=d().applications.some(a=>a.orderId===o.id&&a.performerId===SBApp.uid());return `<div class="order-row"><span class="feature-icon" style="margin:0">${ico(SBData.service(o.serviceId)?.icon)}</span><div class="order-main"><div class="order-id">${h(orderDisplayId(o.id))}</div><h4>${h(orderTitle(o))}</h4>${(o.level==='L'||o.custom)&&SBData.performerStanding(SBApp.uid()).verified&&Date.now()-Date.parse(o.openedAt)<config.priorityHours*3600000?`<span class="tag blue">${L('Приоритетный доступ','Басым қолжетімділік','Priority access')}</span>`:''}<p>${h(loc(SBData.service(o.serviceId)?.title))} · ${h(date(o.deadline))}${performerEffort(o)?' · '+h(performerEffort(o)):''}</p></div><strong class="order-price">${money(SBData.share(o))} · ${cardLabel()}</strong>${btn(t('details'),'open-order',{cl:'btn-line',small:true,args:`data-oid="${h(o.id)}"`})}${applied?`<span class="tag">${L('Отклик отправлен','Өтінім берілді','Application sent')}</span>`:eligible?applyButton(o,true):btn(t('passTest'),'open-test',{small:true,cl:'btn-soft',args:`data-sid="${o.serviceId}"`})}</div>`;}).join(''):emptyNav(t('noCases'),'briefcase',t('screening'),'screening')}</div></div>`;}
function qaContactCard(){
 return `<aside class="qa-contact-card"><span class="qa-contact-icon">${ico('message')}</span><div><h3>${L('Обсудим с QA-менеджером?','QA-менеджермен талқылаймыз ба?','Talk it through with a QA manager?')}</h3><p>${L('Разберите результаты теста, задайте вопросы и выберите удобное время для демо-созвона.','Тест нәтижесін талқылап, сұрақ қойыңыз және демо қоңырауға ыңғайлы уақытты таңдаңыз.','Review your assessment, ask questions and choose a preferred time for a simulated call.')}</p></div><button class="btn qa-whatsapp" data-action="qa-contact">${ico('message')} WhatsApp <span>· DEMO</span></button></aside>`;
}
function screening(){const uid=SBApp.uid();const standing=SBData.performerStanding(uid);return `${pageTitle(t('screening'),L('Практические ситуации из работы: выберите подход, посмотрите объяснения и обсудите вопросы с QA-менеджером.','Жұмыстағы практикалық жағдайлар: тәсілді таңдап, түсіндірмелерді оқыңыз және QA-менеджермен талқылаңыз.','Practical work scenarios: choose an approach, review the explanations and discuss questions with the QA manager.'))}<p class="info">${standing.paused?L('Доступ приостановлен из-за рейтинга','Рейтингке байланысты қолжетімділік тоқтатылды','Access paused due to rating'):L('Лимит активных кейсов','Белсенді кейстер лимиті','Active case limit')+': '+standing.limit} ${standing.verified?L('· Проверенный исполнитель','· Тексерілген орындаушы','· Verified specialist'):''}</p>${qaContactCard()}<div class="service-grid">${d().services.filter((service,index,services)=>!service.skillGroup||services.findIndex(other=>other.skillGroup===service.skillGroup)===index).map(s=>{const attempts=d().skillTests.filter(x=>x.userId===uid&&(x.serviceId===s.id||(s.skillGroup&&SBData.service(x.serviceId)?.skillGroup===s.skillGroup))),last=attempts[0],pass=SBData.qualification(uid,s.id);return `<article class="service-card"><div class="feature-icon">${ico(s.icon)}</div><h3>${h(loc(window.SBCatalog.departments.find(department=>department.id===s.skillGroup)?.title||s.title))}</h3><p>${L('4 вопроса · нужно минимум 3 верных','4 сұрақ · 3 дұрыс жауап қажет')}</p><div class="requirement-list"><span>${pass?h(t('qualified')):h(t('notQualified'))}</span>${last?`<span>${last.score}/${last.total} · ${h(date(last.createdAt))}</span>`:''}</div>${btn(pass?t('retryTest'):t('passTest'),'open-test',{cl:pass?'btn-line':'btn-primary',args:`data-sid="${s.id}"`,icon:'arrow'})}</article>`;}).join('')}</div>${block(`<h3>${h(L('Это не профессиональная сертификация','Бұл нақты сертификаттау емес'))}</h3><p class="muted mini">${h(L('В реальном сервисе потребуется надежная проверка навыков, личности и соответствия договорным требованиям. Здесь тесты служат только для учебной демонстрации.','Бұл тек демо-тест. Нақты қызметте құжат және тәжірибелік бағалау қажет болады.'))}</p>`)}`;}
function portfolio(){const uid=SBApp.uid(),items=SBData.getPortfolio(uid);return `${pageTitle(t('portfolio'),L('В портфолио попадают только завершенные демо-заказы. Публикация результата — с разрешения клиента.','Аяқталған тапсырмалар мен пікірлер'))}<div class="surface"><div class="profile-head"><span class="avatar">${h(initials(displayName(me())))}</span><div><h3 style="margin:0">${h(displayName(me()))}</h3><p class="muted mini" style="margin:0">${h(loc(me()?.field))}</p></div></div><div class="requirement-list">${me()?.skills.map(s=>`<span>${h(loc(SBData.service(s)?.title))} ✓</span>`).join('')||`<span>${h(L("Пока не подтверждены навыки","Расталған дағдылар жоқ"))}</span>`}</div></div>${items.length?items.map(({order:o,review:r})=>block(`<div class="surface-head"><div><span class="eyebrow">${h(orderDisplayId(o.id))}</span><h3>${h(orderTitle(o))}</h3></div>${SBData.isSample(o)?`<span class="tag demo">${h(workSamplesTitle())}</span>`:status(o.status)}</div><div class="portfolio-badge">${ico('award')}<strong>${SBData.isSample(o)?L('Вымышленный результат','Ойдан алынған нәтиже','Fictional deliverable'):L('DEMO SKILLBRIDGE COMPLETION','Тапсырма аяқталды')}</strong><p class="muted mini">${h(date(o.updatedAt))} · ${h(loc(SBData.service(o.serviceId)?.title))}</p></div>${r&&r.publishedConsent?`<div class="review-card"><span class="stars">${'★'.repeat(r.rating)}</span><p>${h(loc(r.text))}</p><small>${h(SBData.user(r.authorId)?.company||t('client'))}</small></div>`:`<p class="muted mini">${L('Публичный отзыв не предоставлен или нет согласия на публикацию.','Жария пікір жоқ')}</p>`}${SBData.isSample(o)?'':`<div class="actions" style="margin-top:16px">${btn(t('downloadCertificate'),'download-cert',{cl:'btn-line',args:`data-oid="${o.id}"`,icon:'download'})}${btn(t('details'),'open-order',{cl:'btn-soft',args:`data-oid="${o.id}"`})}</div>`}`)).join(''):block(emptyNav(t('noPortfolio'),'award',t('opportunities'),'opportunities'))}`;}
// P1/P14/P17 — checkout and finance share the same quote components.
function exclusions(heading=true){
 const rows=[
 L('Лицензируемая бухгалтерия и юридические работы.','Лицензияланатын бухгалтерия және заң жұмыстары.','Licensed accounting and legal work.'),
 L('Персональные данные. Данные компании о продажах и ценах допустимы под NDA.','Жеке деректер. Компанияның сату және баға деректері NDA бойынша рұқсат.','Personal data. Company sales and prices are allowed under an NDA.'),
 L('Доступ к аккаунтам, паролям или деньгам.','Аккаунттарға, құпиясөздерге немесе ақшаға қолжетімділік.','Access to accounts, passwords or funds.'),
 L('Учебные работы, поддельные отзывы, спам и копирование.','Оқу жұмыстары, жалған пікірлер, спам және көшіру.','Academic assignments, fake reviews, spam and copied content.'),
 L('Работа на месте и постоянные роли.','Орнында жұмыс істеу және тұрақты қызметтер.','On-site work and ongoing roles.')];
 return `<section class="surface">${heading?'<h3>'+documentTitle('exclusions')+'</h3>':''}<ul>${rows.map(row=>`<li>${h(row)}</li>`).join('')}</ul></section>`;
}
function privacyNotice(){
 return L('В продакшене данные хранятся в облаке в Казахстане (Закон о персональных данных, ст. 12). В демо всё хранится только в вашем браузере.','Өндірісте деректер Қазақстандағы бұлтта сақталады (Дербес деректер туралы заң, 12-бап). Демода барлығы браузеріңізде сақталады.','In production, data is stored in a cloud in Kazakhstan (Personal Data Law, Article 12). Demo data is stored only in your browser.');
}
function policyText(key){
 if(key==='offer'){
  const sections=[
   [L('Заказ и оплата','Тапсырыс пен төлем','Order and payment'),L('Заказчик выбирает тариф и согласовывает бриф. В сценарии оплата удерживается до приёмки результата.','Тапсырыс беруші тарифті таңдап, брифті келіседі. Сценарийде төлем нәтиже қабылданғанға дейін ұсталады.','The customer chooses a package and agrees on the brief. In the scenario, payment is held until the result is accepted.')],
   [L('Приёмка и доработка','Қабылдау және түзету','Acceptance and revision'),reviewPolicy()],
   [L('Возврат','Қайтарым','Refunds'),L('В сценарии предусмотрен полный возврат, если выполнить заказ по брифу не удалось.','Тапсырыс брифке сай орындалмаса, сценарийде толық қайтарым қарастырылған.','The scenario provides a full refund if the order cannot be delivered to the brief.')],
   [L('Материалы и права','Материалдар мен құқықтар','Materials and rights'),L('Передавайте только разрешённые материалы. После оплаты и приёмки права на результат переходят заказчику. Для публикации в портфолио нужно его согласие.','Тек рұқсат етілген материалдарды беріңіз. Төлем мен қабылдаудан кейін нәтижеге құқық тапсырыс берушіге өтеді. Портфолиода жариялау үшін оның келісімі қажет.','Share only authorised materials. Rights pass to the customer after payment and acceptance. Portfolio publication requires the customer’s consent.')]
  ];
  const intro=L('Образец условий для компаний и ИП. Не является действующей офертой.','Компаниялар мен жеке кәсіпкерлерге арналған шарттар үлгісі. Қолданыстағы оферта емес.','Sample terms for businesses and sole traders. This is not a binding offer.');
  return '<div class="offer-document"><div class="offer-intro"><span class="document-badge">DEMO</span><p>'+h(intro)+'</p></div><ol>'+sections.map(([heading,body])=>'<li><h3>'+h(heading)+'</h3><p>'+h(body)+'</p></li>').join('')+'</ol></div>';
 }
 const intro=L('Демо-текст. Финальные документы готовит юрист.','Демо мәтін. Соңғы құжаттарды заңгер дайындайды.','Demo text. A lawyer will prepare the final documents.');
 const privacy=privacyNotice();
 const rules=paymentFlow()+' '+failureRoutes()[0]+' '+L(`Без ответа результат принимается через ${timing(config.autoAcceptWorkingDays)}.`,`Жауап болмаса, нәтиже ${timing(config.autoAcceptWorkingDays)} ішінде қабылданады.`,`Automatic acceptance follows after ${timing(config.autoAcceptWorkingDays)}.`);
 const performer=L('Сделки проходят на платформе. Обычно доступен один активный кейс. ИИ — инструмент, результат проверяет исполнитель. Файлы клиента можно передавать в общедоступные инструменты ИИ только с согласия.','Мәмілелер платформада өтеді. Әдетте бір белсенді кейс. ЖИ — құрал, нәтижені орындаушы тексереді. Клиент файлдары ашық ЖИ құралдарына тек рұқсатпен беріледі.','Keep transactions on the platform. Ordinarily one active case is allowed. AI is a tool and specialists check its output. Upload customer files to public AI tools only with permission.');
 const texts={agreement:L('SkillBridge показывает работу платформы на вымышленных данных. NDA: материалы заказчика конфиденциальны. Передавать их третьим лицам можно только с разрешения заказчика.','SkillBridge платформаны ойдан алынған деректермен көрсетеді. NDA: тапсырыс беруші материалдары құпия. Құжаттарды үшінші тұлғаға тек тапсырыс беруші рұқсатымен беруге болады.','SkillBridge uses fictional data. Under the NDA, customer materials are confidential and may be shared only with customer permission.'),privacy,nda:performer,'case-rules':rules+' '+refundPolicy(),'performer-agreement':performerTerms()+' '+performer};
 return '<p class="warn">'+intro+'</p>'+(key==='exclusions'?exclusions():'<p>'+h(texts[key]||'')+'</p>');
}
function documentTitle(key){
 const titles={'case-rules':L('Правила кейса','Кейс ережелері','Case rules'),exclusions:L('Мы не берём','Қабылдамайтын жұмыстар','Work we do not take'),offer:L('Публичная оферта','Жария оферта','Public offer'),agreement:L('Пользовательское соглашение с NDA','NDA бар пайдаланушы келісімі','User agreement with NDA'),privacy:L('Политика конфиденциальности','Құпиялылық саясаты','Privacy policy'),nda:'NDA','performer-rules':L('Правила исполнителя','Орындаушы ережелері','Specialist rules'),'performer-agreement':L('Соглашение исполнителя','Орындаушы келісімі','Specialist agreement')};
 return titles[key]||key;
}
function quoteBreakdown(q){
 const line=(label,value,cl='')=>`<div class="metric-line ${cl}"><span>${h(label)}</span><strong>${money(value)}</strong></div>`;
 return line(L('Полная цена заказа','Тапсырыстың толық бағасы','Full order price'),q.clientTotal,'pricing-total')
  +line(L('в том числе цена исполнителя по договору','оның ішінде шарт бойынша орындаушы бағасы','including the performer\'s contract price'),q.performerGross)
  +line(L(`в том числе сервисный сбор SkillBridge · ${pct(config.serviceFeeRate)}`,`оның ішінде SkillBridge сервистік алымы · ${pct(config.serviceFeeRate)}`,`including the SkillBridge service fee · ${pct(config.serviceFeeRate)}`),q.commission)
  +`<p class="caption">${L('Сверху цены клиент ничего не платит.','Клиент бағадан тыс ештеңе төлемейді.','The client pays nothing on top of the price.')}</p>`;
}
function withholdingDetails(order,pricing=SBData.quote(order)){
 const w=pricing.withholdings,rows=w?[
  [L(`Пенсионный взнос (ОПВ) · ${pct(config.withholding.pension)}`,`Зейнетақы жарнасы (МЗЖ) · ${pct(config.withholding.pension)}`,`Pension contribution · ${pct(config.withholding.pension)}`),w.pension],
  [L(`Медстрахование (ВОСМС) · ${pct(config.withholding.medical)}`,`Медициналық сақтандыру (МӘМС жарнасы) · ${pct(config.withholding.medical)}`,`Medical insurance · ${pct(config.withholding.medical)}`),w.medical],
  [L('Соцотчисления (СО)','Әлеуметтік аударымдар (ӘА)','Social contributions'),w.social],
  [L('Подоходный налог (ИПН)','Жеке табыс салығы (ЖТС)','Income tax'),w.incomeTax]
 ]:[];
 const line=([label,value])=>`<div class="metric-line"><span>${h(label)}</span><strong>− ${money(value)}</strong></div>`;
 return `<details class="withholding-details" open><summary>${L('Сколько вы получите и что удерживается','Қанша аласыз және не ұсталады','What you receive and what is withheld')}</summary><div class="metric-line"><span>${L('Цена исполнителя по договору ГПХ','Азаматтық-құқықтық шарт бойынша орындаушы бағасы','Contract price')}</span><strong>${money(pricing.performerGross)}</strong></div>${rows.map(line).join('')}<div class="metric-line pricing-total"><span>${h(cardLabel())}</span><strong>${money(pricing.performerNet)}</strong></div><p class="caption">${h(socialLabel())}. ${L('Комиссия с исполнителя не берётся: сервисный сбор платит клиент.','Орындаушыдан комиссия алынбайды: сервистік алымды клиент төлейді.','No commission is taken from the performer: the client pays the service fee.')}</p></details>`;
}
function applyButton(order,small=false){
 const allowed=SBData.canTake(SBApp.uid())&&me()?.available;
 const hint=L('Сначала завершите текущий кейс или дождитесь решения по отклику.','Алдымен ағымдағы кейсті аяқтаңыз немесе өтінім бойынша шешімді күтіңіз.','Finish your current case or wait for a decision on your application first.');
 return btn(t('apply'),'apply',{small,disabled:!allowed,args:`data-oid="${h(order.id)}"`})+(allowed?'':`<span class="caption case-limit-hint">${h(hint)}</span>`);
}
function orderPaymentBreakdown(order){
 const quote=SBData.quote(order);
 return `<div class="order-payment-breakdown" data-customer-total="${quote.clientTotal}">${quoteBreakdown(quote)}</div>`;
}
function earnings(){
 const orders=d().orders.filter(o=>!SBData.isSample(o)&&o.performerId===SBApp.uid()&&['split_done','payout_pending','completed'].includes(o.status));
 return pageTitle(t('earnings'),payoutTiming())+block(orders.map(o=>{
  const q=SBData.quote(o);
  return `<div class="order-row"><div class="order-main"><h4>${h(orderTitle(o))}</h4><p>${L('До удержания','Ұсталымға дейін','Gross')} ${money(q.performerGross)} · ${socialLabel()} ${money(q.socialPayment)}</p><p>${h(date(o.paidOutAt||o.payoutDueAt))}</p></div>${status(o.status)}<strong>${cardLabel()} ${money(q.performerNet)}</strong>${withholdingDetails(o,q)}</div>`;
 }).join('')||emptyNav(L('Пока нет демо-выплат.','Әзірге демо төлемдер жоқ.','No demo payouts yet.'),'wallet',t('mytasks'),'mytasks'));
}
function refundBreakdown(order){
 const refund=d().ledger.find(row=>row.orderId===order.id&&row.type==='demo_refund');
 return refund?`<div class="metric-line" data-refund-amount="${refund.amount}"><span>${L('Возвращено заказчику · DEMO','Тапсырыс берушіге қайтарылды · DEMO','Refunded to the customer · DEMO')}</span><strong>${money(refund.amount)}</strong></div>`:'';
}
function disputeResolution(key){
 return ({
  refund:L('Полный возврат','Толық қайтарым','Full refund'),
  accept:L('Результат принят','Нәтиже қабылданды','Deliverable accepted'),
  revision:L('Доработка по запросу заказчика','Тапсырыс беруші сұраған түзету','Customer revision'),
  replacement:L('Замена исполнителя','Орындаушыны ауыстыру','Specialist replacement')
 })[key]||'';
}
function customerFinance(){
 const orders=d().orders.filter(o=>!SBData.isSample(o)&&o.businessId===SBApp.uid()&&o.demoPayment);
 return pageTitle(t('customerFinance'),'DEMO')+block(orders.map(o=>`<section class="surface"><h3>${h(orderTitle(o))}</h3>${orderStatus(o)}${quoteBreakdown(SBData.quote(o))}${refundBreakdown(o)}${btn(t('details'),'open-order',{args:`data-oid="${h(o.id)}"`})}</section>`).join('')||emptyNav(L('Нет демо-операций.','Демо операциялар жоқ.','No demo transactions yet.'),'wallet',t('orders'),'orders'));
}
function practicalQueue(){
 return pageTitle(t('screening'),'DEMO')+block(d().skillTests.filter(x=>x.passed&&x.practical&&!x.practicalReviewedAt).map(x=>`<section class="surface"><h3>${h(SBData.user(x.userId)?.name)} · ${h(loc(SBData.service(x.serviceId)?.title))}</h3><p>${h(x.practical)}</p>${btn(L('Подтвердить','Растау','Approve'),'practical-decision',{args:`data-test="${h(x.id)}" data-accept="yes"`})} ${btn(L('Отклонить','Қабылдамау','Reject'),'practical-decision',{args:`data-test="${h(x.id)}"`})}</section>`).join('')||emptyNav(L('Нет тестов для проверки.','Тексерілетін тест жоқ.','No tests are awaiting review.'),'shield',t('performers'),'admin-performers'));
}
function adminPerformers(){const performers=d().users.filter(u=>u.role==='performer');if(!performers.length)return pageTitle(t('performers'))+block(emptyNav(L('Пока нет исполнителей.','Әзірге орындаушылар жоқ.','No specialists yet.'),'users',t('dashboard'),'dashboard'));return `${pageTitle(t('performers'),L('Подбор исполнителей по результатам тестов и доступности.','Орындаушыларды тест нәтижесі мен қолжетімділігі бойынша іріктеу.'))}<div class="card-grid">${statCard(performers.length,t('performers'),'users')}${statCard(performers.filter(u=>u.skills.length).length,t('qualified'),'shield')}${statCard(performers.filter(u=>u.available).length,t('available'),'check')}${statCard(d().skillTests.length,L('Попытки тестов','Тест тапсыру саны'),'file')}</div><div class="service-grid">${performers.map(u=>`<article class="service-card"><div class="profile-head" style="margin-bottom:0"><span class="avatar">${h(initials(displayName(u)))}</span><div><strong>${specialistLink(u.id)}</strong><p class="muted mini" style="margin:0">${h(loc(u.field))}</p></div></div><div class="requirement-list">${u.skills.length?u.skills.map(v=>`<span>${h(loc(SBData.service(v)?.title))} ✓</span>`).join(''):`<span>${h(t('notQualified'))}</span>`}</div><p>${h(u.id==='a1'&&u.bio==='Демо-оператор платформы.'?L('Демо-оператор платформы.','Платформаның демо операторы.','Demo platform coordinator.'):loc(u.bio))}</p><span class="tag ${u.available?'':'neutral'}">${h(u.available?t('available'):L('Недоступен','Қолжетімсіз'))}</span></article>`).join('')}</div>`;}
function coordinatorEmpty(message,icon){
 return `<div class="empty">${ico(icon)}<strong>${h(message)}</strong>${btn(L('Все заказы','Барлық тапсырыстар','View all orders'),'navigate',{cl:'btn-line',args:'data-route="admin-orders"'})}</div>`;
}
function qaPage(){const orders=d().orders.filter(o=>o.status==='qa_review');return `${pageTitle(t('qa'),L('Администратор может отправить работу клиенту только после проверки всех критериев.','Нәтижені чек-лист бойынша тексеріңіз.'))}<div class="surface"><div class="order-list">${orders.length?orders.map(o=>`<div class="order-row"><span class="feature-icon" style="margin:0">${ico('shield')}</span><div class="order-main"><div class="order-id">${h(orderDisplayId(o.id))}</div><h4>${h(orderTitle(o))}</h4><p>${h(SBData.user(o.performerId)?.name)} · ${h(date(o.delivery?.at))}</p></div>${btn(t('runQa'),'open-qa',{args:`data-oid="${o.id}"`,icon:'check'})}${btn(t('details'),'open-order',{cl:'btn-line',small:true,args:`data-oid="${o.id}"`})}</div>`).join(''):coordinatorEmpty(L('Очередь QA пуста.','QA кезегі бос.','No cases are waiting for QA.'),'shield')}</div></div>`;}
function disputesPage(){const orders=d().orders.filter(o=>o.status==='disputed');return `${pageTitle(t('disputes'),refundPolicy())}${failureRules()}<div class="surface"><div class="order-list">${orders.length?orders.map(o=>`<div class="order-row"><span class="feature-icon" style="margin:0">${ico('alert')}</span><div class="order-main"><div class="order-id">${h(orderDisplayId(o.id))}</div><h4>${h(orderTitle(o))}</h4><p>${h(o.dispute?.reason||'')}</p></div>${status(o.status)}${btn(t('resolveDispute'),'open-resolve',{args:`data-oid="${o.id}"`})}</div>`).join(''):coordinatorEmpty(L('Открытых споров нет.','Ашық дау жоқ.','There are no open disputes.'),'check')}</div></div>`;}
// P13/P16 — show recorded activity separately from financial-model targets.
function operationalMetrics(){
 const a=SBData.analytics(sessionScope),pct=n=>n===null?'—':Math.round(n*100)+'%';
 const format=new Intl.NumberFormat(numericLocale(),{minimumFractionDigits:2,maximumFractionDigits:2});
 const decimal=n=>n===null?'—':format.format(n);
 const metrics=[
  [L('Зарегистрированные компании','Тіркелген компаниялар','Registered businesses'),a.registeredBusinesses+' '+sampleLabel()],
  [L('Компании с демо-оплатой','Демо төлем жасаған компаниялар','Businesses with demo payments'),a.payingBusinesses],
  [L('Доля повторных клиентов','Қайта келген клиент үлесі','Repeat customer rate'),pct(a.repeatRate)],
  [L('Средний оплаченный заказ','Төленген тапсырыстың орташа сомасы','Average paid order'),a.averageOrderValue===null?'—':money(a.averageOrderValue)],
  [L('Заказы на платящего клиента','Төлеуші клиентке шаққандағы тапсырыс','Orders per paying customer'),decimal(a.ordersPerCustomer)],
  [L('Исполнители: всего / квалифицированы / доступны / активны','Орындаушылар: барлығы / білікті / қолжетімді / белсенді','Specialists: registered / qualified / available / active'),[a.registeredPerformers,a.qualified,a.available].map(n=>n+' '+sampleLabel()).concat(a.active).join(' / ')],
  [L('Завершённые кейсы на исполнителя','Орындаушыға шаққандағы аяқталған кейстер','Completed cases per specialist'),decimal(a.casesPerPerformer)],
  [L('Отклики на уведомления о кейсах','Кейс хабарламаларына өтінімдер','Application rate after case alerts'),pct(a.acceptanceRate)],
  [L('Сдача в срок','Уақытында тапсыру','On-time delivery'),pct(a.onTime)],
  [L('QA с первой попытки','Бірінші әрекеттегі QA','QA first-pass rate'),pct(a.qaFirstPass)],
  [L('Внутренние исправления','Ішкі түзетулер','Internal correction rate'),pct(a.corrections)],
  [L('Доработки заказчика','Тапсырыс беруші түзетулері','Customer revision rate'),pct(a.revisions)],
  [L('Возвраты','Қайтарымдар','Refund rate'),pct(a.refunds)],
  [L('Споры','Даулар','Dispute rate'),pct(a.disputes)],
  [L('Средняя оценка','Орташа баға','Average rating'),decimal(a.averageRating)],
  [L('Подтверждённые демо-оплаты','Расталған демо төлемдер','Recorded demo payments'),money(a.cash.held)],
  [L('Полные демо-возвраты','Толық демо қайтарымдар','Recorded full demo refunds'),money(a.cash.refunded)]
 ];
 return block(`<h3>${L('Операционные показатели DEMO','DEMO операциялық көрсеткіштері','DEMO operational metrics')}</h3>${[...metrics,...a.byCategory.map(([id,count])=>[loc(SBData.service(id).title),count])].map(([label,value])=>`<div class="metric-line"><span>${h(label)}</span><strong>${h(value)}</strong></div>`).join('')}`);
}
const financeLabels=()=>({
 clientTotal:L('Оборот заказов (цена клиента), справочно','Тапсырыстар айналымы (клиент бағасы), анықтама','Order turnover (client price), memo'),
 commission:L(`Сервисный сбор SkillBridge · ${pct(config.serviceFeeRate)} цены клиента`,`SkillBridge сервистік алымы · клиент бағасының ${pct(config.serviceFeeRate)}`,`SkillBridge service fee · ${pct(config.serviceFeeRate)} of the client price`),
 performerGross:L('Цена исполнителя по договору ГПХ','Азаматтық-құқықтық шарт бойынша орындаушы бағасы','Performer price under the civil-law contract'),
 socialPayment:socialLabel(),performerNet:cardLabel(),
 cardFee:L(`Приём оплаты провайдером · ${pct(config.cardAcceptanceRate)} · допущение`,`Провайдердің төлем қабылдауы · ${pct(config.cardAcceptanceRate)} · болжам`,`Provider acceptance fee · ${pct(config.cardAcceptanceRate)} · assumption`),
 payoutFee:L(`Выплата провайдером · ${pct(config.payoutFeeRate)}, минимум ${money(config.payoutFeeMin)} · допущение`,`Провайдердің төлемі · ${pct(config.payoutFeeRate)}, кемінде ${money(config.payoutFeeMin)} · болжам`,`Provider payout fee · ${pct(config.payoutFeeRate)}, minimum ${money(config.payoutFeeMin)} · assumption`),
 tax:L('Налог с заказа не считается (общий режим: налог с прибыли)','Тапсырыстан салық есептелмейді (жалпы режим: пайда салығы)','No per-order tax (general regime: tax on profit)'),
 contribution:L('Вклад с заказа до споров и возвратов','Даулар мен қайтаруларға дейінгі тапсырыс үлесі','Contribution per order before disputes and refunds')
});
function financeActivity(){
 const paid=d().orders.filter(o=>!SBData.isSample(o)&&o.demoPayment);
 const paidIds=new Set(paid.map(o=>o.id));
 const totals=new Map();
 for(const row of d().ledger)if(paidIds.has(row.orderId))totals.set(row.type,(totals.get(row.type)||0)+row.amount);
 const fields={clientTotal:'held',commission:'platform_commission',performerGross:'split_performer_gross',socialPayment:'social_payment',
  performerNet:'performer_net_payout',cardFee:'freedom_card_fee',payoutFee:'freedom_payout_fee',tax:'simplified_tax',contribution:'platform_contribution'};
 const labels=financeLabels();
 return block(`<h3>${L('Операции DEMO','DEMO операциялары','Demo activity')}</h3>${Object.entries(fields).map(([key,type])=>{
  const amount=totals.get(type)||0;
  return `<div class="metric-line" data-finance-total="${key}"><span>${h(labels[key])}</span><strong>${money(amount)}</strong></div>`;
 }).join('')}<div class="metric-line"><span>${L('Возвращено заказчикам · DEMO','Тапсырыс берушілерге қайтарылды · DEMO','Refunded to customers · DEMO')}</span><strong>${money(totals.get('demo_refund')||0)}</strong></div>`);
}
const pilotGoals=config.launch;
const pilotMinimumSample=3;
function pilotChip(started,value,target,sample){
 if(!started||value===null)return L('Не начато','Басталмады','Not started');
 if(sample!==undefined&&sample<pilotMinimumSample)return L('Рано','Әлі ерте','Early')+' · n='+sample;
 return value>=target?L('Выполнено','Орындалды','Met'):L('Не выполнено','Орындалмады','Missed');
}
function pilotTargets(){
 const a=SBData.analytics(sessionScope);
 const started=a.payingBusinesses>0;
 const format=new Intl.NumberFormat(numericLocale(),{maximumFractionDigits:1});
 const rows=[
  [L('Платящие компании','Төлеуші компаниялар','Paying SMEs'),a.payingBusinesses,pilotGoals.clients],
  [L('Завершённые кейсы','Аяқталған кейстер','Completed cases'),a.completed,pilotGoals.cases],
  [L('В срок, %','Уақытында, %','On time, %'),a.onTime===null?null:a.onTime*100,pilotGoals.onTime,a.onTimeSample],
  [L('Средняя оценка','Орташа баға','Average rating'),a.averageRating,pilotGoals.rating,a.ratingSample],
  [L('Повторные заказы','Қайта тапсырыстар','Repeat orders'),a.repeatOrders,pilotGoals.repeatOrders],
  [L('Повторные клиенты','Қайта келген клиенттер','Repeat clients'),a.repeatOrderClients,pilotGoals.repeatClients]
 ];
 return block(`<h3>${L('Цели пилота','Пилот мақсаттары','Pilot targets')} · DEMO</h3><div class="pilot-metrics">${rows.map(([label,value,target,sample])=>`<div class="pilot-metric"><div><strong>${h(label)}</strong><span class="tag ${started&&value>=target&&(sample===undefined||sample>=pilotMinimumSample)?'demo':'neutral'}">${h(pilotChip(started,value,target,sample))}</span></div><p>${value===null?'—':format.format(value)+(target===pilotGoals.onTime?'%':'')+' / '+format.format(target)+(target===pilotGoals.onTime?'%':'')}</p><progress aria-label="${h(label)}" max="${target}" value="${Math.min(target,value??0)}"></progress></div>`).join('')}</div><p class="caption">${L('Учитываются только заказы, созданные в этой демо-сессии. Реальных клиентов и платежей нет.','Тек осы демо сеанста жасалған тапсырыстар есептеледі. Нақты клиенттер мен төлемдер жоқ.','Counts only orders created in this demo session. No real clients or payments.')}</p><p>${L('Цели достигнуты: второй этап MVP. Не достигнуты: изменить и повторить один раз. Два промаха: остановиться.','Мақсаттар орындалса, MVP екінші кезеңі. Орындалмаса, өзгертіп бір рет қайталау. Екі сәтсіздіктен кейін тоқтату.','Decision rule: met → release MVP phase 2; missed → change and repeat once; missed twice → stop.')}</p>`);
}
function finance(){
 const labels=financeLabels(), average=L('Средний кейс','Орташа кейс','Average case');
 const mid=level=>(config.ranges[level][0]+config.ranges[level][1])/2;
 const rows=config.levels.map(level=>[level,calculate(mid(level))]);
 const examples=d().orders.filter(o=>!SBData.isSample(o)&&o.demoPayment);
 const title=L('Юнит-экономика','Бір кейстің экономикасы','Unit economics');
 const advance=L(`Демо: перемотать на ${timing(config.autoAcceptWorkingDays)}`,`Демо: ${timing(config.autoAcceptWorkingDays)} өткізу`,`Demo: advance by ${timing(config.autoAcceptWorkingDays)}`);
 return pageTitle(L('Финансы и юнит-экономика','Қаржы және бір кейс экономикасы','Finance and unit economics'),'DEMO',btn(advance,'advance-demo'))+pilotTargets()+
 `<section class="surface finance-model" aria-labelledby="finance-model-title"><h3 id="finance-model-title">${h(title)} · DEMO</h3><p>${L('Справочные средние по модели. Цены отдельных пакетов указаны в каталоге.','Модель бойынша орташа мәндер. Жеке пакеттердің бағасы каталогта көрсетілген.','Reference averages from the model. Individual package prices are in the catalog.')}</p>
 <div class="finance-table-scroll" role="region" aria-labelledby="finance-model-title" tabindex="0"><table class="finance-table"><thead><tr><th scope="col">${t('description')}</th>${rows.map(([level])=>`<th scope="col">${h(level)}</th>`).join('')}</tr></thead><tbody>${Object.entries(labels).map(([key,label])=>`<tr data-finance-key="${key}"><th scope="row">${h(label)}</th>${rows.map(([,q])=>`<td>${money(q[key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`+
 financeActivity()+operationalMetrics()+block(`<h3>${L('Расчёт по кейсам','Кейстер бойынша есеп','Per-case calculation')}</h3>${examples.map(o=>`<details><summary>${h(orderTitle(o))} · ${status(o.status)}</summary>${orderEconomics(o,SBData.quote(o))}</details>`).join('')||'—'}`);
}
function dataPage(){const m=SBStorage.stats();return `${pageTitle(t('data'),L('Вся демонстрационная база хранится на этом устройстве, без backend.','Деректерді жергілікті сақтаңыз және экспорттаңыз.'))}<div class="card-grid">${statCard(m.users,'Users','users')}${statCard(m.orders,'Orders','briefcase')}${statCard((m.size/1024).toFixed(1)+' KB',t('space'),'file')}${statCard(h(date(m.modified)),t('lastSave'),'clock')}</div>${block(`<h3>${h(t('dataStorage'))}</h3><p class="muted">${h(L('Любое изменение автоматически сохраняется в localStorage. Для записи в настоящий файл требуется действие и разрешение пользователя. Если прямое сохранение недоступно — скачайте JSON.','Әр өзгеріс localStorage ішінде автоматты түрде сақталады. Файлға сақтау үшін рұқсат қажет.'))}</p><div class="data-actions" style="margin:21px 0">${btn(t('saveJson'),'save-json',{icon:'download'})}${btn(t('export'),'export',{cl:'btn-line',icon:'download'})}${btn(t('import'),'import',{cl:'btn-line',icon:'upload'})}${btn(t('backup'),'backup',{cl:'btn-soft',icon:'file'})}${btn(t('restore'),'restore',{cl:'btn-line',icon:'refresh'})}${btn(t('reset'),'reset',{cl:'btn-danger',icon:'trash'})}</div><div class="info">${h(L('JavaScript не может незаметно изменять файлы на компьютере. Save JSON использует браузерный File System Access API, если он доступен; иначе скачивает копию.','Қарапайым JavaScript компьютердегі файлды рұқсатсыз қайта жаза алмайды. File System Access қолдауы браузерге байланысты.'))}</div>`)}${block(`<h3>JSON · ${d().meta.schemaVersion}</h3><pre style="white-space:pre-wrap;background:#111d2b;color:#c9f4ee;padding:17px;border-radius:11px;font-size:12px;overflow:auto">${h(JSON.stringify({meta:d().meta,settings:d().settings,collections:['users','services','orders','applications','skillTests','messages','reviews','notifications','ledger','activityLog','profileConsent']},null,2))}</pre>`)} `;}
function notificationLink(n){
 const order=d().orders.find(o=>o.id===n.params?.orderId);
 const uid=SBApp.uid();
 if(!order||!(SBData.visible(order,uid)||me()?.role==='performer'&&SBData.canSeeCase(order,uid)))return '';
 return btn(t('details'),'open-notification',{cl:'btn-line',small:true,args:`data-oid="${h(order.id)}" data-nid="${h(n.id)}"`});
}
function notifications(){const list=d().notifications.filter(n=>n.userId===SBApp.uid()&&!SBData.isWorkSample(d().orders.find(o=>o.id===n.params?.orderId)));return `${pageTitle(t('notifications'),L('События внутри этого браузера, не push-уведомления между устройствами.','Мәртебе мен хабарламалар'),list.some(x=>!x.read)?btn(t('readAll'),'read-all',{cl:'btn-line',icon:'check'}):'')}<div class="surface"><div class="order-list">${list.length?list.map(n=>`<div class="order-row" style="background:${n.read?'#fff':'#f0faf8'}"><span class="feature-icon" style="margin:0">${ico(n.type==='message'?'message':'bell')}</span><div class="order-main"><h4>${h(window.SBMessages.notification(n))+(SBData.isSample(d().orders.find(o=>o.id===n.params?.orderId))?' '+h(sampleLabel()):'')}</h4><p>${h(date(n.createdAt))}</p></div>${notificationLink(n)}${n.read?'<span class="tag neutral">✓</span>':btn(t('markRead'),'read-notification',{cl:'btn-soft',small:true,args:`data-nid="${n.id}"`})}</div>`).join(''):emptyNav(t('notificationsEmpty'),'bell',t('dashboard'),'dashboard')}</div></div>`;}
function messageClock(iso){return iso?new Intl.DateTimeFormat(window.SBI18n.locale(),{hour:'2-digit',minute:'2-digit'}).format(new Date(iso)):'';}
function messageDay(iso){const dt=new Date(iso),today=new Date(),yesterday=new Date();yesterday.setDate(today.getDate()-1);const key=x=>[x.getFullYear(),x.getMonth(),x.getDate()].join('-');if(key(dt)===key(today))return L('Сегодня','Бүгін');if(key(dt)===key(yesterday))return L('Вчера','Кеше');return new Intl.DateTimeFormat(window.SBI18n.locale(),{day:'numeric',month:'long',year:dt.getFullYear()===today.getFullYear()?undefined:'numeric'}).format(dt);}
function threadPeople(o,uid){const names=[o.businessId,o.performerId,...d().users.filter(u=>u.role==='admin').map(u=>u.id)].filter((v,i,a)=>v&&v!==uid&&a.indexOf(v)===i).map(id=>displayName(SBData.user(id))).filter(Boolean);return names.join(', ')||(L('Команда SkillBridge','SkillBridge командасы'));}
function messagesPage(){
 const uid=SBApp.uid(),settings=SBApp.inboxState(),allOrders=d().orders.filter(o=>!SBData.isWorkSample(o)&&SBData.visible(o,uid));
 const entries=allOrders.map(o=>{const msgs=d().messages.filter(m=>m.orderId===o.id).sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));return {order:o,msgs,last:msgs.at(-1)||null,unread:SBData.unreadMessages(uid,o.id),people:threadPeople(o,uid)};}).sort((a,b)=>new Date(b.last?.createdAt||b.order.updatedAt||b.order.createdAt)-new Date(a.last?.createdAt||a.order.updatedAt||a.order.createdAt));
 const needle=String(settings.query||'').toLocaleLowerCase(),filtered=entries.filter(e=>(settings.filter!=='unread'||e.unread>0)&&(!needle||[e.order.id,e.order.title,e.people,e.last?.text||''].some(v=>String(v).toLocaleLowerCase().includes(needle))));
 const active=filtered.find(e=>e.order.id===settings.threadId)||filtered[0]||null,totalUnread=entries.reduce((n,e)=>n+e.unread,0),selectedId=active?.order.id;
 const summary=L('Переписка сохраняется в этом браузере и включается в экспорт JSON.','Барлық хаттар осы браузерде сақталады және JSON файлына шығарылады.');
 const top=`<div class="inbox-page-top"><div><span class="eyebrow">SKILLBRIDGE / COMMUNICATION CENTER</span><h1>${h(t('messages'))}<span class="inbox-title-dot"></span></h1><p>${h(summary)}</p></div><div class="inbox-top-actions"><span class="inbox-save-status">${ico('check')} ${h(L('Локальное сохранение','Жергілікті сақталған'))}</span>${btn(L('Сохранить JSON','JSON экспорттау'),'export',{cl:'btn-line',icon:'download'})}</div></div>`;
 const sidebar=`<section class="inbox-conversations" aria-label="${h(L('Список диалогов','Диалогтар тізімі'))}"><div class="inbox-list-top"><div class="inbox-list-heading"><div><strong>${h(L('Диалоги','Диалогтар'))}</strong><span class="inbox-counter">${entries.length}</span></div>${totalUnread?`<span class="inbox-unread-label">${totalUnread} ${h(L('новых','жаңа'))}</span>`:''}</div><label class="inbox-search">${ico('search')}<input type="search" data-inbox-search value="${h(settings.query||'')}" autocomplete="off" placeholder="${h(L('Найти заказ или сообщение','Тапсырыс немесе хабарлама іздеу'))}" aria-label="${h(t('search'))}"></label><div class="inbox-segments"><button type="button" class="inbox-segment ${settings.filter!=='unread'?'selected':''}" data-action="inbox-filter" data-filter="all">${h(t('all'))}</button><button type="button" class="inbox-segment ${settings.filter==='unread'?'selected':''}" data-action="inbox-filter" data-filter="unread">${h(L('Непрочитанные','Оқылмаған'))}${totalUnread?` <span>${totalUnread}</span>`:''}</button></div></div><div class="inbox-thread-list" role="list">${filtered.length?filtered.map(e=>`<button type="button" role="listitem" class="inbox-thread ${selectedId===e.order.id?'selected':''}" data-action="inbox-thread" data-oid="${h(e.order.id)}" aria-current="${selectedId===e.order.id?'true':'false'}"><span class="inbox-thread-avatar">${h(initials(e.people))}${e.unread?`<span class="inbox-avatar-pip"></span>`:''}</span><span class="inbox-thread-body"><span class="inbox-thread-top"><strong>${h(orderTitle(e.order))}</strong><time>${h(e.last?messageClock(e.last.createdAt):'')}</time></span><span class="inbox-thread-person">${h(e.people)}</span><span class="inbox-thread-preview">${clientCopy(e.last?(e.last.authorId===uid?(L('Вы: ','Сіз: ')):'')+e.last.text:(L('Начните переписку','Әзірше хабар жоқ')),e.last?.id?.startsWith('msg-seed-'))}</span><span class="inbox-thread-bottom"><span>${h(e.order.id)}</span>${e.unread?`<b class="inbox-thread-badge">${e.unread}</b>`:''}</span></span></button>`).join(''):`<div class="inbox-list-empty">${ico('message')}<strong>${h(L('Диалоги не найдены','Диалогтар табылмады'))}</strong><p>${h(needle||settings.filter==='unread'?(L('Попробуйте изменить поиск или фильтр','Іздеуді өзгертіңіз')):(L('Создайте заказ, чтобы начать обсуждение','Тапсырыстар пайда болғанда, осында чат ашылады')))}</p></div>`}</div><div class="inbox-list-foot">${ico('shield')} <span>${h(L('Данные в этом браузере','Деректер осы браузерде','Stored in this browser'))}</span></div></section>`;
 let content;
 if(!active){content=`<section class="inbox-conversation inbox-empty-panel"><div class="inbox-empty-art">${ico('message')}</div><h2>${h(needle||settings.filter==='unread'?(L('Нет подходящего диалога','Диалог табылмады')):(L('Начните общение','Хабарласуды бастаңыз')))}</h2><p>${h(L('Выберите заказ слева или измените фильтр, чтобы открыть переписку.','Тапсырысты таңдаңыз немесе іздеуді өзгертіңіз.'))}</p>${btn(L('Перейти к заказам','Тапсырыстарға өту'),'navigate',{cl:'btn-soft',args:`data-route="${me()?.role==='admin'?'admin-orders':me()?.role==='performer'?'mytasks':'orders'}"`,icon:'briefcase'})}</section>`;}
 else {
  const o=active.order,messages=active.msgs,another=active.people;
  const members=[o.businessId,o.performerId,...d().users.filter(x=>x.role==='admin').map(x=>x.id)].filter((v,i,arr)=>v&&arr.indexOf(v)===i);
  let prevKey='',bubbles=messages.map(m=>{const dayKey=new Date(m.createdAt).toDateString(),mine=m.authorId===uid,author=displayName(SBData.user(m.authorId))||'DEMO', read=members.filter(x=>x!==uid).every(x=>Array.isArray(m.readBy)&&m.readBy.includes(x)),separator=dayKey!==prevKey?`<div class="inbox-day-divider"><span>${h(messageDay(m.createdAt))}</span></div>`:'';prevKey=dayKey;return `${separator}<div class="inbox-message-row ${mine?'mine':'theirs'}">${mine?'':`<span class="inbox-message-avatar">${h(initials(author))}</span>`}<div class="inbox-message-content"><div class="inbox-message-bubble">${mine?'':`<span class="inbox-message-author">${h(author)}</span>`}<div class="inbox-message-text">${clientCopy(m.text,m.id?.startsWith('msg-seed-'))}</div><div class="inbox-message-meta"><time>${h(messageClock(m.createdAt))}</time>${mine?`<span title="${h(read?(L('Прочитано','Оқылды')):(L('Отправлено','Жіберілді')))}">${read?'✓✓':'✓'}</span>`:''}</div></div></div></div>`;}).join('');
  const draft=settings.drafts?.[o.id]||'';
  content=`<section class="inbox-conversation"><div class="inbox-conversation-head"><button type="button" class="inbox-mobile-back" data-action="inbox-back" aria-label="${h(L('Назад к диалогам','Диалогтарға оралу'))}">${ico('chevron')}</button><span class="inbox-head-avatar">${h(initials(another))}</span><div class="inbox-head-info"><h2>${h(orderTitle(o))}</h2><span>${h(another)} <span class="inbox-middle-dot">·</span> ${h(orderDisplayId(o.id))}</span></div><div class="inbox-head-actions">${status(o.status)}<a href="${routeHref('order-detail',o.id)}" class="inbox-open-order" data-action="open-order" data-oid="${h(o.id)}" title="${h(t('details'))}">${ico('briefcase')}<span>${h(L('Заказ','Тапсырыс'))}</span>${ico('arrow')}</a></div></div><div class="inbox-conversation-banner">${ico('shield')}<span>${h(L('Демо-чат: сообщения сохраняются локально и не передаются на другие устройства.','Демонстрациялық чат. Хабарлар браузерде сақталады, басқа құрылғыларға жіберілмейді.'))}</span></div><div class="inbox-feed" id="inbox-chat-feed" role="log" aria-live="polite" aria-relevant="additions text">${messages.length?bubbles:`<div class="inbox-feed-empty"><div class="inbox-empty-art">${ico('message')}</div><strong>${h(L('Новый диалог','Жаңа диалог'))}</strong><p>${h(L('Напишите первое сообщение — оно сохранится в истории заказа.','Бірінші хабарды жазыңыз. Ол тапсырыс тарихында сақталады.'))}</p></div>`}</div><div class="inbox-compose"><form data-form="message" data-oid="${h(o.id)}" class="inbox-compose-form"><div class="inbox-compose-main"><label for="inbox-message-input" class="sr-only">${h(t('sendMessage'))}</label><textarea id="inbox-message-input" data-inbox-composer name="text" maxlength="1500" rows="2" required placeholder="${h(L('Напишите сообщение…','Хабарламаңызды жазыңыз…'))}">${h(draft)}</textarea><div class="inbox-compose-bottom"><span>${h(L('Enter — отправить · Shift+Enter — новая строка','Enter — жіберу · Shift+Enter — жаңа жол'))}</span><span class="inbox-char-count" id="inbox-char-count">${draft.length} / 1500</span></div></div><button type="submit" class="inbox-send-button" aria-label="${h(t('send'))}">${ico('send')}<span>${h(t('send'))}</span></button></form><div class="inbox-compose-foot">${ico('check')} <span>${h(L('Отправленные сообщения сохраняются автоматически','Жіберілген хаттар автоматты сақталады'))}</span></div></div></section>`;
 }
 return `${top}<div class="inbox-layout ${settings.mobileChat?'is-thread-open':''}">${sidebar}${content}</div>`;
}
function standingDetails(standing){
 const s=config;
 const rows=[
  [L('Приоритет на L и свои кейсы, короткая проверка','L және жеке кейстерге басымдық, қысқа тексеріс','Priority on L and custom cases and a short check'),standing.verified,s.shortCheck],
  [L('Второй активный кейс','Екінші белсенді кейс','Second active case'),standing.limit===s.verifiedCaseLimit,s.secondActiveCase]
 ];
 return `<section class="passport-standing"><h4>${L('Условия доступа','Қолжетімділік шарттары','Access rules')}</h4><div class="passport-standing-grid">${rows.map(([label,enabled,rule])=>`<article><div><strong>${h(label)}</strong><span class="passport-rule-state ${enabled?'is-ready':''}">${enabled?L('Открыто','Ашық','Unlocked'):L('Закрыто','Жабық','Locked')}</span></div><p>${rule.minCases?L(`Рейтинг от ${rule.minRating} после ${rule.minCases} кейсов`,`${rule.minCases} кейстен кейін рейтинг ${rule.minRating}-ден бастап`,`Rating ${rule.minRating}+ after ${rule.minCases} cases`):L(`Рейтинг от ${rule.minRating}`,`Рейтинг ${rule.minRating}-ден бастап`,`Rating ${rule.minRating}+`)}</p></article>`).join('')}<article><div><strong>${L('Доступ к кейсам','Кейстерге қолжетімділік','Case access')}</strong><span class="passport-rule-state ${standing.paused?'':'is-ready'}">${standing.paused?L('На паузе','Үзілісте','Paused'):L('Открыт','Ашық','Open')}</span></div><p>${L('Доступ открывает тест навыка в категории задач; по рейтингу доступ не приостанавливается','Рұқсатты тапсырма санаты бойынша дағды тесті ашады; рейтингке байланысты рұқсат тоқтатылмайды','Access is opened by the skill test in a task category; it is not paused by rating')}</p></article></div></section>`;
}
function skillPassport(uid){
 const account=SBData.user(uid),standing=SBData.performerStanding(uid);
 const work=SBData.getPortfolio(uid).filter(item=>!SBData.isSample(item.order)),tests=d().skillTests.filter(test=>test.userId===uid);
 return block(`<div class="passport-head"><div><span class="eyebrow">SKILLBRIDGE</span><h3>${L('Паспорт навыков','Дағдылар паспорты','Skill passport')}</h3><p>${L('Подтверждённые навыки и доступ к заданиям','Расталған дағдылар мен тапсырмаларға қолжетімділік','Verified skills and task access')}</p></div><span class="passport-state ${account.available?'is-ready':'is-paused'}">${account.available?L('Доступ открыт','Қолжетімді','Available'):L('На паузе','Үзілісте','Paused')}</span></div><div class="passport-stats"><div><span>${t('rating')}</span><strong>${h(standing.rating?.toFixed(1)??'—')} <small>★</small></strong></div><div><span>${L('Завершённые заказы','Аяқталған тапсырыстар','Completed orders')}</span><strong>${work.length}</strong></div><div><span>${L('Активные кейсы','Белсенді кейстер','Active cases')}</span><strong>${standing.limit}</strong></div></div><p class="passport-access">${h(accessNote(uid))}</p>${standingDetails(standing)}<div class="passport-skills">${d().services.map(service=>{
  const attempts=tests.filter(test=>test.serviceId===service.id),verified=attempts.find(test=>test.passed&&test.practicalApproved);
  const completed=work.filter(({order})=>order.serviceId===service.id);
  const label=verified?L('Практика подтверждена','Практика расталды','Practical assessment approved'):attempts.some(test=>test.passed)?L('Теория пройдена','Теория тапсырылды','Theory passed'):account.skills.includes(service.id)?L('Указан в профиле','Профильде көрсетілген','Self-reported'):L('Подтверждений пока нет','Растау әзірге жоқ','No evidence yet');
  return `<div class="passport-skill"><span class="passport-skill-icon">${ico(verified?'check':attempts.some(test=>test.passed)?'award':'briefcase')}</span><div><strong>${h(loc(service.title))}</strong><p>${h(label)}${verified?.practicalReviewedAt?' · '+h(date(verified.practicalReviewedAt)):''}</p></div>${completed.length?`<span class="passport-skill-count">${L(`Заказов: ${completed.length}`,`Тапсырыс: ${completed.length}`,`Orders: ${completed.length}`)}</span>`:''}</div>`;
 }).join('')}</div>`,'skill-passport');
}
function personaDetails(user){
 if(!user.demo||!Number.isInteger(user.age))return '';
 return L('Возраст','Жасы','Age')+' '+user.age+(user.role==='business'&&/^\d+$/.test(user.size)?' · '+user.size+' '+L('сотр.','қызметкер',user.size==='1'?'employee':'employees'):'')
  +(user.id==='b4'?' · '+L('вне целевого сегмента · пример','мақсатты сегменттен тыс · мысал','outside the target segment · example'):'');
}
function profile(){const u=me();return `${pageTitle(t('profile'),L('Профиль хранится в этом браузере.','Профиль осы браузерде сақталады.','Your profile is stored in this browser.'))}<div class="surface" style="max-width:780px"><div class="profile-head"><span class="avatar">${h(initials(displayName(u)))}</span><div><h3 style="margin:0">${h(displayName(u))}</h3><p class="muted mini" style="margin:0">${h(t({business:'roleBusiness',performer:'rolePerformer',admin:'roleAdmin'}[u.role]))}${u.company?' · '+h(loc(u.companyLabel)||u.company):''}</p>${personaDetails(u)?'<p class="muted mini">'+h(personaDetails(u))+'</p>':''}</div></div><form data-form="profile" class="form-grid"><div class="field"><label>${h(t('name'))}</label><input name="name" value="${h(displayName(u))}" ${u.id==='a1'?'readonly':'required minlength="2" maxlength="70"'}></div>${u.role==='business'?`<div class="field"><label>${h(t('company'))}</label><input name="company" required minlength="2" maxlength="120" value="${h(u.company)}"></div>`:u.role==='performer'?`<div class="field"><label for="profile-specialty">${h(t('specialty'))}</label><input id="profile-specialty" name="field" maxlength="100" value="${h(loc(u.field))}"></div>`:''}<div class="field span2"><label>${h(t('bio'))}</label><textarea name="bio" rows="4" maxlength="1000">${h(u.id==='a1'&&u.bio==='Демо-оператор платформы.'?L('Демо-оператор платформы.','Платформаның демо операторы.','Demo platform coordinator.'):loc(u.bio))}</textarea></div><div class="field span2"><label class="check-row"><input type="checkbox" name="available" ${u.available?'checked':''}> ${h(t('available'))}</label></div><div class="span2 actions"><button class="btn btn-primary" type="submit">${ico('check')}${h(t('saveAndClose'))}</button></div></form></div>`+(u.role==='performer'?skillPassport(u.id):'');}
const prototypeNotice=()=>L('Интерактивный учебный прототип. Оплата и документы демонстрационные.','Интерактивті оқу прототипі. Төлем мен құжаттар демонстрациялық.','An interactive educational prototype. Payments and documents are simulated.');
function prototypeOverview(){
 return block(`<h3>${L('Что показывает демо','Демо нені көрсетеді','What this demo shows')}</h3><p>${paymentFlow()}</p><p>${performerTerms()}</p>${failureRules()}`);
}
function aboutVersion(){
 const {revision,built}=window.SBVersion;
 return `<footer class="caption about-version">${L('Версия','Нұсқа','Version')}: ${h(revision)} · ${L('сборка','жиналған күні','built')} ${h(built)}</footer>`;
}
function about(){return `${pageTitle(t('about'),L('SkillBridge · Учебный проект · Алматы','SkillBridge · Оқу жобасы · Алматы','SkillBridge · Educational project · Almaty'))}<p>${h(prototypeNotice())}</p><div class="split">${block(`<span class="eyebrow">MISSION</span><h2>${L('Управляемый маркетплейс микрозаданий','Басқарылатын шағын тапсырмалар маркетплейсі','Managed micro-task marketplace')}</h2><p>${h(audience())}</p><div class="requirement-list"><span>${h(ranges())}</span><span>${h(financeLabels().commission)}</span><span>DEMO</span></div>`)}${block(`<h3>${L('Ограничения DEMO','DEMO шектеулері','DEMO limitations')}</h3><p>${L('Платёжный провайдер не подключён: резерв оплаты и разделение платежа — этап платформы, провайдером пока не подтверждены. В демо нет реальных списаний.','Төлем провайдері қосылмаған: төлемді резервтеу және бөлу — платформа кезеңі, провайдер әзірге растаған жоқ. Демо режимінде ақша алынбайды.','No payment provider is connected: reserving and splitting the payment are planned for the platform stage and are not yet confirmed by a provider. Demo transactions do not charge real money.')}</p><p>${h(privacyNotice())}</p><p>${L(`Цены и расчёты: SkillBridge Financial Model ${config.modelVersion}`,`Бағалар мен есептеулер: SkillBridge Financial Model ${config.modelVersion}`,`Prices and calculations: SkillBridge Financial Model ${config.modelVersion}`)}</p>`)}</div>${prototypeOverview()}${aboutVersion()}`;}
function faqPage(){return `${pageTitle(t('faq'),L('Возможности, ограничения и демонстрационные условия.','Платформаның негізгі ережелері'))}<div class="faq">${faqItems()}</div>`;}
const settled=status=>['approved','split_done','payout_pending','completed'].includes(status);
const orderStatus=o=>status(me()?.role==='business'&&settled(o.status)?'completed':o.status);
function statusProgress(o){
 const customer=me()?.role==='business';
 if(customer&&settled(o.status))return '';
 if(customer&&['open_for_performers','accepted_by_performer','paid_held'].includes(o.status)){
  return `<p class="info">${h(L('Подбираем исполнителя','Орындаушыны іріктеп жатырмыз','Finding a specialist'))}</p>`;
 }
 const next={
  clarification_pending:L('Заказчик отвечает на вопросы','Тапсырыс беруші сұрақтарға жауап береді','Customer answers the coordinator’s questions'),
 brief_review:briefReviewStatus(),
  approval_pending:L('Действие компании','Компанияның әрекеті','Company approval needed'),
  quote_pending:L('Координатор готовит оценку','Үйлестіруші баға дайындайды','Coordinator prepares a quote'),
  quote_sent:L('Заказчик проверяет оценку','Тапсырыс беруші баға ұсынысын қарайды','Customer reviews the quote'),
  awaiting_payment:L('Ожидается демо-оплата','Демо төлем күтілуде','Waiting for demo payment'),
  paid_held:L('Координатор открывает кейс','Үйлестіруші кейсті ашады','Coordinator opens the case'),
  open_for_performers:L('Ожидается отклик исполнителя','Орындаушының өтінімі күтілуде','Waiting for a specialist'),
  accepted_by_performer:L('Координатор подтверждает исполнителя','Үйлестіруші орындаушыны растайды','Coordinator confirms the specialist'),
  confirmed:L('Исполнитель начинает работу','Орындаушы жұмысты бастайды','Specialist starts work'),
  in_progress:L('Исполнитель готовит результат','Орындаушы нәтижені дайындайды','Specialist prepares the delivery'),
  qa_review:L('Проверяющий проверяет результат','Тексеруші нәтижені қарап жатыр','Reviewer checks the delivery'),
  client_review:L('Заказчик проверяет результат','Тапсырыс беруші нәтижені тексереді','Customer reviews the delivery'),
  revision_requested:L('Исполнитель готовит исправление','Орындаушы түзетуді дайындайды','Specialist prepares a correction'),
  disputed:L('Координатор рассматривает спор','Үйлестіруші дауды қарайды','Coordinator reviews the dispute'),
  approved:L('Координатор проводит демо-расчёт','Үйлестіруші демо есеп айырысады','Coordinator records demo settlement'),
  split_done:L('Координатор планирует демо-выплату','Үйлестіруші демо төлемді жоспарлайды','Coordinator schedules demo payout'),
  payout_pending:L('Ожидается демо-выплата','Демо төлем күтілуде','Waiting for demo payout')
 }[o.status];
 return next?`<p class="info">${h(next)}</p>`:'';
}
function timeline(o){
 const events=d().activityLog.filter(x=>x.orderId===o.id&&(x.visibility!=='internal'||me()?.role==='admin'||x.actorId===SBApp.uid()));
 return events.length?`<div class="timeline">${events.map(e=>`<div class="timeline-row"><strong>${eventLabel(e)}</strong><small>${h(date(e.createdAt))} · ${h(eventActor(e))}</small>${e.reason&&me()?.role==='admin'?'<p>'+h(e.reason)+'</p>':''}</div>`).join('')}</div>`:emptyNav(L('Пока нет новых событий.','Әзірге жаңа оқиға жоқ.','No activity yet.'),'clock',t('notifications'),'notifications');
}
function deckTimeline(o){
 const internal=[
  ['brief',L('Бриф','Бриф','Brief'),['brief_review','clarification_pending','quote_pending','quote_sent','approval_pending','awaiting_payment']],
  ['held',L('Оплата удерживается · DEMO','Төлем ұсталады · DEMO','Payment held · DEMO'),['paid_held']],
  ['offer',['accepted_by_performer','confirmed'].includes(o.status)?L('Исполнитель принял','Орындаушы қабылдады','Performer accepted'):L('Подбор','Іріктеу','Matching'),['open_for_performers','accepted_by_performer','confirmed']],
  ['work',L('В работе','Орындалуда','In work'),['in_progress']],
  ['qa',L('Проверка QA','Сапаны тексеру','QA check'),['qa_review']],
  ['review',L('Проверка заказчика','Тапсырыс берушінің тексеруі','Client review'),['client_review']],
  ['accept',L('Приёмка','Қабылдау','Accept'),['revision_requested','approved']],
  ['split',L('Распределение','Бөлу','Split'),['split_done']],
  ['payout',L('Выплата','Төлем','Payout'),['payout_pending','completed']]
 ];
 const [brief,held,matching,work,qa,review,accept,split,payout]=internal;
 const check=['check',L('Проверка','Тексеру','Review'),[...qa[2],...review[2]]];
 const role=me()?.role;
 const customer=role==='business';
 const stages=customer?[
  brief,['held',L('Оплата удержана · DEMO','Төлем ұсталды · DEMO','Payment held · DEMO'),held[2]],
  ['work',work[1],[...matching[2],...work[2],'revision_requested']],check,
  ['accept',accept[1],['approved',...split[2],...payout[2]]]
 ]:role==='performer'?[
  ['accepted',L('Кейс принят','Кейс қабылданды','Case accepted'),matching[2]],
  ['work',work[1],[...work[2],'revision_requested']],check,
  ['accept',accept[1],['approved']],['payout',payout[1],[...split[2],...payout[2]]]
 ]:internal;
 const current=stages.findIndex(([, ,states])=>states.includes(o.status));
 const finished=o.status==='completed'||customer&&settled(o.status);
 return `<ol class="defense-timeline" data-steps="${stages.length}" tabindex="0" aria-label="${h(L('Этапы заказа','Тапсырыс кезеңдері','Order steps'))}">${stages.map(([,label],index)=>`<li class="${index<current||finished?'reached done':index===current?'reached':''}"${index===current&&!finished?' aria-current="step"':''}><span class="step-dot">${index<current||finished?'✓':index+1}</span><span class="step-label">${h(label)}</span></li>`).join('')}</ol>${current>=0?`<div class="mobile-stepper"><strong>${L(`Шаг ${current+1} из ${stages.length}`,`${stages.length} қадамның ${current+1}-і`,`Step ${current+1} of ${stages.length}`)} · ${h(stages[current][1])}</strong><progress value="${current+1}" max="${stages.length}" aria-label="${h(stages[current][1])}"></progress></div>`:''}`;
}
function orderTracker(o){
 const sla=SBData.sla(o);
 const facts=[
  [L('Оплата','Төлем','Payment'),o.paidAt||o.customerSignedAt],
  [L('Исполнитель подтверждён','Орындаушы расталды','Specialist confirmed'),o.confirmedAt],
  [L('Первоначальный срок','Бастапқы мерзім','Original deadline'),o.originalDeadline],
  [L('Предложенный срок','Ұсынылған мерзім','Proposed deadline'),o.deadlineRequest?.decision==='pending'?o.deadlineRequest.proposedDeadline:null],
  [L('Последняя сдача','Соңғы тапсыру','Latest submission'),o.delivery?.customerVisible||me()?.role!=='business'?o.delivery?.at:null],
  [L('Результат принят','Нәтиже қабылданды','Result accepted'),o.acceptedAt],
  [L('Срок демо-выплаты','Демо төлем мерзімі','Demo payout target'),me()?.role==='business'?null:o.payoutDueAt]
 ];
 const badge=sla&&!(me()?.role==='business'&&settled(o.status))&&sla.state!=='on_track'?'<p class="warn">'+(sla.state==='overdue'?L('Срок истёк','Мерзім өтті','Overdue'):L('Срок приближается','Мерзім жақындады','Deadline approaching'))+' · '+h(date(sla.target))+'</p>':'';
 return badge+facts.filter(([,value])=>value).map(([label,value])=>`<div class="metric-line"><span>${h(label)}</span><strong>${h(date(value))}</strong></div>`).join('');
}
function clarificationHistory(o){
 if(!o.clarifications?.length)return '';
 return block(`<h3>${L('Уточнения брифа','Брифті нақтылау','Brief clarifications')}</h3>${o.clarifications.map(round=>`<div class="surface"><p>${h(date(round.askedAt))}</p><ol>${round.questions.map((question,index)=>`<li>${h(question)}${round.answers?.[index]?'<p>'+h(round.answers[index])+'</p>':''}</li>`).join('')}</ol>${round.decision?'<p>'+h(round.decision.reason)+'</p>':''}</div>`).join('')}`);
}
function scopeHistory(o){
 const role=me()?.role;
 const revision=o.customerRevision;
 const visibleRequests=role==='performer'?[]:o.scopeRequests||[];
 const heading=L('Запросы на исправление и изменение объёма','Түзету және көлемді өзгерту сұраулары','Revision and scope requests');
 const items=[...(revision?[[revision,-1]]:[]),...visibleRequests.map((item,index)=>[item,index])];
 if(!items.length)return '';
 return block(`<h3>${heading}</h3>${items.map(([item,index])=>{
  const decision={pending:L('Ожидает координатора','Үйлестірушінің шешімі күтілуде','Waiting for coordinator'),new_case:L('Нужен отдельный кейс','Бөлек кейс қажет','Separate case required'),declined:L('Запрос отклонён','Сұрау кері қайтарылды','Request declined')}[item.status];
  const review=role==='admin'&&item.status==='pending'?btn(L('Рассмотреть запрос','Сұрауды қарау','Review request'),'decide-scope',{args:`data-oid="${h(o.id)}" data-index="${index}"`}):'';
  const create=role==='business'&&o.businessId===SBApp.uid()&&item.status==='new_case'?btn(L('Создать отдельный кейс','Бөлек кейс ашу','Create a separate case'),'start-order',{args:`data-sid="${h(o.serviceId)}"`}):'';
  return `<div class="metric-line"><div><strong>${h(loc(SBData.criteriaFor(o))[item.criterion]||item.reason)}</strong><p>${h(item.reason)}</p><p>${h(item.expected)}</p>${item.file?.name?'<p>'+h(item.file.name)+'</p>':''}${decision?'<p>'+h(decision)+'</p>':''}${item.decisionReason?'<p>'+h(item.decisionReason)+'</p>':''}</div>${review||create}</div>`;
 }).join('')}`);
}
function resultLink(delivery){
 const url=SBData.deliveryLink(delivery?.link);
 return url?`<p><a href="${h(url)}" target="_blank" rel="noopener noreferrer">${L('Открыть результат','Нәтижені ашу','Open deliverable')}</a></p>`:'';
}
function deliveryAttachment(file){
 if(!file?.name)return '';
 const size=Number.isFinite(file.size)?' · '+new Intl.NumberFormat(window.SBI18n.locale()).format(file.size)+' '+L('Б','Б','B'):'';
 const fileName=h(file.name)+size;
 if(typeof file.content!=='string'||file.content.length>131072||SBData.deliveryFileKind(file.name)!=='text')return `<p class="delivery-file"><span class="tag blue">${ico('file')} ${fileName}</span> <span class="caption">${L('DEMO: файл не хранится, скачивание недоступно','DEMO: файл сақталмайды, жүктеп алу қолжетімсіз','DEMO: file is not stored and cannot be downloaded')}</span></p>`;
 const meta=`<p>${fileName}</p>`;
 const excerpt=file.content.slice(0,2500);
 const separator=/\.tsv$/i.test(file.name)?'\t':',';
 const simpleTable=/\.(csv|tsv)$/i.test(file.name)&&!excerpt.includes('"');
 const preview=simpleTable?`<div style="overflow:auto"><table><tbody>${excerpt.split(/\r?\n/).slice(0,6).map(line=>'<tr>'+line.split(separator).slice(0,6).map(cell=>'<td>'+h(cell)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:`<pre style="white-space:pre-wrap;overflow-wrap:anywhere">${h(excerpt)}</pre>`;
 const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').replace(/\.[^.]+$/,'.txt');
 return meta+preview+`<p><a class="btn btn-line" download="${h(safeName)}" href="data:text/plain;charset=utf-8,${h(encodeURIComponent(file.content.toWellFormed()))}">${L('Скачать как текст DEMO','DEMO мәтіні ретінде жүктеп алу','Download as DEMO text')}</a></p>`;
}
function deliveryHistory(o, currentDelivery){
 const role=me()?.role;
 const list=(o.deliveryVersions||[]).filter(v=>role==='admin'||role==='performer'&&v.by===SBApp.uid()||role==='business'&&v.customerVisible);
 if(!list.length)return '';
 const currentUrl=SBData.deliveryLink(currentDelivery?.link);
 const report=o.qualityReport;
 const reportHtml=report?`<h4>${L('Отчёт о качестве','Сапа есебі','Quality report')} · v${h(report.version)}</h4><p>${h(report.orderId)} · ${h(date(report.reviewedAt))} · ${report.type==='short'?L('Короткая проверка','Қысқа тексеру','Short check'):L('Полная проверка','Толық тексеру','Full check')}</p><ul>${loc(report.criteria).map((item,index)=>`<li>${report.checks[index]?'✓':'—'} ${h(item)}</li>`).join('')}</ul><p>${L('Проверил координатор SkillBridge · DEMO','SkillBridge үйлестірушісі тексерді · DEMO','Reviewed by the SkillBridge coordinator · DEMO')} · ${L('Одобрено по согласованным критериям','Келісілген критерийлер бойынша мақұлданды','Approved against the agreed criteria')}</p>`:'';
 return block(`<h3>${L('Версии результата','Нәтиже нұсқалары','Delivery versions')}</h3>${reportHtml}${list.map(v=>`<details><summary>v${h(v.version)} · ${h(date(v.at))}</summary><p style="white-space:pre-wrap">${h(v.text)}</p>${v.changeSummary?'<p>'+h(v.changeSummary)+'</p>':''}${deliveryAttachment(v.file)}${SBData.deliveryLink(v.link)===currentUrl?'':resultLink(v)}</details>`).join('')}`);
}
function chat(o){const msgs=d().messages.filter(m=>m.orderId===o.id);const can=SBData.visible(o,SBApp.uid());return `<h3>${h(t('chat'))}</h3><div class="chat-box${msgs.length?'':' chat-box-empty'}" id="chat-box">${msgs.length?msgs.map(m=>`<div class="chat-msg ${m.authorId===SBApp.uid()?'mine':''}"><div class="by">${h(displayName(SBData.user(m.authorId))||'DEMO')}</div><div>${clientCopy(m.text,m.id?.startsWith('msg-seed-'))}</div><div class="when">${h(date(m.createdAt))}</div></div>`).join(''):`<p class="caption">${ico('message')} ${L('Сообщений пока нет. Поздоровайтесь!','Хабарлама әлі жоқ. Сәлемдесіңіз!','No messages yet — say hello.')}</p>`}</div>${can?`<form class="chat-send" data-form="message" data-oid="${o.id}"><input name="text" maxlength="1500" placeholder="${h(t('sendMessage'))}" required aria-label="${h(t('chat'))}"><button class="btn btn-primary" type="submit" aria-label="${h(t('sendMessage'))}">${ico('send')}</button></form>`:''}`;}
function orderActions(o){const uid=SBApp.uid(),r=me()?.role,actions=[];if(r==='business'&&o.businessId===uid){if(o.status==='awaiting_payment'&&SBData.canPay(o,uid)){actions.push(btn(t('payDemo'),'open-pay',{args:`data-oid="${o.id}"`,icon:'wallet'}));actions.push(btn(t('cancel'),'cancel-order',{cl:'btn-danger',args:`data-oid="${o.id}"`}));}if(o.status==='client_review'){actions.push(btn(t('clientApprove'),'client-approve',{icon:'check',args:`data-oid="${o.id}"`}));if(SBData.customerRevisions(o)<config.freeRevisions)actions.push(btn(t('requestRevision'),'open-revision',{cl:'btn-line',args:`data-oid="${o.id}"`}));else actions.push(`<span class="caption" data-revision-used>${L('Бесплатная доработка уже использована.','Тегін түзету қолданылды.','The free revision has been used.')} ${failureRoutes()[1]}</span>`);actions.push(btn(t('openDispute'),'open-dispute',{cl:'btn-danger',args:`data-oid="${o.id}"`}));}if(o.status==='revision_requested'||['paid_held','open_for_performers','accepted_by_performer','confirmed','in_progress'].includes(o.status)&&Date.parse(o.deadline)<=Date.now())actions.push(btn(t('openDispute'),'open-dispute',{cl:'btn-danger',args:`data-oid="${o.id}"`}));if(o.status==='completed'&&!d().reviews.some(x=>x.orderId===o.id))actions.push(btn(t('review'),'open-review',{args:`data-oid="${o.id}"`,icon:'star'}));}
if(r==='performer'){const applied=d().applications.some(a=>a.orderId===o.id&&a.performerId===uid);if(['open_for_performers','accepted_by_performer'].includes(o.status)||o.quickDemo&&o.status==='paid_held'&&SBData.canSeeCase(o,uid)){if(applied)actions.push(`<span class="tag">✓ ${h(L('Отклик отправлен','Өтінім жіберілді'))}</span>`);else if(SBData.qualification(uid,o.serviceId)){
 actions.push(applyButton(o),btn(L('Отклонить кейс','Кейстен бас тарту','Decline case'),'decline-case',{cl:'btn-line',args:`data-oid="${h(o.id)}"`}));
 }else actions.push(btn(t('passTest'),'open-test',{cl:'btn-soft',args:`data-sid="${o.serviceId}"`}));}if(o.performerId===uid&&o.status==='confirmed')actions.push(btn(t('startWork'),'start-work',{args:`data-oid="${o.id}"`,icon:'arrow'}));if(o.performerId===uid&&['in_progress','revision_requested'].includes(o.status))actions.push(btn(t('submitWork'),'open-submit',{args:`data-oid="${o.id}"`,icon:'upload'}));}
if(r==='business'&&o.approval&&SBData.canApprove(o,uid)){
 if(o.status==='approval_pending')for(const [accept,label] of [['yes',L('Согласовать покупку','Сатып алуды мақұлдау','Approve purchase')],['no',L('Отклонить покупку','Сатып алуды қабылдамау','Decline purchase')]])actions.push(btn(label,'corporate-decision',{args:`data-oid="${h(o.id)}" data-accept="${accept}"`}));
 if(o.status==='awaiting_payment'&&SBData.canPay(o,uid))actions.push(btn(t('payDemo'),'open-pay',{args:`data-oid="${h(o.id)}"`,icon:'wallet'}));
}
if(r==='admin'){if(['open_for_performers','accepted_by_performer'].includes(o.status))actions.push(btn(t('assign'),'open-assign',{args:`data-oid="${o.id}"`,icon:'users'}));if(o.status==='qa_review')actions.push(btn(t('runQa'),'open-qa',{args:`data-oid="${o.id}"`,icon:'shield'}));if(o.status==='approved')actions.push(btn('Split · DEMO','split-case',{args:`data-oid="${o.id}"`,icon:'wallet'}));if(o.status==='disputed')actions.push(btn(t('resolveDispute'),'open-resolve',{args:`data-oid="${o.id}"`,icon:'alert'}));}const action=(label,key,accept)=>btn(label,key,{args:`data-oid="${h(o.id)}" data-accept="${accept?'yes':'no'}"`});
if(r==='performer'&&o.performerId===uid&&['confirmed','in_progress'].includes(o.status)&&!o.replacementRequest?.pending)actions.push(action(L('Запросить замену','Ауыстыруды сұрау','Request replacement'),'request-replacement'));
if(r==='performer'&&o.performerId===uid&&o.status==='disputed'&&!o.dispute?.response)actions.push(action(L('Ответить на спор','Дауға жауап беру','Respond to dispute'),'dispute-response'));
if(r==='business'&&o.businessId===uid&&d().reviews.some(review=>review.orderId===o.id&&review.publishedConsent))actions.push(action(L('Отозвать согласие на публикацию','Жариялауға келісімді қайтарып алу','Withdraw publication consent'),'withdraw-consent'));
if(r==='business'&&o.businessId===uid&&o.status==='completed')actions.push(action(L('Заказать снова у этого исполнителя','Осы орындаушыға қайта тапсырыс беру','Order again with this specialist'),'repeat-case'));
if(r==='business'&&o.businessId===uid&&o.status==='quote_sent')actions.push(action(L('Принять цену','Бағаны қабылдау','Accept quote'),'quote-decision',true),action(t('cancel'),'quote-decision',false));
if(r==='admin'&&!o.demoPayment&&['brief_review','quote_pending','awaiting_payment'].includes(o.status))actions.push(action(L('Запросить уточнение','Нақтылау сұрау','Request clarification'),'clarify'));
if(r==='business'&&o.businessId===uid&&o.status==='clarification_pending')actions.push(action(L('Ответить на вопросы','Сұрақтарға жауап беру','Answer questions'),'clarify-answer'));
if(r==='admin'&&o.status==='brief_review')actions.push(action(L('Проверить бриф','Брифті тексеру','Review brief'),'review-brief'));
if(r==='admin'&&o.demoPayment&&['open_for_performers','accepted_by_performer','confirmed','in_progress','disputed'].includes(o.status)&&o.deadlineRequest?.decision!=='pending')actions.push(action(L('Предложить новый срок','Жаңа мерзімді ұсыну','Propose deadline extension'),'propose-deadline'));
if(r==='business'&&o.businessId===uid&&o.deadlineRequest?.decision==='pending'&&['open_for_performers','accepted_by_performer','confirmed','in_progress','disputed'].includes(o.status))actions.push(action(L('Принять новый срок','Жаңа мерзімді қабылдау','Accept new deadline'),'deadline-decision',true),action(L('Отклонить новый срок','Жаңа мерзімді қабылдамау','Reject new deadline'),'deadline-decision',false));
if(SBData.visible(o,uid)&&(r==='business'||o.demoPayment))actions.push(action(L('Документы','Құжаттар','Documents'),'case-documents'));
if(r==='admin'){
 if(o.performerId&&['confirmed','in_progress','disputed'].includes(o.status))actions.push(action(L('Заменить исполнителя','Орындаушыны ауыстыру','Replace specialist'),'replace-performer'));
 if(o.status==='quote_pending')actions.push(action(L('Оценить кейс','Кейсті бағалау','Quote this case'),'send-quote'));
 if(o.status==='paid_held')actions.push(action(L('Открыть кейс исполнителям','Кейсті орындаушыларға ашу','Open case to specialists'),'publish-case'));
 if(o.status==='split_done')actions.push(action(L('Запланировать выплату','Төлемді жоспарлау','Schedule payout'),'schedule-payout'));
 if(o.status==='payout_pending')actions.push(action(t('releasePayout'),'release'));
}
const primary=actions.findIndex(markup=>/data-action="(?:open-pay|start-work|open-submit|client-approve)"/.test(markup));
if(primary>=0){
 const [main]=actions.splice(primary,1);
 return `<div class="order-primary">${main}</div><div class="order-secondary">${actions.join('')}</div>`;
}
return actions.join('');}
function performerPayout(pricing){
 const gross=money(pricing.performerGross),net=money(pricing.performerNet);
 return L(`${gross} по договору`,`шарт бойынша ${gross}`,`${gross} contract price`)+` · ${cardLabel()} ${net}`;
}
function nextDemoActor(o){
 const coordinator=['brief_review','quote_pending','paid_held','accepted_by_performer','qa_review','approved','split_done','payout_pending','disputed'];
 const customer=['clarification_pending','quote_sent','awaiting_payment','client_review'];
 const users=d().users;
 if(o.deadlineRequest?.decision==='pending')return SBData.user(o.businessId);
 if(o.replacementRequest?.pending||coordinator.includes(o.status))return users.find(u=>u.role==='admin'&&u.demo);
 if(customer.includes(o.status))return SBData.user(o.status==='awaiting_payment'&&o.approval?.approverId?o.approval.approverId:o.businessId);
 if(o.status==='approval_pending')return users.find(u=>u.role==='business'&&SBData.canApprove(o,u.id));
 if(o.status==='open_for_performers')return users.find(u=>u.role==='performer'&&u.available&&SBData.canTake(u.id)&&SBData.canSeeCase(o,u.id));
 if(['confirmed','in_progress','revision_requested'].includes(o.status))return SBData.user(o.performerId);
 return null;
}
function demoHandoff(o){
 const actor=nextDemoActor(o);
 if(!actor||actor.id===SBApp.uid())return '';
 const role={business:t('roleBusiness'),performer:t('rolePerformer'),admin:L('Координатор','Үйлестіруші','Coordinator')}[actor.role];
 return `<aside class="info demo-handoff"><strong>DEMO · ${L('Следующий шаг делает','Келесі қадамды орындайды','Next step belongs to')}: ${h(role)}</strong><span>${h(displayName(actor))}</span>${btn({business:L('Продолжить как заказчик','Тапсырыс беруші ретінде жалғастыру','Continue as customer'),performer:L('Продолжить как исполнитель','Орындаушы ретінде жалғастыру','Continue as specialist'),admin:L('Продолжить как координатор','Үйлестіруші ретінде жалғастыру','Continue as coordinator')}[actor.role],'continue-as',{small:true,args:`data-oid="${h(o.id)}" data-uid="${h(actor.id)}"`})}</aside>`;
}
function publicPage(route){return topNav()+'<main class="container not-found">'+(route==='faq'?faqPage():about())+'</main>';}
function restrictedRoute(role, canSwitch){
 const name={business:t('roleBusiness'),performer:t('rolePerformer'),admin:L('Координатор','Үйлестіруші','Coordinator')}[role];
 const continuation={
  business:L('Продолжить как заказчик','Тапсырыс беруші ретінде жалғастыру','Continue as customer'),
  performer:L('Продолжить как исполнитель','Орындаушы ретінде жалғастыру','Continue as specialist'),
  admin:L('Продолжить как координатор','Үйлестіруші ретінде жалғастыру','Continue as coordinator')
 }[role];
 return pageTitle(L(`Этот раздел доступен роли: ${name}`,`Бұл бөлім мына рөлге арналған: ${name}`,`This section is available to the following role: ${name}`))
  +block(`<div class="actions">${canSwitch?btn(continuation+' · DEMO','continue-as-route'):''}${btn(L('На главную кабинета','Кабинеттің басты бетіне','Back to dashboard'),'navigate',{cl:'btn-line',args:'data-route="dashboard"'})}</div>`);
}
function notFound(){
 return `<main class="container not-found">${pageTitle(L('Страница не найдена','Бет табылмады','Page not found'),L('Проверьте ссылку или вернитесь на главную.','Сілтемені тексеріңіз немесе басты бетке оралыңыз.','Check the link or return home.'))}<a href="#/" class="btn btn-primary" data-action="navigate" data-route="landing">${t('home')}</a></main>`;
}
function orderEconomics(order,pricing){
 const labels=financeLabels();
 const keys=order.status==='refunded'?['clientTotal','cardFee']:['clientTotal','commission','performerGross','socialPayment','performerNet','cardFee','payoutFee','tax','contribution'];
 return keys.map(key=>`<div class="metric-line" data-case-amount="${key}"><span>${h(labels[key])}</span><strong>${money(pricing[key])}</strong></div>`).join('');
}
function orderDetail(){const o=SBData.order(SBApp.orderId()),s=SBData.service(o.serviceId),stu=SBData.user(o.performerId),b=SBData.user(o.businessId),applicants=o.status==='accepted_by_performer'?d().applications.filter(a=>a.orderId===o.id&&a.signedAt).map(a=>SBData.user(a.performerId)).filter(Boolean):[];if(!SBData.visible(o,SBApp.uid())&&!(me()?.role==='performer'&&SBData.canSeeCase(o,SBApp.uid())))return block(empty(L('Нет доступа / Қол жеткізу жоқ','Қол жеткізу жоқ'),'lock'));const steps=orderActions(o),pricing=me()?.role==='performer'?SBData.quote(o):SBData.chargeQuote(o);if(!SBData.visible(o,SBApp.uid()))return pageTitle(loc(o.title),h(loc(s?.title)))+demoHandoff(o)+block(`<p>${h(o.custom?o.brief:loc(s?.levels[o.level]?.deliverable))}</p><p>${h(performerPayout(pricing))} · ${h(date(o.deadline))}</p>${withholdingDetails(o,pricing)}${performerEffort(o)?`<p>${h(performerEffort(o))}</p>`:''}<div class="actions">${steps}</div>`);const currentDelivery=o.delivery&&(me()?.role==='admin'||me()?.role==='performer'&&o.delivery.by===SBApp.uid()||me()?.role==='business'&&(o.delivery.customerVisible??o.qa?.passed))?o.delivery:null;return `${pageTitle(loc(o.title),`${o.id} · ${h(loc(s?.title))} · ${h(o.level||'M')} · ${h(t('created'))}: ${date(o.createdAt)}`,btn(L('К списку','Тізімге'),'navigate',{cl:'btn-line',args:`data-route="${me()?.role==='admin'?'admin-orders':me()?.role==='performer'?'mytasks':'orders'}"`}))}${demoHandoff(o)}<div class="detail-grid order-layout">
  <section class="order-status-section">${block(`<div class="surface-head"><h3>${h(t('status'))}</h3>${o.status==='approval_pending'?h(corporateStatus()):orderStatus(o)}</div>${o.quickDemo?`<p class="info">${L('DEMO: этапы координатора смоделированы.','DEMO: үйлестіруші кезеңдері модельденді.','DEMO: coordinator steps simulated.')}</p>`:''}${deckTimeline(o)}${statusProgress(o)}${orderTracker(o)}<div class="metric-line"><span>${h(t('service'))}</span><strong>${h(loc(s?.title))}</strong></div><div class="metric-line"><span>${h(t('client'))}</span><strong>${h(loc(b?.companyLabel)||b?.company||b?.name)}</strong></div><div class="metric-line"><span>${h(t('performer'))}</span><strong>${stu?specialistLink(stu.id):applicants.length?h(applicants.map(displayName).join(', ')+' '+L('(ожидает подтверждения координатора)','(үйлестірушінің растауы күтілуде)','(awaiting coordinator confirmation)')):h(t('noPerformer'))}</strong></div><div class="metric-line"><span>${h(t('deadline'))}</span><strong>${h(date(o.deadline))}</strong></div>${me()?.role==='performer'?`<div class="metric-line"><span>${L('Ваша выплата','Сіздің төлеміңіз','Your payout')}</span><strong>${h(performerPayout(pricing))}</strong></div>${withholdingDetails(o,pricing)}`:'' }`)}</section>
  <section class="order-payment-section">${me()?.role==='performer'?'':block(`<h3>${h(t('payment'))}</h3>${o.demoInvoice?`<p>${L('Счёт DEMO','DEMO шоты','Demo invoice')} · ${h(o.demoInvoice)}</p>`:''}${orderPaymentBreakdown(o)}${refundBreakdown(o)}${me()?.role==='admin'?orderEconomics(o,pricing):''}` )}</section>
  <div class="order-main-section"><div class="order-controls">${steps||`<span class="caption">${h(L("Нет доступных действий на текущем этапе.","Бұл кезеңде қолжетімді әрекеттер жоқ"))}</span>`}</div>${['revision_requested','disputed'].includes(o.status)?`<details><summary>${L('Если возникла проблема','Мәселе туындаса','If something goes wrong')}</summary>${failureRules()}</details>`:''}${block(`<div class="surface-head"><h3>${h(t('brief'))}</h3><span class="tag blue">${h(loc(s?.title))}</span></div><p style="white-space:pre-wrap;font-size:14px">${o.demoSeed&&/[А-Яа-яЁё]/.test(o.brief)&&lang()!=='ru'?h(L('Исходный текст заказчика','Тапсырыс берушінің бастапқы мәтіні','Original customer input'))+' · '+clientCopy(o.brief,true):h(o.brief)}</p>${briefDetails(o)}${o.reviewWarning&&me()?.role==='admin'?'<p class="warn">'+L('Проверьте бриф по списку ограничений.','Брифті шектеулер бойынша тексеріңіз.','Check this brief against the exclusions list.')+'</p>':''}${o.autoAcceptAt&&o.status==='client_review'?'<p>'+L('Автоприёмка','Автоматты қабылдау','Auto-acceptance')+' · '+date(o.autoAcceptAt)+'</p>':''}${o.notes?`<p class="muted mini">${clientCopy(o.notes,SBData.isSample(o))}</p>`:''}${o.inputFile?.removed?`<p class="info">${L('Файлы удалены после приёмки','Қабылдаудан кейін файлдар жойылды','Files removed after acceptance')} · ${h(date(o.inputFile.removedAt||o.paidOutAt))}</p>`:o.inputFile?`<div class="info">${ico('file')} ${h(o.inputFile.name)} (${h(o.inputFile.size)} bytes)</div>`:''}<hr class="divider"><h4>${h(t('requirements'))}</h4><ul class="check-list">${loc(SBData.criteriaFor(o)).map(x=>`<li>${ico('check')}<span>${h(x)}</span></li>`).join('')||''}</ul>`)}${currentDelivery?block(`<div class="surface-head"><h3>${h(L('Сданный результат','Тапсырылған нәтиже'))} · v${o.delivery.version}</h3>${o.qa?status(o.qa.passed?'client_review':o.status):''}</div><p style="white-space:pre-wrap;overflow-wrap:anywhere">${h(o.delivery.text)}</p>${deliveryAttachment(o.delivery.file)}${resultLink(o.delivery)}${me()?.role!=='business'&&o.qa?.note?`<p class="warn" style="margin-top:12px">QA: ${h(o.qa.note)}</p>`:''}`):''}${o.dispute?block(`<h3>${h(t('disputes'))}</h3><p class="danger-note">${h(o.dispute.reason)}</p>${o.dispute.response?`<h4>${L('Ответ исполнителя','Орындаушының жауабы','Specialist response')}</h4><p>${h(o.dispute.response.text)}</p>`:''}<span class="caption">${h(o.dispute.resolved?L('Решение','Шешім','Resolution')+' · '+disputeResolution(o.dispute.resolution):L('Открыт','Ашық','Open'))}</span>`):''}${block(`<h3>${L('Как мы проверяем','Нәтижені қалай тексереміз','How we check')}</h3><p>${reviewPolicy()}</p>`)}${clarificationHistory(o)}${scopeHistory(o)}${deliveryHistory(o,currentDelivery)}${block(chat(o))}</div>
  <section class="order-activity-section">${block(`<h3>${h(t('activity'))}</h3>${timeline(o)}`)}${o.review?block(`<h3>${h(t('review'))}</h3>${(()=>{const v=d().reviews.find(r=>r.orderId===o.id);return v?`<div class="review-card"><span class="stars">${'★'.repeat(v.rating)}</span><p>${h(loc(v.text))}</p></div>`:'';})()}`):''}</section>
 </div>`;}

function renderContent(){switch(SBApp.route()){case'dashboard':return dashboard();case'catalog':return catalog();case'orders':return ordersPage(false,false);case'opportunities':return opportunities();case'mytasks':return ordersPage(false,true);case'screening':return screening();case'portfolio':return portfolio();case'earnings':return earnings();case'customer-finance':return customerFinance();case'messages':return messagesPage();case'profile':return profile();case'notifications':return notifications();case'admin-orders':return ordersPage(true,false);case'admin-performers':return adminPerformers();case'admin-screening':return practicalQueue();case'qa':return qaPage();case'disputes':return disputesPage();case'finance':return finance();case'data':return dataPage();case'order-detail':return orderDetail();case'faq':return faqPage();case'about':return about();default:return dashboard();}}
window.SBUI={rangeLabel,deadlineGuide,netBreakdown,preliminary,publicPage,notFound,restrictedRoute,marketLine,performerEffort,nextDemoActor,routeHref,freedomBrand,withholdingDetails,resultLink,deliveryAttachment,displayName,loginNotice,orderTitle,clientCopy,socialLabel,cardLabel,rate,performerTerms,failureRules,urgentNote,statusProgress,faqItems,pilotTargets,tierExclusions,tierCards,pilotGoals,standingDetails,orderPaymentBreakdown,performerPayout,personaDetails,specialistProfile,exclusions,policyText,refundPolicy,documentTitle,quoteBreakdown,timing,qaContactCard,briefDetails,landing,shell,renderContent,renderLanding:landing,t,loc,money,date,status,ico,h,btn};
})();
