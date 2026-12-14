# SkillBridge demo walkthroughs

Use fictional data. The active definitions are in [the model config](../js/model.js) and [business rules](BUSINESS_RULES.md).

1. **Excel S.** Choose the Aigerim Coffee customer, open Excel in the catalog and create an S case with a one-sheet brief. Confirm the card demo payment and use the role handoff to the coordinator. Open the case. Switch to Aruzhan and accept the self-employed agreement. Return to the coordinator to confirm the application. Switch back to Aruzhan, start work and submit a file or result link. Approve all review criteria as coordinator, accept as customer, then record split and payout as coordinator. Compare the payment card, contract, rewards, finance and ledger.
2. **Catalog M.** Use the same process for product cards with the M scope. Arman is screened for this category. Check the mandatory fields and compare every card against the customer’s materials.
3. **Custom quote.** Select a category, create a custom case, quote it as coordinator and accept the quote as customer. The held total equals the quote. Continue with the same work, review, acceptance and payout steps.
4. **Failure routes.** Ask for the included revision, submit and review the next version, or open a dispute. For a failed correction or missed deadline, assign a backup and confirm the extension and single payout. When the team cannot deliver, record a full refund before settlement.
5. **Automatic acceptance.** Leave a reviewed order waiting for the customer. Use the coordinator’s demo clock control to advance the auto-acceptance window.
6. **Drafts and saved state.** Save an unfinished order, reload and resume it. Export the current JSON schema or save it to a file. Opening older local data keeps a backup and restores the new sample dataset in the existing language.
7. **AI Brief Builder.** As Aigerim Coffee, type a need into the dashboard card, for example “Найти 20 поставщиков упаковки в Алматы и собрать их цены”. Answer the questions, edit a criterion, try size S to see the scope check, then move to the order form and create the case. Also try an out-of-scope request (a tax return) and a request above every size (300 product cards). Check the AI/DEMO badge and the provenance line in the order details.

Run the smoke suite, `node tests/brief-builder.test.cjs` and the browser scripts under [tests](../tests). The package-flow script covers three interface languages, two viewport widths and direct routes when run against a local server with the SPA rewrite.
