# Product Requirements Document (PRD): kedAI

> **Tagline:** *kedAI — tested AI freelancers for the everyday jobs Malaysian SMEs pay people to do.*  
> **Track:** SMEs & Cross-Border Commerce  
> **Target Scope:** Hackathon MVP (live 7-step end-to-end demo with simulated Malaysian checkout)  
> **Core Value Loop:** `Developer builds AI freelancer → kedAI tests it on Malaysian data → SME hires it per job → Developer earns RM`  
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

1. **Smart Matching:** the owner describes the need in BM, English, Chinese or Manglish, and kedAI recommends the job category and the best-fit tested freelancers for their language, privacy needs and budget.
2. **Verified Scorecards:** every freelancer shows measured **Quality**, **Sources**, **Privacy** and a **fixed RM price**, next to a **free general chatbot baseline** run on the same hidden cases.
3. **Free side-by-side trial, then pay per job:** SMEs run 2–3 freelancers on Malaysian sample data before paying a fixed RM price per job. Developers earn on every successful job.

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
| **1. Puan Aisyah** *(local & cross-border retail SME owner)* | Runs a 7-person homeware and packaged-food SME in Petaling Jaya selling on WhatsApp, Shopee MY and Shopee SG; buys stock from Guangzhou and Johor suppliers. | Reply fast to BM/English/Mandarin/Manglish buyers; turn messy WhatsApp orders into order rows; digitise MYR/RMB/SGD supplier receipts for MyInvois. | Compares tested freelancers in 30 seconds; pays a fixed RM price per reply or receipt; customer phone/IC numbers are masked. |
| **2. Mr Tan** *(SME accounting & ops manager)* | Handles bookkeeping and vendor compliance for 12 Malaysian trading SMEs moving to MyInvois e-invoicing. | Extract line items, TIN/SSM numbers, SST and LHDN classification codes from crumpled thermal receipts and PDF invoices, with code citations. | Sees measured accuracy (`Tier A · 93% on 20 Malaysian receipts`, free chatbot `[TBD]%`) and cited code-table entries before using a freelancer for all 12 clients. |
| **3. Arif** *(indie Malaysian AI developer)* | Python/LLM developer in Cyberjaya with a MyInvois vision-OCR + RAG pipeline on FastAPI. | Publish his webhook as an AI freelancer, earn a credible Verified Scorecard, and get paid per job without cold-calling SME owners. | SSM/KYC storefront, a scorecard that proves he beats a free chatbot, and automatic RM payouts. |

---

## 3. Canonical 7-Step User Journey

```
[Step 1] User memilih tugas      Select the job (Smart Matching or category cards)
   ↓
[Step 2] User membandingkan AI   Compare 2–3 AI freelancers + free-chatbot baseline on the Scorecard
   ↓
[Step 3] User melihat profil     Inspect the SSM/KYC-verified developer profile
   ↓
[Step 4] User mencoba data       Free side-by-side run on Malaysian sample cases or own snippet
   ↓
[Step 5] AI mengerjakan tugas    Parallel live run (hosted + webhook), streamed progress
   ↓
[Step 6] User mendapat hasil     Side-by-side output, field diff, source citations
   ↓
[Step 7] Pembayaran              Fixed RM price per job: wallet hold → capture on valid output → developer payout
```

### Detailed Step-by-Step Experience
1. **Step 1 — Select job:**
   - **Smart Matching bar:** input in BM, English, Chinese or Manglish plus budget/language chips. kedAI recommends the category and top freelancers, explained in the user's language.
   - **Category cards:** each live category shows the number of tested freelancers, the lowest fixed price per job and supported languages (`BM · EN · 中文 · Manglish`).
2. **Step 2 — Compare AI freelancers:**
   - Three freelancers in a **4-pillar trust matrix** (Quality, Sources, Privacy, Fixed Price), with a **"Free chatbot baseline" row** shown for reference (not for hire).
   - Every score has an **evidence drawer**: test date, sample size (`n = 20 hidden Malaysian cases`), per-language accuracy (`BM: 95% | Manglish: 90% | ZH: 88%`), p50/p95 speed and failure rate.
3. **Step 3 — View seller profile:**
   - `SSM Verified Business` (12-digit new format, e.g. `202301012345`, plus legacy display) or `KYC Verified Indie Developer`.
   - Version log (`v1.2.0 — Verified`), 30-day uptime, p95 latency, scorecard trend, privacy attestation, and SME reviews labelled **Simulated** in the demo.
