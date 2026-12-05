# Form-First Hire Flow, Personalised Matching & Per-Task Estimates — Design

Date: 2026-12-06 · Status: draft for approval · Builds on: [token estimation engine spec](2026-12-06-token-estimation-engine-design.md) (the "token spec"), [PRD](../../../PRD.md), [executive summary](../../executive-summary.md)

## 1. Intent

An SME should get a job done by **filling in one form**: the data they want processed and a few details about the job. kedAI then shows the AI freelancers that fit **this** task. Each one comes with its portfolio, a free demo and a **price estimate for this task**. The SME picks one, hires it, and gets results for every item.

**Why:**
- The form gives the platform structured input, so the match and the price can be personal and checkable. A free-text sentence can't do that.
- Judges have already asked "how do you know?". Every recommendation and every price must trace back to a measured number.

## 2. Goals, non-goals, anti-goals

**Goals**
- One form per category, accepting **many items in one task** (e.g. 40 receipts).
- A ranked list of freelancers for *this* task. Each shows:
  - expected accuracy **on this batch**
  - a **min – max price range, with the likely price**
  - a one-line reason in the SME's language
  - Portfolio, Demo and Hire actions
- Per-task billing as in the token spec:
  - hold the max, charge actual use, refund the rest
  - fewer than ~1 in 50 tasks reach the max
  - at the max, the task **pauses**, and the SME approves more or stops
- A working demo of the full flow by the noon deadline.

**Non-goals**
- Real model calls (simulated usage, as the token spec decided).
- A live gateway proxy for webhook freelancers' own model calls (see §4, option B).
- New categories (audit, analytics, projection stay "Next categories").
- Reworking the sample catalogue in `frontend/src/data/agents.ts` (it stays labelled sample data).

**Anti-goals (a failure even if it works)**
- A recommendation that can't be explained with measured numbers.
- An SME charged above the total they approved.
- A match that guesses on data no freelancer was tested on (e.g. a THB receipt) instead of saying so.
- Unreadable ranges ("RM 2 – RM 400").

## 3. Constraints

- Deadline: noon, 2026-12-06. Work starts about 03:15, so it must be built in stages that each end demoable (§9).
- Existing stack:
  - FastAPI with an in-memory store, Pydantic v2 schemas, SSE streaming, and the double-entry `sen` ledger
  - Next.js 15 App Router frontend
  - deployed on Railway
- The demo is simulated: there is no real money and no real AI API calls.
- The uncommitted backend work (fixed-price metering, calculator, baseline row, next categories) is the starting point. It is committed first as a baseline.
- This design reverses the "fixed price per job" wording that was added to PRD.md, requirements.md, design.md and the executive summary earlier today. Stage 1 (§9) corrects those documents.

## 4. Approaches

