# SkillBridge

SkillBridge is a static, browser-local demo marketplace for small businesses in Almaty. Choose a fictional customer, specialist or coordinator. Payments, documents and taxes in the app are simulations.

The current build follows the defence deck *SkillBridge v8.1 Finance r2* and the Financial Model’s *Прайс v3*. [The model config](js/model.js) is the source for package prices, hours, scope limits, rates and working-day rules. The fixed catalog price is the total customer payment.

## Run and test

Open `index.html` or serve the project with a static web server. For direct URLs, use the fallback rewrite in `vercel.json`.

- `node tests/smoke.test.cjs`
- `node tools/stamp.cjs --build`
- With Playwright Core and Chrome, run `tests/package-flow.browser.cjs`, `tests/followup.browser.cjs` and `tests/quick-demo.browser.cjs`. Set `PW_MODULE` and `CHROME_PATH` if needed. Use `SB_LOCAL_URL` for a served build.

See [business rules](docs/BUSINESS_RULES.md), [walkthroughs](docs/DEMO_SCENARIOS.md) and [defence review notes](DEFENSE-REVIEW.md).

## Storage and preview

Schema 6 archives older local data at `skillbridge_demo_before_schema_6_v1` before replacing the active dataset with current fictional examples. The current interface language carries over. Import and backup restore accept current-schema files.

Use the Vercel branch preview for review. Production is deployed from `main`.

The build detects the optional official Freedom Pay · DEMO logo at `public/brand/freedom-logo.svg` or `public/brand/freedom-logo.png` (SVG first). It displays at 18 px tall. Use a transparent PNG at least 36 px tall and keep the original aspect ratio.
