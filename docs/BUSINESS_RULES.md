# SkillBridge business rules

The current prototype follows the defence deck *SkillBridge v8.1 Finance r2*, particularly pages 106, 107 and 125, and the Financial Model worksheet *Прайс v3*. The catalog and calculations share [the model config](../js/model.js).

- SMEs in Almaty can order a fixed-price S, M or L case. The catalog price is the entire customer payment. A coordinator can quote custom work, including urgent work when a specialist and reviewer are free.
- The customer pays before work starts. Simulated Freedom Pay card checkout or a demo invoice holds the amount. The platform is an agent and records its commission as revenue. Total case value is a memorandum GMV figure.
- Screened, self-employed specialists accept or decline case terms. SkillBridge withholds and remits the configured social payment on their behalf. The split and payout happen after acceptance, according to the configured working-day window.
- The brief is fixed at payment. The first in-scope mismatch is corrected and reviewed again within the included revision allowance. If correction fails or the deadline is missed, a backup specialist can fulfil the case, with the additional time defined in the model. The original specialist receives no payout.
- New requirements are a new paid case. A coordinator can approve a full refund before settlement only when SkillBridge cannot deliver. The original held amount is returned; the provider acceptance cost remains recorded.
- Rating and active-case thresholds are in the model config. The prototype retains category tests, practical approval, NDA, review feedback and local portfolio consent.
- The interface simulates payment, withholding, documents and quality decisions. No bank or government system is connected.
- AI Brief Builder drafts a brief from the customer's own words. It suggests a service, questions, field values and acceptance criteria; the catalog sets the size and price; the customer reviews every field and submits the existing order form. Platform criteria stay locked. Out-of-scope work is refused. Without AI the same flow runs as a labelled DEMO template. See [AI Brief Builder](AI_BRIEF_BUILDER.md).