4. **Step 4 — Try sample data:**
   - **Free side-by-side sandbox**, no card needed.
   - One-click Malaysian and cross-border samples per category (e.g. a Manglish + Mandarin WhatsApp order from a Singapore buyer; a crumpled hardware-shop thermal receipt; an RMB supplier invoice), plus a rate-limited custom sample.
5. **Step 5 — AI runs the job:**
   - FastAPI runs the selected freelancers concurrently (platform-hosted and external webhooks) and streams SSE progress: PII masking, source retrieval, OCR, elapsed time.
6. **Step 6 — Receive the result:**
   - **Formatted output:** a reply in the buyer's language plus an order row, or a MyInvois-ready line-item table with the currency conversion done by code.
   - **Field diff and citations panel:** shows where Freelancer A cited LHDN classification code `004` or caught a Manglish correction (`"eh tak jadi 3, bagi 5 kotak"`), and where the weaker freelancer or the free chatbot missed it or invented an uncited code.
   - CTA on each card: **"Hire for this job — RM 0.15 / reply"** or **"— RM 0.35 / receipt"**.
7. **Step 7 — Simulated payment:**
   - A watermarked **`SIMULATION — DEMO ENVIRONMENT`** checkout in **RM**:
     - **Prepaid wallet top-up** (e.g. `RM 10.00`). Each job's fixed price is **held** when it starts, **captured** only on valid schema output, and **released** if the freelancer fails.
     - **Payment methods:** **DuitNow QR**, **FPX** (generic bank dropdown, no cloned bank login pages), **GrabPay** or **corporate card**.
   - **"Simulate Instant Payment"** writes to the double-entry `sen` ledger, unlocks the SME's workspace/API key and updates the **Developer Earnings Dashboard** live (`Gross RM`, `kedAI commission`, `AI cost`, `Net to developer`).

---

## 4. Hackathon MVP Scope

Two **P0 categories**, each with **3 competing freelancers** (at least 1 live external developer webhook and 1 deliberately weak baseline service), plus the **free-chatbot baseline** measured on the same hidden cases.

### 4.1 P0 Category 1: Multilingual Customer Replies & Cross-Border Order Capture
* **SME job:** turn messy WhatsApp / Shopee / social chats (BM, English, Mandarin or Manglish, including MY–SG shipping questions) into:
  1. A **polite, natural reply** in the buyer's language and register.
  2. A **structured order row** (items, SKU match, revised quantities, delivery state/country, currency, urgency) ready for spreadsheet/ERP export.
* **Competing freelancers (3):**
  1. **`PasarChat Pro MY-SG`** (platform-hosted + store policy RAG · Tier A · `91%` on 20 cases · **`RM 0.15/reply`**): handles Manglish corrections (*"eh cancel yang merah, tukar biru 2 set"*), Mandarin slang and SG postage rules cited from merchant policy; Platform-Enforced privacy.
  2. **`WarungBot Webhook v2`** (external developer webhook · Tier A/B · `86%` on 20 cases · **`RM 0.12/reply`**): fast and cheap; `Self-Declared` privacy, so kedAI's MyKad/phone masking applies.
  3. **`QuickReply Basic`** (platform-hosted, no RAG · Tier C · `62%` on 20 cases · **`RM 0.05/reply`**): misreads Manglish negations and guesses shipping fees without citations.
  - **Free chatbot baseline** (ChatGPT free tier, same instructions pasted in, not for hire): `[TBD]%` on the same 20 cases, measured before the pitch.
* **Cross-border example in the sample set:** a Singapore buyer asks for Jurong delivery and SGD postage in mixed Manglish; the reply cites the shop's SG postage rule and the order row records destination `SG`, currency `SGD`.
* **Benchmark (`n = 20` hidden + `3` public):** 5 Manglish, 5 BM, 5 Malaysian Mandarin/mixed English, 5 multi-turn order changes/refund queries.

### 4.2 P0 Category 2: Invoice & Receipt Extraction for MyInvois
* **SME job:** extract fields from thermal receipts, PDF supplier bills and cross-border (SGD / RMB / USD → MYR) invoices into **MyInvois-ready fields**: supplier name, SSM/TIN format check, date, currency and line items, subtotal, SST/tax type, and a suggested **LHDN item classification code** with the code-table entry cited; CSV/JSON download.
  > *Guardrail:* labelled **"MyInvois-Ready Field Extraction (Draft Assist)"**. It never claims LHDN certification, never files tax, and isn't tax advice.
