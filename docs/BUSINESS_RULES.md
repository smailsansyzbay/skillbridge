# SkillBridge business rules

Since 16 Dec 2026 the prototype shows the numbers and rules of the team financial model (SkillBridge — 60-month model, three scenarios, v4; decision of Smail, project doc 64). Model v10 is no longer the source of figures. The catalogue and calculations share [the model config](../js/model.js). Since 16 Dec 2026 (decision of Smail, option B) the functions of the site follow the team model as well; where the team materials are silent, the site rule stays and is listed below.

- Packages: fixed prices S 7,500 ₸ (24 hours), M 12,500 ₸ (2–3 working days), L 35,000 ₸ (5 working days). No ranges and no bargaining. S — a first order and quick routine; M — a larger volume, comparison tables, reports; L — full catalogues, price collection, linked tables.
- Catalogue: the team's 18 tasks in five categories — supplier and competitor prices (competitor prices are data only: the business draws the conclusions), spreadsheets and price lists (report tables included), product cards, client and supplier bases (20 / 50 / 150 companies), texts (S: 3 posts or 1 ad; M: a content plan of 12 topics or a commercial proposal of 1–2 pages; no L task in the team catalogue). Marketing research with conclusions and bookkeeping are not offered.
- Money: platform commission 20% of the price; the student receives 80%. The client pays nothing on top. On the platform the card payment through Freedom Pay is held until acceptance and then split 80 / 20 (platform stage, not confirmed by the provider).
- Performers: students 18+, self-employed (OKED 82990), a skill test per category. The platform withholds their 4% social payments from their 80%. The amount after the 4% is not shown until the team confirms the wording (the model and the slides show 6,000 / 10,000 / 28,000 ₸).
- Documents: the client receives a contract, an act and an invoice from the platform (samples on the site).
- Guarantees: one free revision; a missed deadline or a failed quality check means a full refund; acceptance by the brief checklist within 3 working days.
- Unit economics (sheet «Cost per task», base scenario): acquiring 2.5% of the payment, payout 0.7% of the student's 80%, simplified tax 3% of the whole order, refunds on 3% of orders. Contribution per task after refunds: S 1,009 ₸, M 1,681 ₸, L 4,706 ₸; average order 15,682 ₸ leaves 2,109 ₸. Break-even with all costs: 345 orders and 182 clients a month; payback in month 23; NPV over 5 years at 25.75% — 21.6 M ₸; initial capital 3,811,536 ₸ (7 founders). Pilot: 2 months, 10 businesses, 15 orders; paid orders so far — 0.
- The site is a demo prototype: no payment provider is connected and no IINs, contracts or acts are collected; personal data are to be stored on a server in Kazakhstan at the platform stage.

### Where the team materials are silent (site rules kept, to confirm with the team)

