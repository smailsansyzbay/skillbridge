# SkillBridge business rules

The prototype follows the decisions approved on 14–15 Dec 2026 (model v10). The catalogue and calculations share [the model config](../js/model.js).

- Catalogue: 4 core categories and 1 pilot category, named by business result. Three popular tasks are shown on the first page.
- Price: preliminary ranges S 5,000–10,000 ₸, M 10,000–20,000 ₸, L 20,000–45,000 ₸. Minimum order 5,000 ₸. The performer offers a price inside the range. M always includes analysis and conclusions.
- Money: one service fee of 19.05% inside the client price, paid by the client. No commission is taken from the performer.
- Performer: civil-law contract with the client. Withholdings of 24.85% (pension 10%, medical insurance 2%, social contributions 5% of the amount after pension, income tax 10% of the remainder); rates to be verified. Example: 15,000 ₸ → 12,143 ₸ contract price → 9,125 ₸ on the card.
- SkillBridge is an intermediary: it prepares the contract, the act, the withholding calculation and the data for form 200.00. The client confirms, files and remains the tax agent.
- Guarantees: acceptance by the brief checklist within 3 working days, one free revision, a refund in two cases (B-11) — the performer does not deliver (misses the deadline or refuses a paid task), or the result fails the checklist after the revision; an admin settles disputes. SkillBridge's liability for its own errors is limited to the full order price (to be confirmed by a lawyer).
- Performers: 18+, citizens of Kazakhstan or kandas (F-47), any city, access by a skill test per task category; access levels open S, then S and M, then S, M and L. Access is not paused by rating.
- The site is a demo prototype: no payment provider is connected and no IINs, contracts or acts are collected. Payment reserve and guaranteed payout belong to the platform stage.

## Order flow (B-10)

1. Brief with acceptance criteria; the task is posted without payment.
2. Performers with the required access level send offers with a price inside the range and a deadline; questions before hiring go to the order chat.
3. The client chooses an offer and confirms the simulated payment, appointing SkillBridge as authorised representative. Work starts at payment and the deadline runs from it.
4. Work.
5. The result goes straight to the client: acceptance by the brief checklist within 3 working days, one free revision. After the revision a dispute on the same checklist item goes to the admin: payout or refund.
6. Closing: payout (simulated), sample contract, acts and withholding calculation, rating, "hire again" (at most 3 orders of one pair in a category within 60 days).

If the deadline is missed or the performer refuses a paid task, the client has 2 working days to choose a full refund or re-posting the task with priority: the reserve returns to the client, the previous performer no longer sees the task, and performers see it first with a priority tag. A result delivered late may still be accepted by the checklist. With no choice, a delivered result goes to normal acceptance and an undelivered order is refunded in full.

In the manual pilot the site takes no payment: the work deadline runs from the client's written confirmation of the chosen offer, the client pays the performer after acceptance and the fee is invoiced separately (T-13). The performer carries the risk of non-payment until the platform stage.

## Product depth (chat 7, 15 Dec 2026: T-09 … T-15)

Numbers in this section are pilot hypotheses kept in `js/model.js`; they are not part of financial model v10. T-15 revised T-10 … T-14 after five independent reviews (business, design, engineering, testing, product).

