# Technical & UI/UX System Design: kedAI

> **Project:** kedAI — tested AI freelancers for the everyday jobs Malaysian SMEs pay people to do  
> **Source:** [PRD.md](PRD.md) · [requirements.md](requirements.md)  
> **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui on **Vercel (`sin1` Singapore)**  
> **Backend:** FastAPI (Python 3.12, Async + Pydantic v2 + SQLAlchemy 2.0 `asyncpg`) on **Railway**  
> **Data & Auth:** Supabase (`ap-southeast-1` Singapore) — PostgreSQL 16 + `pgvector` + Supabase Auth + Signed Storage  
> **Design System:** `ui-ux-pro-max` B2B Trusted Fintech Light-Mode-First (`Plus Jakarta Sans`, Trust Blue `#2563EB`, Action Orange `#EA580C`)

---

## 1. High-Level System Architecture

The frontend (`Vercel sin1`) and data (`Supabase ap-southeast-1`) sit in Singapore; the FastAPI backend and the demo webhook run on **Railway** (pick the region closest to Singapore available on the plan, and disclose it). Application storage stays anchored in Singapore.

```mermaid
flowchart TD
    subgraph Client["SME Buyer & Developer Browser"]
        UI["Next.js 15 App Router (Vercel sin1)<br/>Tailwind v4 + shadcn/ui + SSE Stream Reader"]
    end

    subgraph AuthStorage["Supabase (ap-southeast-1 Singapore)"]
        SBAuth["Supabase Auth (JWT)"]
        SBStore["Supabase Storage<br/>(5-min Signed Receipt URLs)"]
        SBDB[("PostgreSQL 16 + pgvector<br/>Transaction Pooler :6543")]
    end

    subgraph Backend["FastAPI Python 3.12 Async Engine (Railway)"]
        Warmup["/v1/health/warmup & Auth JWT Verifier"]
        Matcher["Smart Matching Router<br/>(BM / EN / ZH / Manglish Intent)"]
        ExecRouter["Unified Hybrid Execution Router<br/>(asyncio Parallel Orchestrator)"]
        HostedExec["Platform-Hosted Executor<br/>(Prompt + Vision OCR + pgvector RAG)"]
        PII["Malaysian PII Shield<br/>(MyKad IC & +60/+65 Phone Masker)"]
        WebhookExec["External Webhook Executor<br/>(HMAC-SHA256 + DNS-Pinned SSRF Guard)"]
        Validator["Pydantic v2 Schema Validator<br/>& Field Diff Engine"]
        Calc["Deterministic Calculator<br/>(sen totals, SST, FX to MYR — code, not LLM)"]
        Bench["Automated Scorecard Engine<br/>(20 Hidden Cases + Cross-Provider Judge<br/>+ Free-Chatbot Baseline)"]
        Ledger["Simulated Wallet Checkout,<br/>Hold Max · Charge Actual · sen Ledger"]
    end

    subgraph ExternalAI["AI Providers & 3rd-Party Sellers"]
        Gateway["Multi-Model LLM & Vision Gateway<br/>(Fast Exec Models + Cross-Provider Judge)"]
        ExtDev["External Developer Webhook Service<br/>(Standalone FastAPI/Worker Endpoint)"]
    end

    UI -->|"1. Sign In / Session"| SBAuth
    UI -->|"2. REST + SSE (Bearer JWT)"| Warmup
    Warmup --> Matcher
    Warmup --> ExecRouter
    Warmup --> Bench
    Warmup --> Ledger

    ExecRouter --> HostedExec
    ExecRouter --> PII --> WebhookExec
    HostedExec -->|"Retrieve LHDN / FAQ Chunks"| SBDB
    HostedExec -->|"Read Signed Receipt Image"| SBStore
    HostedExec -->|"Structured LLM / Vision Call"| Gateway
    WebhookExec -->|"Signed HTTPS POST (20s cap)"| ExtDev

    HostedExec --> Validator
    WebhookExec --> Validator
    Validator -->|"Recompute totals / FX"| Calc
    Validator -->|"Persist Run & Capture/Release Hold"| SBDB
    Bench -->|"Run 20 Hidden Cases"| ExecRouter
    Bench -->|"Cross-Provider Rubric & Citation Check"| Gateway
    Ledger -->|"Atomic Double-Entry Tx"| SBDB
```

### 1.1 Architectural Guardrails
1. **Single Data-Access Security Boundary:** Browser clients talk to Supabase **only** for Auth (`@supabase/ssr`). All database queries and 5-minute signed receipt file URLs execute inside **FastAPI** via async SQLAlchemy (`asyncpg`) using Supabase's Transaction Pooler (`port 6543`) with **`statement_cache_size=0`** (preventing PgBouncer prepared-statement collisions). Authorization (`org_id`, role checks) lives centrally in FastAPI dependencies.
2. **Warm-Start Mitigation (Railway):** When any user lands on Next.js Step 1, a background client hook calls `GET /v1/health/warmup` so any sleeping Railway service wakes immediately — guaranteeing zero cold-start stall by the time the user clicks **"Run Comparison"** in Step 4.
3. **Code Does the Maths:** after schema validation, `Calc` recomputes every total in `sen`, SST amount and FX conversion (rate for the invoice date). The code's figure is shown; a mismatch sets `arithmetic_warning` and counts as a field error in benchmarks.
4. **Production Parity Between Benchmarks & Live Runs:** `Bench` invokes `ExecRouter` directly, meaning verified scorecards measure the exact same code path, prompt delimiters, RAG retrieval, and Pydantic schema checks that SMEs experience in production.

---

## 2. Core Execution & State Machine Sequences

### 2.1 Side-by-Side Sandbox Execution (free demo from a match card)