**Build scope (chosen: B; the user didn't object)**

| Option | Trade-off | Outcome |
|---|---|---|
| A. The whole token spec, including a live gateway proxy for every webhook freelancer's model calls | Most faithful, but the proxy alone costs hours and risks the deadline | Rejected for now (roadmap) |
| **B. The token spec minus the live webhook proxy:** estimator, token profiles, variable holds, pause/approve/stop, batch tasks, form, matching | Everything the SME sees is real and engine-driven. Webhook tokens are metered in simulated mode, as the token spec already does for benchmarks | **Chosen** |
| C. Form first with mocked ranges (count × price ± a fixed spread) | Fastest, but the numbers aren't from the engine, which undercuts "tested before you trust it" | Rejected |

**Matching method (decided with the user: "code ranks, AI explains")**

| Option | Trade-off | Outcome |
|---|---|---|
| An AI model with RAG ranks the freelancers | Can't be checked, isn't repeatable, costs money per match, and RAG is pointless with ~3 candidates per category | Rejected as the ranker |
| **Code ranks with measured per-segment test scores weighted by the SME's own data. AI is used only to read messy uploads and to write the explanation from those numbers** | Explainable, repeatable, free, and fits the PRD rule "code does the maths" | **Chosen** |
| AI search to shortlist candidates before code ranks them | Useful once there are hundreds of freelancers | Roadmap |

## 5. Decisions taken with the user

| Topic | Decision |
|---|---|
| Entry point | The SME fills in a form (data + job details), then sees matches |
| What the SME sees per freelancer | Portfolio, demo and a price estimate for this task |
| Billing unit | **Per task.** One form submission is one task and may hold **many items** |
| Price shown | Token-spec range: min – max, likely. The actual charge can be lower than min. About 1 in 50 tasks reach the max |
| At the max | Token spec §5.6: pause, show partial results and "About RM X – Y more", then approve or stop. If they stop, they pay for use so far and keep the partial results |
| Developer price | Token spec §3: one rate per 1,000 tokens per freelancer |
| Matching | Code ranks, AI explains (§7) |

## 6. The flow

```
[1 Job form]   job type · items (upload / paste, many) · details · priorities
     ↓  POST /v1/tasks/quote
[2 Matches]    ranked cards: Tier · expected accuracy on YOUR batch · RM min – max · likely · reason
     │         + "Free chatbot baseline" reference row (not hireable) + excluded freelancers with why
     ├→ [Portfolio]  seller page + Evidence Drawer (per-segment scores, test date, n = 20)
     ├→ [Demo]       free run on the FIRST item of their batch (existing sandbox stream), rate-limited
     ↓  [Hire]
[3 Checkout]   wallet top-up if balance < max (simulated DuitNow / FPX / GrabPay / card)
     ↓  POST /v1/tasks  (holds the max)
[4 Running]    SSE per item: item k/N · tokens used / budget · RM so far
     │         1 in 50: PAUSED → partial results + "About RM X – Y more" → [Approve] / [Stop]
     ↓
[5 Results]    table of every item (calculator flags kept) · charged RM · refunded RM · export CSV / JSON
```

The existing Smart Match free-text box stays as an **optional shortcut** that pre-fills the form's job type and languages (*my call*: it already works, and it's good for the BM/Manglish pitch moment).

### 6.1 Form fields (*my call*; adjust freely)

Fields shared by both categories:
- **What matters most:** Best quality / Balanced / Lowest price
- **"My data must stay inside kedAI"** checkbox
- Optional **maximum budget for this task** (RM)

**Receipts → MyInvois fields**
- **Items:** upload files or paste text. In a paste, items are separated by a line containing only `---`.
- Home currency (default MYR)
- "My business is SST-registered" (Y/N)
- "Suggest LHDN classification codes" (Y/N)

**Customer replies → reply + order**
- **Items:** paste customer chats, separated by `---` lines
- Shop policy text (delivery fees MY/SG, stock notes)
- Reply tone (Friendly / Formal)
- Reply language (Same as customer / BM / EN / 中文)

Limits (*my call*, in `config.py`):
- up to **50 items per task**
- **2,000 characters per item**
- the existing sandbox rate limit for demos

## 7. Personalised matching

**Step 1: Eligibility.** Only freelancers verified in the chosen category with a current badge. A freelancer marked "Re-test Required" is not eligible.

**Step 2: Hard filters.** Each removal is shown to the SME with its reason.
- Privacy checkbox ticked → remove Self-Declared webhook freelancers.
- Budget set → remove anyone whose **min** for this task is above it.
- A segment in the batch that the freelancer was never tested on → remove them.
  - If **no** freelancer covers that segment, nobody is removed. The page shows a coverage warning instead: "No freelancer has been tested on THB receipts yet."

**Step 3: Task profile.** Code reads every item and counts segments:
```
40 receipts · CNY 62% · MYR 30% · SGD 8% · 12 with SST · 5 thermal/faded · ~38,000 input tokens
```
- Receipts: currency (primary segment), has-SST, thermal/noisy, bilingual.
- Replies: language (primary segment: BM / EN / ZH / MANGLISH), mentions SG delivery, quantity change.
- Detection reuses `mock_ai.detect_languages` and the existing currency parsing.

