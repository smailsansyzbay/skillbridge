# SkillBridge · DEMO

SkillBridge connects Almaty businesses with specialists for short, defined cases. Open `index.html` in Chrome or serve this folder with a static HTTP server. There is no build step. Choose a fictional customer or specialist from the landing page, or open the coordinator workspace using the footer link.

The catalog covers spreadsheets, information collection, template-based content, public price collection, and product catalogs. Each category offers Mini (12,500 ₸), Standard (20,000 ₸), and Plus (35,000 ₸), with a 5% customer service fee. The standard deadline is three working days. The coordinator quotes custom cases and approves Express requests before payment. Express takes 24 hours and adds 30% to the case price.

The first eligible paid case receives the pilot discount. Halyk ePay QR and card payments, held funds, settlement, refunds, and payouts are simulated. The platform commission is 20%. The specialist's gross share is 80% before the demo withholdings. In the Standard case, the gross share is 16,000 ₸ and the amount shown on card is 12,672 ₸. The financial model applies intermediate fees without rounding and displays the final results in whole tenge.

A specialist passes the category quiz and coordinator-reviewed practical task, then accepts and signs a case before the coordinator confirms it. The result goes through QA before customer review. One revision within scope is included. Customers can open a dispute, and an approved full refund returns to the original simulated payment method. Only fictional data belongs in the demo. All legal and financial documents are demo samples.

Russian, Kazakh, and English use the same local schema 4 dataset. A schema 3 installation is backed up and migrated in place. JSON import accepts schemas 3 and 4, and export writes schema 4. Older unsupported files can be retained as a backup but cannot be imported. The admin can export data from the JSON workspace. Bridgy's contextual guide is available in the customer and specialist workspaces.

Run automated checks with `node tests/smoke.test.cjs`. See [the defense review](DEFENSE-REVIEW.md) and the [Chrome screenshots](review-screens/).

Development review: [functional audit](docs/FUNCTIONAL_AUDIT.md), [business rules](docs/BUSINESS_RULES.md), [demo scenarios](docs/DEMO_SCENARIOS.md) and [functional report](docs/FUNCTIONAL_UPDATE_01_REPORT.md).