* **Currency conversion is done by code** at the rate for the invoice date, never by the LLM.
* **Competing freelancers (3):**
  1. **`MyInvois Vision+RAG Extractor`** (platform-hosted vision + LHDN code RAG · Tier A · `93%` on 20 receipts · **`RM 0.35/receipt`**): cites the code definition for every line item.
  2. **`DocuScan Cross-Border API`** (external developer webhook · Tier B · `84%` on 20 receipts · **`RM 0.25/receipt`**): strong on bilingual Guangzhou and Singapore supplier invoices; `Self-Declared` privacy.
  3. **`FastOCR Lite`** (text-only baseline · Tier C · `58%` on 20 receipts · **`RM 0.10/receipt`**): invents LHDN codes without citations and drops SST lines on faded receipts.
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
4. **Pricing (fixed RM per job, no token jargon):**
   - Each freelancer shows **one fixed RM price per job** (per reply, per receipt). **Zero charge on failure:** a timeout or invalid output releases the held amount.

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
| **2. Job commission** | Developer sets a **fixed RM price per job** (e.g. `RM 0.15/reply`, `RM 0.35/receipt`); SME pays from a prepaid wallet | **Hosted:** kedAI takes **20% commission** and deducts metered AI cost. **Webhook:** kedAI takes **15%**; developer keeps 85% and pays own compute. | One clear price for the SME; efficient developers keep more of it. |

**Worked examples (hosted, AI cost estimated on Claude Opus 5.5 at USD 4 / USD 20 per million tokens — *price to verify*):**

| Job | SME price | Est. AI cost | kedAI commission | Developer net |
| :--- | :--- | :--- | :--- | :--- |
| `PasarChat Pro` reply (est. 3K in / 0.5K out tokens) | RM 0.15 | ≈ RM 0.09 | RM 0.03 | ≈ RM 0.03 |
| `MyInvois Vision+RAG` receipt (est. 5K in / 1K out tokens) | RM 0.35 | ≈ RM 0.17 | RM 0.07 | ≈ RM 0.11 |

On a smaller model (e.g. Claude Haiku 5.5 at USD 0.10 / USD 0.50, *to verify*) the reply's AI cost falls below RM 0.01. Token metering and hold/capture follow [the token estimation spec](docs/superpowers/specs/2026-12-06-token-estimation-engine-design.md). SMEs see only the fixed price; token figures are for developers.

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

1. **0:00–0:30 — Smart Matching in Manglish (Step 1):**
   - Paste: *"Kedai saya dekat JB jual sparepart pergi SG juga, customer WhatsApp BM campur Mandarin, resit supplier pula bersepah nak sedia MyInvois."*
   - kedAI highlights **Customer Replies** and **MyInvois Receipt Extraction**, with fixed prices per job.
2. **0:30–1:10 — Scorecards, baseline and seller trust (Steps 2 & 3):**
   - Open **Receipt Extraction**: `93% Tier A` vs `84% Tier B webhook` vs `58% Tier C` vs **free chatbot `[TBD]%`**. Open the evidence drawer (`20 Malaysian receipts tested`), point at `Platform-Enforced` vs `Self-Declared` badges, and click into Arif's **SSM-verified profile**.
3. **1:10–2:00 — Side-by-side live run (Steps 4–6):**
   - Run `MyInvois Vision+RAG`, `DocuScan Webhook` and `FastOCR Lite` on an RMB supplier invoice.
   - Freelancer A extracts exact `sen` totals, converts RMB → MYR in code and cites **LHDN code `004`**; the webhook succeeds with MyKad/phone masked; the baseline invents a tax code.
4. **2:00–2:30 — Fixed-price checkout and developer payout (Step 7):**
   - **"Hire for this job — RM 0.35 / receipt"** → wallet top-up via **DuitNow QR (`SIMULATION`)** → hold → valid output → capture → Arif's dashboard shows gross, commission, AI cost and net.
5. **2:30–3:00 — Trust flex and what's next:**
   - Edit one line of a freelancer's prompt → badge resets to **`Re-test Required`**; trigger a webhook timeout → **`RM 0.00 charged`**. Close on **Next Categories**: audit-exempt SMEs with nobody checking their books.

---

## 9. Success Metrics, Market & Roadmap

### 9.1 Hackathon Targets
- **Benchmark:** 20 multilingual customer messages + 20 receipts/invoices with reproducible scores, plus the measured free-chatbot baseline on both.
- **Speed:** `< 1.5s` to first progress event; `< 6.0s` p95 side-by-side text; `< 10.0s` p95 vision OCR.
- **Zero false charges:** `100%` of simulated timeouts or malformed webhook runs release the hold.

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
- **Phase 3 (Months 3–6 — next categories):** ledger audit review for audit-exempt SMEs, then sales analytics and cash-flow projection; ASEAN cross-border packs (MY–SG–ID–TH e-invoicing, customs HS-code assistants).
