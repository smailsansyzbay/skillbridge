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

## Round 5

| Item | Result |
|---|---|
| 1. Status price | Done. “Price before discount” follows the same quote as checkout and Payment. Without a pilot discount the label is “Price”. Smoke coverage compares the label and totals at ₸15,750 and ₸21,000. |
| 2. Stepper | Done. Shorter labels and a horizontally scrollable desktop track with whole words. Mobile keeps the compact status and progress. Playwright compared label scroll width to client width and checked line rectangles for each word. |
| 3. Duplicate Goal | Done. The group is Context, while the field remains Goal. |
| 4. Consent | Done. Four individually linked policies, comma separators, one checkbox. |
| 5. Provider hints | Done. QR and card show the demo-payment hint. Invoice shows the bank-connection disclaimer. The selection switches hints in place and retains the checkbox. |
| 6. Mobile order | Done. Status → Payment → actions → brief → review information → conversation → activity. The main action reserves its height below the content. Toasts sit above it and dismiss after four seconds. |
| 7a. Empty states | Done for orders, messages, notifications, QA, disputes, portfolio, earnings and specialists. Removed the generic fallback, and added contextual actions to the other list fallbacks. |
| 7b. Contrast | Done for the named CSS palette pairs below. No exhaustive WCAG conformance claim. |
| 7c. Tap targets | Done for the Quick Demo and workspace routes audited at 390 px. Measured interactive controls by bounding box. |
| 8. Guide | Done. The mobile floating mascot is replaced by an inline 44 px question button with no overlap against the primary action. Opening and closing the guide was exercised in Playwright. |

### Contrast report

Ratios use WCAG relative luminance against the indicated CSS background.

```
Field labels | #58704c → #405941 on #fbfdf9 | 5.35:1 → 7.53:1
Muted helper | #4f6658 → #4f6658 on #edf4ee | 5.56:1 → 5.56:1
Checkout/inbox placeholder | #8c9e76 → #53684e on #fbfdf9 | 2.82:1 → 5.93:1
Default chip | #637d48 → #405d37 on #e6efdb | 3.89:1 → 6.25:1
Neutral chip | #74816b → #4b6048 on #e9eee7 | 3.50:1 → 5.82:1
Blue chip | #54796a → #3d604f on #e3eee9 | 4.09:1 → 5.92:1
DEMO chip | #7b8346 → #515827 on #f0f2d9 | 3.56:1 → 6.63:1
Danger chip | #ab6959 → #873f33 on #f9e7e2 | 3.59:1 → 6.29:1
Inbox count chip | #718a55 → #425e34 on #e5efd9 | 3.23:1 → 6.13:1
Inbox unread helper | #729448 → #425e34 on #edf4ee | 3.11:1 → 6.51:1
Field border | #dce7dc → #778b77 on #edf4ee | 1.14:1 → 3.27:1
Checkout option border | #a7b7aa → #778b77 on #fbfdf9 | 2.05:1 → 3.57:1
```

### Tap-target report

Groups are identified by data action or accessible text. Dimensions are CSS pixels. The report lists a measured failing example per group.

```
TAP TARGETS en before {"navigate":"105.2×42.9","language":"44.7×34.0","reset-defense":"120.5×43.5","admin-entry":"68.5×32.5","show-policy":"93.0×32.0","history-back":"34.0×34.0","history-forward":"34.0×34.0","menu":"21.8×44.0","save-json":"97.4×28.5","logout":"87.2×28.5","open-department":"216.0×40.0","Search":"60.7×37.6","specialist-profile":"75.1×34.9","close-modal":"82.8×43.5","Create order":"119.3×43.5","save-draft":"318.0×43.5","cancel-order":"79.7×42.9","Pay (DEMO)":"115.0×43.5","Filter":"68.1×42.9","open-order":"119.9×37.0","apply":"58.4×34.9","request-replacement":"166.4×42.9","case-documents":"156.7×42.9","clear-filter":"110.5×42.9","open-revision":"138.2×42.9","open-dispute":"118.9×42.9","confirm-action":"123.5×43.5","withdraw-consent":"217.2×42.9","repeat-case":"222.8×42.9","Open order":"105.9×42.9","inbox-filter":"89.1×36.0","open-notification":"91.9×34.9","read-notification":"55.6×34.9","qa-contact":"168.2×43.0","advance-demo":"244.7×42.9"}
TAP TARGETS en after {}
TAP TARGETS ru after {}
TAP TARGETS kk after {}
```

