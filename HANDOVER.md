# Handover

Review `feature/functional-update-01` against `main`. Run `node tests/smoke.test.cjs`, then open `index.html` in Chrome and follow [the scenarios](docs/DEMO_SCENARIOS.md).

Use a disposable browser profile or export demo JSON before testing migration. Import accepts schemas 3 and 4 and exports schema 4. The app snapshots prior schema 3 data on first load. The coordinator's JSON screen exposes export and restore. Main and Vercel should remain on the last approved release until this update is approved.

For 01.1, start with the draft and clarification walkthrough in [demo scenarios](docs/DEMO_SCENARIOS.md). Use two fictional companies to verify draft isolation. In the coordinator's existing order screen, compare queue totals with the associated orders and use a second DEMO checkout to check promotional holds. Review the [01.1 report](docs/FUNCTIONAL_UPDATE_01_1_REPORT.md) before publication.
