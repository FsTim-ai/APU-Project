# Product Requirements Document (PRD): kedAI

> **Tagline:** *kedAI — tested AI freelancers for the everyday jobs Malaysian SMEs pay people to do.*  
> **Track:** SMEs & Cross-Border Commerce  
> **Target Scope:** Hackathon MVP (live form-first hire flow with per-task estimates and simulated Malaysian checkout)  
> **Core Value Loop:** `Developer builds AI freelancer → kedAI tests it on Malaysian data → SME fills one job form and hires per task → Developer earns RM`  
> *(Developer membuat AI → UMKM menyewa → Developer mendapat penghasilan)*  
> **Pitch, numbers and sources:** [docs/executive-summary.md](docs/executive-summary.md). Figures marked *[TBD]* or *to verify* there are not final.

---

## 1. Problem & Solution

### 1.1 The Problem
Malaysia's ~1.1 million MSMEs, spanning retail, F&B, logistics, trading and MY–SG–CN cross-border commerce, pay staff or freelancers for two repeatable jobs: **answering multilingual customer chats** and **keying supplier receipts and invoices into MyInvois-ready records**. Two market failures block them from handing these jobs to AI:

1. **The trust and evaluation gap (demand side):**
   - SMEs can't build their own AI, and general chatbots fail on real Malaysian input: Manglish, BM, Mandarin slang, WhatsApp abbreviations, SST/MyInvois fields and SGD/RMB/MYR receipts.
   - SMEs have **no objective way to compare quality, sources, PDPA privacy and RM price** before trusting an AI with their customers and tax records. 59% name data privacy as their top AI concern.
2. **The distribution gap (supply side):**
   - Malaysian indie developers, student builders and small agencies can build sharp, domain-tuned AI, but have no **trusted B2B channel** to reach traditional SMEs who distrust unverified software vendors.

### 1.2 The kedAI Solution
**kedAI** is a marketplace of **AI freelancers**: AI agents built by developers and **tested by kedAI on hidden Malaysian test cases** before an SME can hire them.

1. **One job form:** the owner uploads or pastes the items they want done (one receipt or 40, one chat or 20) and a few job details. A free-text **Smart Match** box in BM, English, Chinese or Manglish can pre-fill it.
2. **Personalised matches:** kedAI ranks the tested freelancers for **this batch**, using each freelancer's measured accuracy on the same kinds of data (e.g. *"62% of your receipts are RMB; A scored 100% on RMB"*), its privacy tier and price. Code ranks; AI only writes the explanation from those numbers.
3. **Verified Scorecards and a price estimate per task:** every freelancer shows measured **Quality**, **Sources** and **Privacy** next to a **free general chatbot baseline**, plus an estimate for this task: **min – max · likely, in RM**.
4. **Free demo, then pay per task:** the SME runs a freelancer free on the first item of their batch, then hires. kedAI holds the estimate's max, charges what was actually used and refunds the rest. Developers earn on every successful task.

### 1.3 What "specialised" means
Specialised doesn't require fine-tuning. A kedAI freelancer is specialised by:
1. **A fixed job brief and output schema** shared by every freelancer in the category.
2. **Tools and reference data:** merchant policy RAG (postage, refunds, stock) and the official LHDN classification code table, retrieved and cited.
3. **Malaysian rules:** SST, MyInvois fields, MyKad/phone formats, Manglish and code-switching.
4. **Code does the maths:** totals in `sen`, currency conversion and tax amounts are computed in Python, never by the LLM.

The free-chatbot baseline on every scorecard is the measured proof that this beats a plain chatbot.

---

## 2. Target Personas

