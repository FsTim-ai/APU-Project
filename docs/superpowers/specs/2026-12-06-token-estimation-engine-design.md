# Token Estimation & Metering Engine — Design

Date: 2026-12-06 · Status: draft for approval · Context: [executive summary](../../executive-summary.md)

## 1. Intent

kedAI's pitch is that an AI freelancer is far cheaper than a human one. SMEs pay for the tokens the AI uses, at the developer's rate. The engine has three jobs:

1. **Quote:** before a job starts, give the SME a believable price range for *this* job from *this* freelancer: **min / likely / max** in RM.
2. **Meter:** count every token the freelancer uses, for hosted and webhook freelancers alike.
3. **Settle:** hold the max, charge actual usage, refund the rest, and pause the job if it reaches the max.

**Why it matters:** the quote is the price tag the cost-comparison story rests on. If quotes are wild or the bills surprise people, the "cheaper than a freelancer" claim and the "tested before you trust it" claim both fall apart.

## 2. Goals, non-goals, anti-goals

**Goals**
- Each freelancer card on the comparison page shows its own range for the SME's actual brief and files.
- The max is set conservatively: on benchmark data, **fewer than ~1 in 50 jobs** should reach it.
- An SME is never charged more than the max they approved.
- Every token is counted by kedAI, not reported by the developer.
- All money movements go through the existing double-entry `sen` ledger and stay balanced.

**Non-goals (this design)**
- Real model calls. The demo uses **simulated but realistic** usage (decided). The gateway is built so real providers can be plugged in later.
- Monthly subscriptions or quotas for token-billed jobs. These jobs are wallet-only. Revenue and commission policy is parked (decided), so the existing split constants in `config.py` stay as they are.
- The new job categories, forms and report rendering. Those belong to the pivot. The engine is general and doesn't depend on them (§5.0, §9).

**Anti-goals (a failure even if the engine works)**
- An SME bill above the approved max.
- A range so wide or so jumpy that judges can't read it ("RM 2 – RM 400").
- Developers able to inflate usage by reporting their own token counts.

## 3. Decisions taken with the user

| Topic | Decision |
|---|---|
| How to estimate | Input size × the freelancer's own token profile, learned from its benchmark runs |
| Metering | **All** model calls, including those from webhook freelancers, go through kedAI's AI gateway, which counts tokens |
| Pause point | Only when the approved max is fully used (100%) |
| Size of the max | Deliberately hard to reach: max ≈ 95th percentile × 1.25 buffer |
| Developer price | One blended **RM per 1K tokens** rate per freelancer |
| Where the range is shown | On the comparison page, per freelancer, after the brief and upload |
| Data in the demo | Simulated, realistic token usage. No API calls |
| Stopping at a pause | The SME pays for tokens used so far and keeps the partial report (from the pivot decisions) |
| Scope of the estimator | **General:** works for any category, not only the three launch jobs. Built on the existing categories first |

## 4. Approaches considered

| Approach | Trade-off | Outcome |
|---|---|---|
| **A. A separate token engine: estimator + profile builder + metering gateway, plus variable holds in the ledger** | A few new modules, but each does one thing and can be tested alone. Reuses the benchmark engine and the ledger | **Chosen** |
| B. Build estimating and metering into `executor.py` / `ledger.py` | Fewer files, but quoting, metering and money get tangled and are hard to test | Rejected |
| C. A separate estimation microservice | Clean separation, but a second deployable is too much for a hackathon | Rejected |

Estimation methods also considered and rejected: one fixed formula per job type (the same quote for every freelancer, too low for wasteful ones), a dry run on a cheap model (spends tokens before the SME agrees), and ranges declared by developers (no trust).

## 5. Design

### 5.0 General by design (decided)

The engine knows nothing about specific job types. It works for **any category**, including today's (customer replies, receipts), the three launch jobs, and future ones, because it only uses:

- the **token count** of a job's input (§5.2), and
- the freelancer's **measured profile** from benchmark runs in that category (§5.3).

A category plugs in by supplying exactly two things: an **input-to-text adapter** (form fields + files → text for counting) and its **hidden benchmark cases**. No estimator code changes per category.

