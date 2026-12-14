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

## Product depth (chat 7, 15 Dec 2026: T-09, T-10, T-11)

Numbers in this section are pilot hypotheses kept in `js/model.js`; they are not part of financial model v10.

- **Access levels (T-09, within B-07).** The category test opens level 1 (size S). Level 2 (S and M): 3 accepted tasks in the category from 2 different companies with an average rating of 4.5 or higher. Level 3 (S, M, L): 5 accepted tasks of size M or larger from 3 companies with a rating of 4.7 or higher. The second way, and the only one at launch, is a level assignment of the next size that the admin checks against that size's checklist. A level is never lowered and access is never paused by rating; a lost dispute, a missed deadline or a refusal after payment closes the history path, so the next level opens only through an assignment. In categories that start at level 2 (competitor analysis, reports) level 2 opens through the assignment.
- **Active tasks.** One at a time at level 1, two at levels 2 and 3 (by the highest level). The old rating thresholds and the "verified" status are removed.
- **Step windows (T-10, within B-10).** Offers: 24 h for S, 48 h for M, 72 h for L; then the client is told once and may extend the window. Choice: reminder after 48 h. Payment after the choice: 24 h, then the choice is released and the performer is free (offers are kept). Start of work: 24 h after payment and no later than half of the time to the deadline.
- **Exits (T-10).** A performer may withdraw an offer before payment. After payment the client may cancel with a full refund until the work starts. A performer may refuse a paid task; a refusal, a late start and a missed deadline all give the client the same choice as F-48: a full refund or re-posting with priority. A performer may once ask for up to 3 extra working days; the client decides and a refusal keeps the deadline.
- **Checklist acceptance (T-11, within B-10 and B-11).** The client ticks every item of the brief checklist; the result is accepted only when all are ticked. An unticked item leads to the revision (or, when the free revision is used, to a dispute) for that item. Automatic acceptance after 3 working days is recorded as such. Words of taste in the acceptance field of the brief are flagged, not blocked.
- **Contacts (T-11).** A chat message with a phone number, an e-mail or a messenger link is delivered with a note; nothing is blocked.
- **Pilot panel (T-11).** The admin finance page compares the base assumptions of model v10 with the facts of the demo session using the model formula for the contribution per order. Sales contacts are entered by hand.
- **Rules map.** `#/rules` lists every rule with its decision code, the section of the site where it works and the reason; the page is public.