```mermaid
sequenceDiagram
    autonumber
    actor SME as Malaysian SME (Browser)
    participant NX as Next.js UI (Vercel)
    participant FA as FastAPI Router (Railway)
    participant PG as Supabase Postgres/pgvector
    participant GW as LLM & Vision Gateway
    participant WH as External Dev Webhook

    SME->>NX: Pick 2-3 Services + Sample Receipt / Manglish Chat
    NX->>FA: POST /v1/sandbox/compare/stream (SSE)
    FA-->>NX: SSE [status: started] for Service A (Hosted) & Service B (Webhook)

    par Service A (Platform-Hosted + RAG)
        FA->>PG: Vector similarity search (LHDN Codes / Store FAQ)
        PG-->>FA: Top-k chunks + chunk_ids
        FA-->>NX: SSE [service: A, stage: retrieving_sources]
        FA->>GW: Vision/Text prompt (<untrusted_sme_input>) + Pydantic JSON Schema
        GW-->>FA: Structured JSON + cited chunk_ids
        FA->>FA: Validate Pydantic schema & verify chunk_ids exist
        FA-->>NX: SSE [service: A, stage: completed, latency_ms: 2140, output, citations]
    and Service B (External Webhook - Self-Declared Privacy)
        FA->>FA: Mask MyKad IC & +60/+65 phones -> [PHONE_REDACTED_1]
        FA-->>NX: SSE [service: B, stage: redacting_pii_and_calling_webhook]
        FA->>FA: Resolve DNS once, block private CIDR (SSRF guard), sign HMAC-SHA256
        FA->>WH: POST /execute (X-kedAI-Signature, 20s timeout)
        WH-->>FA: { status: "ok", output: {...}, sources: [] }
        FA->>FA: Validate Pydantic schema & restore masked tokens in memory
        FA-->>NX: SSE [service: B, stage: completed, latency_ms: 1890, output]
    end

    FA->>FA: Compute Field-Level Diff Matrix across A & B
    FA-->>NX: SSE [event: comparison_diff, discrepancies: ["total_sen", "lhdn_class_code"]]
    NX-->>SME: Render Side-by-Side Cards, Highlighted Diffs & Clickable Citations
```

### 2.2 Quote → Task Lifecycle (hold the max, charge actual, pause at the max)

Design source: [form-first hire flow](docs/superpowers/specs/2026-12-06-form-first-hire-flow-design.md) and [token estimation engine](docs/superpowers/specs/2026-12-06-token-estimation-engine-design.md).

```mermaid
stateDiagram-v2
    [*] --> QUOTED: POST /v1/tasks/quote (form items + details → ranked matches, min/likely/max per freelancer)
    QUOTED --> NEEDS_TOPUP: Hire, wallet < quote max (402 need_sen)
    NEEDS_TOPUP --> QUOTED: Simulated DuitNow / FPX / GrabPay top-up
    QUOTED --> HELD: POST /v1/tasks (hold quote max from wallet)
    HELD --> RUNNING: POST /v1/tasks/{id}/run/stream
    state RUNNING {
        [*] --> ITEM: next item
        ITEM --> ITEM: item done (metered) / item failed (RM 0.00, tokens absorbed)
    }
    RUNNING --> PAUSED: budget left < next item's likely tokens, or item over budget (charge capped)
    PAUSED --> HELD: approve-more (hold += "about RM Y more")
    PAUSED --> STOPPED_PARTIAL: stop (charge used, refund rest, keep partial results)
    RUNNING --> COMPLETED: all items done
    COMPLETED --> SETTLED: charge ceil(used_tokens × rate / 1000) ≤ approved; refund rest; split AI cost + commission + dev net
    STOPPED_PARTIAL --> SETTLED
```

**Matching in the quote (code ranks, AI explains):** eligible verified freelancers → hard filters (privacy, budget vs min) → batch profile (segment shares + tags) → `expected_accuracy = Σ share × per-segment benchmark score` → `score = w_q·accuracy + w_p·price_fit + w_v·privacy_fit` (weights by *What matters most*) → explanation from the numbers.

---

## 3. Database Schema (PostgreSQL 16 + `pgvector`)

All currency amounts are `BIGINT` denominated in integer **`sen`** (`RM 0.35 = 35`). SMEs pay **per task** from a prepaid wallet: kedAI holds the quote's max, charges metered usage at the developer's `rate_sen_per_1k`, and refunds the rest. There are no monthly plans or quotas in the MVP.

