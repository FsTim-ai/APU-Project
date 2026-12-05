# Plan: realign PRD.md with the AI-freelancer executive summary

Date: 2026-12-06 · Status: **superseded 2026-12-06.** The team chose Option 2: keep the built categories (customer replies + receipts) with the AI-freelancer framing, and move audit, analytics and projection to "Next categories". D1–D3 below no longer apply; D4–D7 were applied to the built categories. Deploy target: Railway. · Inputs: [executive summary](../../executive-summary.md), judge-style review (pasted 2026-12-06), [PRD.md](../../../PRD.md), [token engine spec](../specs/2026-12-06-token-estimation-engine-design.md)

## 0. Decisions this plan rests on

| # | Decision | Why |
| :--- | :--- | :--- |
| D1 | **Hero category: Audit Review (ledger anomaly check).** Analytics and Projection become "next categories" (one roadmap line each). | Easiest to score ("planted 15 anomalies, A caught 14, free ChatGPT caught 8"), ties to SST, MyInvois and the audit-exemption story, and fits the noon deadline. |
| D2 | **Keep Receipt / MyInvois Extraction** (already built) as the second category, framed as *audit prep*: receipts in → clean lines → the ledger the auditor checks. | It already works and has a scorecard. It supports the audit story instead of competing with it. |
| D3 | **Customer Replies** (already built) stays in the code but leaves the pitch. Listed once in the PRD as "also live on the marketplace". | Keeps the track-fit fallback without splitting the 3-minute story. |
| D4 | **Compare against human review hours, not the statutory audit fee.** | The guardrail says kedAI does not replace a statutory audit, so the fee comparison contradicts the doc. |
| D5 | **SMEs see a fixed price per job** (for example "Ledger review: RM49"). Tokens are metered behind the scenes for developer cost and kedAI margin. | Matches the PRD's "no token jargon" rule, and SMEs don't understand tokens. |
| D6 | **"Specialised" means job brief + tools + Malaysian rules + maths done by code**, not fine-tuning. | We won't fine-tune by noon. The scorecard against a plain-chatbot baseline is the proof. |
| D7 | **Python/pandas does every calculation.** The LLM only explains and ranks the flags. | LLMs make arithmetic mistakes, and judges will ask. |

## 1. Executive summary changes (do first, since the PRD follows from it)