**Step 4: Expected accuracy on this batch.**
```
expected_accuracy = Σ over primary segments s:  share_s × freelancer_accuracy_s
```
- `freelancer_accuracy_s` comes from the scorecard's per-segment breakdown (today's `language_breakdown`, which stores currency for receipts).
- **Untested segments** (*my call*, from the builder check):
  - Items in a segment that has no test cases (e.g. THB) are left out of the weighted average, and the other shares are renormalised.
  - The card says "Accuracy unknown on 8% of your batch (THB)".
  - The receipt calculator must not error on an unknown currency. It sets `fx_rate_to_myr` / `grand_total_myr_sen` to null, adds a "no reference rate" note, and sets `needs_human_review`.
- All freelancers in a category run the same 20 hidden cases (fair comparison), so the "never tested on segment X" filter in Step 2 only fires once categories gain per-freelancer extra tests. In the demo, the coverage warning is what shows.
- Secondary tags (SST, thermal, SG delivery, quantity change) are **not** weighted in v1. They supply evidence lines for the reason ("100% on 6 tested SST receipts"). *My call: keeps the score simple and avoids tiny-sample weights.*

**Step 5: Rank.**
```
score = w_q × expected_accuracy + w_p × price_fit + w_v × privacy_fit
price_fit   = 1 − likely / max(likely across candidates)      (0..1, cheaper = higher)
privacy_fit = 1 Platform-Enforced, 0.5 Self-Declared
weights by "What matters most":  Best quality 0.75/0.15/0.10 · Balanced 0.55/0.35/0.10 · Lowest price 0.35/0.55/0.10
```
The weights are *my call*, in `config.py`.

**Step 6: Explanation.**
- Built from the factor that added the most to the winner's lead, in EN, BM and 中文.
- Example: *"Kami cadangkan A kerana 62% resit anda dalam RMB dan A mendapat 100% untuk RMB dalam 20 ujian tersembunyi."*
- In the demo it uses fixed sentence templates filled with the numbers, behind one function `explain_match(...)` where a real model can plug in later.
- The model may only restate the numbers passed to it.

**Personalisation must visibly change the ranking (decided with the user: option A)**
- The simulated freelancers get **per-segment strengths** in `mock_ai`, replacing one quality level for everything. For example:
  - MyInvois Vision: strong on all currencies
  - DocuScan: strong on CNY / SGD, weak on MYR
  - FastOCR: weak on all, cheapest
  - For replies: WarungBot strong on BM / Manglish, weaker on ZH
- Benchmarks are re-run, and the scorecards change to match.
- **Demo moment:** with *Balanced* selected, an RMB-heavy batch ranks DocuScan above MyInvois Vision (close accuracy, lower price), and an MYR-heavy batch doesn't. The reason line says why.
- A test asserts this flip.

**Test labels needed:** add secondary tags to the hidden and public cases in `seed_cases.py`. The benchmark records per-segment results for the primary label (already done) and per-tag results for the secondary tags (new).

## 8. Pricing, task lifecycle and money (token spec, applied to batches)

**Estimate**
- `input_tokens` = the sum over items of the token spec's counter (CJK characters = 1 token each; other text = chars ÷ 4).
- The task-level overhead `a` counts **once per item**, because each item is a separate run.
- So `pred = N × a + b × input_tokens`. Min, likely and max then follow token spec §5.4.
- Display:
  - figures under RM 10 are shown **to the sen, rounded up**; RM 10 and above are rounded up to RM 1
  - this replaces the token spec's flat RM 1 rounding, which would show "RM 1 – RM 1" for small tasks (*my call*)

**Developer rate**
- `rate_sen_per_1k` replaces `price_per_job_sen` for verified services.
- Seed rates are chosen so the **likely** price of one typical item is close to today's prices (reply ≈ RM 0.15, receipt ≈ RM 0.35). The pitch numbers stay roughly true.
- The price floor check (AI cost × 1.35) moves to the rate.