- The package deadline runs from the moment a student is assigned (the materials do not say from when).
- A student may refuse an assigned task before delivery; the platform then assigns another student and the payment stays held (slide 41 names replacing a student, not the rule).
- Windows: team check up to 1 working day, client acceptance 3 working days, dispute decision 2 working days, refund choice after a missed deadline 2 working days (then automatic). A student may once ask for up to 3 extra working days; the client decides.
- At most 2 active tasks per student.
- A custom size: the admin proposes S, M or L for a task outside the catalogue sizes; the price is that package price.
- Citizenship: citizens of Kazakhstan and kandas (work permits of other statuses need a separate review).
- Prices M sets no item count (the team names 10 suppliers' quotes or 5 competitors); content has no L package.
- The category tests of the new categories (bases, texts) are DEMO questions written for the site, not the team's tests.
- The amount after the 4% is not shown until the team confirms the wording.

## Order flow (team model: slides 13, 24, 77; since 16 Dec 2026)

1. Brief with acceptance criteria and a package (S, M or L) at its fixed price.
2. The client pays the package price (simulated); the money is held. A company employee's purchase is approved and paid by the director. Before payment the order can be cancelled; after payment it cannot.
3. The platform assigns a student who passed the test of the category (the admin picks from the list of tested, available students with their record in the category; the client may ask for the same student again). The package deadline runs from the assignment.
4. Work; questions go to the order chat.
5. The team checks every result before it is released (sheet «Assumptions»). Failed check → full refund, no payout. Passed → client acceptance by the brief checklist within 3 working days, one free revision (checked by the team again); after the revision a dispute on the same checklist item goes to the admin: payout or refund.
6. Closing: payout of 80% (simulated), sample contract, invoice and act from the platform, rating, "hire again" — a new order asking for the same student, without a limit.

A missed deadline means a full refund and no payout (slide 77, sheet «Assumptions»); the client takes it or it is made automatically after 2 working days. There is no re-posting. A student who refuses an assigned task is replaced by another student; the payment stays held.

The team model takes card payments through Freedom Pay with the money held until acceptance; on the demo site every payment is simulated.

## Product depth (chat 7, 15 Dec 2026: T-09 … T-15)

Numbers in this section are pilot hypotheses kept in `js/model.js`; they are not part of the team financial model. T-15 revised T-10 … T-14 after five independent reviews (business, design, engineering, testing, product).

- **Checklist (T-11, T-12; B-10, B-17).** The checklist of an order is the standard items of its size plus the client's own criteria: one per line, up to 6, 5–200 characters. A criterion with a word of taste and neither a number nor a result format is refused at posting. At acceptance the client ticks every item; the result is accepted only when all are ticked. An unticked item leads to the revision. Automatic acceptance after 3 working days is recorded as such.
- **Revision and dispute (T-15).** The free revision names one checklist item and has its own deadline of 2 working days (never earlier than the current deadline). A dispute can be opened only after the revision and continues the same item; the admin decides within 2 working days: payout or refund; a partial payment only if both sides agree. A missed revision deadline is a missed deadline.
- **Refunds: three cases (team model).** (1) Missed deadline — full refund, no payout. (2) The result fails the team check — full refund, no payout. (3) The result fails the checklist after the revision — the admin decides the dispute. A paid order cannot be cancelled. (F-48 re-posting is removed: the team model refunds.)
- **Step windows in working days (site rules).** Team check: 1 working day. Client acceptance: 3 working days. Dispute decision: 2. Refund after a missed deadline: 2, then automatic. A window opened on a day off starts at 09:00 Almaty time of the next working day. Public holidays of Kazakhstan are not working days. There are no offer, choice or payment windows: the client pays first, the platform assigns.
- **Late result.** A result delivered after the deadline goes through the team check and checklist acceptance; the client keeps the full refund until the result is accepted. The missed-deadline mark stays for 90 days and is visible to the admin in the assignment list.
- **Exits.** A student may refuse an assigned task before delivery: the platform assigns another student. A student may once ask for up to 3 extra working days; the client decides before the deadline and an unanswered request expires at the deadline. The admin does not propose deadlines; the admin assigns students.
- **No access levels (team model, slide 83).** The category test and the practical answer checked by the admin open every package of the category: S, M and L. The rating, accepted tasks and deadlines are shown in the assignment list.
- **Active tasks.** At most 2 at one time for every student, regardless of rating.
- **Repeat order (slide 77).** "Hire again" creates a new order asking for the same student; the admin sees the request when assigning. No limit.
- **Contacts and personal data (T-11, T-15).** A chat message with a Kazakhstan mobile number, an e-mail, a profile link, a handle or an invitation to another channel is delivered with a note; nothing is blocked. The order form refuses a brief with a phone number, an IIN, an e-mail or a password, like the brief assistant.
- **Pilot (T-13).** See the order flow above. The rules map shows for every rule how it runs in the pilot, including what the pilot cannot give: a payment guarantee, automatic acceptance, a refund.
- **Pilot panel.** The admin finance page compares the base scenario of the team model with the facts of the demo session, shows the price of orders against the package price and the payback against the target of month 24. The unit-economics table ends with the workbook rows: lost on refunds and left to the platform (1,009 / 1,681 / 4,706 ₸).
- **Rules map.** `#/rules` is public: 17 rules, each with its decision code, the section of the site where it works, how it runs in the pilot and the reason; rules can be filtered by order step. Three states: works in the demo, mechanics work while the team writes the content, shown as a sample.
- **Revision scope (T-16).** A revision is always inside the brief and names one checklist item. A new requirement is a new order; the revision form offers no other type.
- **History (T-16).** Every history line names what happened and who did it in the interface language; the stored event keeps its action.
- **Needs your action (T-16).** The dashboard of every role starts with the orders where it is that user's move, built from the same rule as the strip on the order page; the orders that wait for other parties are listed beside it.
- **What the model does not know yet (T-16).** `#/about` shows four open questions with figures from the team model and the pilot plan: whether clients pay the package prices, how often they return (1.9 orders a month, break-even 345 orders, payback in month 23), refunds (3% of orders, a pilot hypothesis) and how payment will work (Freedom Pay, not confirmed).
- **Corporate purchase (T-16).** While a company order waits for approval or payment, the move belongs to the person who can approve and pay (the director); the employee who posted it sees it as waiting.
- **Time left (T-16).** Step timers print working days on the same calendar as the deadlines (weekends and holidays skipped); on the last day they print hours.
- **Acceptance (T-16).** The acceptance dialog ties the checklist to the payout: one segment per criterion beside the amount for the performer's card; the accept button unlocks when every item is ticked and the note spells out the split of the order's price. A closed order ends with its receipt (paid, 20% commission, 80% to the student; for a refund: returned amount and 0 ₸ to the student). All figures are the order's own split by the team model, DEMO.
- **Presentation mode (T-17, team flow).** `?show=1` or the "5-minute tour" button: one prepared order in seven steps (price and amount on the card; client: brief and payment; the platform assigns a student; the student's payout; team check and acceptance that opens the payout; receipt of the closed order; what we do not know yet). Each step sets the role, page and order state itself; paying, assigning or accepting by hand moves the tour on; any step opens from the bar. The visitor's own demo data is kept aside and restored on exit. All data is DEMO.
- **Audience wording (R-12, R-13).** The client is defined by recurring small digital tasks; "Almaty firms of 2–50 staff" is where sales start. Performers: citizens of Kazakhstan and kandas 18+ who passed a test; main focus on students.
- **Personal data in an order (T-17).** The refusal of phone numbers, IINs, e-mails, messenger links and passwords now covers every text field of the order form, including the task parameters.
- **Student payout.** After the assignment the student's order page shows the package price and the payout: 80% of it.
- **Payout lines (team model).** The payout is 80% of the package price; the 4% self-employed social payments are named without a sum until the team confirms the wording.
- **Dialogs (T-17).** The action row of every dialog stays on screen while the body scrolls; a dialog opens at its top. A field with personal data is opened and marked even inside a folded section.
- **Tour details (T-17).** A double click on Next moves one step; the kept data of the visitor returns on exit or on the next ordinary visit if the tab was closed mid-tour.
- **Corporate purchase messages (T-17).** After posting an order an employee is told that the manager approves and pays the purchase; a declined purchase is named as such on the order.
- **Final round 2 (T-18).** Interface only; no rule or number changed. Phones get a bottom tab bar and an order page in four tabs (task, messages, money, history) with the price or payout in one line at the top; desktop keeps the money rail beside the tabs. Dashboards show the money figures of the role; notifications are a feed by day; the skill passport is a card with the performer's figures; admin orders are filtered by queue chips. The refund choice is worded as "full refund or pass the task to another performer" (same rule as F-48). The tour has presenter notes (key N) and rebuilds itself after a change of language. Personal-data check also catches phone numbers typed digit by digit and messenger handles. Message times use Almaty time, as order dates do. The full skill-test bank loads when a test is opened (or when the browser is idle).
- **Not on the site (platform stage or outside the product):** identity checks of clients and performers, partial payment inside the site, real skill tests written by the team.
