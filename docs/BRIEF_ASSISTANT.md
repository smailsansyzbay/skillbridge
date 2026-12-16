# Brief assistant (template mode)

The client describes a need in plain words. The assistant matches one of the five catalogue categories of the team model (supplier and competitor prices; spreadsheets, price lists and report tables; product cards; client and supplier bases; texts: posts, an ad, a content plan or a commercial proposal), asks at most two short clarifying questions, and drafts a brief with a checklist of measurable acceptance items. The client edits everything, ticks one consent and publishes in the same assistant. The assistant never sets the price.

It works **by templates** (`js/brief-engine.js`): keyword classification, field extraction, standard checklist items per category and size, and a privacy guard that blocks e-mails, phone numbers, IINs, card numbers and passwords. Nothing is sent anywhere: the whole flow runs in the browser, and the site has no server code. The interface says "по шаблону" / "template-based"; it never says that AI works.

## Flow

1. **Describe.** Free text, 15–1,000 characters, checked by the privacy guard.
2. **Clarify.** Up to two questions for required fields (`SBBrief.required`); a close call offers two category alternatives. Out-of-scope work (licensed accounting and legal work, account access, academic work, fake reviews, on-site roles, software development) stops here with no order.
3. **Review.** Every field is editable. The size (S/M/L) comes from `SBBrief.validate`; the fixed package prices come from `js/model.js`. Scope above every catalogue size becomes a custom quote.
4. **Publish.** One consent (the documents were accepted with the profile), then the order is created with the brief, its checklist and the materials, at the fixed package price; the client pays it next and the platform assigns a student (team model).

«Заполнить вручную» opens the manual order form prefilled with the typed text.

## Files

| File | Role |
|---|---|
| `js/brief-engine.js` | Classification, extraction, questions, levels, template drafts, privacy guard, values handed to the order. Loaded on demand by `js/loader.js` the first time the assistant opens or an order form is sent. |
| `js/brief-assistant.js` | Interface, entry cards and flow. |
| `css/brief-builder.css` | Styles. |
| `tests/lib/engine.cjs` | Loads the browser engine into Node for the tests. |
| `tests/brief-builder.test.cjs`, `tests/brief-classify.test.cjs` | Engine and classifier corpus (Node). |
| `tests/brief-builder.browser.cjs` | Chrome walkthrough of the categories, edits and publishing. |

## History

Earlier builds carried a dormant serverless function that could call an LLM provider if a key was configured. The client never used it. It was removed in December 2026 together with the unused network code in the assistant, so the deployment is static only.