| Persona | Profile & Context | Jobs-to-be-Done | Pain Solved by kedAI |
| :--- | :--- | :--- | :--- |
| **1. Puan Aisyah** *(local & cross-border retail SME owner)* | Runs a 7-person homeware and packaged-food SME in Petaling Jaya selling on WhatsApp, Shopee MY and Shopee SG; buys stock from Guangzhou and Johor suppliers. | Reply fast to BM/English/Mandarin/Manglish buyers; turn messy WhatsApp orders into order rows; digitise MYR/RMB/SGD supplier receipts for MyInvois. | Fills one form, sees which tested freelancer fits her batch and what the task will cost (min – max) before hiring; customer phone/IC numbers are masked. |
| **2. Mr Tan** *(SME accounting & ops manager)* | Handles bookkeeping and vendor compliance for 12 Malaysian trading SMEs moving to MyInvois e-invoicing. | Extract line items, TIN/SSM numbers, SST and LHDN classification codes from crumpled thermal receipts and PDF invoices, with code citations. | Sees measured accuracy (`Tier A · 93% on 20 Malaysian receipts`, free chatbot `[TBD]%`) and cited code-table entries before using a freelancer for all 12 clients. |
| **3. Arif** *(indie Malaysian AI developer)* | Python/LLM developer in Cyberjaya with a MyInvois vision-OCR + RAG pipeline on FastAPI. | Publish his webhook as an AI freelancer, earn a credible Verified Scorecard, and get paid per task without cold-calling SME owners. | SSM/KYC storefront, a scorecard that proves he beats a free chatbot, and automatic RM payouts. |

---

## 3. User Journey: Form → Matches → Hire → Results

```
[Step 1] Job form          Pick the job, add the items (upload / paste, up to 50), job details and priorities
   ↓                        (optional: Smart Match in BM / EN / 中文 / Manglish pre-fills the form)
[Step 2] Matches           Ranked freelancers for THIS batch: expected accuracy on your data · RM min – max · likely ·
   │                        reason in your language · free-chatbot baseline row · freelancers filtered out and why
   ├→ Portfolio            Verified Scorecard + evidence drawer + SSM/KYC developer profile
   ├→ Demo                 Free run on the first item of your batch (or a Malaysian sample)
   ↓
[Step 3] Hire              Wallet top-up if needed (simulated DuitNow / FPX / GrabPay / card) → kedAI holds the max
   ↓
[Step 4] Running           Items run one by one; tokens used vs budget; RM so far
   │                        Rare (about 1 task in 50): the max is reached → pause → "About RM X – Y more" → approve or stop
   ↓
[Step 5] Results           One row per item, code-checked figures, charged vs refunded, export CSV / JSON
```

### Detailed Step-by-Step Experience
1. **Step 1 — Job form:**
   - **Shared fields:** what matters most (*Best quality / Balanced / Lowest price*), "my data must stay inside kedAI", optional maximum budget for the task.
   - **Receipts:** items (files or pasted text, separated by a `---` line), home currency, SST-registered (Y/N), suggest LHDN codes (Y/N).
   - **Customer replies:** customer chats, shop policy (delivery fees MY/SG, stock notes), reply tone, reply language.
   - Limits: up to **50 items per task**, **2,000 characters per item**.
2. **Step 2 — Matches:**
   - kedAI profiles the batch in code (e.g. `40 receipts · RMB 62% · MYR 30% · SGD 8% · 12 with SST`) and ranks the eligible freelancers by **expected accuracy on this batch** (each freelancer's measured per-segment score, weighted by the batch's mix), price and privacy, weighted by the SME's priority.
   - Hard filters are shown, not hidden: *privacy required* removes Self-Declared webhooks; a budget removes freelancers whose minimum is above it.
   - If part of the batch was never tested (e.g. THB receipts), the card says **"Accuracy unknown on 8% of your batch"** instead of guessing.
   - Each card: **"RM min – RM max · likely RM y"**, a reason in BM/EN/中文, and **Portfolio · Demo · Hire**.
3. **Step 3 — Portfolio and demo:**
   - Portfolio: the **4-pillar Verified Scorecard** with an evidence drawer (test date, `n = 20 hidden Malaysian cases`, per-language / per-currency accuracy, p50/p95 speed, failure rate), plus the `SSM Verified` or `KYC Verified Indie Developer` profile, version log and reviews labelled **Simulated** in the demo.
   - Demo: a free, rate-limited side-by-side run on the first item of the batch, with streamed progress (PII masking, retrieval, OCR), field diff and citations.
4. **Step 4 — Hire and run:**
   - A watermarked **`SIMULATION — DEMO ENVIRONMENT`** wallet top-up in **RM** (DuitNow QR, FPX with a generic bank list, GrabPay or corporate card).
   - kedAI **holds the estimate's max**, runs every item, meters tokens, and on completion **charges what was used and refunds the rest**. A failed item costs **RM 0.00**.
   - **Pause at the max** (about 1 task in 50): partial results stay visible with *"About RM X – Y more to finish"*. The SME approves more or stops and pays only for what was used. The SME is never charged above what they approved.