```sql
-- Enable vector extension for RAG citations (LHDN MyInvois codes, store policies, HR clauses)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. Organizations (SMEs & Developer Sellers)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    org_type TEXT NOT NULL CHECK (org_type IN ('SME_BUYER', 'DEV_SELLER', 'HYBRID')),
    ssm_number TEXT,                         -- Validated 12-digit (202301012345) or legacy (123456-X)
    verification_badge TEXT NOT NULL DEFAULT 'UNVERIFIED'
        CHECK (verification_badge IN ('UNVERIFIED', 'SSM_VERIFIED', 'INDIE_KYC_VERIFIED')),
    bio TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE organization_members (
    user_id UUID NOT NULL,                   -- Maps to Supabase auth.users.id
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'OWNER' CHECK (role IN ('OWNER', 'MEMBER')),
    PRIMARY KEY (user_id, org_id)
);

-- 2. Task Categories (P0: Multilingual Replies, MyInvois Extraction; P1: Compliance Q&A)
CREATE TABLE task_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,               -- e.g. 'multilingual-customer-replies', 'myinvois-receipt-extraction'
    title_en TEXT NOT NULL,
    title_bm TEXT NOT NULL,
    description_en TEXT NOT NULL,
    supported_languages TEXT[] NOT NULL,     -- '{BM,EN,ZH,MANGLISH}'
    input_modality TEXT NOT NULL CHECK (input_modality IN ('TEXT', 'DOCUMENT_VISION', 'MULTIMODAL')),
    schema_key TEXT NOT NULL,                -- Maps to FastAPI Pydantic v2 schema registry
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- 3. AI Services & Immutable Version Pinning
CREATE TABLE ai_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_org_id UUID NOT NULL REFERENCES organizations(id),
    category_id UUID NOT NULL REFERENCES task_categories(id),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    execution_mode TEXT NOT NULL CHECK (execution_mode IN ('HOSTED', 'WEBHOOK')),
    job_unit TEXT NOT NULL CHECK (job_unit IN ('REPLY', 'RECEIPT')),  -- what one item is ('~RM 0.15 / reply' likely)
    rate_sen_per_1k INTEGER NOT NULL CHECK (rate_sen_per_1k >= 1),     -- developer price per 1,000 tokens (≥ AI cost × 1.35)
    segment_strengths JSONB,                 -- demo only: simulated per-segment quality (e.g. {"CNY":"high","MYR":"low"})
    is_reference_baseline BOOLEAN NOT NULL DEFAULT false,  -- true = free-chatbot baseline row: scored, never hireable
    active_verified_version_id UUID,         -- Points strictly to latest VERIFIED service_versions.id
    trailing_success_rate NUMERIC(5,2) NOT NULL DEFAULT 100.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE service_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES ai_services(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    config_hash TEXT NOT NULL,               -- SHA-256 of prompt+model+rag_hash OR webhook_url+schema_key
    -- Hosted config fields (NULL for WEBHOOK)
    hosted_config JSONB,                     -- { "model_alias": "fast-vision-v1", "system_prompt": "...", "temperature": 0.1, "top_k": 4 }
    -- Webhook config fields (NULL for HOSTED)
    webhook_url TEXT,
    webhook_secret_encrypted TEXT,
    -- Honest 3-part PDPA 2024 Privacy Disclosure
    privacy_enforcement TEXT NOT NULL CHECK (privacy_enforcement IN ('PLATFORM_ENFORCED', 'SELF_DECLARED')),
    app_storage_region TEXT NOT NULL DEFAULT 'ap-southeast-1 (Singapore)',
    inference_provider_region TEXT NOT NULL, -- e.g. 'Global/US (Zero-Retention API)' or 'SG Seller VPC (Self-Declared)'
    zero_data_retention BOOLEAN NOT NULL DEFAULT false,
    no_model_training BOOLEAN NOT NULL DEFAULT true,
    -- Verification lifecycle
    verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED_RETEST_REQUIRED'
        CHECK (verification_status IN ('UNVERIFIED_RETEST_REQUIRED', 'BENCHMARKING', 'VERIFIED', 'REJECTED_LOW_SCORE')),
    quality_tier TEXT CHECK (quality_tier IN ('TIER_A', 'TIER_B', 'TIER_C')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (service_id, version_number)
);

-- 4. RAG Corpus & Vector Chunks (Official LHDN Code Tables + Merchant Policies)
CREATE TABLE rag_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES task_categories(id),   -- Shared official corpus if service_id IS NULL
    service_id UUID REFERENCES ai_services(id),        -- Seller-specific policy doc if set
    source_label TEXT NOT NULL,                        -- e.g. 'LHDN MyInvois Classification Codes v1.1'
    source_type TEXT NOT NULL CHECK (source_type IN ('OFFICIAL_CORPUS', 'MERCHANT_KB')),
    content_sha256 TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE rag_chunks (
    id TEXT PRIMARY KEY,                               -- Deterministic citation ID, e.g. 'LHDN-CLASS-004'
    document_id UUID NOT NULL REFERENCES rag_documents(id) ON DELETE CASCADE,
    section_ref TEXT NOT NULL,                         -- e.g. 'Code 004 — General Merchandise / Hardware'
    chunk_text TEXT NOT NULL,
    embedding vector(1536) NOT NULL
);
CREATE INDEX idx_rag_chunks_embedding ON rag_chunks USING hnsw (embedding vector_cosine_ops);

-- 5. Public Samples & Hidden Malaysian Benchmark Datasets
CREATE TABLE test_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES task_categories(id),
    is_hidden BOOLEAN NOT NULL DEFAULT true,           -- false = Public Sandbox Sample (3); true = Hidden Scorecard Case (20)
    language_tag TEXT NOT NULL,                        -- 'BM', 'EN', 'ZH', 'MANGLISH', 'CROSS_BORDER'
    title TEXT NOT NULL,
    input_text TEXT,
    input_file_path TEXT,                              -- Supabase Storage path for receipt/invoice images
    expected_ground_truth JSONB NOT NULL,              -- Canonical fields & required citation IDs for scoring
    cached_replay_outputs JSONB                        -- Keyed by service_version_id for labelled venue offline fallback
);

CREATE TABLE benchmark_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_version_id UUID NOT NULL REFERENCES service_versions(id),
    total_cases INTEGER NOT NULL,
    passed_schema_cases INTEGER NOT NULL,
    schema_field_score NUMERIC(5,2) NOT NULL,
    rubric_judge_score NUMERIC(5,2) NOT NULL,
    citation_faithfulness_score NUMERIC(5,2) NOT NULL,
    composite_score NUMERIC(5,2) NOT NULL,
    language_breakdown JSONB NOT NULL,                 -- { "BM": 95.0, "MANGLISH": 90.0, "ZH": 88.0, "CROSS_BORDER": 91.0 }
    latency_p50_ms INTEGER NOT NULL,
    latency_p95_ms INTEGER NOT NULL,
    judge_provider_used TEXT NOT NULL,                 -- Must differ from execution model provider
    completed_at TIMESTAMPTZ NOT NULL DEFAULT now()   -- shown as 'measured on' for baseline rows
);

-- 6. Execution Runs, Simulated Payments, Wallets & Double-Entry Ledger
CREATE TABLE org_wallets (
    org_id UUID PRIMARY KEY REFERENCES organizations(id),
    available_balance_sen BIGINT NOT NULL DEFAULT 0 CHECK (available_balance_sen >= 0),
    held_balance_sen BIGINT NOT NULL DEFAULT 0 CHECK (held_balance_sen >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id),
    idempotency_key TEXT UNIQUE NOT NULL,
    payment_purpose TEXT NOT NULL CHECK (payment_purpose IN ('WALLET_TOPUP', 'DEV_VERIFICATION_FEE')),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('SIM_DUITNOW_QR', 'SIM_FPX', 'SIM_GRABPAY', 'SIM_CARD')),
    amount_sen BIGINT NOT NULL CHECK (amount_sen > 0),
    status TEXT NOT NULL DEFAULT 'SIMULATED_PAID',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE execution_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_org_id UUID REFERENCES organizations(id),    -- NULL for free anonymous sandbox runs
    service_version_id UUID NOT NULL REFERENCES service_versions(id),
    is_sandbox_sample BOOLEAN NOT NULL DEFAULT true,
    billing_mode TEXT NOT NULL CHECK (billing_mode IN ('FREE_SANDBOX', 'WALLET_HOLD', 'BENCHMARK')),
    task_id UUID REFERENCES tasks(id),                 -- set for paid items; one execution_run per task item
    item_index INTEGER,
    input_tokens INTEGER,                              -- metered by kedAI (developer-facing only)
    output_tokens INTEGER,
    inference_cost_sen BIGINT NOT NULL DEFAULT 0,      -- hosted only; deducted at capture
    settlement_state TEXT NOT NULL DEFAULT 'NONE'
        CHECK (settlement_state IN ('NONE', 'AUTHORIZED_HOLD', 'CAPTURED', 'RELEASED_VOID')),
    status TEXT NOT NULL CHECK (status IN ('RUNNING', 'COMPLETED', 'FAILED_TIMEOUT', 'FAILED_UPSTREAM', 'FAILED_SCHEMA')),
    pii_redacted_count INTEGER NOT NULL DEFAULT 0,
    latency_ms INTEGER,
    output_json JSONB,
    cited_chunk_ids TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id),
    category_id UUID NOT NULL REFERENCES task_categories(id),
    input_hash TEXT NOT NULL,                          -- sha256 of items + details; hire must match
    task_profile JSONB NOT NULL,                       -- n_items, segment_share, tag_counts, input tokens
    per_service JSONB NOT NULL,                        -- {slug: {version_id, min/likely/max tokens & sen}}
    expires_at TIMESTAMPTZ NOT NULL,                   -- 30 min
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id UUID NOT NULL REFERENCES quotes(id),
    buyer_org_id UUID NOT NULL REFERENCES organizations(id),
    service_version_id UUID NOT NULL REFERENCES service_versions(id),
    n_items INTEGER NOT NULL CHECK (n_items BETWEEN 1 AND 50),
    status TEXT NOT NULL CHECK (status IN ('HELD', 'RUNNING', 'PAUSED', 'COMPLETED', 'STOPPED_PARTIAL')),
    approved_sen BIGINT NOT NULL,                      -- original max + every approved top-up
    approved_tokens BIGINT NOT NULL,
    used_tokens BIGINT NOT NULL DEFAULT 0,
    charged_sen BIGINT NOT NULL DEFAULT 0 CHECK (charged_sen <= approved_sen),
    absorbed_cost_sen BIGINT NOT NULL DEFAULT 0,       -- failed items + over-budget usage, paid by kedAI
    next_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tx_group_id UUID NOT NULL,                         -- Groups balanced debit + credit legs
    account_owner_org_id UUID REFERENCES organizations(id), -- NULL = kedAI Platform Revenue / Escrow Account
    account_type TEXT NOT NULL
        CHECK (account_type IN ('SME_WALLET', 'SME_HOLD_ESCROW', 'DEV_PAYABLE', 'PLATFORM_COMMISSION', 'PLATFORM_INFERENCE_RECOVERY', 'PLATFORM_INFERENCE_COST', 'PLATFORM_VERIFICATION_FEE')),
    direction TEXT NOT NULL CHECK (direction IN ('DEBIT', 'CREDIT')),
    amount_sen BIGINT NOT NULL CHECK (amount_sen > 0),
    reference_run_id UUID REFERENCES execution_runs(id),
    reference_task_id UUID REFERENCES tasks(id),
    reference_payment_id UUID REFERENCES payments(id),
    note TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 4. API Contracts, Pydantic Schemas & Webhook Protocol

### 4.1 FastAPI Endpoint Catalog (`/v1`)

| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /v1/health/warmup` | Public | Wakes the Railway service on Next.js landing mount; returns DB & gateway readiness. |
| `POST /v1/match` | Public | **Smart Match shortcut:** Parses a BM/EN/ZH/Manglish description → recommends the category and pre-fills the job form. |
| `POST /v1/tasks/quote` | `SME_ORG_MEMBER` | **Job form → matches:** validates 1–50 items, profiles the batch, ranks eligible freelancers (code), returns per-freelancer **min / likely / max** estimate, expected accuracy on the batch, reasons (EN/BM/中文), exclusions, coverage gaps and the baseline row; stores the quote (30 min). |
| `POST /v1/tasks` | `SME_ORG_MEMBER` | Hire from a `quote_id`: holds the quote's max (`402 need_sen` if the wallet is short). |
| `POST /v1/tasks/{id}/run/stream` | `SME_ORG_MEMBER` | **SSE:** runs items one by one with metering; events `item_started`, `item_done`, `item_failed`, `paused`, `completed`. |
| `POST /v1/tasks/{id}/approve-more` · `/stop` | `SME_ORG_MEMBER` | Resolve a pause: add the re-estimated amount to the hold, or stop and settle what was used. |
| `GET /v1/tasks/{id}` · `/export?format=csv\|json` | `SME_ORG_MEMBER` | Task state, per-item results, charged/refunded; export one row per item. |
| `GET /v1/categories/{slug}/services` | Public | Returns Trust Matrix data (Verified Scorecards, Evidence Drawer breakdowns, PDPA disclosures, typical likely price per item) plus the free-chatbot baseline row (`is_reference_baseline`). |
| `GET /v1/sellers/{org_id}` | Public | Returns SSM/KYC Seller Profile, version audit log, uptime, and verified reviews. |
| `POST /v1/sandbox/compare/stream` | Public (Rate-limited) | **SSE Stream:** Runs 2–3 selected `service_version_id`s in parallel on sample or custom input, streaming stages, outputs, citations, and field diffs. |
| `POST /v1/checkout/simulate` | `SME_ORG_MEMBER` | Processes `SIMULATION` wallet top-up with `Idempotency-Key` → funds the SME wallet. |
| `POST /v1/developer/services` | `DEV_SELLER` | Creates/updates Hosted config or External Webhook service; recalculates `config_hash` and resets status to `UNVERIFIED_RETEST_REQUIRED` if changed. |
| `POST /v1/developer/versions/{id}/verify` | `DEV_SELLER` | Simulates `RM 50.00` Verification Fee (if applicable) and runs the 20-case hidden Malaysian benchmark suite, streaming progress. |
| `GET /v1/developer/earnings` | `DEV_SELLER` | Aggregates double-entry `ledger_entries` into Gross Sales, kedAI Commission, AI Cost (with token counts), and Net Withdrawable `RM`. |

