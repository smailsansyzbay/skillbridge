# SkillBridge · DEMO

SkillBridge connects Almaty businesses with specialists for short, defined cases. Open `index.html` in Chrome or serve this folder with a static HTTP server. There is no build step. Choose a fictional customer or specialist from the landing page, or open the coordinator workspace using the footer link.

The catalog covers spreadsheets, information collection, template-based content, public price collection, and product catalogs. Each category offers Mini (12,500 ₸), Standard (20,000 ₸), and Plus (35,000 ₸), with a 5% customer service fee. The standard deadline is three working days. The coordinator quotes custom cases and approves Express requests before payment. Express takes 24 hours and adds 30% to the case price.

The first eligible paid case receives the pilot discount. Freedom Pay QR and card payments, held funds, settlement, refunds, and payouts are simulated. The platform commission is 20%. The specialist's gross share is 80% before the demo withholdings. In the Standard case, the gross share is 16,000 ₸ and the amount shown on card is 12,672 ₸. The financial model applies intermediate fees without rounding and displays the final results in whole tenge.

A specialist passes the category quiz and coordinator-reviewed practical task, then accepts and signs a case before the coordinator confirms it. The result goes through QA before customer review. One revision within scope is included. Customers can open a dispute, and an approved full refund returns to the original simulated payment method. Only fictional data belongs in the demo. All legal and financial documents are demo samples.

Russian, Kazakh, and English use the same local schema 5 dataset. Schema 3 and 4 installations are backed up and migrated in place. JSON import accepts schemas 3 through 5, and export writes schema 5. Older unsupported files can be retained as a backup but cannot be imported. The admin can export data from the JSON workspace.

Run automated checks with `node tests/smoke.test.cjs`. See [the defense review](DEFENSE-REVIEW.md) and the [Chrome screenshots](review-screens/).

Development review: [functional audit](docs/FUNCTIONAL_AUDIT.md), [business rules](docs/BUSINESS_RULES.md), [demo scenarios](docs/DEMO_SCENARIOS.md) and [functional report](docs/FUNCTIONAL_UPDATE_01_REPORT.md).

## Team guide (English)

### How to run locally

- In WebStorm, open the project and right-click `index.html`. Choose **Open in Browser** and select Chrome. WebStorm serves it through its built-in server, usually on port 63342. Keep the project path in the URL.
- From a terminal in this folder, run `python3 -m http.server 8000`, then open [the local demo](http://localhost:8000/?demo=reset&lang=en). You can also open `index.html` directly in Chrome.
- After editing JS or CSS, run `node tools/stamp.cjs` to refresh the checkout stamp. Run `node tools/stamp.cjs --build` after committing to build the release in `dist/`. Open `dist/index.html` in WebStorm to see its exact commit in About. Vercel runs the same release build.

### How to publish

Run `node tests/smoke.test.cjs`, push your branch and open a pull request into `main`. Merge after approval. Vercel deploys `main` to production. Open the production URL and complete Quick Demo after the deploy.

### How to roll back in Vercel

Open **Deployments**, find the previous production deployment, open **⋮** and choose **Instant Rollback**. Confirm and check the public URL.

### Demo URLs

Append `?demo=reset&lang=en`, `?demo=reset&lang=ru` or `?demo=reset&lang=kk` to the site or preview URL. The reset starts a fresh fictional session in that browser. [English production demo](https://skillbridge-alpha-sooty.vercel.app/?demo=reset&lang=en)

## Инструкция для команды (русский)

### Как запустить локально

- В WebStorm откройте проект, нажмите правой кнопкой на `index.html`, выберите **Open in Browser** и откройте Chrome. Встроенный сервер WebStorm обычно использует порт 63342. Сохраните путь к проекту в адресной строке.
- Из папки проекта выполните `python3 -m http.server 8000` и [откройте демо](http://localhost:8000/?demo=reset&lang=ru). Можно также открыть файл `index.html` напрямую в Chrome.
- После правок JS или CSS обновите метку рабочей копии командой `node tools/stamp.cjs`. После коммита соберите версию командой `node tools/stamp.cjs --build`. Откройте `dist/index.html` в WebStorm: в разделе «О платформе» указан коммит сборки. Vercel выполняет ту же сборку.

### Как опубликовать

Запустите `node tests/smoke.test.cjs`, отправьте ветку на GitHub и откройте pull request в `main`. После одобрения выполните слияние. Vercel публикует `main` на рабочем сайте. После публикации откройте сайт и пройдите быстрое демо.

### Как откатить версию в Vercel

Откройте **Deployments**, найдите предыдущий рабочий деплой, нажмите **⋮ → Instant Rollback** и подтвердите. Проверьте публичную ссылку.

### Ссылки на демо

Добавьте к адресу сайта или превью `?demo=reset&lang=en`, `?demo=reset&lang=ru` или `?demo=reset&lang=kk`. Сброс начинает новую сессию с вымышленными данными. [Демо на русском](https://skillbridge-alpha-sooty.vercel.app/?demo=reset&lang=ru)

The build detects the optional official Freedom logo at `public/brand/freedom-logo.svg` or `public/brand/freedom-logo.png` (SVG takes precedence). It displays at 18 px tall. For PNG, use a transparent source at least 36 px tall and retain the original aspect ratio.
