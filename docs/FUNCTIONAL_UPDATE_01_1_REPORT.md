# Functional Update 01.1 acceptance report

Baseline: `1f53e1b`. Development branch: `feature/functional-update-01`. Main and Vercel are outside the release scope.

| Feature | Result | Code |
|---|---|---|
| Persistent drafts | Auto-save, explicit save, resume, edit, duplicate, confirmed deletion, one-time conversion and owner isolation | app.js, data.js, storage.js, ui.js |
| Clarification | Individual answers, editable brief and category scope, history, notifications, coordinator approval and payment gate | app.js, data.js, messages.js, storage.js, ui.js |
| Operations | Existing coordinator Orders page with 17 computed queues, status and category filters, keyword search, deadline/date sort, next actor and direct order actions | data.js, app.js, ui.js |
| Promotion | One company reservation, 15-minute expiry, ledger-independent event history and release on qualifying full DEMO refund | data.js, seed.js, storage.js, app.js |
| Deadlines and QA | Almaty working calendar and explicit calendar-hour helper; two internal corrections and one independent customer revision | data.js, seed.js, ui.js |

## Fixed defects

Incomplete forms previously disappeared on navigation. Coordinator clarification was one-way, and the paid-order path lacked a return-and-resubmit gate. The coordinator's former generic list could not isolate these operational queues. Refunds previously consumed promotion eligibility permanently. Each of these paths has a regression check. The code changes are listed in the table above. README-adjacent handover, decisions, tasks and demo documentation supply release context.

The new collections and order fields extend schema 4. Previous schema 3 and schema 4 JSON remains readable. Drafts are separate from orders, payments and analytics. The original price and paid scope remain attached to the transaction after refund or replacement.

## Verification

- `node tests/smoke.test.cjs` passed all baseline and new groups, including drafts after reload, owner access, duplicate conversion, clarification gates, promotion capacity and release, QA escalation, calendar days and queue counts. Audited localization keys had zero omissions.
- Enhanced coverage is part of the existing suite. No extra runtime dependencies were added.

## Browser and viewport verification

Chrome exercised Standard, Custom + Express, corporate approval, performer acceptance and delivery, QA and the third delivery version, replacement, refund, automatic acceptance, documents, renewal of the existing role routes, and key KZ/EN screens. The new flows covered draft auto-save, copy, confirmed deletion, restoration and conversion, plus coordinator question, customer answer, approval and checkout. A separate Chrome reload confirmed persistence and showed another demo company could not access the draft.

At **360, 390, 430, 768 and 1440 px**, the three role sidebars opened all their routes without document-level horizontal overflow. At each width, checks covered catalog/service details, Smart Brief Builder, saved draft, checkout, clarification form, corporate decision control, order details and tracker, opened CSV result, Quality Report context, revision and dispute dialogs, documents and coordinator queue filtering. Financial, messaging, notification, opportunity and profile routes were included. The Skill Passport was also checked at 390 px. The viewport pass verified route and form rendering and selected control geometry. The destructive and payment flows were exercised on desktop rather than repeated at every width.

## P1–P18 and finance

The approved tariffs, 20% commission, 5% fee, 30% Express surcharge and Financial Model v6 remain in force. Existing scenario coverage still exercises catalog, qualification, QA, payout, documents, confidentiality boundaries, replacement, repeat cases, Express, pilot and finance. The refund and pilot descriptions reflect the proposed reservation and release rule. Financial and contractual flows remain simulations.

| Commitment | Reviewed behavior |
|---|---|
| P1, P5, P13, P14, P16, P17 | Finance model and current DEMO ledger remain separate. Promotion history is separate from the immutable quote and ledger. Working-day payout target still starts on acceptance. |
| P2, P9, P10, P12 | Standard/custom/Express deadlines use the existing calendar or explicit calendar hours. Replacement and clarification preserve agreed paid scope. |
| P3, P4 | Separate QA correction counts, category qualification, short checklist for qualifying performers and escalation after the configured internal limit. |
| P6, P11 | Performer profile, consent-controlled public samples, repeat order and preferred specialist routing remain in place. |
| P7, P8 | Existing DEMO document samples and confidentiality rules remain in place. Draft and clarification access use the owning account, with coordinator access restricted to submitted cases. |
| P15, P18 | Existing team description, five categories and fixed tier definitions remain in place. |

## Limits and Product Owner decisions

- Browser local storage supports a single running demo instance. Cross-tab guarantees, server-side authentication, encrypted storage, bank integration and real notifications require a backend. Use fictional information and files.
- An official holiday list was not supplied. The configurable default excludes weekends and uses no assumed holidays.
- Proposed policy decisions include the 15-minute reservation, platform-failure release, two internal corrections and QA target. See [DECISIONS.md](../DECISIONS.md).

For independent review, check out the branch, run the smoke suite, open `index.html` in a fresh Chrome profile and follow [the scenarios](DEMO_SCENARIOS.md).

## Git verification

Implementation commit: `4d332f2670246edccd784d4fc05bf793fae0709e`. Main remained at `66fa46c`. The feature worktree was clean after the documentation commit. No remote push, merge or deployment was made.
