# Product Requirements Document (PRD): KedaiAI

> **Tagline:** *KedaiAI — AI services for Malaysian SMEs, tested before you trust them.*  
> **Track:** SMEs & Cross-Border Commerce  
> **Target Scope:** Hackathon / Competition MVP (Live 7-Step End-to-End Working Demo with Simulated Malaysian Checkout)  
> **Core Value Loop:** `Developer builds AI → KedaiAI benchmarks on Malaysian data → SME compares & rents → Developer earns RM income`  
> *(Developer membuat AI → UMKM menyewa → Developer mendapat penghasilan)*

---

## 1. Executive Summary & Problem Statement

### 1.1 The Problem
Malaysia's >1.1 million Micro, Small, and Medium Enterprises (MSMEs / UMKM) — spanning retail, F&B, logistics, accounting, and MY–SG–CN cross-border commerce — urgently need task-specific AI for daily operations such as **answering multilingual customer inquiries** and **extracting supplier invoices/receipts for e-invoicing**. However, two structural market failures block adoption:

1. **The SME Trust & Evaluation Gap (Demand Side):**
   - SMEs cannot build in-house AI systems and are overwhelmed by generic global AI tools priced in USD tokens.
   - Off-the-shelf Silicon Valley wrappers frequently fail on real Malaysian inputs: code-switched **Manglish**, Bahasa Melayu (BM), Mandarin/Cantonese slang, WhatsApp voice/chat abbreviations, SST/MyInvois tax fields, and cross-border SGD/RMB/MYR supplier receipts.
   - SMEs have **no objective way to compare quality, knowledge sources, PDPA data privacy, and RM pricing** before committing money and sensitive business data.
2. **The Local Developer Distribution Gap (Supply Side):**
   - Malaysian and regional indie AI developers, student builders, and boutique agencies can build sharp, domain-tuned AI workflows (using custom prompts, RAG, vision OCR, and fine-tuned APIs), but lack a **trusted B2B sales channel** to reach traditional SMEs who distrust unverified software vendors.

### 1.2 The KedaiAI Solution
**KedaiAI** is a curated, benchmark-verified **AI Service Marketplace for Malaysian SMEs**. Instead of selling raw prompts or opaque chatbots, KedaiAI tests every developer-submitted AI service against **standardized Malaysian & cross-border test datasets** before issuing a **Verified Scorecard**.

1. **Smart Matching (Multilingual Intent Router):** An SME owner describes their business pain in BM, English, Chinese, or Manglish (e.g., *"Saya jual barang dapur import dari China dekat Shopee & WhatsApp, customer chat BM campur Cina, resit supplier pula dalam RMB, bajet RM50 sebulan"*), and KedaiAI recommends the exact task category and best-fit verified services for their language, privacy needs, and RM budget.
2. **Verified Scorecards (4-Pillar Trust Matrix):** Every listed service displays measured scores from KedaiAI's hidden Malaysian benchmark suite across **Quality (Accuracy & Language Breakdown)**, **Sources (RAG Citation Faithfulness)**, **Privacy (PDPA 2010/2024 Enforcement Tiers)**, and **Transparent RM Pricing**.
3. **Side-by-Side Live Sandbox & Risk-Free Rental:** SMEs compare 2–3 competing AI services side-by-side on real Malaysian sample data (or their own test snippet) before renting per-use or monthly in **MYR**, while developers earn recurring revenue from every successful run.

---

## 2. Target Personas

| Persona | Profile & Context | Core Jobs-to-be-Done (JTBD) | Pain Points Solved by KedaiAI |
| :--- | :--- | :--- | :--- |
| **1. Puan Aisyah** *(Local & Cross-Border Retail SME Owner)* | Runs a 7-person homeware & packaged food SME in Petaling Jaya selling on WhatsApp, Shopee MY, and Shopee SG; sources stock from Guangzhou & Johor suppliers. | Reply fast to BM/English/Mandarin/Manglish buyer chats; turn messy WhatsApp orders into structured order rows; digitize MYR/RMB/SGD supplier receipts for LHDN MyInvois preparation. | Avoids USD tools that fail on Manglish; compares side-by-side results in 30 seconds; pays predictably in RM without risking customer phone/IC leaks. |
| **2. Mr. Tan** *(SME Accounting & Ops Manager)* | Manages bookkeeping and vendor compliance for 12 Malaysian trading SMEs transitioning to LHDN MyInvois e-invoicing. | Extract line items, TIN/SSM numbers, SST, and LHDN classification codes accurately from crumpled thermal receipts and PDF invoices with verifiable code citations. | Sees measured extraction accuracy (`Tier A · 92% on 20 Malaysian receipts`) and exact LHDN code-table source citations before renting for his team. |
| **3. Arif** *(Indie Malaysian AI Developer / Seller)* | Python/LLM developer in Cyberjaya who built a high-accuracy MyInvois Vision-OCR + RAG pipeline on FastAPI, plus quick prompt workflows. | Publish his external FastAPI webhook (or platform-hosted config), earn a credible third-party **Verified Scorecard**, and monetize SME usage without cold-calling bosses. | Instant SSM/KYC developer storefront, automated benchmark badge that proves his tool beats cheap uncited wrappers, and automated RM revenue payouts. |