1. **Cost table:** one main row, Audit Review. Compare against "bookkeeper/accountant review hours" (for example 6–10 h × a Malaysian hourly rate, cited) and against "audit-prep hours billed by the auditor". Move analytics and projection to a "next categories" note.
2. **Audit-exemption section:** make it the market argument: "exempted companies now have *nobody* checking their books."
3. **Research section:** keep 2 sources (FinanceBench reworded as "earlier studies showed", plus Gartner). Drop LoRA Land, Distilling Step-by-Step and NVIDIA. Add the D6 framing.
4. **Pricing:** show the fixed price per job. Add kedAI's commission to the cost breakdown, which currently has the 5× developer margin only.
5. **New short sections:** "Why not the AI inside my accounting software?" (works on any Excel/CSV/PDF export, tested independently, does specialist jobs those tools don't), "When the AI is wrong" (every flag shows the row and the rule broken, the owner decides, forecasts carry a "not financial advice" label), and go-to-market / cold start.
6. **Reframe the tone** from "replace freelancers" to "make expert work affordable for SMEs who could never pay for it".
7. **Check facts:** confirm the Anthropic prices (footnote 14) on anthropic.com/pricing. Replace the Upwork USD200 source with a Malaysian rate, or drop it along with the projection row.
8. Label any SME reviews in the demo as **simulated**.

## 2. PRD changes, section by section

| PRD section | Change |
| :--- | :--- |
| Header / tagline / value loop | New tagline in AI-freelancer language ("Expert finance work for SMEs who could never afford it — by tested AI freelancers"). Value loop: `Developer builds AI freelancer → kedAI tests it on Malaysian ledgers → SME hires per job → Developer earns`. |
| **§1.1 Problem** | Replace the customer-chat framing with the exec summary's problem chain: expensive expert work, the audit-exemption gap, low trust in AI, general AI weak on finance. Keep the supply-side developer gap. |
| **§1.2 Solution** | Marketplace of tested AI freelancers. Smart Matching example becomes a books/audit prompt in BM/Manglish. Scorecard pillars stay. Add the D7 "code does the maths" principle. |
| **§2 Personas** | Puan Aisyah: owner of an audit-exempt company (under the RM2M threshold) who wants her books checked before the LHDN filing. Mr Tan: unchanged role, now uses Audit Review across his 12 SMEs. Arif: builds an SST-aware ledger auditor. Add one cross-border detail (supplier invoices in RMB/SGD inside the ledger). |
| **§3 User journey** | Keep 7 steps. Step 1 becomes a **job brief form** (upload ledger CSV/XLSX, period, SST registered y/n). Step 4 sample data becomes a **sample Malaysian ledger with planted anomalies**. Step 6 output becomes a **flag list with evidence** (row, amount, rule broken, explanation in BM/EN/中文). Step 7 becomes **pay a fixed job price** (wallet hold → capture on a valid report), not a monthly rental. |
| **§4 MVP scope** | Rewrite. **4.1 P0 Audit Review** with 3 freelancers: (a) Tier A, pandas rule engine + LLM explainer, SST/MyInvois rules; (b) an external webhook freelancer; (c) a **"Plain chatbot" baseline** (the LLM reads the CSV itself) to show the gap. Benchmark: N hidden ledgers with a known list of planted anomalies (duplicates, round-sum entries, weekend/after-hours postings, missing invoice refs, SST rate mismatch, FX conversion errors on foreign-currency invoices). **4.2 P0 Receipt Extraction** (existing), described as audit prep. **4.3** "Also live: Customer Replies". **4.4 Next categories:** Analytics, Projection. Add the guardrail "internal review / audit prep, not a statutory audit". |
| **§5.1 Scorecard** | The Quality metric for audit becomes **recall and precision on planted anomalies** ("14/15 caught, 1 false flag"). Citation faithfulness becomes **evidence faithfulness** (each flag must point to a real row and a rule that exists). The LLM-judge applies only to explanation clarity. Pricing pillar: fixed RM per job, zero charge on failure. |
| §5.2 Version pinning | No change. |
| **§6.2 Revenue** | Replace per-run / monthly rows with **fixed price per job** (developer sets the price; kedAI shows it). Commission split unchanged (20% hosted / 15% webhook). Note that tokens are metered internally to show developer cost and margin. Verification fee unchanged. |
| §7 Tech stack | Add **pandas** to the backend for deterministic checks. Fix the deploy target (PRD says Render; the repo has `railway.json`). |
| **§8 Demo script** | Rewrite around a single ledger: 0:00 hook (audit exemption + cost) → 0:30 upload a sample ledger with 15 planted anomalies → 1:00 compare 3 freelancers → 1:30 side-by-side run: A catches 14 with evidence, plain chatbot catches ~8 and gets a total wrong → 2:20 fixed-price checkout + developer payout → 2:45 "next categories" + guardrail. |
| **§9 Metrics / roadmap** | Targets: planted-anomaly recall ≥ 90% for Tier A, a measured gap vs the chatbot baseline, 0 arithmetic errors (by design). Roadmap adds Analytics, Projection, and accounting-software connectors (SQL Accounting, AutoCount, Bukku, Xero export). Add a competitor line on accounting-software AI. |

## 3. Knock-on changes outside the PRD (list only; not part of this edit)

- **Token engine spec:** keep min/likely/max and metering, but the SME-facing figure becomes the fixed job price (the developer prices at or above the likely max). The pause-and-approve flow is only needed if a job goes over its fixed price. Mark this as a spec revision.
- **design.md:** check that its screens match the new Step 1 form and Step 6 flag list.
- **Code (separate task):** new `AUDIT` category in `seed_cases.py` (generated ledgers + anomaly truth), `services/audit_rules.py` (pandas checks), a scorer in `benchmark.py`, and a plain-chatbot baseline in `mock_ai.py`.

## 4. Order of work

1. Team signs off on D1–D7 (5 min).
2. Edit the executive summary (§1 of this plan).
3. Edit the PRD section by section (§2), keeping unchanged sections untouched.
4. Check the two docs against each other: prices, category names, guardrail wording, numbers.
5. Open a follow-up task for §3 (spec, design.md, code).

## 5. Open questions

- Hidden benchmark size for audit: 10 ledgers × ~15 anomalies is enough to report recall, and is quick to generate. Confirm.
- Fixed job price for Audit Review: RM49 is a placeholder until the token estimate and margins are checked.
- Do we demo the plain-chatbot baseline live (real API call) or pre-recorded? Live is more convincing, but riskier.
