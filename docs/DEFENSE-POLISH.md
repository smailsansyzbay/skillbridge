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

Excel Plus; Information Mini, Standard and Plus; Content Mini and Plus; Public prices Mini and Standard; Product catalogs Plus. The catalog marks these nine cells with `// PROPOSED – confirm with team`.

## Conflicts and verification limits

- Dana’s separate director approval is part of an explicitly approved earlier workflow. It stays available as an optional company role.
- The existing coordinator gates require publishing, assignment, QA and settlement. Existing seed SB-1001 occupies Aruzhan’s only active slot at reset. Clear that case before rehearsing her next case. The submitted six-step script also places payout before customer acceptance. The guide preserves the actual order.
- Aigerim already has the paid seed case SB-1002, so a second order is ineligible for the pilot discount. The formula and first-order discount remain covered by tests. The approved release-on-platform-failure configuration is unchanged.
- QR and card have explicit Financial Model v6 provider assumptions. Invoice transfer has no approved provider fee, so it remains outside checkout. Existing printable demo invoice and act remain available inside the document flow.
- Historical local data is preserved. Reset is required to load the updated fictional cases and persona seed. Existing paid order snapshots are left intact.
- The repo has no package manifest or build pipeline. JavaScript syntax and the whole Node smoke suite are checked. The existing page assets are local. Lighthouse, offline refresh and an exhaustive keyboard and contrast audit were not measured.
- All new UI copy has RU/KK/EN text. Native Kazakh review is still needed for QA and tax/withholding terminology, the legal checkout labels, and the pilot decision wording. Review scope for tax and legal claims remains DEMO only.

## Checks performed

- `node tests/smoke.test.cjs`, `node --check` for each JavaScript file and `git diff --check` passed.
- Chrome at 1440×900, 390×844 and 412×915 captured seven screens per viewport. Empty consent blocked checkout and the reset path worked.
- The adapted checkout-to-review walkthrough passed on desktop and iPhone after reset, including coordinator gates and clearing the seeded active Excel case. Interaction was automated with no observed runtime errors during the checked actions. A human 60-second rehearsal and full console audit remain unverified.