5. **Step 5 — Results:**
   - A reply in each buyer's language plus an order row, or a MyInvois-ready line-item table with currency conversion and arithmetic checks done by code.
   - Charged vs refunded, CSV/JSON export, and the developer's earnings dashboard updates live (`Gross RM`, `kedAI commission`, `AI cost`, `Net to developer`).

---

## 4. Hackathon MVP Scope

Two **P0 categories**, each with **3 competing freelancers** (at least 1 live external developer webhook and 1 deliberately weak baseline service), plus the **free-chatbot baseline** measured on the same hidden cases. One form submission is one **task** of up to 50 items. Prices below are the **likely price for one typical item**; the SME sees an estimate for their whole batch.

The simulated freelancers have **different strengths per data type** (e.g. `DocuScan` is strong on RMB/SGD invoices and weak on MYR thermal receipts), so the ranking changes with the SME's batch.

### 4.1 P0 Category 1: Multilingual Customer Replies & Cross-Border Order Capture
* **SME job:** turn messy WhatsApp / Shopee / social chats (BM, English, Mandarin or Manglish, including MY–SG shipping questions) into:
  1. A **polite, natural reply** in the buyer's language and register.
  2. A **structured order row** (items, SKU match, revised quantities, delivery state/country, currency, urgency) ready for spreadsheet/ERP export.
* **Competing freelancers (3):**
  1. **`PasarChat Pro MY-SG`** (platform-hosted + store policy RAG · Tier A · `91%` on 20 cases · **likely `RM 0.15/reply`**): handles Manglish corrections (*"eh cancel yang merah, tukar biru 2 set"*), Mandarin slang and SG postage rules cited from merchant policy; Platform-Enforced privacy.
  2. **`WarungBot Webhook v2`** (external developer webhook · Tier A/B · `86%` on 20 cases · **likely `RM 0.12/reply`**): strong on BM and Manglish, weaker on Mandarin; fast and cheap; `Self-Declared` privacy, so kedAI's MyKad/phone masking applies.
  3. **`QuickReply Basic`** (platform-hosted, no RAG · Tier C · `62%` on 20 cases · **likely `RM 0.05/reply`**): misreads Manglish negations and guesses shipping fees without citations.
  - **Free chatbot baseline** (ChatGPT free tier, same instructions pasted in, not for hire): `[TBD]%` on the same 20 cases, measured before the pitch.
* **Cross-border example in the sample set:** a Singapore buyer asks for Jurong delivery and SGD postage in mixed Manglish; the reply cites the shop's SG postage rule and the order row records destination `SG`, currency `SGD`.
* **Benchmark (`n = 20` hidden + `3` public):** 5 Manglish, 5 BM, 5 Malaysian Mandarin/mixed English, 5 multi-turn order changes/refund queries.

### 4.2 P0 Category 2: Invoice & Receipt Extraction for MyInvois
* **SME job:** extract fields from thermal receipts, PDF supplier bills and cross-border (SGD / RMB / USD → MYR) invoices into **MyInvois-ready fields**: supplier name, SSM/TIN format check, date, currency and line items, subtotal, SST/tax type, and a suggested **LHDN item classification code** with the code-table entry cited; CSV/JSON download.
  > *Guardrail:* labelled **"MyInvois-Ready Field Extraction (Draft Assist)"**. It never claims LHDN certification, never files tax, and isn't tax advice.
* **Currency conversion is done by code** at the rate for the invoice date, never by the LLM.
* **Competing freelancers (3):**
  1. **`MyInvois Vision+RAG Extractor`** (platform-hosted vision + LHDN code RAG · Tier A · `93%` on 20 receipts · **likely `RM 0.35/receipt`**): cites the code definition for every line item.
  2. **`DocuScan Cross-Border API`** (external developer webhook · Tier B · `84%` on 20 receipts · **likely `RM 0.25/receipt`**): strong on bilingual Guangzhou and Singapore supplier invoices, weak on Malaysian MYR thermal receipts; `Self-Declared` privacy.
  3. **`FastOCR Lite`** (text-only baseline · Tier C · `58%` on 20 receipts · **likely `RM 0.10/receipt`**): invents LHDN codes without citations and drops SST lines on faded receipts.
  - **Free chatbot baseline:** `[TBD]%` on the same 20 receipts.
