# Order lifecycle

| Phase | Existing status or extension |
|---|---|
| Quote and urgency | `quote_pending` → `quote_sent` → `express_pending` when requested |
| Company purchase | Optional `approval_pending`; same-company approver can approve or decline |
| Demo payment | `awaiting_payment` → `paid_held` |
| Matching | `open_for_performers` → `accepted_by_performer` → `confirmed` |
| Work | `in_progress` → `qa_review` |
| Correction | `revision_requested` with internal/customer origin and separate counters |
| Acceptance | `client_review` → `approved`, with an optional `disputed` hold |
| Settlement | `split_done` → `payout_pending` → `completed` |
| Closure | `cancelled` before payment or `refunded` following the coordinator's full-refund decision |

Payment stores `agreedBrief` and `financialSnapshot`. Replacements and extensions keep the original delivery deadline. New events record actor, role, previous and next state, time and audience. Historical events retain their existing description. Unreleased delivery versions are only rendered to their author and the coordinator. Customers see released versions and the approved QA report. Preview escapes small text files and never interprets their contents as code.