---

## 3. Canonical 7-Step User Journey (Golden Hackathon Flow)

KedaiAI implements the exact 7-step buyer journey from discovery to simulated checkout, augmented by **Smart Matching** at entry and live **Developer Earnings** settlement at exit:

```
[Step 1] User memilih tugas (Select Task via Smart Matching or Category Tiles)
   ↓
[Step 2] User membandingkan AI (Compare 2–3 Services in the 4-Pillar Trust Matrix)
   ↓
[Step 3] User melihat profil seller (Inspect SSM/KYC Verified Developer Profile & Audit History)
   ↓
[Step 4] User mencoba data contoh (Select Malaysian Sample Data or Custom Test Input in Side-by-Side Sandbox)
   ↓
[Step 5] AI mengerjakan tugas (Parallel Live Streaming Execution via Hybrid Hosted/Webhook Engine)
   ↓
[Step 6] User mendapat hasil (Side-by-Side Structured Output, Field Diff, & RAG Source Citations)
   ↓
[Step 7] Pembayaran disimulasikan (Simulated MYR Checkout → Wallet Hold/Capture or Monthly Quota → Live Developer Payout)
```

### Detailed Step-by-Step Experience
1. **Step 1 — Select Task (`User memilih tugas`):**
   - Landing page offers **two zero-jargon entry paths**:
     - **Smart Matching Bar:** Natural-language input accepting BM, English, Chinese, or Manglish + quick budget/language chips. AI parses business context, cross-border needs, languages, and RM budget, recommending the optimal task category and top-ranked services with a friendly explanation in the user's input language.
     - **Direct Task Category Cards:** Visual cards for the MVP task categories showing number of verified services, starting RM price, and supported languages (`BM · EN · 中文 · Manglish`).
2. **Step 2 — Compare AI (`User membandingkan AI`):**
   - Displays 3 competing developer services in a **4-Pillar Trust Matrix** (**Quality Scorecard**, **Sources & Citations**, **PDPA Privacy Tier**, **RM Pricing**).
   - Every score badge has an **interactive Evidence Drawer/Tooltip** showing test date, sample size (e.g., `n = 20 hidden Malaysian cases`), per-language accuracy breakdown (`BM: 95% | Manglish: 90% | ZH: 88%`), p50/p95 speed, and failure rate.
   - User checks 2 (or up to 3) services to launch into comparison, or clicks a developer's name to inspect credentials.
3. **Step 3 — View Seller Profile (`User melihat profil seller`):**
   - Trust-centric developer storefront displaying:
     - **Verification Credentials:** `SSM Verified Business` (supporting 12-digit new format e.g. `202301012345` + legacy registration display) or `KYC Verified Indie Developer` badge.
     - **Service Reliability & Version History:** Immutable version log (`v1.2.0 — Verified`), live 30-day uptime %, p95 latency, historical scorecard trend, privacy attestation, and verified Malaysian SME reviews.
4. **Step 4 — Try Sample Data (`User mencoba data contoh`):**
   - **Zero-Friction Free Side-by-Side Sandbox** (no credit card or pre-auth required for sample runs).
   - Pre-loaded **1-Click Malaysian & Cross-Border Sample Cases** per category (e.g., messy Manglish+Mandarin WhatsApp order chat; crumpled Malaysian mamak/hardware receipt + SGD/RMB cross-border supplier invoice image), plus an option to type/upload a rate-limited custom test sample.
5. **Step 5 — AI Executes Task (`AI mengerjakan tugas`):**
   - FastAPI backend executes the selected competing services concurrently (mixing **Platform-Hosted AI configs** and **External Developer Webhooks** seamlessly) and streams live Server-Sent Events (SSE) progress: PII redaction status, RAG source retrieval, OCR vision parsing, and elapsed latency timer (`1.6s`).