### 4.2 Canonical Task Output Schemas (Pydantic v2)

```python
from typing import Literal
from pydantic import BaseModel, Field

class CitationRef(BaseModel):
    chunk_id: str = Field(..., description="Exact ID from rag_chunks, e.g. 'LHDN-CLASS-004'")
    excerpt: str = Field(..., description="Short supporting quote or code definition")

# P0 Category 1: Multilingual Customer Replies & Cross-Border Order Extraction
class OrderLineItem(BaseModel):
    item_name: str
    sku_or_variant: str | None = None
    quantity: int = Field(..., ge=1)
    modification_note: str | None = Field(None, description="Captures Manglish changes e.g. 'changed from 3 to 5'")

class CustomerReplyAndOrderOutput(BaseModel):
    detected_customer_languages: list[Literal["BM", "EN", "ZH", "MANGLISH"]]
    intent: Literal["ORDER_PLACEMENT", "ORDER_MODIFICATION", "SHIPPING_CROSS_BORDER", "REFUND_ISSUE", "GENERAL_FAQ"]
    suggested_reply: str = Field(..., description="Draft reply matching the customer's exact language/register; the owner sends it")
    destination_country: Literal["MY", "SG", "OTHER"] = "MY"
    quoted_currency: Literal["MYR", "SGD", "CNY", "USD"] = "MYR"
    extracted_items: list[OrderLineItem] = []
    requires_human_escalation: bool = False
    citations: list[CitationRef] = []

# P0 Category 2: Invoice & Receipt Extraction for MyInvois e-Invoicing
class InvoiceLineItem(BaseModel):
    description: str
    quantity: float = Field(..., gt=0)
    unit_price_minor: int = Field(..., description="Minor currency units (sen/cents)")
    line_total_minor: int
    suggested_lhdn_classification_code: str = Field(..., pattern=r"^\d{3}$", description="e.g. '004'")
    tax_type: Literal["SST_6", "SST_8", "SST_10", "EXEMPT", "OUT_OF_SCOPE_CROSS_BORDER"]

class MyInvoisExtractionOutput(BaseModel):
    supplier_name: str
    supplier_ssm_or_reg: str | None = None
    supplier_tin: str | None = None
    invoice_number: str | None = None
    invoice_date_iso: str | None = Field(None, description="YYYY-MM-DD")
    original_currency: Literal["MYR", "SGD", "CNY", "USD"]
    cross_border_conversion_required: bool
    subtotal_minor: int
    tax_total_minor: int
    grand_total_minor: int
    # Set by kedAI's deterministic calculator after validation, never by the model:
    fx_rate_to_myr: float | None = Field(None, description="Reference rate for invoice date; None if MYR")
    grand_total_myr_sen: int | None = None
    arithmetic_warning: bool = Field(..., description="True if the model's totals differ from the code's recomputation")
    needs_human_review: bool = False
    unsupported_fields: list[str] = Field(default_factory=list, description="Fields left empty because no input or source supports them")
    line_items: list[InvoiceLineItem]
    citations: list[CitationRef] = Field(..., description="Citations to LHDN Classification & Tax Code RAG chunks")
```