**One billing path (*my call*, from the builder check)**
- Every paid run becomes a task. A single workspace run is a one-item task.
- `ledger.authorize` / `capture` with a fixed price, `price_per_job_sen`, and the LEGACY aliases stay only until the frontend moves over. Stage 6 deletes them.
- Sandbox demos stay free.
- "Hired" means the SME has created at least one task with that freelancer. There is no separate per-service unlock.

**Quote integrity**
- `POST /v1/tasks/quote` stores each quote server-side under a `quote_id`, together with a hash of the inputs and an expiry time.
- `POST /v1/tasks` accepts only a `quote_id` and a service, so the SME can't send their own max.

**Running a task**
- Items run one after another through the existing executor, all sharing one token budget for the task (the token spec's reserve-then-call budget check).
- Each item is metered.
- An item that fails costs RM 0.00, and the platform absorbs its tokens (token spec failure policy, applied per item). The other items are still charged.

**Budget enforcement without a live gateway (*my call*, from the builder check)**
- Usage is simulated, so each item's metered usage is known before it is charged.
- Before running item k, the task checks the budget left against item k's **likely** estimate.
  - If it doesn't fit, the task pauses before item k.
- If an item turns out to use more than the budget left, the charge is **capped at the budget left** and the platform absorbs the excess (a `PLATFORM_INFERENCE_COST` entry). The item's output is kept, and the task pauses before the next item.
- This keeps "never charged above the approved total" without a mid-call cut-off, and `demo-webhook-seller` needs no change.
- The hit-rate test counts tasks that paused or capped.

**Pause**
- When the budget can't fit the next item's likely usage, the task becomes `PAUSED`:
  - completed items are shown
  - the remainder is re-estimated: remaining items × likely-per-item × safety buffer, clamped as in the token spec
- **Approve:** top up the hold and continue.
- **Stop:** capture use so far, release the rest, and the task becomes `STOPPED_PARTIAL`.

**Ledger**
- New variable-amount entries: hold the max, add to the hold on approve, capture the actual amount, release the remainder.
- Absorbed failures use the `PLATFORM_INFERENCE_COST` entry from the token spec.
- The split of the captured amount = AI cost + kedAI commission + developer net (existing logic, based on the actual amount).

**Making the 1-in-50 pause demoable**
- A seeded "Demo: force over-estimate" switch, like today's force-failure switch.
- Without it, a pause happens about 2% of the time and the demo can't count on it.

## 9. Order of work (each stage ends demoable)

| Stage | Work | Demoable result |
|---|---|---|
| 0 | Commit the current backend as the baseline | Today's flow still works |
| 1 | Docs: PRD §3 / §4 / §6.2, requirements FR-1 to FR-7, design.md flows and wireframes, executive summary pricing, README demo. Change "fixed price per job" to "estimated range per task" and add the form and the matching | The pitch matches the build |
| 2 | Backend engine: tokenizer, simulated usage (seeded), profile builder in the benchmark, estimator, `rate_sen_per_1k`, quote store, tasks + variable ledger, task SSE, approve / stop. Tests | API-level demo of quote → task → pause → approve |
| 3 | Matching: case tags, task profile, filters, ranker, explanation inside `POST /v1/tasks/quote`. Tests | Personalised ranked list from the API |
| 4 | Frontend: form page, matches page, demo on the first item, checkout holding the max, running page, results + export. Smart Match pre-fills the form | **Full demo** (cut line: if behind at ~09:30, stop here and show pause via the API / tests) |
| 5 | Frontend pause screen + "force over-estimate" switch | The 1-in-50 story is shown live |
| 6 | Cleanup: remove the LEGACY aliases and the "Rent" / "/mo" wording on verified services, update the README walkthrough, smoke-test on Railway | Ready to submit |

## 10. Left to the builder

- Page routes and component split (e.g. `/hire` for the form, `/hire/matches`, `/tasks/run/[id]`).
- Quote expiry length, and the exact SSE event names.
- How uploaded files become text in the demo. The form should accept `.txt` / `.csv` / pasted text, plus images or PDFs that map to sample text. OCR is out of scope.
- The exact secondary tags per case, as long as each tag has at least 3 hidden cases.
- The CSV / JSON export column order.
