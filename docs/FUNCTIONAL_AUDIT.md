# Functional audit

> Historical implementation notes. For current pricing and lifecycle, see the repository’s business rules and model config. Archived screenshots reflect the build captured at the time.


Baseline main: `66fa46c`. The working tree was clean and `node tests/smoke.test.cjs` passed all four reported groups, including zero missing dictionary keys.

The static app delegates forms and role navigation to app.js, rendering to ui.js, transitions and finance calculations to data.js, catalog/assessment definitions to their existing modules, and persisted state to storage.js. Seeded and exported records are simulations. The browser owns the demo workspace and JSON; there is no server authorization or scheduled job.

| Area | Baseline | Gap |
|---|---|---|
| QA and delivery | Category checklists and qualification-based short QA | Shared correction allowance, delivery overwritten, no independent version history |
| Deadlines | Working-day helper and demo advance | Browser timezone, replacement resets deadline, payout clock starts at scheduling |
| Promotion | 25% on eligible first case | Registration order selects eligible accounts rather than payment order |
| Privacy | Owner/performer/coordinator views and escaped output | Open-case summaries need a separate boundary from private material; portfolio consent needs finer review |
| Data | Schema 3 local data, backups, JSON import/export | Older records need explicit compatibility and field-level validation |
| Operations | Existing order, QA, dispute and finance queues | SLA signals, approval workflow, action-linked notifications and projections need review |