### 4.3 External Developer Webhook Contract & Security Hardening

Developers choosing **Path B (Bring-Your-Own Backend)** implement a single HTTPS endpoint:

* **Outbound Request (`FastAPI → Developer Endpoint`):**
  * **Headers:**
    * `Content-Type: application/json`
    * `X-kedAI-Run-Id: <uuid>`
    * `X-kedAI-Timestamp: <unix_epoch_seconds>`
    * `X-kedAI-Signature: sha256=<hex(HMAC_SHA256(webhook_secret, f"{timestamp}.{raw_body}"))>`
  * **JSON Body:**
    ```json
    {
      "run_id": "9f8c2b10-4a12-4e8e-9b2a-112233445566",
      "category_slug": "myinvois-receipt-extraction",
      "schema_key": "MyInvoisExtractionOutput.v1",
      "pii_shield_applied": true,
      "input": {
        "text": null,
        "files": [
          {
            "mime_type": "image/jpeg",
            "signed_url": "https://xxxx.supabase.co/storage/v1/object/sign/receipts/...?token=...",
            "expires_in_seconds": 300
          }
        ]
      }
    }
    ```
* **Expected Developer Response (`HTTP 200 OK`, `≤ 1 MB`, `≤ 20s`):**
  ```json
  {
    "status": "ok",
    "output": { "...matches MyInvoisExtractionOutput.v1..." },
    "usage": { "developer_reported_latency_ms": 1420 }
  }
  ```
