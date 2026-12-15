# SkillBridge

SkillBridge is a static, browser-local demo marketplace for small businesses in Almaty. Choose a fictional customer, specialist or coordinator. Payments, documents and taxes in the app are simulations.

The build follows financial model v10 (frozen 14 Dec 2026). [The model config](js/model.js) is the source for the S/M/L price ranges, the 19.05% service fee inside the client price, the civil-law contract withholdings, scope guides and working-day rules. The price range is the total customer payment; the performer offers a price inside it. The order flow has six steps: brief, offers with price and deadline, choice and simulated payment, work, acceptance by checklist, closing. See [business rules](docs/BUSINESS_RULES.md).

## AI Brief Builder

Customers can describe a task in plain words and get an editable brief that opens in the order form. The Vercel function `api/brief.js` calls the Claude API when `ANTHROPIC_API_KEY` and durable limits are configured; otherwise the builder runs in a labelled DEMO mode. Setup, security and costs: [docs/AI_BRIEF_BUILDER.md](docs/AI_BRIEF_BUILDER.md). Local preview with the function: `node tools/dev-server.cjs`.

## Run and test

Open `index.html` or serve the project with a static web server. For direct URLs, use the fallback rewrite in `vercel.json`.

- `node tests/smoke.test.cjs`
- `node tests/brief-builder.test.cjs`
- `node tools/stamp.cjs --build`
- With Playwright Core and Chrome, run `tests/package-flow.browser.cjs`, `tests/followup.browser.cjs`, `tests/quick-demo.browser.cjs`, `tests/product-depth.browser.cjs` and `tests/round4.browser.cjs`. Set `PW_MODULE` and `CHROME_PATH` if needed. Use `SB_LOCAL_URL` for a served build.

See [business rules](docs/BUSINESS_RULES.md), [walkthroughs](docs/DEMO_SCENARIOS.md) and [defence review notes](DEFENSE-REVIEW.md).

## Storage and preview

Schema 7 archives older local data at `skillbridge_demo_before_schema_7_v1` before replacing the active dataset with current fictional examples. The current interface language carries over. Import and backup restore accept current-schema files.

Use the Vercel branch preview for review. Production is deployed from `main`.

The build detects the optional official Freedom Pay · DEMO logo at `public/brand/freedom-logo.svg` or `public/brand/freedom-logo.png` (SVG first). It displays at 24 px tall. Use a transparent PNG at least 48 px tall and keep the original aspect ratio.

## Presenter mode

Open the root URL to start on the landing page. Add `?fresh=1` to a presenter bookmark to reset the demo before each run. The in-app restart asks for confirmation and keeps the current interface language.

The landing packages include the market benchmarks from *Прайс v3* and illustrative work samples with the applicable acceptance checklist. In a customer order, **Documents** opens the printable demo invoice and, after acceptance, the act of completed work. The specialist workspace displays estimated hourly earnings based on the existing net payout and package effort.
