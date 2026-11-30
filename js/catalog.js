(function(){
'use strict';
// P18 — five catalog categories, each with three levels.
const departments=[{"id": "excel", "icon": "table", "title": {"ru": "Excel и таблицы", "kz": "Excel және кестелер", "en": "Excel and spreadsheets"}, "description": {"ru": "Сводка продаж и расходов до 1 000 строк и 3 графика", "kz": "1 000 жолға дейін сату мен шығын қорытындысы және 3 график", "en": "Monthly sales and expenses summary up to 1,000 rows and 3 charts"}}, {"id": "information", "icon": "search", "title": {"ru": "Поиск и систематизация информации", "kz": "Ақпаратты іздеу және жүйелеу", "en": "Information search and organisation"}, "description": {"ru": "50 записей с проверенными ссылками и категориями", "kz": "Тексерілген сілтеме мен санаты бар 50 жазба", "en": "50 records with checked links and categories"}}, {"id": "content", "icon": "file", "title": {"ru": "Рекламные материалы и контент (по шаблону)", "kz": "Жарнама және контент (үлгі бойынша)", "en": "Advertising materials and content (from a template)"}, "description": {"ru": "8 текстов для постов Instagram по брифу", "kz": "Бриф бойынша Instagram-ға 8 пост мәтіні", "en": "8 Instagram post texts from the brief"}}, {"id": "prices", "icon": "chart", "title": {"ru": "Сбор цен и данных из открытых источников (без анализа и рекомендаций)", "kz": "Ашық дереккөздерден баға мен дерек жинау (талдаусыз және ұсыныссыз)", "en": "Public price and data collection (no analysis or recommendations)"}, "description": {"ru": "До 20 товаров с 5 сайтов в одной таблице", "kz": "5 сайттан 20 тауарға дейін бір кестеде", "en": "Up to 20 products from 5 websites in one table"}}, {"id": "catalog", "icon": "package", "title": {"ru": "Каталоги и описания товаров", "kz": "Тауар каталогтары мен сипаттамалары", "en": "Product catalogs and descriptions"}, "description": {"ru": "20 карточек для Kaspi/Wildberries из данных заказчика", "kz": "Тапсырыс беруші деректерінен Kaspi/Wildberries үшін 20 карточка", "en": "20 product cards for Kaspi/Wildberries from client data"}}];
const services=[
  {
    "id": "excel",
    "department": "excel",
    "icon": "table",
    "title": {
      "ru": "Excel и таблицы",
      "kz": "Excel және кестелер",
      "en": "Excel and spreadsheets"
    },
    "detail": {
      "ru": "Сводка продаж и расходов до 1 000 строк и 3 графика",
      "kz": "1 000 жолға дейін сату мен шығын қорытындысы және 3 график",
      "en": "Monthly sales and expenses summary up to 1,000 rows and 3 charts"
    },
    "deliverable": {
      "ru": "Сводка продаж и расходов до 1 000 строк и 3 графика",
      "kz": "1 000 жолға дейін сату мен шығын қорытындысы және 3 график",
      "en": "Monthly sales and expenses summary up to 1,000 rows and 3 charts"
    },
    "criteria": {
      "ru": [
        "Сводка продаж и расходов до 1 000 строк и 3 графика",
        "Формат соответствует брифу",
        "Исходные данные проверены, пропуски отмечены",
        "Файлы открываются и доступны заказчику"
      ],
      "kz": [
        "1 000 жолға дейін сату мен шығын қорытындысы және 3 график",
        "Формат брифке сәйкес",
        "Деректер тексерілген, бос мәндер белгіленген",
        "Файлдар ашылады және қолжетімді"
      ],
      "en": [
        "Monthly sales and expenses summary up to 1,000 rows and 3 charts",
        "Format matches the brief",
        "Source data checked and missing values flagged",
        "Files open and are accessible"
      ]
    },
    "price": 20000,
    "levels": {
      "Mini": {
        "price": 12500,
        "deliverable": {
          "ru": "Очистка таблицы до 200 строк: дубликаты, пропуски, единый формат и журнал",
          "kz": "200 жолға дейін тазалау: қайталаным, бос ұяшық, бірыңғай формат және журнал",
          "en": "Clean one table up to 200 rows: duplicates, blanks, consistent format and change log"
        },
        "criteria": {
          "ru": [
            "Очистка таблицы до 200 строк: дубликаты, пропуски, единый формат и журнал",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "200 жолға дейін тазалау: қайталаным, бос ұяшық, бірыңғай формат және журнал",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "Clean one table up to 200 rows: duplicates, blanks, consistent format and change log",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Standard": {
        "price": 20000,
        "deliverable": {
          "ru": "Сводка продаж и расходов до 1 000 строк и 3 графика",
          "kz": "1 000 жолға дейін сату мен шығын қорытындысы және 3 график",
          "en": "Monthly sales and expenses summary up to 1,000 rows and 3 charts"
        },
        "criteria": {
          "ru": [
            "Сводка продаж и расходов до 1 000 строк и 3 графика",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "1 000 жолға дейін сату мен шығын қорытындысы және 3 график",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "Monthly sales and expenses summary up to 1,000 rows and 3 charts",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Plus": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 35000,
        "deliverable": {
          "ru": "До 3 связанных таблиц и 3 000 строк: сводные, 5 графиков и инструкция",
          "kz": "3 байланысқан кесте, 3 000 жол, жиынтықтар, 5 график пен нұсқаулық",
          "en": "Up to 3 linked tables and 3,000 rows, pivots, 5 dashboard charts and update guide"
        },
        "criteria": {
          "ru": [
            "До 3 связанных таблиц и 3 000 строк: сводные, 5 графиков и инструкция",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "3 байланысқан кесте, 3 000 жол, жиынтықтар, 5 график пен нұсқаулық",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "Up to 3 linked tables and 3,000 rows, pivots, 5 dashboard charts and update guide",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      }
    }
  },
  {
    "id": "information",
    "department": "information",
    "icon": "search",
    "title": {
      "ru": "Поиск и систематизация информации",
      "kz": "Ақпаратты іздеу және жүйелеу",
      "en": "Information search and organisation"
    },
    "detail": {
      "ru": "50 записей с проверенными ссылками и категориями",
      "kz": "Тексерілген сілтеме мен санаты бар 50 жазба",
      "en": "50 records with checked links and categories"
    },
    "deliverable": {
      "ru": "50 записей с проверенными ссылками и категориями",
      "kz": "Тексерілген сілтеме мен санаты бар 50 жазба",
      "en": "50 records with checked links and categories"
    },
    "criteria": {
      "ru": [
        "50 записей с проверенными ссылками и категориями",
        "Формат соответствует брифу",
        "Исходные данные проверены, пропуски отмечены",
        "Файлы открываются и доступны заказчику"
      ],
      "kz": [
        "Тексерілген сілтеме мен санаты бар 50 жазба",
        "Формат брифке сәйкес",
        "Деректер тексерілген, бос мәндер белгіленген",
        "Файлдар ашылады және қолжетімді"
      ],
      "en": [
        "50 records with checked links and categories",
        "Format matches the brief",
        "Source data checked and missing values flagged",
        "Files open and are accessible"
      ]
    },
    "price": 20000,
    "levels": {
      "Mini": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 12500,
        "deliverable": {
          "ru": "20 записей из открытых источников со ссылками",
          "kz": "Ашық дереккөзден сілтемелері бар 20 жазба",
          "en": "20 public-source records with links"
        },
        "criteria": {
          "ru": [
            "20 записей из открытых источников со ссылками",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "Ашық дереккөзден сілтемелері бар 20 жазба",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "20 public-source records with links",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Standard": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 20000,
        "deliverable": {
          "ru": "50 записей с проверенными ссылками и категориями",
          "kz": "Тексерілген сілтеме мен санаты бар 50 жазба",
          "en": "50 records with checked links and categories"
        },
        "criteria": {
          "ru": [
            "50 записей с проверенными ссылками и категориями",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "Тексерілген сілтеме мен санаты бар 50 жазба",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "50 records with checked links and categories",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Plus": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 35000,
        "deliverable": {
          "ru": "100 записей, два источника на запись и фильтруемый справочник",
          "kz": "100 жазба, әр жазбаға екі дереккөз және сүзгілі анықтамалық",
          "en": "100 records, two sources each, and a filterable directory"
        },
        "criteria": {
          "ru": [
            "100 записей, два источника на запись и фильтруемый справочник",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "100 жазба, әр жазбаға екі дереккөз және сүзгілі анықтамалық",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "100 records, two sources each, and a filterable directory",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      }
    }
  },
  {
    "id": "content",
    "department": "content",
    "icon": "file",
    "title": {
      "ru": "Рекламные материалы и контент (по шаблону)",
      "kz": "Жарнама және контент (үлгі бойынша)",
      "en": "Advertising materials and content (from a template)"
    },
    "detail": {
      "ru": "8 текстов для постов Instagram по брифу",
      "kz": "Бриф бойынша Instagram-ға 8 пост мәтіні",
      "en": "8 Instagram post texts from the brief"
    },
    "deliverable": {
      "ru": "8 текстов для постов Instagram по брифу",
      "kz": "Бриф бойынша Instagram-ға 8 пост мәтіні",
      "en": "8 Instagram post texts from the brief"
    },
    "criteria": {
      "ru": [
        "8 текстов для постов Instagram по брифу",
        "Формат соответствует брифу",
        "Исходные данные проверены, пропуски отмечены",
        "Файлы открываются и доступны заказчику"
      ],
      "kz": [
        "Бриф бойынша Instagram-ға 8 пост мәтіні",
        "Формат брифке сәйкес",
        "Деректер тексерілген, бос мәндер белгіленген",
        "Файлдар ашылады және қолжетімді"
      ],
      "en": [
        "8 Instagram post texts from the brief",
        "Format matches the brief",
        "Source data checked and missing values flagged",
        "Files open and are accessible"
      ]
    },
    "price": 20000,
    "levels": {
      "Mini": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 12500,
        "deliverable": {
          "ru": "3 поста: текст и макет в шаблоне клиента или Canva",
          "kz": "3 пост: клиент не Canva үлгісінде мәтін мен макет",
          "en": "3 posts with copy and layout in the customer template or Canva"
        },
        "criteria": {
          "ru": [
            "3 поста: текст и макет в шаблоне клиента или Canva",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "3 пост: клиент не Canva үлгісінде мәтін мен макет",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "3 posts with copy and layout in the customer template or Canva",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Standard": {
        "price": 20000,
        "deliverable": {
          "ru": "8 текстов для постов Instagram по брифу",
          "kz": "Бриф бойынша Instagram-ға 8 пост мәтіні",
          "en": "8 Instagram post texts from the brief"
        },
        "criteria": {
          "ru": [
            "8 текстов для постов Instagram по брифу",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "Бриф бойынша Instagram-ға 8 пост мәтіні",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "8 Instagram post texts from the brief",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Plus": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 35000,
        "deliverable": {
          "ru": "План на месяц и 12 готовых макетов",
          "kz": "Бір айлық жоспар және 12 дайын макет",
          "en": "One-month plan and 12 ready template layouts"
        },
        "criteria": {
          "ru": [
            "План на месяц и 12 готовых макетов",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "Бір айлық жоспар және 12 дайын макет",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "One-month plan and 12 ready template layouts",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      }
    }
  },
  {
    "id": "prices",
    "department": "prices",
    "icon": "chart",
    "title": {
      "ru": "Сбор цен и данных из открытых источников (без анализа и рекомендаций)",
      "kz": "Ашық дереккөздерден баға мен дерек жинау (талдаусыз және ұсыныссыз)",
      "en": "Public price and data collection (no analysis or recommendations)"
    },
    "detail": {
      "ru": "До 20 товаров с 5 сайтов в одной таблице",
      "kz": "5 сайттан 20 тауарға дейін бір кестеде",
      "en": "Up to 20 products from 5 websites in one table"
    },
    "deliverable": {
      "ru": "До 20 товаров с 5 сайтов в одной таблице",
      "kz": "5 сайттан 20 тауарға дейін бір кестеде",
      "en": "Up to 20 products from 5 websites in one table"
    },
    "criteria": {
      "ru": [
        "До 20 товаров с 5 сайтов в одной таблице",
        "Формат соответствует брифу",
        "Исходные данные проверены, пропуски отмечены",
        "Файлы открываются и доступны заказчику"
      ],
      "kz": [
        "5 сайттан 20 тауарға дейін бір кестеде",
        "Формат брифке сәйкес",
        "Деректер тексерілген, бос мәндер белгіленген",
        "Файлдар ашылады және қолжетімді"
      ],
      "en": [
        "Up to 20 products from 5 websites in one table",
        "Format matches the brief",
        "Source data checked and missing values flagged",
        "Files open and are accessible"
      ]
    },
    "price": 20000,
    "levels": {
      "Mini": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 12500,
        "deliverable": {
          "ru": "До 10 товаров с 3 сайтов",
          "kz": "3 сайттан 10 тауарға дейін",
          "en": "Up to 10 products from 3 websites"
        },
        "criteria": {
          "ru": [
            "До 10 товаров с 3 сайтов",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "3 сайттан 10 тауарға дейін",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "Up to 10 products from 3 websites",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Standard": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 20000,
        "deliverable": {
          "ru": "До 20 товаров с 5 сайтов в одной таблице",
          "kz": "5 сайттан 20 тауарға дейін бір кестеде",
          "en": "Up to 20 products from 5 websites in one table"
        },
        "criteria": {
          "ru": [
            "До 20 товаров с 5 сайтов в одной таблице",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "5 сайттан 20 тауарға дейін бір кестеде",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "Up to 20 products from 5 websites in one table",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Plus": {
        "price": 35000,
        "deliverable": {
          "ru": "До 30 товаров с 10 сайтов и сводка: минимум, максимум, медиана. Без рекомендаций.",
          "kz": "10 сайттан 30 тауарға дейін: минимум, максимум, медиана. Ұсыныссыз.",
          "en": "Up to 30 products from 10 sites and a one-page range summary: minimum, maximum, median. No recommendations."
        },
        "criteria": {
          "ru": [
            "До 30 товаров с 10 сайтов и сводка: минимум, максимум, медиана. Без рекомендаций.",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "10 сайттан 30 тауарға дейін: минимум, максимум, медиана. Ұсыныссыз.",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "Up to 30 products from 10 sites and a one-page range summary: minimum, maximum, median. No recommendations.",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      }
    }
  },
  {
    "id": "catalog",
    "department": "catalog",
    "icon": "package",
    "title": {
      "ru": "Каталоги и описания товаров",
      "kz": "Тауар каталогтары мен сипаттамалары",
      "en": "Product catalogs and descriptions"
    },
    "detail": {
      "ru": "20 карточек для Kaspi/Wildberries из данных заказчика",
      "kz": "Тапсырыс беруші деректерінен Kaspi/Wildberries үшін 20 карточка",
      "en": "20 product cards for Kaspi/Wildberries from client data"
    },
    "deliverable": {
      "ru": "20 карточек для Kaspi/Wildberries из данных заказчика",
      "kz": "Тапсырыс беруші деректерінен Kaspi/Wildberries үшін 20 карточка",
      "en": "20 product cards for Kaspi/Wildberries from client data"
    },
    "criteria": {
      "ru": [
        "20 карточек для Kaspi/Wildberries из данных заказчика",
        "Формат соответствует брифу",
        "Исходные данные проверены, пропуски отмечены",
        "Файлы открываются и доступны заказчику"
      ],
      "kz": [
        "Тапсырыс беруші деректерінен Kaspi/Wildberries үшін 20 карточка",
        "Формат брифке сәйкес",
        "Деректер тексерілген, бос мәндер белгіленген",
        "Файлдар ашылады және қолжетімді"
      ],
      "en": [
        "20 product cards for Kaspi/Wildberries from client data",
        "Format matches the brief",
        "Source data checked and missing values flagged",
        "Files open and are accessible"
      ]
    },
    "price": 20000,
    "levels": {
      "Mini": {
        "price": 12500,
        "deliverable": {
          "ru": "10 карточек: название, характеристики, цена и описание",
          "kz": "10 карточка: атауы, сипаттамасы, бағасы",
          "en": "10 cards: name, attributes, price and description"
        },
        "criteria": {
          "ru": [
            "10 карточек: название, характеристики, цена и описание",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "10 карточка: атауы, сипаттамасы, бағасы",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "10 cards: name, attributes, price and description",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Standard": {
        "price": 20000,
        "deliverable": {
          "ru": "20 карточек для Kaspi/Wildberries из данных заказчика",
          "kz": "Тапсырыс беруші деректерінен Kaspi/Wildberries үшін 20 карточка",
          "en": "20 product cards for Kaspi/Wildberries from client data"
        },
        "criteria": {
          "ru": [
            "20 карточек для Kaspi/Wildberries из данных заказчика",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "Тапсырыс беруші деректерінен Kaspi/Wildberries үшін 20 карточка",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "20 product cards for Kaspi/Wildberries from client data",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      },
      "Plus": { // PROPOSED – confirm with team
        "proposed": true,
        "price": 35000,
        "deliverable": {
          "ru": "50 карточек с описаниями и файл импорта CSV",
          "kz": "Сипаттамасы бар 50 карточка және CSV файлы",
          "en": "50 product cards with descriptions and a CSV import file"
        },
        "criteria": {
          "ru": [
            "50 карточек с описаниями и файл импорта CSV",
            "Формат соответствует брифу",
            "Исходные данные проверены, пропуски отмечены",
            "Файлы открываются и доступны заказчику"
          ],
          "kz": [
            "Сипаттамасы бар 50 карточка және CSV файлы",
            "Формат брифке сәйкес",
            "Деректер тексерілген, бос мәндер белгіленген",
            "Файлдар ашылады және қолжетімді"
          ],
          "en": [
            "50 product cards with descriptions and a CSV import file",
            "Format matches the brief",
            "Source data checked and missing values flagged",
            "Files open and are accessible"
          ]
        }
      }
    }
  }
];
const pilotCases=[
 ['excel','Mini','01',{
  en:'One client table up to 200 rows in one template format; 0 duplicates (automatic check); 100% of rows in the agreed format; reviewer checks a 10% sample.',
  ru:'Одна таблица заказчика до 200 строк по единому шаблону; 0 дубликатов (автоматическая проверка); 100% строк в согласованном формате; проверяющий проверяет выборку 10%.',
  kz:'Тапсырыс берушінің бір үлгідегі 200 жолға дейінгі бір кестесі; 0 қайталаным (автоматты тексеру); жолдардың 100%-ы келісілген пішімде; тексеруші 10% іріктемені тексереді.'
 }],
 ['catalog','Standard','02',{
  en:'20 product cards for Kaspi / Wildberries from client data; all required fields filled; every card checked against client data.',
  ru:'20 карточек товаров для Kaspi / Wildberries по данным заказчика; заполнены все обязательные поля; каждая карточка сверена с данными заказчика.',
  kz:'Тапсырыс берушінің деректері бойынша Kaspi / Wildberries үшін 20 тауар карточкасы; барлық міндетті өріс толтырылған; әр карточка бастапқы деректермен салыстырылған.'
 }],
 ['content','Standard','03',{
  en:'8 Instagram post texts from the brief; matches brief and tone; plagiarism check; 0 grammar errors.',
  ru:'8 текстов для постов Instagram по брифу; соответствие брифу и тону; проверка на плагиат; 0 грамматических ошибок.',
  kz:'Бриф бойынша Instagram-ға 8 пост мәтіні; бриф пен стильге сәйкес; плагиатқа тексерілген; 0 грамматикалық қате.'
 }]
];
for(const [id,level,number,acceptance] of pilotCases){
 const tier=services.find(service=>service.id===id).levels[level];
 tier.pilotCase=number;
 for(const lang of ['ru','kz','en'])tier.criteria[lang][0]=acceptance[lang];
}
for(const service of services){
 for(const level of Object.values(service.levels)){
  level.criteriaMeta=level.criteria.ru.map((_,index)=>({index,key:index===0||index===2}));
 }
}
function enrich(data){data.services=JSON.parse(JSON.stringify(services));return data;}
enrich(window.SBSeed);
window.SBCatalog={departments,enrich};
})();