6. **Step 6 — User Receives Result (`User mendapat hasil`):**
   - Side-by-side comparison cards render:
     - **Formatted Business Output** (e.g., customer reply in matching language + structured Order JSON table, or MyInvois-ready line-item table with currency conversion notes).
     - **Visual Field Diff & Source Citations Panel:** Highlights where Service A accurately cited an LHDN Classification Code (`Class 004`) or caught a Manglish quantity update (`"eh tak jadi 3, bagi 5 kotak"`), while weaker Service C missed the correction or hallucinated uncited tax codes.
   - Clear CTA on each card: **"Rent This AI Service"** (`Per-Run Top-Up` or `Monthly Organisation Plan`).
7. **Step 7 — Simulated Payment (`Pembayaran disimulasikan`):**
   - Opens a clean, watermarked **`SIMULATION — DEMO ENVIRONMENT`** Malaysian checkout modal in **MYR (`RM`)**:
     - **Rental Plan Toggle:**
       - **Pay-Per-Use Wallet Top-Up** (e.g., `RM 10.00` starter credit at `RM 0.25 / run` — funds held on run start, captured only on valid schema output, auto-released if webhook fails!).
       - **Per-Organisation Monthly Rental** (e.g., `RM 49.00 / month` shared across the SME's staff for up to 300 runs; failed runs automatically refund quota).
     - **Malaysian Payment Method Selector:** **DuitNow QR** (simulated scan-to-pay), **FPX Online Banking** (generic bank name dropdown — *no cloned bank login pages to prevent phishing-UI optics*), **GrabPay**, or **Corporate Card**.
   - Upon clicking **"Simulate Instant Payment"**, the transaction commits to the double-entry `sen` ledger, unlocks the SME's active rental workspace/API key, and updates the **Developer Earnings Dashboard** in real time (`Gross RM`, `Platform Fee`, `Net Developer Payout`).

---

## 4. Hackathon MVP Scope: Categories, Seeded Services & Test Sets

To guarantee a sharp, measurable hackathon demo aligned with the **SMEs & Cross-Border Commerce** track, the MVP focuses on **2 P0 Core Categories** (with 3 competing services each, including at least 1 live External Developer Webhook and 1 deliberately weaker baseline to demonstrate scorecard differentiation), plus **1 P1 Stretch Category** supported by the extensible schema.

### 4.1 P0 Category 1: Multilingual Customer Replies & Cross-Border Order Extraction
* **SME Job:** Convert messy incoming WhatsApp / Shopee / social commerce chats (in BM, English, Mandarin, or code-switched Manglish, including MY–SG cross-border shipping inquiries) into:
  1. A **polite, natural customer reply** matching the buyer's exact language/register.
  2. A **structured Order & Intent JSON** (items, SKU match, revised quantities, delivery state/country, currency, urgency flag) ready for spreadsheet/ERP export.
* **Seeded Competing Services (3):**
  1. **`PasarChat Pro MY-SG` (Platform-Hosted + Store FAQ RAG · Tier A · `91%` on 20 cases · `RM 0.15/run` or `RM 39/mo`):** Excels at Manglish quantity corrections (*"eh cancel yang merah, tukar biru 2 set"*), Mandarin slang, SG cross-border postage rules cited from merchant policy RAG, and Platform-Enforced Zero Data Retention.
  2. **` WarungBot Webhook v2` (External Developer Webhook · Tier A/B · `86%` on 20 cases · `RM 0.12/run` or `RM 29/mo`):** Live third-party Python webhook hosted externally; fast and cheap, carries `Self-Declared` privacy badge (triggering KedaiAI's automatic phone/MyKad PII masking option).
  3. **`QuickReply Basic` (Platform-Hosted Uncited Baseline · Tier C · `62%` on 20 cases · `RM 0.05/run`):** Naive single-prompt wrapper without merchant policy RAG; misinterprets Manglish negations and guesses cross-border shipping fees without citations — visually proving why cheap untested AI costs SMEs money.
* **Benchmark Dataset (`n = 20` hidden + `3` public samples):** 20 realistic Malaysian & MY–SG cross-border customer messages (5 Manglish code-switched, 5 Bahasa Melayu, 5 Malaysian Mandarin/mixed English, 5 noisy multi-turn order modifications/refund queries).

### 4.2 P0 Category 2: Invoice & Receipt Extraction for MyInvois e-Invoicing
* **SME Job:** Extract structured fields from photographed thermal receipts, PDF supplier bills, and cross-border (SGD / RMB / USD → MYR) commercial invoices into **MyInvois-ready structured fields** (Supplier Name, SSM/TIN format check, Invoice Date, Currency & Line Items, Subtotal, SST/Tax Type, and suggested **LHDN Item Classification Code** with official code-table source citations) + CSV/JSON download.
  > *Compliance Guardrail:* Labelled strictly **"MyInvois-Ready Field Extraction (Draft Assist)"** — never claiming legal LHDN certification or direct tax filing advice.
* **Seeded Competing Services (3):**
  1. **`MyInvois Vision+RAG Extractor` (Platform-Hosted Vision + LHDN Code RAG · Tier A · `93%` on 20 receipts · `RM 0.35/run` or `RM 59/mo`):** Multimodal vision extraction paired with `pgvector` RAG over official LHDN MyInvois Classification Codes (`001`–`045`) and Tax Type tables; cites exact code definitions for every line item.
  2. **`DocuScan Cross-Border API` (External Developer Webhook · Tier B · `84%` on 20 receipts · `RM 0.25/run` or `RM 45/mo`):** Strong on bilingual Chinese/English Guangzhou & Singapore supplier invoices; `Self-Declared` privacy tier.
  3. **`FastOCR Lite` (Platform-Hosted Text-Only Baseline · Tier C · `58%` on 20 receipts · `RM 0.10/run`):** Hallucinates LHDN classification codes without RAG citations and drops SST tax breakdowns on faded Malaysian thermal receipts.
* **Benchmark Dataset (`n = 20` hidden + `3` public samples):** 20 diverse Malaysian & cross-border receipts/invoices (Malaysian hardware/F&B thermal receipts in BM/EN, SST invoices, bilingual CN/EN import invoices in RMB/SGD, handwritten/noisy totals).

### 4.3 P1 Stretch Category (Post-Core Polish): Malaysian SME HR & Cross-Border Trade FAQ
* **SME Job:** Q&A grounded in verified **Employment Act 1955 (incorporating 2022 Amendments: 45-hour week, 98-day maternity leave)** and **LHDN MyInvois General FAQs** with mandatory clause citations and a *"Not legal advice"* disclaimer. *(Enabled seamlessly by the platform's generic `task_categories` + `pgvector` RAG schema if time permits.)*

---

## 5. The Trust Moat: How "Tested Before You Trust Them" Works

Hackathon judges will immediately ask: *"Are these scorecards hardcoded numbers, or does your platform actually verify AI tools?"* KedaiAI makes verification **real, repeatable, and tamper-evident**:

### 5.1 Four-Pillar Verified Scorecard
1. **Quality (Measured Accuracy, Language Support & Speed):**
   - **Hidden vs. Public Datasets:** Developers can test against the 3 public samples, but the **Verified Scorecard** runs against the **20 hidden Malaysian test cases** stored server-side.
   - **Tri-Metric Scoring:**
     1. *Deterministic Schema & Field Accuracy:* Strict Pydantic schema validation + exact/fuzzy field F1 against ground-truth JSON (e.g., extracted total in `sen`, line-item count, order SKU/quantity).
     2. *Cross-Provider LLM-as-Judge Rubric:* Evaluates free-text quality (natural BM/Manglish/Mandarin tone, politeness, instruction adherence) using a **judge model from a different provider** than the service's execution model to prevent self-preference bias.
     3. *Citation Faithfulness Score:* Verifies that every cited RAG source chunk ID exists in the reference corpus and semantically supports the attached field/statement.
   - **Honest Tiered Display:** Displays **Tier A (`≥85%`)**, **Tier B (`70–84%`)**, or **Tier C (`<70%`)** alongside exact test count (`18/20 passed · 90%`), per-language breakdown (`BM`, `EN`, `中文`, `Manglish`), p50/p95 latency, and error rate.
2. **Sources (Knowledge & Hallucination Transparency):**
   - Badges distinguish **`Verified Official Corpus (RAG Cited)`** (e.g., LHDN MyInvois Classification Code Table v1.1), **`Merchant Knowledge Base (RAG Cited)`**, and **`Uncited Generative Model`**.
3. **Privacy (PDPA 2010 & 2024 Amendment Transparency):**
   - Never conflates hosted guarantees with unverified third-party endpoints. Every service displays two honest layers:
     - **Enforcement Mode:** **`Platform-Enforced`** (Platform-Hosted config where KedaiAI controls database storage and logs) vs. **`Self-Declared (Developer Attested)`** (External Webhook where payload leaves KedaiAI).
     - **3-Part Residency & Retention Disclosure:** *(a) App & DB Storage Region (`Singapore ap-southeast-1`)*, *(b) AI Inference Provider & Region*, and *(c) Model Provider Zero-Data-Retention / No-Training Policy*.
   - **Built-in PII Shield:** For `Self-Declared` external webhooks, SMEs can toggle **Automatic Malaysian PII Masking** (redacting 12-digit MyKad IC numbers `XXXXXX-XX-XXXX` and `+60` phone numbers before dispatch, restoring placeholders on return).
4. **Pricing (Predictable MYR Without Token Jargon):**
   - Quoted strictly in **Ringgit Malaysia (`RM`)** per completed valid task or per-organisation monthly quota. **Zero Charge on Failure:** If a service times out or fails Pydantic output validation, the SME's held `sen` or monthly quota is automatically refunded.

### 5.2 Immutable Version Pinning & Live Badge Reset
- Every published AI service configuration (prompt + model + RAG doc hashes, or external webhook URL + schema version) generates a SHA-256 `config_hash` stored on an immutable `service_version`.
- If a developer edits their prompt or swaps their webhook URL, KedaiAI automatically flips the badge from **`Verified`** to **`Unverified — Re-test Required`** until the automated benchmark suite completes on the new version.

---

## 6. Hybrid Developer Supply & Business Model

### 6.1 Dual Developer Onboarding Paths ("Developer membuat AI")
1. **Path A — Platform-Hosted Config (5-Minute Onboarding):** Developer defines system prompt, selects model via KedaiAI's LLM/Vision Gateway, uploads optional Markdown/CSV knowledge sources (indexed into `pgvector`), and binds to the category's structured output schema.
2. **Path B — External Webhook API (Bring-Your-Own Stack):** Developer hosts their own custom Python/Node/agent backend anywhere and registers an HTTPS endpoint implementing KedaiAI's signed `POST /execute` contract (verified via HMAC-SHA256 signature and live connection test).

### 6.2 Revenue & Unit Economics ("Developer mendapat penghasilan")
 KedaiAI monetizes through **two transparent revenue streams**, tracked in an auditable double-entry ledger denominated in integer **`sen`** (`RM 1.00 = 100 sen`):

| Revenue Stream | Pricing Structure | Platform vs. Developer Split | Why It Works Economically |
| :--- | :--- | :--- | :--- |
| **1. Developer Verification Fee** | **`RM 50.00`** per major service verification run *(simulated in MVP; includes 1 free sandbox check)* | **100% KedaiAI** (covers multi-case LLM-judge & vision benchmark compute costs + prevents spam submissions) | Aligns incentives: serious developers pay a modest fee to earn the high-converting **Verified Scorecard**, funding benchmark compute. |
| **2. SME Rental & Usage Commission** *(Per-Run Wallet or Monthly Org Quota)* | SMEs pay `RM 0.10 – RM 0.50 / run` or `RM 29 – RM 59 / org / month` (with run quota) | **Platform-Hosted AI:** KedaiAI deducts metered inference cost + **20% commission**; Developer earns ~65–75% net.<br>**External Webhook AI:** KedaiAI takes **15% commission**; Developer keeps **85% net** (developer pays own compute). | Protects platform gross margins on hosted GPU/token usage while rewarding external webhook developers with an 85% payout share. |

---

## 7. Confirmed Tech Stack Summary

| Layer | Technology Choice | Rationale for Hackathon MVP |
| :--- | :--- | :--- |
| **Frontend** | **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui** | Fast responsive UI, side-by-side streaming diff views, high-trust Light-Mode B2B Fintech aesthetic (`Plus Jakarta Sans`), deployed on **Vercel (`sin1` Singapore)**. |
| **Backend API & Eval Engine** | **FastAPI (Python 3.12, Async)** | Ideal Python ecosystem for async parallel AI execution, SSE streaming, multimodal receipt OCR/vision preprocessing, Pydantic v2 schema enforcement, and automated benchmark evaluation; deployed on **Render (`singapore`)**. |
| **AI & Vision Layer** | **Unified Multi-Model LLM & Vision Gateway** *(e.g., Gemini / Claude / GPT via configurable provider router)* | Supports Smart Matching intent parsing, multilingual BM/EN/ZH/Manglish generation, Vision OCR for crumpled receipts, embeddings for `pgvector` RAG, and **cross-provider LLM-as-Judge** scoring. |
| **Database, Vector RAG, Auth & Storage** | **Supabase (`ap-southeast-1` Singapore)** *(PostgreSQL + `pgvector` + Supabase Auth + Signed Storage)* | Single managed regional platform replacing 4 separate infra services; backs authentic Singapore regional data storage disclosure. |
| **External Developer Proof** | **Standalone Demo Webhook Endpoint** *(lightweight Python/FastAPI route or separate Render/Vercel worker)* | Proves live signed HMAC-SHA256 webhook execution, PII redaction, and graceful auto-refund on simulated webhook failure during judging. |

---

## 8. Hackathon Judging Demo Script (3-Minute Choreography)

1. **0:00–0:35 — Smart Matching in Manglish (Step 1):**
   - Paste a real Malaysian SME pain prompt: *"Kedai saya dekat JB jual sparepart pergi SG juga, customer WhatsApp BM campur Mandarin, resit supplier pula bersepah nak sedia MyInvois. Bajet bawah RM60 sebulan."*
   - KedaiAI Smart Matching instantly highlights **Multilingual Customer Replies** and **MyInvois Receipt Extraction**, filtering services under `RM 60/mo`.
2. **0:35–1:15 — Verified Scorecards & Seller Trust (Steps 2 & 3):**
   - Open **Invoice & Receipt Extraction**. Point out the 3 competing services (`93% Tier A` vs `84% Tier B Webhook` vs `58% Tier C Uncited`), hover the **Scorecard Evidence Drawer** (`20 Malaysian receipts tested`), highlight **`Platform-Enforced` vs `Self-Declared` PDPA badges**, and click into Arif's **SSM-Verified Seller Profile**.
3. **1:15–2:05 — Side-by-Side Live Sandbox on Malaysian Receipt / Manglish Chat (Steps 4, 5 & 6):**
   - Select `MyInvois Vision+RAG` + `DocuScan Webhook` + `FastOCR Lite` and click a sample Malaysian thermal hardware receipt (or Manglish WhatsApp order).
   - Watch parallel live streaming complete in ~2.5s: Service A extracts exact `sen` totals + cites **LHDN Classification Code `004`** from RAG; Webhook B succeeds with MyKad/phone auto-masked; Baseline C hallucinates an invalid tax code.
4. **2:05–2:35 — Simulated MYR Checkout & Developer Payout (Step 7):**
   - Click **"Rent MyInvois Vision+RAG (`RM 59/mo Org Plan`)"** → select **DuitNow QR (`SIMULATION`)** → confirm instant payment → flip to the **Developer Console** showing Arif's live `RM` ledger credit!
5. **2:35–3:00 — Technical Trust Flex (Optional Judge Q&A Clincher):**
   - Edit a developer's prompt by 1 line → watch the **`Verified`** badge immediately reset to **`Re-test Required`** → click **"Run Verification (`RM 50 Simulated Fee`)"** or trigger a simulated webhook timeout to show **automatic `sen` hold release (`RM 0.00 charged on failure`)**.

---

## 9. Success Metrics & Post-Hackathon Roadmap

### 9.1 Hackathon Measured Impact Targets
- **Benchmark Corpus:** `20` multilingual Malaysian/cross-border customer messages + `20` Malaysian/cross-border invoices & receipts with reproducible scorecard outputs.
- **Sandbox Speed:** `< 1.5s` time-to-first-status-event; `< 6.0s` p95 full side-by-side text completion; `< 10.0s` p95 vision OCR extraction.
- **Zero False Charges:** `100%` of simulated timeout/malformed webhook runs automatically release held funds/quota.

### 9.2 Post-Hackathon Commercial Roadmap
- **Phase 2 (Month 1–2 — Real Pilot):** Real Billplz / Stripe Malaysia FPX & DuitNow integration, automated SSM e-Info API verification, WhatsApp Business Cloud API & SQL Accounting / AutoCount CSV connectors.
- **Phase 3 (Month 3–6 — Regional Cross-Border Expansion):** Expand cross-border commerce packs across ASEAN (MY–SG–ID–TH e-invoicing & customs HS-code assistants) and enterprise private-VPC deployments.