- **Checklist (T-11, T-12; B-10, B-17).** The checklist of an order is the standard items of its size plus the client's own criteria: one per line, up to 6, 5–200 characters. A criterion with a word of taste and neither a number nor a result format is refused at posting. At acceptance the client ticks every item; the result is accepted only when all are ticked. An unticked item leads to the revision. Automatic acceptance after 3 working days is recorded as such.
- **Revision and dispute (T-15).** The free revision names one checklist item and has its own deadline of 2 working days (never earlier than the current deadline). A dispute can be opened only after the revision and continues the same item; the admin decides within 2 working days: payout or refund; a partial payment only if both sides agree. A missed revision deadline is a missed deadline.
- **Refunds: two cases (B-11 п. 4, restored by T-15).** (1) The performer does not deliver: missed deadline or refusal — the client chooses (F-48). (2) The result fails the checklist after the revision — the admin decides. A paid order cannot be cancelled: work starts at payment.
- **Step windows in working days (T-15 replaces the hours of T-10 and T-12).** Offers: 1 working day for S and M, 2 for L; then the client is told once and may extend the window. A performer can be chosen after the first offer; reminder 1 working day after the window. Payment: 1 working day after the choice, then the choice is released and the offers are kept. The client's choice after a failure: 2 working days. A window opened on a day off starts at 09:00 Almaty time of the next working day. Public holidays of Kazakhstan are not working days.
- **Late result (T-14, T-15).** A result delivered after the deadline goes to checklist acceptance and the client keeps the choice of a refund or re-posting until the result is accepted; the missed-deadline mark stays for 90 days and is visible to clients in the offer comparison.
- **Exits.** A performer may withdraw an offer before payment and may refuse a paid task. A performer may once ask for up to 3 extra working days; the client decides before the deadline and an unanswered request expires at the deadline. The admin does not propose deadlines and does not assign performers.
- **Access levels (T-09, T-12, T-14; within B-07).** The category test opens level 1 (size S). Level 2: 3 accepted tasks from 2 different companies with an average rating of 4.5 or higher, rated by at least 2 orders. Level 3: 5 accepted tasks of size M or larger from 3 companies, rating 4.7 or higher. Or a level assignment of the next size checked by the admin against that size's checklist; after a decline the next attempt is possible in 14 days. A level is never lowered and access is never paused by rating. In the manual pilot orders are few, so levels open through the assignment; the history rule belongs to the platform stage. The tests and assignments themselves are written by the team before the pilot: the site shows the mechanics.
- **Active tasks.** At most 2 at one time for every performer, regardless of rating and level.
- **Repeat order (F-10, T-14).** At most 3 orders of a pair in a category in 60 days; a lawyer must confirm the number. The performer named in a repeat order sees it first for 12 hours and only when the performer's level opens that size.
- **Contacts and personal data (T-11, T-15).** A chat message with a Kazakhstan mobile number, an e-mail, a profile link, a handle or an invitation to another channel is delivered with a note; nothing is blocked. The order form refuses a brief with a phone number, an IIN, an e-mail or a password, like the brief assistant.
- **Pilot (T-13).** See the order flow above. The rules map shows for every rule how it runs in the pilot, including what the pilot cannot give: a payment guarantee, automatic acceptance, a refund.
- **Pilot panel.** The admin finance page compares the base assumptions of model v10 with the facts of the demo session using the model formula, shows the price of orders against the midpoint of their range (the model prices every order at the midpoint) and the pilot gate against the base value. The unit-economics table ends with the workbook rows: lost on refunds, dispute time, left to the platform (890 / 2,022 / 4,618 ₸).
- **Rules map.** `#/rules` is public: 17 rules, each with its decision code, the section of the site where it works, how it runs in the pilot and the reason; rules can be filtered by order step. Three states: works in the demo, mechanics work while the team writes the content, shown as a sample.
- **Revision scope (T-16).** A revision is always inside the brief and names one checklist item. A new requirement is a new order; the revision form offers no other type.
- **History (T-16).** Every history line names what happened and who did it in the interface language; the stored event keeps its action.
- **Needs your action (T-16).** The dashboard of every role starts with the orders where it is that user's move, built from the same rule as the strip on the order page; the orders that wait for other parties are listed beside it.
- **What the model does not know yet (T-16).** `#/about` shows four open questions with figures from model v10 and the pilot plan: the price inside the range (an S order at the 5,000 ₸ floor leaves 512 ₸ against 890 ₸ at the midpoint, same formula as the workbook rows), the client gate (20,129 ₸ needed, 9,738 ₸ on base assumptions), the assumed shares of disputes and refunds, and the non-payment risk carried by the performer in the pilot. Nothing in model v10 changes.
- **Not on the site (platform stage or outside the product):** identity checks of clients and performers, partial payment inside the site, real skill tests and level assignments written by the team.
