# SkillBridge business rules

The prototype follows the decisions approved on 14–15 Dec 2026 (model v10). The catalogue and calculations share [the model config](../js/model.js).

- Catalogue: 4 core categories and 1 pilot category, named by business result. Three popular tasks are shown on the first page.
- Price: preliminary ranges S 5,000–10,000 ₸, M 10,000–20,000 ₸, L 20,000–45,000 ₸. Minimum order 5,000 ₸. The performer offers a price inside the range. M always includes analysis and conclusions.
- Money: one service fee of 19.05% inside the client price, paid by the client. No commission is taken from the performer.
- Performer: civil-law contract with the client. Withholdings of 24.85% (pension 10%, medical insurance 2%, social contributions 5% of the amount after pension, income tax 10% of the remainder); rates to be verified. Example: 15,000 ₸ → 12,143 ₸ contract price → 9,125 ₸ on the card.
- SkillBridge is an intermediary: it prepares the contract, the act, the withholding calculation and the data for form 200.00. The client confirms, files and remains the tax agent.
- Guarantees: acceptance by the brief checklist within 3 working days, one free revision, refund on three grounds — the performer misses the deadline or refuses a paid task, the checklist is not met after the revision, or the client cancels a paid order before the work starts; an admin settles disputes. SkillBridge's liability for its own errors is limited to the full order price (to be confirmed by a lawyer).
- Performers: 18+, citizens of Kazakhstan or kandas (F-47), any city, access by a skill test per task category; access levels open S, then S and M, then S, M and L. Access is not paused by rating.
- The site is a demo prototype: no payment provider is connected and no IINs, contracts or acts are collected. Payment reserve and guaranteed payout belong to the platform stage.

## Order flow (B-10)

1. Brief with acceptance criteria; the task is posted without payment.
2. Performers with the required access level send offers with a price inside the range and a deadline; questions before hiring go to the order chat.
3. The client chooses an offer and confirms the simulated payment, appointing SkillBridge as authorised representative; the deadline runs from payment.
4. Work.
5. The result goes straight to the client: acceptance by the brief checklist within 3 working days, one free revision. An admin settles disputes: revision, refund or payout.
6. Closing: payout (simulated), sample contract, acts and withholding calculation, rating, "hire again" (at most 3 orders of one pair in a category within 60 days).

If the deadline is missed or the performer refuses a paid task, the client chooses a full refund or re-posting the task with priority: the reserve returns to the client, the previous performer no longer sees the task, and performers see it first with a priority tag. Without a choice within 48 hours the payment is refunded in full.

## Product depth (chat 7, 15 Dec 2026: T-09 … T-14)

Numbers in this section are pilot hypotheses kept in `js/model.js`; they are not part of financial model v10.

- **Checklist (T-11, T-12; B-10, B-17).** The checklist of an order is the standard items of its size plus the client's own criteria: one per line, up to 6, 5–200 characters. A criterion with a word of taste and neither a number nor a result format is refused at posting. At acceptance the client ticks every item; the result is accepted only when all are ticked. An unticked item leads to the revision or, when the free revision is used, to a dispute on that item. Automatic acceptance after 3 working days is recorded as such.
- **Refunds: three grounds (T-12 amends B-11 п. 4).** (1) The performer missed the deadline or refused a paid task: the client chooses a full refund or re-posting with priority (F-48); without a choice within 48 hours the payment is refunded in full. (2) The result fails the checklist after the revision: the admin decides in a dispute within 2 working days; a partial payment only if both sides agree. (3) The client cancels a paid order before the performer starts.
- **Step windows (T-12 replaces the values of T-10).** Offers: 12 h for S, 24 h for M, 48 h for L; then the client is told once and may extend the window. A performer can be chosen after the first offer; reminder 12/24/24 h after the window. Payment after the choice: 12 h for S, 24 h for M and L, then the choice is released and the offers are kept. There is no "start of work" window: it could be defeated by pressing "start".
- **Late result (T-14).** A result delivered after the deadline, before the client has chosen, goes to checklist acceptance; the missed-deadline mark stays for 90 days. An admin cannot send an undelivered or refused task to revision.
- **Repeat order (T-14).** The performer named in a repeat order sees it first for half of the offers window (6, 12 or 24 hours) and only when the performer's level opens that size; otherwise the order is open to everyone at once.
- **Level by history (T-14).** Ratings must come from at least as many orders as the rule requires companies (2 for level 2, 3 for level 3). An assignment for a level already reached is closed.
- **Exits.** A performer may withdraw an offer before payment and may refuse a paid task. A performer may once ask for up to 3 extra working days; the client decides before the deadline and an unanswered request expires at the deadline. The admin does not propose deadlines.
- **Access levels (T-09, T-12; within B-07).** The category test opens level 1 (size S). Level 2: 3 accepted tasks from 2 different companies with an average rating of 4.5 or higher. Level 3: 5 accepted tasks of size M or larger from 3 companies, rating 4.7 or higher. Or a level assignment of the next size checked by the admin against that size's checklist; after a decline the next attempt is possible in 14 days. A level is never lowered and access is never paused by rating. A refusal after payment, a missed deadline or a lost dispute closes the history path for 90 days. In the manual pilot orders are few, so levels open mostly through the assignment.
- **Active tasks.** At most 2 at one time for every performer, regardless of rating and level.
- **Repeat limit.** An order cancelled before the work started does not count toward the 3 orders of a pair in 60 days.
- **Contacts (T-11, T-12).** A chat message with a Kazakhstan mobile number, an e-mail, a profile link, a handle or an invitation to another channel is delivered with a note; nothing is blocked. Task content such as "ad report for Telegram" is not marked.
- **Pilot (T-13).** In the manual pilot the site takes no payment, so the work deadline runs from the client's written confirmation of the chosen offer; the client pays the performer after acceptance and the SkillBridge fee is invoiced separately. Payment windows, the refund before start and the reserve belong to the platform stage. The rules map shows for every rule how it runs in the pilot.
- **Pilot panel.** The admin finance page compares the base assumptions of model v10 with the facts of the demo session using the model formula; orders cancelled before the work started are outside the sample. Sales contacts are entered by hand.
- **Rules map.** `#/rules` is public: 17 rules, each with its decision code, the section of the site where it works, how it runs in the pilot and the reason; rules can be filtered by order step.
- **Not on the site (platform stage or outside the product):** identity checks of clients and performers, partial payment inside the site, real skill tests and level assignments written by the team.
