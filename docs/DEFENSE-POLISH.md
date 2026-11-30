# Defense polish review

This branch uses the supplied brief as the deck reference. A complete comparison against all 199 slides was outside the available material. The existing static SPA and schema 4 are used. Use `?demo=reset&lang=en` for the English rehearsal or `lang=ru` / `lang=kk`. The reset parameter is consumed after use and the landing footer also has a one-click reset. Use a disposable demo browser profile.

| Files | Screens and changes |
|---|---|
| `js/catalog.js`, `js/brief.js`, `js/ui.js` | Five category pages and landing pricing. Three sizes with included/excluded scope, 5% fee, total, delivery and Express. Standard catalog is 20 cards and Standard content is 8 Instagram post texts. |
| `js/app.js`, `js/ui.js` | Level carried to order form and checkout. Excel Standard is prefilled with fictional material. Checkout shows the total and requires all three consents. QR/card selection, demo roles grouping, reset, and RU/KK/EN deep links. |
| `js/ui.js`, `css/styles.css` | Order detail timeline and current step, quality explanation, gross and net reward, customer total. FAQ, finance referral stub and coordinator pilot targets. Fourth-party trackers and new fonts were not introduced. |
| `js/seed.js` | Fresh fictional seed: revised Madina and specialists, SB-1002 with 20 cards, six matching opportunities, Aruzhan’s completed Standard Excel case, 4.8 DEMO review and 12,672 ₸ DEMO payout. Seed dates are relative to the reset/start date. |
| `js/guide.js` | Existing floating guide includes an expandable six-step rehearsal with coordinator actions. |
| `tests/smoke.test.cjs` | Added exact tariff, fee, customer total, gross/net, platform revenue and pilot discount assertions. |
| `docs/screenshots/` | Seven locally rendered views for desktop, iPhone and Pixel emulation. |

## Proposed sizes awaiting team confirmation

All nine cells retain the existing sizes and the `PROPOSED – confirm with team` code comments.

| Category | Tier | PROPOSED size |
|---|---|---|
| Excel | Plus | Up to 3 linked tables, 3,000 rows and 5 dashboard charts; pivots and an update guide |
| Information | Mini | 20 public-source records with links |
| Information | Standard | 50 records with checked links and categories |
| Information | Plus | 100 records, two sources each and a filterable directory |
| Content | Mini | 3 posts with copy and layout in a template or Canva |
| Content | Plus | One-month plan and 12 template layouts |
| Public prices | Mini | Up to 10 products from 3 websites |
| Public prices | Standard | Up to 20 products from 5 websites in one table |
| Product catalogs | Plus | 50 cards with descriptions and a CSV import file |

## Conflicts and verification limits

- Dana’s separate director approval is part of an explicitly approved earlier workflow. It stays available as an optional company role.
- Ordinary cases keep the coordinator workflow. Quick Demo uses the existing transitions and labels simulated assignment, QA, and payout. Payout follows customer acceptance.
- On reset, SB-1002 belongs to Yerlan and SB-1001 is completed under Alikhan. Aigerim starts with a free pilot place and Aruzhan starts with no active cases. The discounted subtotal is ₸15,000, the 5% fee is ₸750, and the DEMO total is ₸15,750. The performer gets the same ₸12,672 net. The release-on-platform-failure rule remains unchanged.
- QR and card have explicit Financial Model v6 provider assumptions. Invoice transfer has no approved provider fee, so it remains outside checkout. Existing printable demo invoice and act remain available inside the document flow.
- Historical local data is preserved. Reset is required to load the updated fictional cases and persona seed. Existing paid order snapshots are left intact.
- The repo has no package manifest or build pipeline. JavaScript syntax and the whole Node smoke suite are checked. The existing page assets are local. Lighthouse, offline refresh and an exhaustive keyboard and contrast audit were not measured.
- All new UI copy has RU/KK/EN text. Native Kazakh review is still needed for QA and tax/withholding terminology, the legal checkout labels, and the pilot decision wording. Review scope for tax and legal claims remains DEMO only.

## Checks performed

- `node tests/smoke.test.cjs`, `node --check` for each JavaScript file and `git diff --check` passed.
- Chrome at 1440×900, 390×844 and 412×915 captured seven screens per viewport. Empty consent blocked checkout and the reset path worked.
- The adapted checkout-to-review walkthrough passed on desktop and iPhone after reset, including coordinator gates and clearing the seeded active Excel case. Interaction was automated with no observed runtime errors during the checked actions. A human 60-second rehearsal and full console audit remain unverified.


## Follow-up verification

- Quick Demo opens the prefilled Standard Excel brief. Checkout has one unchecked consent with three policy links.
- Pilot targets use marked fictional seeds and orders from the current browser session. The matching queue requires the DEMO payment flag.
- Picker and seeded order titles use localized text; user-entered case titles and conversation content remain in their original languages. Native Kazakh copy review is still open.
- The optional invoice transfer was omitted pending approved provider assumptions. Production remains outside this branch.
- Run `node tests/smoke.test.cjs`. Run `PW_MODULE=/path/to/playwright-core CHROME_PATH=/path/to/chrome node tests/quick-demo.browser.cjs` to replay the browser checks. The six-step EN/RU screenshots use the `quick-` prefix under `docs/screenshots/`.