* **SSRF & DNS-Rebinding Guard (`backend/security/ssrf.py`):**
  1. Reject non-`https://` schemes immediately (unless `ALLOW_LOCAL_WEBHOOKS=true` AND `APP_ENV == "development"`; FastAPI startup raises `RuntimeError` if `ALLOW_LOCAL_WEBHOOKS=true` in production).
  2. Resolve hostname via `socket.getaddrinfo` once, verify every resolved IP is globally routable (`not (ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved)`), and pin the `httpx.AsyncClient` connection to the validated IP while preserving TLS `SNI`.
  3. Enforce `follow_redirects=False`, `timeout=20.0`, and streaming byte counter aborting at `1,048,576` bytes.

---

## 5. UI/UX Design System & Screen Architecture (`ui-ux-pro-max`)

### 5.1 Visual Identity & Design Tokens
Traditional Malaysian SME owners equate dark neon "AI hacker" UIs with risky, experimental tools. Following our verified `ui-ux-pro-max` B2B Fintech specification, kedAI uses a **High-Trust Light-Mode-First** visual system inspired by trusted regional financial & commerce portals.

* **Typography:** **`Plus Jakarta Sans`** (`300, 400, 500, 600, 700`) for UI & headings; **`JetBrains Mono`** (or `tabular-nums` utility) strictly for `RM` pricing, scorecard percentages, latency timers, and raw JSON toggle.
* **Verified Color Tokens (WCAG 2.1 AA `≥ 4.5:1` Contrast):**

| Semantic Token | Hex | CSS Variable | Usage |
| :--- | :--- | :--- | :--- |
| **Background Surface** | `#F8FAFC` | `--color-background` | Clean slate page canvas |
| **Card Surface** | `#FFFFFF` | `--color-card` | Elevated comparison cards & scorecards (`1px solid #E2E8F0`) |
| **Primary Foreground** | `#1E293B` | `--color-foreground` | Primary headings & body copy |
| **Muted Foreground** | `#475569` | `--color-muted-foreground` | Secondary metadata & labels (`≥ 4.5:1` on `#FFFFFF` and `#F8FAFC`) |
| **Trust Primary** | `#2563EB` | `--color-primary` | Brand identity, active step indicator, `Platform-Enforced` badges (`#FFFFFF` text) |
| **Action Accent / CTA** | `#C2410C` / `#EA580C` | `--color-accent` | Primary conversion CTAs (*"Find my AI"*, *"Hire"*) — use `#FFFFFF` text on `#C2410C` (`5.18:1` AA) or `#0F172A` text on `#FB923C` |
| **Verified Tier A** | `#15803D` (bg `#DCFCE7`) | `--color-tier-a` | `Tier A Verified` scorecard pill & verified citation chips |
| **Self-Declared / Warning** | `#B45309` (bg `#FEF3C7`) | `--color-warning` | `Self-Declared Privacy` webhook badge & field diff highlight |
| **Tier C / Error** | `#DC2626` (bg `#FEE2E2`) | `--color-destructive` | Uncited baseline warning, free-chatbot baseline row, schema failure, `Re-test Required` pill |

### 5.2 Persistent Progress Rail & Language Toggle
Every buyer screen renders a compact horizontal **Step Progress Rail** (`1. Borang / Job form` → `2. Matches` → `3. Demo` → `4. Hire (Sim)` → `5. Results`) plus a 1-click **`EN | BM`** UI label toggle (~60 lightweight dictionary strings covering the SME buyer path).

### 5.3 Key Screen Wireframes

#### Screen A: Step 1 — Smart Matching + Task Categories (`/`)
```
+-----------------------------------------------------------------------------------+
| kedAI  [Tested AI for Malaysian SMEs]              [EN | BM]  [Developer Studio]|
+-----------------------------------------------------------------------------------+
|  HERO: Tested AI Freelancers for Malaysian SMEs — One Form, Price Up Front     |
|  +-----------------------------------------------------------------------------+  |
|  | [Sparkles SVG] Describe your business task in BM, English, 中文, or Manglish |  |
|  | "Kedai saya jual barang dapur ke SG, customer WhatsApp BM campur Cina,      |  |
|  |  resit supplier pula nak kena masuk MyInvois..."                             |  |
|  | Budget/job: [<= RM 0.20 v]  Languages: [x BM] [x Manglish] [x 中文] [Match ->]|  |
|  +-----------------------------------------------------------------------------+  |
|                                                                                   |
|  OR BROWSE VERIFIED TASK CATEGORIES:                                              |
|  +--------------------------------------+ +-------------------------------------+ |
|  | 1. Multilingual Customer Replies     | | 2. Invoice & Receipt -> MyInvois    | |
|  |    & Cross-Border Order Extraction   | |    Field Extraction (Vision + RAG)  | |
|  | [BM] [EN] [中文] [Manglish]           | | [MYR] [SGD] [RMB] [LHDN Code Cited] | |
|  | 3 Tested Freelancers · RM 0.05/reply | | 3 Tested Freelancers ·RM 0.10/rcpt | |
|  | [Compare Scorecards ->]              | | [Compare Scorecards ->]             | |
|  +--------------------------------------+ +-------------------------------------+ |
|  NEXT CATEGORIES (coming soon): Ledger Audit Review · Sales Analytics · Cash-Flow |
+-----------------------------------------------------------------------------------+
```