**Robustness when benchmark inputs barely vary in size** (e.g. today's short reply and receipt cases): if the coefficient of variation of the input sizes is below `MIN_SIZE_SPREAD` (config, e.g. 0.25), the profile builder fits a **ratio-only** model (`a = 0`, `b = median(total / input)`) instead of the two-parameter line, and the card says *"Estimate less precise for unusually large inputs."* The multiplier percentiles work the same either way.

### 5.1 Units and money

- **Token counts** are integers.
- **Developer rate:** `rate_sen_per_1k` is an integer, in sen per 1,000 tokens (e.g. RM 0.12 / 1K = `12`).
- **Charge:** `ceil(tokens × rate_sen_per_1k / 1000)` sen, integer arithmetic only. A job that used any tokens costs at least 1 sen.
- **RM display:** sen / 100 with two decimals. Range figures are shown rounded **up** to the nearest RM 1 (so the shown max is never below the true max).

### 5.2 Counting input tokens

`count_input_tokens(brief_fields, files) -> int`

- Text from the form fields, plus each file converted to plain text (CSV/Excel → CSV text; PDF → extracted text).
- Simulated tokenizer that handles mixed scripts: **CJK characters count 1 token each; all other text counts `ceil(chars / 4)`**. Chinese text is common in Malaysian SME data, and a flat chars/4 rule would undercount it badly.
- Kept behind one function, so it can later be swapped for the provider's `count_tokens` endpoint without other changes.

### 5.3 Freelancer token profile (profile builder)

Built every time a freelancer version is benchmarked. Hidden benchmark cases **must cover a spread of input sizes** (small, medium and large ledgers or datasets), or the fit is meaningless.

For each of the N benchmark cases (N = 20), record `input_tokens_i` and `total_tokens_i` (input plus output, across every gateway call in the job). Then:

1. Fit `predicted = a + b × input_tokens` by least squares. `a` is fixed overhead (system prompt, planning steps), `b` is tokens per input token. Clamp `a ≥ 0` and `b > 0`.
2. For each case, compute the multiplier `m_i = total_tokens_i / predicted_i`.
3. Store `{a, b, m_p10, m_p50, m_p95, n_cases, benchmarked_version_id}` on the service version.

**How benchmark runs are metered** (*my call*): benchmark cases go through the gateway **in-process, in simulated mode**, for hosted and webhook freelancers alike, with a benchmark budget that is never enforced (benchmarks don't pause). No live HTTP call per hidden case: the live webhook is exercised in demo runs only. This keeps verification fast while still measuring usage at the gateway.

**Fallback profile:** a freelancer version with no profile yet (just edited, badge reset to *Re-test Required*) uses its **category default profile**, the pooled fit across that category's verified freelancers, and its card says *"Estimate based on category average."*

### 5.4 Estimator

`estimate(profile, input_tokens, rate_sen_per_1k) -> Quote`

```
pred      = a + b × input_tokens
min_tok   = pred × m_p10
likely    = pred × m_p50
max_tok   = pred × m_p95 × 1.25        # SAFETY_BUFFER, in config
Quote = {min/likely/max tokens, min/likely/max sen, basis: "20 measured runs" | "category average"}
```

Pure function with no I/O. `SAFETY_BUFFER = 1.25` lives in `config.py`.

**On the comparison page:** *"RM 28 – RM 70 · likely RM 38 · based on 20 measured runs."*

### 5.5 AI gateway (meter)

The only route to models. It's used in-process by hosted freelancers and over HTTP by webhook freelancers.

- **Endpoint (for webhooks):** `POST /v1/gateway/messages`, authenticated with a **per-job run token**. The token is signed by kedAI, sent to the freelancer in the `POST /execute` body, and expires when the job ends.
- **Budget per job:** `budget_tokens` (the approved max), `used_tokens`, and `reserved_tokens`.
- **Reserving tokens:** before a call, the gateway computes `left = budget − used − reserved`. If the call's input tokens plus `MIN_USEFUL_OUTPUT` (config, e.g. 256) don't fit in `left`, it returns **`402 BUDGET_EXHAUSTED`** and makes no model call. Otherwise it **shrinks the call's `max_output_tokens` to fit what's left** and reserves `input + max_output`. After the call, it releases the reservation and adds the actual usage. So a job pauses only when the budget is effectively used up, which matches the "pause at 100%" decision (*builder-check clarification, my call*). **This is what guarantees an SME never pays above the max:** usage cannot exceed the budget.
- **"Reached the max"** (for the §8 hit-rate test) means the job received at least one `402`.
- **Simulated mode:** the response is generated by the mock AI, and the usage is drawn deterministically, seeded from `(version_id, job_id, call_index)`, around the freelancer's hidden "true" profile. Each seeded freelancer gets its own true profile (e.g. the Tier A auditor is thorough and uses ~1.4× the tokens of the cheap baseline), so the comparison page shows real price and quality trade-offs.
- Every call is logged as a `gateway_calls` row (job, call index, input, output, model alias, timestamp), and the job's report can show this.

### 5.6 Job lifecycle and pausing

```
QUOTED → HELD → RUNNING ──────────────→ COMPLETED   (charge actual, refund rest)
                  │  └──→ FAILED                     (platform/freelancer fault: RM 0.00)
                  └─ BUDGET_EXHAUSTED → PAUSED ─┬→ (SME approves) HELD_TOPUP → RUNNING
                                                └→ (SME stops)    STOPPED_PARTIAL (charge used)
```

- **Contract on pause** (the same for hosted and webhook freelancers): when the gateway returns `402`, the freelancer must return a **partial deliverable** with `status: "PARTIAL"`, a `progress` value (0–1), and an opaque `resume_state`. kedAI stores these and shows the partial report.
- **Re-estimating what's left at a pause:** `remaining = used × (1 − progress) / progress × SAFETY_BUFFER`, clamped to between 10% and 100% of the original max. If no usable `progress` is reported, it falls back to 50% of the original max. Shown as *"About RM X – RM Y more to finish."*
- **Approving more:** the SME approves the **upper figure (Y)** of the re-estimate. The hold is topped up by Y × rate, and the job's budget grows by the same number of tokens. A job may pause and be topped up **more than once**. The guarantee "never charged above the max" applies to the **total the SME has approved so far** (original max plus every top-up) (*my call*).
- **Resume:** kedAI calls the freelancer again with `resume_state` and a fresh run token for the new budget.
- **Failure policy:** a failure caused by the freelancer or the platform (timeout, schema failure, crash) keeps the existing **RM 0.00 on failure** promise. The tokens used are absorbed, not billed. Only `COMPLETED` and `STOPPED_PARTIAL` charge the SME.

### 5.7 Ledger changes

`ledger.py` keeps its double-entry pattern. Changes:

- `authorize_tokens(org, service, job_id, hold_sen)` holds a **variable** amount (the quote's max) in place of `price_per_run_sen`.
- `topup_hold(org, job_id, extra_sen)` adds to an existing hold after the SME approves (wallet → escrow).
- `capture_tokens(org, service, job_id, hold, used_tokens)` charges `ceil(used × rate / 1000)` (never more than the hold, which §5.5 guarantees), splits it as today, and **releases the remainder** to the wallet in the same transaction group.
- `release` is unchanged and still refunds the full hold on failure.
- **Inference cost leg** (*my call, a placeholder until revenue policy is set*): since kedAI's gateway pays for every model call, webhook ones included, the `PLATFORM_INFERENCE_RECOVERY` leg becomes `ceil(used_tokens × PROVIDER_COST_SEN_PER_1K[model_alias] / 1000)`, where the cost rates per model are config values. The fixed `inference_cost_sen` goes away. Commission percentages stay as today's config constants.
- **Absorbed failures:** tokens used on a `FAILED` job are recorded as a balanced platform-cost entry (`PLATFORM_INFERENCE_COST` debit / `PLATFORM_CASH_SIM` credit). The SME is still charged RM 0.00, and the cost of failures stays visible.
- A balanced-transaction check on every new function stays mandatory.

The old fixed-price path (`authorize` / `capture`) can be removed once the old categories are gone.

## 6. Data model additions (in-memory store; mirrors future SQL)

- `services`: `rate_sen_per_1k` (replaces `price_per_run_sen` for token-billed categories).
- `service_versions`: `token_profile {a, b, m_p10, m_p50, m_p95, n_cases}` (nullable).
- `categories`: `default_token_profile`.
- `jobs`: `id, service_slug, version_id, input_tokens, quote, budget_tokens, used_tokens, state, progress, resume_state, partial_output, charged_sen`.
- `gateway_calls`: `job_id, call_index, input_tokens, output_tokens, model_alias, created_at`.

## 7. API surface (new or changed)

- `POST /v1/jobs/quote`: brief and files in; per-freelancer quotes out (feeds the comparison page).
- `POST /v1/jobs`: start a job with the chosen freelancer and approved quote (holds the max).
- `GET /v1/jobs/{id}/stream`: SSE progress, adding `tokens_used`, `budget_tokens` and a `paused` event.
- `POST /v1/jobs/{id}/approve-more` and `POST /v1/jobs/{id}/stop`: resolve a pause.
- `POST /v1/gateway/messages`: the metering gateway (§5.5).

## 8. Testing

Unit tests come first (TDD) for the pure parts. These are the invariants that matter:

- Estimator: `min ≤ likely ≤ max`. Monotonic in input size. The category fallback is used when the profile is missing.
- Profile builder: recovers known `a`/`b` from synthetic cases. Clamps degenerate fits.
- **Simulated hit rate:** across many seeded jobs per freelancer, the share reaching the max is **under 2%**. This checks the "hard to reach" decision directly.
- Gateway: a reservation that would exceed the budget gets 402. Usage never exceeds the budget. Reservations are released after calls.
- Ledger: every new transaction is balanced. Charge ≤ hold. The remainder is refunded. A failure charges 0. A stop charges the tokens used.
- Integration: quote → job → pause → approve → complete, and quote → job → pause → stop, both through the API.

## 9. Dependencies and order

The engine is general (§5.0), so it **does not wait for the pivot**. It is built and proven on the existing two categories first. The new categories plug in afterwards through their adapters and benchmark cases.

1. Token counter, category adapter interface, profile builder (including the ratio-only fallback) and estimator (pure, test-first).
2. Gateway with simulated usage, plus the webhook contract change (`demo-webhook-seller` calls the gateway and handles 402 / partial / resume).
3. Ledger variable holds, top-ups and the token-based inference leg.
4. Job API, SSE and pause UI. Quotes on the comparison page. Wired to the existing categories.
5. **Separate follow-up (the pivot):** the auditing, analytics and projection categories, each with an adapter, an intake form, and hidden benchmark cases **with varied input sizes**. After that, the old categories and the fixed-price `authorize`/`capture` path are removed.

## 10. Left to the builder

- Mock usage generator internals (distribution shape, seeding details), provided the §8 hit-rate test passes.
- Run-token format (e.g. HMAC-signed JSON, matching the existing webhook signing).
- The exact `max_output_tokens` default per gateway call.
- File-to-text conversion libraries.
- UI wording beyond the examples given here.