### Acceptance

Smoke suite and whitespace check passed. Chrome Playwright passed EN, RU and KK at 1440×900 and 390×844. All six had zero console errors and native dialogs, exact document width on checked routes, and reached Completed → review → reorder. The pilot total was ₸15,750 and on-card payout ₸12,672, unchanged. Coverage includes the before-payment amount, word wrapping, non-destructive method hint switches, mobile section order and guide placement. A human-timed rehearsal and native-language editorial review remain unverified.

[Before and after screenshots](screenshots/round5/) covers five screens at both viewport sizes, 20 screenshots total. The customer order screenshot shows the before-payment state.

## Round 6 — deck alignment

| Item | Status | Evidence |
| --- | --- | --- |
| 3.1 Pilot acceptance | Done | Three catalog badges and case-specific acceptance standards for Excel Mini, Catalog Standard and Content Standard. Paid brief snapshots are preserved. |
| 3.2 Proposed sizes | Done | Nine machine-readable flags, a coordinator finance note and a 15-row [tier table](TIER-TABLE.md) with [CSV](tier-table.csv). The public catalog displays the packages without making a confirmation claim. |
| 3.3 Prototype scope | Done | About describes the current prototype, the planned Bubble version, six walkthrough steps and the extras. |
| 3.4 Express | Done | The order form, FAQ and order status show the two-hour confirmation target and three-day fallback. |
| 3.5 Specialist eligibility | Done | The FAQ states the same requirements for everyone who qualifies and explains the student-focused marketing. |
| 3.6 Specialist standing | Done | The Skill Passport displays priority and short review, the second active case and access status. Smoke tests cover the three thresholds. |
| 3.6b Quality check | Done | The order page describes the review and the large-table sample and escalation rule. |
| 3.7 Slide entry and metadata | Done for preview | [Owner release and rollback checklist](RELEASE-CHECKLIST.md), an explicit reset link, an in-app reset confirmation and share metadata with a 1200 × 630 screenshot of the landing hero. The public production check belongs to the owner's later release. |
| 4 Slide evidence | Done | [18 PNGs and captions](screenshots/deck/) in slide order, plus [deck edit notes](DECK-FIXES-NEEDED.md). |

Smoke tests assert the deck's pricing, payout, unit economics, pilot and eligibility figures. The Chrome walkthrough starts from the explicit reset link, matches document width to viewport and checks the no-dialog, no-console-error path. Each EN, RU and KK run at 1440 × 900 and 390 × 844 reaches Completed, saves a review and opens reorder. Recorded amounts are ₸20,000 base, −₸5,000 discount, ₸750 service fee, ₸15,750 checkout, ₸4,000 commission, ₸16,000 gross and ₸12,672 on card.

The browser tests scan changed EN and KK UI sections for Cyrillic in English and Russian fallbacks in Kazakh. Native Kazakh editorial review and public production verification remain pending. The source slide deck was outside the scope of this branch. The status table uses the slide references in the brief.