#### Screen B: Step 2 & 3 — 4-Pillar Trust Matrix & Evidence Drawer (`/tasks/[slug]`)
```
+-----------------------------------------------------------------------------------+
| Category: Invoice & Receipt -> MyInvois Fields     [Compare Selected in Sandbox (2)]
+-------------------+------------------+-----------------+---------------+----------+
| Freelancer        | Quality (n=20)   | Sources (RAG)   | Privacy (PDPA)| Price/job|
+-------------------+------------------+-----------------+---------------+----------+
| [x] MyInvois      | [TIER A · 93%]   | [Official LHDN] | [Platform-    | RM 0.35  |
|     Vision+RAG    | 19/20 receipts   | Code Table v1.1 |  Enforced]    |          |
| By: CyberAI Sdn   | MYR:95% RMB:90%  | Faithfulness:   | DB: SG | ZDR  | /receipt |
| [SSM Verified] -> | p95: 3.4s [Info] | 96%             | No Training   |          |
+-------------------+------------------+-----------------+---------------+----------+
| [x] DocuScan      | [TIER B · 84%]   | [Merchant KB]   | [Self-Declared| RM 0.25  |
|     Cross-Border  | 17/20 receipts   | Cross-border    |  Webhook]     | /receipt |
| By: Arif Labs     | MYR:82% RMB:92%  | Faithfulness:   | [PII Mask ON] |          |
| [KYC Verified] -> | p95: 2.8s [Info] | 85%             | Seller API    |          |
+-------------------+------------------+-----------------+---------------+----------+
| [ ] FastOCR Lite  | [TIER C · 58%]   | [Uncited Model] | [Platform-    | RM 0.10  |
|     Basic         | 11/20 receipts   | 0% Citations    |  Enforced]    | /receipt |
+-------------------+------------------+-----------------+---------------+----------+
| Free chatbot      | [BASELINE]       | [Uncited Model] | [n/a]         | Not for  |
| baseline (ref.)   | Not yet measured | 0% Citations    |               | hire     |
+-------------------+------------------+-----------------+---------------+----------+
```

#### Screen A2: Step 1 — Job Form (`/hire`)
```
+-----------------------------------------------------------------------------------+
| What do you need done?  (o) Receipts → MyInvois fields   ( ) Customer replies       |
| Your items (up to 50)   [Upload .txt/.csv/images]  [Load sample batch]   10 items  |
| +-------------------------------------------------------------------------------+ |
| | GUANGZHOU HUAXING TRADING ... TOTAL ¥910.00                                   | |
| | ---                                                                           | |
| | PERNIAGAAN BESI MAJU ... TOTAL RM 159.00                                      | |
| +-------------------------------------------------------------------------------+ |
| Home currency [MYR v]   [x] SST-registered   [x] Suggest LHDN codes               |
| What matters most: ( ) Best quality  (o) Balanced  ( ) Lowest price              |
| [ ] My data must stay inside kedAI      Max budget (optional) RM [     ]         |
|                                                          [Find my AI ->]          |
+-----------------------------------------------------------------------------------+
```

#### Screen B2: Step 2 — Personalised Matches (`/hire/matches`)
```
+-----------------------------------------------------------------------------------+
| Your batch: 10 receipts · RMB 70% · MYR 30% · ~9,800 tokens   [Balanced v]        |
+-----------------------------------------------------------------------------------+
| ★ DocuScan Cross-Border API · Tier B · Self-Declared                              |
|   Expected accuracy on your batch: 96%      RM 2.40 – RM 4.10 · likely RM 2.90   |
|   "70% of your receipts are RMB; DocuScan scored 100% on RMB and is cheaper."     |
|   [Portfolio]  [Demo on item 1]  [Hire]                                           |
| MyInvois Vision+RAG Extractor · Tier A · Platform-Enforced                        |
|   Expected accuracy: 99%                     RM 3.10 – RM 5.20 · likely RM 3.50   |
| FastOCR Lite · Tier C                        RM 0.90 – RM 1.60 · likely RM 1.10   |
| Free chatbot baseline (not for hire) · Not yet measured                           |
| Not shown (1): — none —                                                           |
+-----------------------------------------------------------------------------------+
```

#### Screen C: Demo — Side-by-Side Live Sandbox & Field Diff (`/sandbox`)
```
+-----------------------------------------------------------------------------------+
| INPUT: [Item 1 of your batch] [Sample 1: Hardware Thermal Receipt] [Sample 2: RMB]|
|                                         [x] Auto-Mask MyKad & +60 Phones (Active) |
|                                                        [Run Live Comparison (Free)]
+-----------------------------------------+-----------------------------------------+
| MyInvois Vision+RAG (Tier A · 2.3s)     | FastOCR Lite Basic (Tier C · 1.4s)      |
| Grand Total: RM 159.00 (SST 6%: RM 9.00)| Grand Total: RM 150.00  <-- [DIFF ALERT]|
|   └─ Recomputed by kedAI code: ✓        |   └─ Recomputed by kedAI code: RM 159.00|
| LHDN Class: [004 - General Merchandise] | LHDN Class: [099 - Unknown] <-- [HALLUC]|
|   └─ Cited: LHDN Code Table v1.1 §004   |   └─ [!] No Verified Sources Cited      |
| [Hire]                                  | [Hire]                                  |
+-----------------------------------------+-----------------------------------------+
  *MyInvois-Ready Draft Fields — Verify before official LHDN portal submission.
```

