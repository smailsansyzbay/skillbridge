# Decisions

- Proposed DEMO promotion rule: hold one place per company for 15 minutes at checkout. A coordinator-classified full refund for platform delivery failure releases the place and restores eligibility, unless another paid case has already used eligibility. Successful paid cases and other refund reasons retain eligibility consumption. The release default is configurable and awaits Product Owner approval.
- The calendar uses Almaty weekdays and configured dates. The default holiday list is empty.
- Existing schema 3 delivery and QA history cannot be reconstructed after the former implementation overwrote it. The migrated current delivery remains available.
- Imported legacy combined revision counts are carried into the customer allowance because the original records cannot reliably distinguish the initiator.
- Employee cases require their fictionally assigned company manager to approve and pay. If the payable amount changes before payment, the amount returns for approval.
- Internal QA allows two returned corrections per case before escalation. QA operational target defaults to one working day. Both demo assumptions await Product Owner approval.
