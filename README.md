# SkillBridge

SkillBridge is a static, browser-local demo marketplace for small standard digital tasks between small companies in Almaty and tested performers. Choose a fictional client, performer or admin. Payments, payouts, documents and taxes in the app are simulations, labelled DEMO. The site collects no personal data and sends nothing anywhere: all demo data lives in the visitor's browser.

The build shows the team financial model (60-month model, three scenarios, v4; since 16 Dec 2026). [The model config](js/model.js) is the source for the fixed package prices S 7,500 / M 12,500 / L 35,000 ₸, the 20% platform commission and the student's 80%, the team's tariffs and tax, scope guides and working-day rules. The order flow follows the team model in six steps: brief with an acceptance checklist and a package, simulated payment of the package price, the platform assigns a student who passed the category test, work, the team check and acceptance by checklist, closing with the 80 / 20 split. Five categories: supplier and competitor prices, spreadsheets and price lists, product cards, client and supplier bases, texts.

## Brief assistant

The client describes a task in plain words; the assistant builds an editable brief with a checklist **by templates** (`js/brief-engine.js`) and publishes it after one consent. It runs entirely in the browser. Details: [docs/BRIEF_ASSISTANT.md](docs/BRIEF_ASSISTANT.md).

## Run and test

Serve the project with any static web server, for example `node tools/dev-server.cjs 4173`, and open `http://localhost:4173/`. Direct URLs such as `/orders/…` need the fallback rewrite in `vercel.json` (the dev server does the same).

- Node: `node tests/smoke.test.cjs`, `node tests/brief-builder.test.cjs`, `node tests/brief-classify.test.cjs`, `node tests/assessments.test.cjs`, `node tests/deploy.test.cjs`. The last check of the smoke test compares the source stamp in `js/version.js`; it passes only on a stamped build.
- Chrome (Playwright): `tests/*.browser.cjs` — product-depth, quick-demo, package-flow, followup, brief-builder, round4, i18n-leftovers (no wrong-language text on the Kazakh and English sites), show-clicks (presentation by mouse and touch) and show-tabs (presentation with other tabs and with storage blocked). Set `PW_MODULE` (path to `playwright` or `playwright-core`), `CHROME_PATH` and `SB_LOCAL_URL` (the served build).

See [business rules](docs/BUSINESS_RULES.md), [walkthroughs](docs/DEMO_SCENARIOS.md) and [defence review notes](DEFENSE-REVIEW.md).

## Deployment (Vercel, static only)

- `node tools/stamp.cjs --build` copies the site into `dist/`, stamps every script and stylesheet URL with `?v=<commit>` and writes `js/version.js`. The About page shows that revision.
- There is no server code: no `api/` folder and no functions. `tests/deploy.test.cjs` guards this.
- Headers (`vercel.json`): a Content-Security-Policy that allows only the site's own origin (`default-src 'self'`; scripts from files plus the SHA-256 of the one inline `<base>` script in `index.html`; no inline event handlers; styles may use `style` attributes; images also `data:`/`blob:`; no frames, no form posts elsewhere), `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a permissions policy. **If you change the inline script in `index.html`, update its hash in `vercel.json`** (`tests/deploy.test.cjs` fails until you do).
- Caching: `index.html` is `no-cache`; `js/` and `css/` are immutable for a year (their URLs carry the commit); fonts in `assets/fonts/` are immutable too, so a changed font file must get a new file name. Direct order URLs (`/orders/…`, `/catalog/…`) get their assets through a nested rewrite.
- Loading: `js/loader.js` runs first and loads on demand what most visits do not need — the presentation (`show.js`), the brief engine, the Kazakh and English seed texts and the full test bank. When the browser is idle after the first load it fetches them into the cache, so they still open if the network drops later.
- Fonts: the self-hosted production files in `assets/fonts/` (licences next to them).

Use the Vercel branch preview for review. Production is deployed from `main`.

## Storage

Schema 11 (team flow: pay first, the platform assigns, the team checks) archives older local data under `skillbridge_demo_before_schema_11_v1` before replacing the active dataset with current fictional examples. The current interface language carries over. Import and backup restore accept current-schema files.

## Presentation mode

Open `/?show=1` or press «Показ за 5 минут» on the landing page: seven steps on one prepared order, each step sets the role, the page and the order state by itself. → / ← (or the bar's buttons and dots) move, N or «Текст» shows the presenter notes in the bar (off by default, so a mirrored projector shows only the product), ✕ or «Завершить» on step 7 ends the tour. Steps 3 and 5 say on screen that the reserve and payout are the platform (month 7, not confirmed) and that in the manual pilot the client pays the performer after acceptance with the SkillBridge fee invoiced separately. Clicks on the page itself (offers, consents, checklist) never move the tour; paying and accepting move it on.

The tour keeps the visitor's own demo data aside and gives it back in place when it ends — no reload, so ending works offline too. Another tab never gives the data back while a tour is alive in any tab (heartbeat, a "hidden" mark for background tabs and a BroadcastChannel answer); after the tour tab is closed, the next tab gives it back. Add `?fresh=1` to a bookmark to reset the demo before a run.

The landing packages include the market benchmarks from *Прайс v3* and illustrative work samples with the applicable acceptance checklist. In a client order, **Documents** opens the printable demo invoice and, after acceptance, the act of completed work.
