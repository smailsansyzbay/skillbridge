# SkillBridge business rules

The prototype follows the decisions approved on 14–15 Dec 2026 (model v10). The catalogue and calculations share [the model config](../js/model.js).

- Catalogue: 4 core categories and 1 pilot category, named by business result. Three popular tasks are shown on the first page.
- Price: preliminary ranges S 5,000–10,000 ₸, M 10,000–20,000 ₸, L 20,000–45,000 ₸. Minimum order 5,000 ₸. The performer offers a price inside the range. M always includes analysis and conclusions.
- Money: one service fee of 19.05% inside the client price, paid by the client. No commission is taken from the performer.
- Performer: civil-law contract with the client. Withholdings of 24.85% (pension 10%, medical insurance 2%, social contributions 5% of the amount after pension, income tax 10% of the remainder); rates to be verified. Example: 15,000 ₸ → 12,143 ₸ contract price → 9,125 ₸ on the card.
- SkillBridge is an intermediary: it prepares the contract, the act, the withholding calculation and the data for form 200.00. The client confirms, files and remains the tax agent.
- Guarantees: acceptance by the brief checklist within 3 working days, one free revision, refund if the deadline is missed or the checklist is not met after the revision; an admin settles disputes. SkillBridge's liability for its own errors is limited to the full order price (to be confirmed by a lawyer).
- Performers: 18+, anywhere in Kazakhstan, access by a skill test per task category; access levels open S, then S and M, then S, M and L. Access is not paused by rating.
- The site is a demo prototype: no payment provider is connected and no IINs, contracts or acts are collected. Payment reserve and guaranteed payout belong to the platform stage.

Still to be updated in the order flow: offers with price and deadline, choice of the performer by the client, removal of the reviewer and backup-performer steps, repeat-order limit.