#### Screen D: Hire — Simulation-Watermarked MYR Top-Up (shown only if wallet < max)
```
+-----------------------------------------------------------------------+
| [SIMULATION — DEMO ENVIRONMENT · NO REAL BANK TRANSACTION]            |
| Hire: MyInvois Vision+RAG (v1 Verified) for 10 receipts               |
| Estimate: RM 3.10 – RM 5.20 · likely RM 3.50 — we hold RM 5.20,       |
| charge what is used and refund the rest. Failed items cost RM 0.00.   |
| Top up wallet:  ( ) RM 10.00   (o) RM 25.00   ( ) RM 50.00            |
|  [DuitNow QR]   [FPX Online Banking (Text List)]   [GrabPay]   [Card] |
|                             [Cancel]   [Simulate Instant Payment ->]  |
+-----------------------------------------------------------------------+
```

#### Screen E: Running, Pause & Results (`/hire/run/[id]`)
```
+-----------------------------------------------------------------------------------+
| Item 7 / 10   [██████████████░░░░░░] tokens 41,200 / 52,000   RM so far 3.02      |
| ┌ Paused: this task reached the amount you approved ─────────────────────────┐   |
| │ 6 items done (results below). About RM 1.10 – RM 1.90 more to finish.      │   |
| │                                   [Stop and pay RM 3.02]  [Approve RM 1.90] │   |
| └────────────────────────────────────────────────────────────────────────────┘   |
| # | Supplier             | Currency | Total     | MYR      | Flags                  |
| 1 | Guangzhou Huaxing    | CNY      | ¥910.00   | RM 546.00| —                      |
| 2 | Perniagaan Besi Maju | MYR      | RM 159.00 | RM 159.00| ⚠ arithmetic mismatch  |
| Charged RM 3.42 · Refunded RM 1.78          [Export CSV] [Export JSON]           |
+-----------------------------------------------------------------------------------+
```

---

## 6. Recommended Repository Structure

```text
kedai-ai-malaysia/
├── PRD.md                         # Product Requirements Document
├── requirements.md                # EARS Functional, NFR & Edge-Case Specs
├── design.md                      # System, Schema, API & UI/UX Architecture
├── frontend/                      # Next.js 15 App Router (Deploy -> Vercel sin1)
│   ├── src/app/
│   │   ├── page.tsx               # Home: categories + Smart Match shortcut
│   │   ├── hire/page.tsx          # Step 1: Job form (batch items + details)
│   │   ├── hire/matches/page.tsx  # Step 2: Personalised matches, estimate, portfolio, demo, hire
│   │   ├── hire/run/[id]/page.tsx # Steps 4-5: Running, pause dialog, results, export
│   │   ├── tasks/[slug]/page.tsx  # Category: 4-Pillar Trust Matrix & Evidence Drawer
│   │   ├── sellers/[id]/page.tsx  # Portfolio: SSM/KYC Verified Seller Profile
│   │   ├── sandbox/page.tsx       # Demo: Side-by-Side SSE Sandbox & Field Diff
│   │   ├── workspace/page.tsx     # Wallet + task history
│   │   └── developer/page.tsx     # Seller Studio, Live Retest & RM Earnings Console
│   ├── src/components/            # shadcn/ui + TrustBadges + CitationDrawer + CheckoutSim
│   └── src/lib/i18n-bm.ts         # Lightweight ~60-string EN/BM SME buyer toggle
├── backend/                       # FastAPI Python 3.12 (Deploy -> Railway)
│   ├── app/
│   │   ├── main.py                # FastAPI app, CORS, production SSRF startup check
│   │   ├── db.py                  # Async SQLAlchemy (port 6543, statement_cache_size=0)
│   │   ├── auth.py                # Supabase JWT verification & org dependency
│   │   ├── schemas/               # Pydantic v2 task outputs & API payloads
│   │   ├── services/
│   │   │   ├── smart_matcher.py   # BM/EN/ZH/Manglish -> category & budget ranker
│   │   │   ├── router.py          # Parallel asyncio Hosted + Webhook SSE executor
│   │   │   ├── pii_shield.py      # MyKad IC & +60/+65 phone redactor
│   │   │   ├── ssrf_client.py     # DNS-pinned httpx client + HMAC-SHA256 signer
│   │   │   ├── benchmark.py       # 20-case hidden runner + cross-provider LLM judge + baseline
│   │   │   ├── calculator.py      # Deterministic sen totals, SST and FX-to-MYR (code does the maths)
│   │   │   ├── tokens.py          # Token counter (CJK = 1) + seeded simulated usage
│   │   │   ├── profiles.py        # Token profile builder from benchmark runs
│   │   │   ├── estimator.py       # min / likely / max per task, RM display
│   │   │   ├── segments.py        # Segment + tag detection (currency / language, SST, thermal…)
│   │   │   ├── task_profile.py    # Batch profile from the job form
│   │   │   ├── ranker.py          # Personalised ranking + explanation from numbers
│   │   │   ├── tasks.py           # Quote store, task run loop, pause / approve / stop, export
│   │   │   └── ledger.py          # Double-entry integer sen: task hold, top-up, settle actual, absorbed cost
│   │   └── routers/               # /v1/match, /v1/sandbox, /v1/checkout, /v1/developer
│   └── requirements.txt
├── demo-webhook-seller/           # Standalone FastAPI micro-app playing 3rd-party seller
│   └── main.py                    # Verifies X-kedAI-Signature & processes sample requests
└── seed/
    ├── lhdn_myinvois_codes.md     # Official LHDN Classification (001-045) & Tax Code RAG corpus
    ├── merchant_shipping_faq.md   # MY-SG cross-border merchant policy RAG corpus
    ├── test_cases_replies.json    # 3 public + 20 hidden BM/EN/ZH/Manglish messages
    └── test_cases_receipts.json   # 3 public + 20 hidden MYR/SGD/RMB receipt metadata & ground truth
```