* **Benchmark (`n = 20` hidden + `3` public):** Malaysian hardware/F&B thermal receipts in BM/EN, SST invoices, bilingual CN/EN import invoices in RMB/SGD, handwritten or noisy totals.

### 4.3 P1 Stretch: Malaysian SME HR & Cross-Border Trade FAQ
* Q&A grounded in the **Employment Act 1955 (2022 amendments: 45-hour week, 98-day maternity leave)** and **LHDN MyInvois FAQs**, with clause citations and a *"Not legal advice"* disclaimer. Enabled by the generic `task_categories` + `pgvector` schema if time allows.

### 4.4 Next Categories (roadmap slide, not built)
* **Ledger audit review — biggest future market.** SSM Practice Directive 10/2024 raises the audit-exemption revenue threshold to RM1M (2025), RM2M (2026) and RM3M (2027). Exempt companies save the audit fee, but **nobody outside the business checks their books any more**, and Malaysia has only ~800 certified internal auditors. An AI auditor freelancer would run rules in code (duplicates, SST mismatches, FX errors), have the LLM explain each flag with its row and rule, and be scored on ledgers with planted anomalies. It would be an internal review, **not a statutory audit**.
* **Sales analytics:** trends and insights, scored against known answers.
* **Cash-flow projection:** scenarios from past P&L, scored by backtesting, labelled *"not financial advice"*.

---

## 5. The Trust Moat: "Tested Before You Hire"

### 5.1 Four-Pillar Verified Scorecard
1. **Quality (measured accuracy, languages, speed):**
   - **Hidden vs public datasets:** developers can test on the 3 public samples; the **Verified Scorecard** runs on the **20 hidden cases** stored on the server.
   - **Scoring:**
     1. *Schema and field accuracy:* strict Pydantic validation plus exact/fuzzy field F1 against ground-truth JSON (total in `sen`, line-item count, SKU/quantity).
     2. *Cross-provider LLM judge:* scores free-text quality (natural BM/Manglish/Mandarin tone, politeness, following instructions) with a **judge model from a different provider** than the freelancer's, to avoid self-preference bias.
     3. *Citation faithfulness:* every cited source chunk must exist in the reference corpus and support the field or statement.
   - **Tiers:** **Tier A (`≥85%`)**, **Tier B (`70–84%`)**, **Tier C (`<70%`)**, with test count (`18/20 passed · 90%`), per-language breakdown, p50/p95 latency and error rate.
   - **Free-chatbot baseline row:** the same 20 cases run through a free general chatbot with the same brief, shown on every comparison page so SMEs see the gap.
2. **Sources:** badges for **`Verified Official Corpus (RAG Cited)`** (e.g. LHDN MyInvois Classification Code Table), **`Merchant Knowledge Base (RAG Cited)`** and **`Uncited Generative Model`**.
3. **Privacy (PDPA 2010 and 2024 amendments):**
   - **Enforcement mode:** **`Platform-Enforced`** (hosted on kedAI, which controls storage and logs) vs **`Self-Declared (Developer Attested)`** (external webhook; data leaves kedAI).
   - **Residency and retention disclosure:** (a) app and DB region (`Singapore ap-southeast-1`), (b) AI provider and region, (c) model provider retention / no-training policy.
   - **PII Shield:** for Self-Declared webhooks, SMEs can turn on automatic masking of 12-digit MyKad numbers and `+60` phone numbers before sending, restored on return.
4. **Pricing (an estimate per task, in RM):**
   - For the SME's batch, each freelancer shows **min – max · likely** in RM, from its token profile measured on the hidden cases. The SME doesn't need to understand tokens.
   - kedAI holds the max, charges what was used (often below the min) and refunds the rest. About **1 task in 50** reaches the max and pauses for approval; the SME is **never charged above what they approved**. **Zero charge on failure:** a failed item costs RM 0.00.

### 5.2 Immutable Version Pinning & Badge Reset
- Every published freelancer version (prompt + model + RAG doc hashes, or webhook URL + schema version) gets a SHA-256 `config_hash` on an immutable `service_version`.
- Any change flips the badge from **`Verified`** to **`Unverified — Re-test Required`** until the benchmark runs again.