To reproduce the captures, run the Chrome walkthrough with \`SB_DECK_EVIDENCE=1\` and the optional \`PW_MODULE\` and \`CHROME_PATH\` overrides documented in \`tests/quick-demo.browser.cjs\`.

## Round 7 — defense readiness

| Item | Status | Verification |
| --- | --- | --- |
| 1. Session-only traction | Done | Fresh reset and one-case Playwright checks. Seeded samples are excluded from pilot, finance and rating metrics, including rating-based standing. Completed examples appear as fictional portfolio work. Open workflow examples are labelled. |
| 2. Catalog counts | Done | Smoke checks both catalog states in EN, RU and KK. The selected spreadsheet category shows three packages in the mobile capture. |
| 3. English and Kazakh copy | Done | Coordinator name localized across workspaces and activity. Finance explains local tax abbreviations. English visible-text scan found no unmarked Cyrillic. Fictional client quotes retain their original language and attribution. |
| 4. Unit economics | Done | Five groups, tabular numbers, sticky labels and a scrollable mobile card. The Round 6 financial-model assertions still pass. |
| 5. Slide evidence | Done | All 18 [slide PNGs and captions](screenshots/deck/) regenerated from the English demo. The pilot screenshot follows one completed, reviewed demo order. |

Chrome dashboard output, in order of paying SMEs, cases, on time, rating, repeat orders and repeat clients:

```text
pilot reset: 0 / 10 · 0 / 15 · — · — · 0 / 5 · 0 / 3
pilot after one completed Quick Demo: 1 / 10 · 1 / 15 · 100% / 80% · 5 / 4 · 0 / 5 · 0 / 3
caseprice 20000 ₸ | pilotDiscount 5000 ₸ | serviceFee 750 ₸ | clientTotal 15750 ₸ | commission 4000 ₸ | performerGross 16000 ₸ | performerNet 12672 ₸
EN Cyrillic scan {}
```

Smoke tests also verify that a 4-star review is reported as 4 and that another session’s payment is excluded. Chrome EN, RU and KK at 1440 × 900 and 390 × 844 reached Completed, review and reorder with zero console errors, native dialogs and page-width overflow. `git diff --check` passed. Native Kazakh editorial review and a human-timed rehearsal are still pending.

## Round 8 — final preview fixes

| Item | Status | Verification |
| --- | --- | --- |
| 1. Coordinator name | Done | The UI resolves the built-in profile by ID in the active language. English overview, orders, timeline and login toast pass the Cyrillic checks. |
| 2. Pilot sample size | Done | One observed order gets a neutral early label. Three measured orders meeting the targets show Met. Only timing and rating use the sample threshold. |
| 3. Local preview and footer | Done | Chrome passed from a file URL and a nested HTTP URL with reset and English language parameters. All runtime assets use relative paths. The version footer reads the manually generated stamp. The WebStorm-specific server was not used for the test. |
| 4. README | Done | English and Russian instructions cover local preview, publishing, rollback and reset URLs. |

Chrome ran the full Quick Demo in EN, RU and KK at 1440 × 900 and 390 × 844. It reached Completed, review and reorder with zero console errors, dialogs or page overflow. The smoke suite and whitespace check passed. Only the two pilot dashboard images were regenerated.

```text
pilot chips reset: Not started | Not started | Not started | Not started | Not started | Not started
pilot chips after one completed Quick Demo: Missed | Missed | Early · n=1 | Early · n=1 | Missed | Missed
clientTotal 15750 ₸ | commission 4000 ₸ | performerGross 16000 ₸ | performerNet 12672 ₸
EN Cyrillic scan {}
```

## Round 9 — presentation identity polish

Base `4a2951f`. All amounts below are fictional demo values.

| Item | Status | Verification |
| --- | --- | --- |
| 1. Pricing | Done | All three cards have equal heights in each viewport and language. The badge shares the tier heading row. |
| 2. Order price | Done | The customer price appears in Payment. Status retains the specialist’s gross and net payout on the performer view. |
| 3. Toast | Done | Bottom-right desktop and above the mobile action bar, polite status, four-second dismissal. Geometry checked against header and Pay. |
| 4. Tap areas | Done | Mobile inputs, radio options, checkboxes, disclosures, selects and buttons measured on the demo path. |
| 5. Checkout | Done | Legend left delta 0 px and consent-to-note gap 12 px at all three checked widths. The quote’s pilot discount controls the note. |
| 6. Audience | Done | Compact section, five exclusions in two desktop columns, collapsed disclosure on mobile. |
| 7. Hero | Done | Added 20 px. Actual helper-to-bridge gaps were 51.92 px at 1440×900 and 36.47 px at 1280×720. |
| 8. Guide | Done | Fixed bottom-right in a reserved gutter. Browser assertion checks the guide starts beyond the Payment card. |
| 9. Release version | Done | Vercel and the local release build stamp the checked-out release into dist/js/version.js. The smoke suite checks the tracked source fingerprint even in a shallow checkout. |
| 10. Evidence | Done | Regenerated 18 English PNGs (1600×900 and 390×844, 2×) after waiting for notifications to dismiss. Captions updated. |

Chrome completed the click-through to Completed, review and reorder in EN, RU and KK at 1440×900 and 390×844. Each run checked checkout 15,750 ₸, gross 16,000 ₸, on card 12,672 ₸ and commission 4,000 ₸. All six reported zero native dialogs, console errors and viewport overflow. Smoke suite and whitespace check passed.

### Mobile targets below 44 CSS px

English baseline, grouped by control name or visible text. Each size is the measured width × height. After the fixes the scanner printed `{}` in EN, RU and KK.

| Control | Before |
| --- | --- |
| Work we don’t take | 358.0×24.0 |
| status | 324.0×43.0 |
| query | 252.0×37.0 |
| Work we do not take | 366.0×24.0 |
| level | 13.0×13.0 |
| express | 13.0×13.0 |
| materialsReady | 13.0×13.0 |
| materialsRights | 13.0×13.0 |
| caseRules | 13.0×13.0 |
| provider | 1.0×1.0 |
| checkout-consent | 18.0×18.0 |
| category | 324.0×43.0 |
| signed | 13.0×13.0 |
| v1 · 01 Dec, 23:45 | 324.0×22.5 |
| rating | 316.0×42.0 |
| consent | 13.0×13.0 |
| month | 144.0×43.0 |
| Search | 272.0×37.0 |
| available | 324.0×13.0 |
| queue | 324.0×43.0 |
| sort | 247.5×43.0 |

### Pricing measurements

CSS pixels. The mobile prices have different document y coordinates because the cards are stacked. Their inset from the top of each card is the comparable baseline.

| Version / locale | Width | Heights (Mini / Standard / Plus) | Price y (same order) | Price inset |
| --- | ---: | --- | --- | --- |
| Before en | 1440 | 413.77 / 413.77 / 413.77 | 1875.55 / 1836.55 / 1836.55 | 119.00 / 80.00 / 80.00 |
| Before en | 390 | 461.77 / 398.77 / 422.77 | 2095.12 / 2529.89 / 2940.66 | 119.00 / 80.00 / 80.00 |
| After en | 1440 | 384.77 / 384.77 / 384.77 | 1842.55 / 1842.55 / 1842.55 | 66.00 / 66.00 / 66.00 |
| After en | 390 | 408.77 / 408.77 / 408.77 | 2042.12 / 2462.89 / 2883.66 | 66.00 / 66.00 / 66.00 |
| After ru | 1440 | 408.77 / 408.77 / 408.77 | 1875.36 / 1875.36 / 1875.36 | 66.00 / 66.00 / 66.00 |
| After ru | 390 | 408.77 / 408.77 / 408.77 | 2127.34 / 2548.11 / 2968.88 | 66.00 / 66.00 / 66.00 |
| After kk | 1440 | 408.77 / 408.77 / 408.77 | 1908.17 / 1908.17 / 1908.17 | 66.00 / 66.00 / 66.00 |
| After kk | 390 | 457.95 / 457.95 / 457.95 | 2181.97 / 2651.92 / 3121.88 | 66.00 / 66.00 / 66.00 |
