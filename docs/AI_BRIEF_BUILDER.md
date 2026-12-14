# AI Brief Builder

The customer describes a need in plain words. The assistant matches a catalog service, asks at most four short questions, drafts a brief with measurable acceptance criteria, and hands the confirmed brief to the existing order form. The customer edits everything. The assistant never sets the price, never ticks the order conditions and never publishes an order.

## Flow

1. **Describe.** Free text, 15–1,000 characters. A privacy guard in the browser and on the server blocks e-mails, phone numbers, IINs, card numbers and passwords.
2. **Analyse (AI call 1).** Service, extracted parameters and up to three AI questions. Questions for required fields come from code (`SBBrief.required`), not from the model.
3. **Clarify.** The customer answers and can change the service. Out-of-scope work (licensed accounting and legal work, account access, academic work, fake reviews, on-site roles, software development) stops here with no order.
4. **Compose (AI call 2).** Title, description, deliverable, field values, 3–5 criteria, assumptions. The customer's own answers always override the model's values.
5. **Review.** Every field is editable. The size (S/M/L) is computed by `SBBrief.validate`; prices come from `js/model.js`. Platform criteria are locked; customer criteria are labelled “AI-suggested”, “template” or “yours”. Scope above every catalog size turns the case into a custom quote.
6. **Handoff.** A private draft (`SBData.saveDraft`) opens the existing order form with the fields filled in and every condition unticked. The order stores `briefAssist` (mode, model, edited, number of criteria) as provenance.

At most two AI calls per brief, enforced on the server by a signed session token and a one-time compose slot.

## DEMO mode

When AI is unavailable (no key, no durable limits, provider error, timeout, rate limit, budget used up, `file://`), the same flow runs on rule-based templates (`js/brief-engine.js`). The badge reads **DEMO · template, not AI** and the order banner says so. `?ai=demo` forces DEMO mode for rehearsals; the header switch toggles it when AI is online.

## Files

| File | Role |
|---|---|
| `js/brief-engine.js` | Shared logic: classification, extraction, questions, levels, demo drafts, AI output normalisation, privacy guard, handoff values. Used by the browser and the server. |
| `js/brief-assistant.js` | Interface, entry cards, flow, network calls, fallback. |
| `css/brief-builder.css` | Styles (green and white SkillBridge palette, 390 px layout, reduced motion). |
| `api/brief.js` | Vercel function: `GET` availability, `POST` analyse/compose. |
| `api/_lib/*.cjs` | Engine loader, prompts and JSON schemas, Claude call, limits and sessions. |
| `tools/dev-server.cjs` | Local preview of the site and the function. |
| `tests/brief-builder.test.cjs` | Engine, schemas, endpoint, limits and sessions (CI, no key). |
| `tests/brief-builder.browser.cjs` | Chrome walkthrough of all categories, edits and handoff. |

## Claude API

- Model `claude-haiku-5-5` (change with `BRIEF_MODEL`), `output_config.format` = JSON schema (structured outputs), `output_config.effort` = `low`, thinking disabled on Haiku, `max_tokens` 1,400. Sonnet or Opus run with adaptive thinking, so with `BRIEF_MODEL` set to them raise `BRIEF_MAX_TOKENS` (for example to 3,000) and the budget, or answers may end as `incomplete`.
- Schemas list every key with `additionalProperties: false`; the server and the browser normalise again: only known services and fields, digits for numbers, length limits, at most three AI questions and five criteria.
- `stop_reason` `refusal` or `max_tokens`, invalid JSON, HTTP errors and timeouts (11 s on the server, 16–18 s in the browser) return an error code; the browser continues in DEMO mode.
- The customer text is wrapped in data tags; the prompt tells the model to ignore instructions inside them.

## Cost and abuse protection

| Layer | Default | Variable |
|---|---|---|
| Calls per IP per 10 minutes | 12 | `BRIEF_IP_LIMIT_10MIN` |
| Calls per IP per day | 40 | `BRIEF_IP_LIMIT_DAY` |
| Calls per day, whole site | 300 | `BRIEF_DAILY_CALL_LIMIT` |
| Monthly budget, whole site | $3 | `BRIEF_MONTHLY_BUDGET_USD` |
| AI calls per brief | 2 | fixed |
| Request body | 8 KB | fixed |

A value of `0` blocks AI calls for that layer (it never means unlimited); `BRIEF_MONTHLY_BUDGET_USD=0` switches AI off. Each call reserves its worst-case cost before the request and settles to the real `usage` afterwards; a timed-out call keeps its full reservation, because the provider may still bill it. Counters live in Upstash Redis (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, or the `KV_REST_API_*` pair from the Vercel Marketplace). **On Vercel, AI is off without this store (fail closed)**; a store outage also stops AI calls. The in-memory store is for local development, or for a preview when `BRIEF_ALLOW_MEMORY_LIMITS=1` is set on purpose. Also set a spend limit in the Claude Console as the final cap.

The `Origin` check only stops other websites from calling the endpoint from a visitor's browser; a script can send any header, so the real protection is the IP, daily and budget limits above. `POST` only with JSON, `Cache-Control: no-store`, IPs stored only as salted hashes. Logs hold the stage, error code and duration, never the request text or model output.

Estimated cost with Haiku 5.5 ($0.10 input / $0.50 output per million tokens): about $0.001–0.002 per brief.

## Setup (owner)

1. Claude Console: create an API key, buy credits (minimum $5), set a monthly spend limit.
2. Vercel → Storage / Marketplace: add an Upstash Redis database to the project (free plan is enough for a demo).
3. Vercel → Settings → Environment Variables (Production, and Preview if wanted): `ANTHROPIC_API_KEY`; optional `BRIEF_SESSION_SECRET` (32+ random characters) and the limits above.
4. Redeploy. `GET /api/brief` returns `{"ai":"online"}` when everything is ready.

Never commit keys: `.env*` is ignored. Test with fictional data only.

## Local preview

```
node tools/dev-server.cjs                         # DEMO mode
BRIEF_FAKE_PROVIDER=1 node tools/dev-server.cjs   # full AI path with a local test double, no key
ANTHROPIC_API_KEY=... node tools/dev-server.cjs   # real Claude API, in-memory limits
```

The test double is disabled on Vercel.

## Defence rehearsal

- Day before: check credits and `GET /api/brief`; run one brief per category in RU, KZ and EN.
- Rehearse once with `?ai=demo` and once with the key removed: the flow must still finish.
- Keep the manual form one click away (“Fill in manually”).
- Limitation to state openly: the request text goes to the AI provider outside Kazakhstan; production would need a data-residency review (see research R07).