### 5.3 Responsibility When the AI Is Wrong
- **The owner stays in charge:** replies are drafts the owner sends; receipts are MyInvois-ready drafts, not filings or tax advice.
- **Evidence is shown:** every tax code and policy claim carries its source. A field the freelancer can't support is left empty and flagged, not guessed.
- **Errors cost the developer, not the SME:** invalid output isn't charged, and errors on the hidden cases lower the public score.

---

## 6. Developer Supply & Business Model

### 6.1 Two Ways to Publish an AI Freelancer
1. **Path A — Platform-hosted config (5-minute onboarding):** choose a model through kedAI's LLM/vision gateway, write the system prompt, upload optional Markdown/CSV knowledge (indexed into `pgvector`), and bind to the category's output schema.
2. **Path B — External webhook:** host your own Python/Node/agent backend and register an HTTPS endpoint implementing kedAI's signed `POST /execute` contract (HMAC-SHA256 signature plus a live connection test).

### 6.2 Revenue & Unit Economics
All money is tracked in a double-entry ledger in integer **`sen`** (`RM 1.00 = 100 sen`).

| Revenue stream | Pricing | Split | Why it works |
| :--- | :--- | :--- | :--- |
| **1. Verification fee** | **`RM 50.00`** per verification run *(simulated in MVP; 1 free sandbox check)* | 100% kedAI | Covers benchmark and judge compute, and stops spam submissions. |
| **2. Task commission** | Developer sets **one rate per 1,000 tokens** (at or above kedAI's floor: AI cost × 1.35). The SME sees an estimate per task (**min – max · likely**) and pays what was used from a prepaid wallet | **Hosted:** kedAI takes **20% commission** and deducts metered AI cost. **Webhook:** kedAI takes **15%**; developer keeps 85% and pays own compute. | The SME sees the likely cost before hiring and never pays above what they approved; efficient developers keep more. |

**Worked examples for one typical item (hosted, AI cost estimated on Claude Opus 5.5 at USD 4 / USD 20 per million tokens — *price to verify*). A batch of N items costs roughly N × the likely price:**

| Item | Likely SME price | Est. AI cost | kedAI commission | Developer net |
| :--- | :--- | :--- | :--- | :--- |
| `PasarChat Pro` reply (est. 3K in / 0.5K out tokens) | RM 0.15 | ≈ RM 0.09 | RM 0.03 | ≈ RM 0.03 |
| `MyInvois Vision+RAG` receipt (est. 5K in / 1K out tokens) | RM 0.35 | ≈ RM 0.17 | RM 0.07 | ≈ RM 0.11 |

On a smaller model (e.g. Claude Haiku 5.5 at USD 0.10 / USD 0.50, *to verify*) the reply's AI cost falls below RM 0.01. Estimates, metering and hold/capture/refund follow [the token estimation spec](docs/superpowers/specs/2026-12-06-token-estimation-engine-design.md) and [the form-first hire flow design](docs/superpowers/specs/2026-12-06-form-first-hire-flow-design.md). SMEs see RM figures only; token figures are for developers.

---

## 7. Tech Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui** | Side-by-side streaming diff views and a light, high-trust fintech look (`Plus Jakarta Sans`), deployed on **Vercel (`sin1` Singapore)**. |
| **Backend API & eval engine** | **FastAPI (Python 3.12, async)** | Parallel AI runs, SSE streaming, receipt OCR preprocessing, Pydantic v2 schemas, benchmark scoring, and currency/tax arithmetic in code. Deployed on **Railway**. |
| **AI & vision layer** | **Multi-model LLM & vision gateway** *(Gemini / Claude / GPT via configurable router)* | Smart Matching, BM/EN/ZH/Manglish generation, receipt vision OCR, embeddings for `pgvector` RAG, and the cross-provider judge. |
| **Database, vector RAG, auth & storage** | **Supabase (`ap-southeast-1` Singapore)** *(PostgreSQL + `pgvector` + Auth + signed storage)* | One managed regional platform, with Singapore data residency to disclose. |
| **External developer proof** | **Standalone demo webhook** *(FastAPI, separate Railway service)* | Shows signed webhook calls, PII masking and automatic release on webhook failure. |

---

## 8. Judging Demo Script (3 minutes)

1. **0:00–0:30 — Hook and the job form (Step 1):**
   - Smart Match in Manglish: *"Kedai saya dekat JB jual sparepart pergi SG juga, customer WhatsApp BM campur Mandarin, resit supplier pula bersepah nak sedia MyInvois."* → kedAI opens the **receipts form**.
   - Load a sample batch of **10 supplier receipts (7 RMB, 3 MYR)**, choose *Balanced*.
2. **0:30–1:20 — Personalised matches (Step 2):**
   - kedAI profiles the batch (`RMB 70% · MYR 30%`) and ranks: **`DocuScan` first** (*"70% of your receipts are RMB; DocuScan scored 100% on RMB and is cheaper"*), `MyInvois Vision+RAG` second, `FastOCR` last, free chatbot `[TBD]%` for reference. Each card shows **RM min – max · likely**.
   - Swap in the **MYR-heavy batch** → `MyInvois Vision+RAG` moves to first. Tick **"data must stay inside kedAI"** → the Self-Declared webhook drops out, with the reason shown.
3. **1:20–2:00 — Portfolio and free demo (Step 3):**
   - Open the evidence drawer (`20 hidden Malaysian receipts`, per-currency scores) and Arif's **verified profile**; run the free demo on item 1: exact `sen` totals, RMB kept as RMB, MYR conversion by code, cited **LHDN code**.
4. **2:00–2:35 — Hire, run and pay what was used (Steps 4–5):**
   - **Hire** → wallet top-up via **DuitNow QR (`SIMULATION`)** → kedAI holds the max → 10 items run → **charged RM a, refunded RM b** → results table with an arithmetic-mismatch flag → CSV export. Arif's dashboard shows gross, commission, AI cost and net.
5. **2:35–3:00 — Trust flex and what's next:**
   - Demo switch: **force an over-estimate** → the task pauses with partial results and *"About RM X – Y more"*. Webhook timeout → that item costs **RM 0.00**. Close on **Next Categories**: audit-exempt SMEs with nobody checking their books.

---

## 9. Success Metrics, Market & Roadmap

### 9.1 Hackathon Targets
- **Benchmark:** 20 multilingual customer messages + 20 receipts/invoices with reproducible scores, plus the measured free-chatbot baseline on both.
- **Speed:** `< 1.5s` to first progress event; `< 6.0s` p95 side-by-side text; `< 10.0s` p95 vision OCR.
- **Zero false charges:** `100%` of simulated timeouts or malformed webhook runs cost RM 0.00.
- **Honest estimates:** fewer than **2%** of simulated tasks reach the max; no SME is ever charged above what they approved.
- **Personalisation that shows:** the top pick changes between an RMB-heavy and an MYR-heavy batch, with the reason given in numbers.

### 9.2 Competition
- **Accounting software** (Xero, SQL Accounting, AutoCount, Bukku) is adding AI and receipt-capture features *[which features each offers: to verify]*. kedAI works with any receipt or chat whatever software the SME uses, tests freelancers independently on Malaysian cases, and lets SMEs compare several.
- **Built-in chat assistants** in messaging and marketplace apps *[to verify per platform]* give general answers; kedAI freelancers cite the shop's own policy and output a structured order row.
- **Free general chatbots:** no measured accuracy on Malaysian cases, no citations, no structured output; this is the gap the baseline row shows.

### 9.3 Go-to-Market
- **Receipts through accounting and bookkeeping firms:** one firm like Mr Tan's brings 12 SMEs' receipts.
- **Replies through Shopee and WhatsApp seller communities**, with the free sandbox as the hook.
- **Developers through Malaysian university and hackathon communities.**

### 9.4 Post-Hackathon Roadmap
- **Phase 2 (Months 1–2 — pilot):** real Billplz / Stripe Malaysia FPX and DuitNow, SSM e-Info verification, WhatsApp Business Cloud API, and SQL Accounting / AutoCount CSV connectors.
- **Matching at scale:** once the catalogue grows to hundreds of freelancers, an AI search step shortlists candidates before code ranks them.
- **Live AI gateway for webhook freelancers:** all their model calls routed through kedAI so tokens are metered live, not simulated.
- **Phase 3 (Months 3–6 — next categories):** ledger audit review for audit-exempt SMEs, then sales analytics and cash-flow projection; ASEAN cross-border packs (MY–SG–ID–TH e-invoicing, customs HS-code assistants).
