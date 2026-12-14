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

## Order flow (B-10)

1. Brief with acceptance criteria; the task is posted without payment.
2. Performers with the required access level send offers with a price inside the range and a deadline; questions before hiring go to the order chat.
3. The client chooses an offer and confirms the simulated payment, appointing SkillBridge as authorised representative; the deadline runs from payment.
4. Work.
5. The result goes straight to the client: acceptance by the brief checklist within 3 working days, one free revision. An admin settles disputes: revision, refund or payout.
6. Closing: payout (simulated), sample contract, acts and withholding calculation, rating, "hire again" (at most 3 orders of one pair in a category within 60 days).

If the deadline is missed the client chooses a full refund or re-posting the task with priority: the reserve returns to the client, the previous performer no longer sees the task, and performers see it first with a priority tag.