## Round 3

Quick Demo presets the three editable brief confirmations, delivery, and review. Its order title is localized. Ordinary forms remain editable, with empty submissions and unchecked confirmations. Order acceptance and the other former native-confirm actions use the web app's own styled dialog. Performer order pages and task lists use payout amounts. Pilot and customer totals stay in customer and coordinator views.

| Follow-up item | Result |
|---|---|
| 6. Counter | PASS. Five categories and 15 packages checked in EN, RU and KK. |
| 7. Exclusions | PASS. Three distinct tier exclusions per category checked across all five categories and three languages. The nine proposed sizes above remain unchanged. |
| 8. Locale | PASS for the named fixtures: Madina is a sole trader with 1 employee in EN, Ayaulym shows age 21, and both seeded titles are localized. The EN picker and admin order titles were scanned for Cyrillic. The two seeded titles were checked in KK. Original DEMO brief text is marked as customer input. Free-form conversation text remains in its original language. A full native KK copy review remains unverified. |
| 9. Paid queue | PASS. Regression test rejects a case in “Finding a specialist” without the DEMO payment flag and includes a held payment. |
| 10. Invoice | PASS. Checkout records a fictional `DEMO-INV-…` number, moves to held, and includes the invoice number in the printable DEMO document. Bank provider fees and fee-dependent margins are left unset when unknown. No bank connection. |

The Playwright run used Chrome and verified the no-typing customer → performer → customer path at 1440×900 and 390×844 in EN, RU and KK. It reported zero native dialogs and console errors and checked document width on visited routes. It printed `paid_held → confirmed → in_progress → client_review → completed`, then verified review and reorder, followed by a separate invoice check. The payout view excludes the catalog price, customer total and discount. Standard amounts in ₸ were price 20,000, discount 5,000, fee 750, total 15,750, gross 16,000, on card 12,672 and commission 4,000. The human 60-second rehearsal remains unverified. Updated six-step images are the `quick-en-*` and `quick-ru-*` files.

## Round 4

The order page and checkout use the same eligibility-aware breakdown. The order page shows the applicable pilot discount before payment. Already-paid cases retain their recorded amounts. The smoke test compares both rendered totals at ₸15,750 with pilot and ₸21,000 without. The customer label is “Order price / Стоимость заказа / Тапсырыс құны”, and the discount uses U+2212.

| Item | Result |
|---|---|
| 1 | Done. Full-width terracotta Quick Demo action with a bolt and localized helper text. |
| 2 | Done. Four icon chips fit in the English 1440×900 landing capture. |
| 3 | Done. Removed the extra caption and note from the illustration. |
| 4 | Done. DEMO badge in the landing and workspace headers. |
| 5 | Done. Consent has one aligned checkbox and inline wrapping policy links. |
| 6 | Done. Right-aligned amounts, larger total and a separate pilot pill. |
| 7 | Done. Three keyboard-accessible payment-method cards with selected checks. |
| 8 | Done. Styled brief disclosure and sticky Pay button. Playwright checked the button was in the viewport on initial checkout. |
| 9 | Done. Nine-step desktop tracker; mobile current step and progress. Offering and confirmation share a visual step. |
| 10 | Done. Goal, Scope and Output sections, desktop grids and a collapsed mobile disclosure. |
| 11 | Done for the order actions. Compact fixed Guide sits on the right side of its own space beside the mobile primary action. Expanded guide intentionally overlays content until dismissed. |
| 12 | Done. Compact empty conversation with the input directly underneath. |
| 13 | Done. Role-specific payout or customer breakdown and a prominent fixed-bottom mobile action. |
| 14 | Done. Equal-height tiers per row, tier pills, price and fee hierarchy, short lists and one Choose button. No popularity badge. |
| 15 | Done. Six computed pilot indicators with Met/Missed tags above the finance table. Totals use the actual DEMO fixtures and session, so they can change as the flow runs. |
| 16 | Partial. QA, disputes and order conversation have actionable empty states. Other list empty states were outside the targeted pass. |
| 17 | Partial. Changed helper/brief/link/CTA/badge foreground and background pairs measured 5.56:1 to 8.02:1. Existing reduced-motion styles remain and visible focus rings were added. No exhaustive contrast or type-scale audit. |
| 18 | Partial. All visited pages passed exact viewport-width assertions at 390 px. Burger and large primary actions were checked. Inline policy links and legacy controls did not receive an exhaustive 44 px audit. |

**Tests.** Smoke checks, JavaScript syntax checks and `git diff --check` passed. Playwright ran EN, RU and KK at 1440×900 and 390×844. Every combination reached Completed, review and reorder with zero console errors or native dialogs and exact document width on the checked routes. The paid flow printed ₸20,000 price, −₸5,000 discount, ₸750 fee, ₸15,750 total, ₸4,000 commission and ₸16,000 gross / ₸12,672 net.

**Evidence.** [Before and after screenshots](screenshots/round4/) show six screens at each viewport, 24 captures total. “Before” was captured from the Round 3 tree. “After” was captured in Chrome using the same demo actions and viewport sizes. Native Kazakh copy review and a human-timed run remain unverified.
