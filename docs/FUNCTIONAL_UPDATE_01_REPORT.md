# Functional Update 01 review

## Executive summary

The existing three-role static application now supports schema 4, structured orders, independently tracked QA corrections, delivery versions, locked payment calculations, optional company approval and operational indicators. The release is prepared in the local development branch. Main and production have not been modified.

## Defects and verification

| Previous behavior | Update | Files | Evidence |
|---|---|---|---|
| QA rejection used the same allowance as a customer revision | Internal count, customer count, delivery version and QA attempt count are tracked independently | data.js, app.js, ui.js | Smoke tests deliver three versions and verify the customer retains the included revision after QA |
| Replacement restarted the delivery clock | Replacement records actor, prior specialist, reason and current/original deadlines. A later deadline needs customer approval | data.js, ui.js, app.js | Smoke tests preserve the original deadline and exercise approval, rejection and ownership |
| Scheduling payout started a fresh window | Acceptance stores the target date. Scheduling preserves it | data.js | Smoke tests compare the payout target before and after scheduling |
| Promotion favored registration order | Distinct paying companies redeem in payment order. The first ten are eligible | data.js, ui.js | Smoke tests register twelve buyers out of payment order, then verify the eleventh payment gets no discount |
| Previously paid amounts followed live assumptions | New payments freeze a model v6 quote with tax and provider assumptions. Refund prefers the recorded held amount | data.js, storage.js | Smoke tests change provider rates after payment and verify the snapshot remains stable |
| Order opportunity pages could render private detail | An unassigned candidate sees an opportunity summary. Only authorized participants see order details. Delivery versions are filtered by audience | data.js, ui.js | Unauthorized access and company isolation checks in the smoke tests |
| Validation and history were too generic | The web app collects five category-specific briefs, gates potentially excluded scope for review, and records structured events | brief.js, app.js, data.js, ui.js | Scope recommendations, flag review authorization and structured event checks |
| Repeated settlement could jeopardize consistency across transitions | State checks protect financial transitions, and ledger writes reject duplicate order/type entries | data.js | Repeated payment, split, payout and refund attempts are covered |

## Functionality by workspace

| Feature | Roles | Implementation and coverage |
|---|---|---|
| Brief and payment recap | Customer, coordinator | Complete category forms in the current order modal, scope limits, materials confirmation, review routing, and snapshots. Smoke-tested. |
| Tracking, versions and QA | Customer, performer, coordinator | Next owner/action, timestamps, released versions, sanitized small text and delimited table previews, category checklist and quality summary. Smoke-tested. |
| Revisions and disputes | Customer, performer, coordinator | Criterion, expected correction, classification, optional attachment, dispute categories and full refund. Additional scope is recorded separately without charging or assigning unpaid work. Smoke-tested. |
| Optional corporate approval | Customer | Seeded fictional employee and manager with same-company authorization. Manager pays after approval. Smoke-tested. |
| Deadline management | Customer, performer, coordinator | Almaty weekday calendar with configured exclusions, replacement decisions, extension response and SLA flags. Smoke-tested. |
| Skill Passport and consent | Performer, customer | Category evidence, theory and practical outcomes, completed-case totals, rating and visibility. Consent can be withdrawn. Smoke-tested. |
| Analytics and alerts | Coordinator and relevant workspace recipients | Local transaction and workload metrics, notification links and local timing checks. Key counts and ledger sums smoke-tested. |
| Data migration | All | Schema 3 backups and schema 4 migration with preexisting orders, users, messages, reviews and ledger data preserved. Smoke-tested. |

## Financial consistency

The smoke tests verify Mini 12,500 + 625, Standard 20,000 + 1,000 and Plus 35,000 + 1,750 KZT. The 20% commission, 80% gross performer share, 30% Express surcharge and 25% pilot discount use model v6. Model output remains rounded only for display. Freedom QR/card, payout, taxes, refunds and settlement are simulations.

## Verification

- Baseline and final: `node tests/smoke.test.cjs` passed. The localization checks reported zero missing keys in their audited field sets.
- JavaScript syntax: `node --check` on scripts under `js/`.
- Whitespace: `git diff --check`.
- A local Chrome walkthrough through buttons and forms passed at 1440 × 1000. It covered registration, the Standard and Custom + Express orders, short and full QA, replacement, refund, automatic acceptance, role routes, documents, blocked registration, and KZ/EN screens. It also covered the employee-to-manager approval and demo payment, and an Excel Standard order through internal correction, customer revision and delivery v3 with a Quality Report and CSV preview. The demo text download link was verified in the DOM.
- The performer Skill Passport rendered at 390 × 844 with no horizontal document overflow. Other new screens were not exhaustively checked on mobile. Deadline-extension decisions and scope change decisions were exercised in the smoke suite.

## Baseline limitations and follow-up

Update 01.1 implements persistent drafts, clarification and coordinator queues. The historical observations below describe commit `1f53e1b`. See the [01.1 report](FUNCTIONAL_UPDATE_01_1_REPORT.md) for the current state.

- The order form uses one structured modal. Resumable drafts and separate wizard steps have no implementation yet.
- Flagged briefs can be approved or declined. There is no reply/edit loop for coordinator clarification.
- New or unclear scope requests remain recorded for coordinator follow-up. The coordinator can recommend a separate case or decline the request. The disputed-case UI supports response, correction, replacement, extension, acceptance and full refund. A dispute history across repeated openings remains limited.
- Data preview supports escaped text and simple CSV/TSV tables. Known small text attachments can be downloaded as plain text. Rich spreadsheet parsing, PDF previews and binary downloads need further work.
- Coordinator order filtering covers statuses and overdue orders. Independent sorting controls, a complete queue matrix, and corroborating pilot-period analytics need further work.
- Alerts are local. No delivery integration or business logic execution is available when the browser is closed. Multiple tabs are not a shared transaction coordinator.
- Existing data cannot supply earlier overwritten deliveries, exact past settings, acceptance timestamps, missing QA events or fully localized historical records. Legacy counts and original deadlines are preserved as available. Schema 2 is outside the supported import contract.
- A production backend is required for real authentication, tenant and file authorization, immutable records, background jobs, auditable payments and concurrent ledgers. Demo tax assumptions and payment fees need professional verification.

## Review and product decisions

Development branch `feature/functional-update-01`. Compare it to main and follow [the demo scenarios](DEMO_SCENARIOS.md). The pilot-refund retention policy, holiday list, default QA window, and internal escalation limit need Product Owner approval. Authorize any publication separately.
