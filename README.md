# kedAI — AI services for Malaysian SMEs, tested before you trust them

Hackathon MVP built from [PRD.md](PRD.md), [requirements.md](requirements.md) and [design.md](design.md).
The full 7-step flow works end to end: **Smart Match → Compare scorecards → Seller profile → Try samples →
Live parallel run (SSE) → Side-by-side result & field diff → Simulated MYR checkout → Developer earnings.**

The UI is responsive (phone ≥ 360px, tablet 768px+, desktop 1024px+): matrix table ↔ stacked cards, bottom-sheet ↔
side drawer ↔ modal, scrollable step rail, sticky action bars, 44px touch targets, `prefers-reduced-motion`.

## Run it

Needs Python 3.12+ and Node 20+.

```powershell
./scripts/dev.ps1          # Windows  (or ./scripts/dev.sh on macOS/Linux/Git Bash)
```

| Service | URL |
| --- | --- |
| Frontend (Next.js 15, Tailwind v4) | http://localhost:3000 |
| API (FastAPI, docs at `/docs`) | http://localhost:8000 |
| Demo external seller webhook | http://localhost:9000/health |

Manual: `cd backend && pip install -r requirements.txt && uvicorn app.main:app --port 8000`, then
`cd demo-webhook-seller && uvicorn main:app --port 9000`, then `cd frontend && npm install && npm run dev`.
Tests: `cd backend && python -m pytest`.

## What is real vs. stubbed

| Area | Status |
| --- | --- |
| Hybrid router, SSE streaming, Pydantic schema enforcement, field diff | **Real** |
| External webhook: HMAC-SHA256 signing, replay window, DNS-pinned SSRF guard, 1 MB / 20 s caps | **Real** (live against `demo-webhook-seller`) |
| PII Shield (MyKad, +60/+65), re-hydration | **Real** |
| Benchmark engine (20 hidden cases/category, tri-metric score, tiers, version hash → badge reset) | **Real**, scores are *measured* |
| Double-entry `sen` ledger, hold/capture/release, idempotent checkout, zero charge on failure | **Real** (in memory) |
| AI gateway | **Stub:** rule-based extractor (`backend/app/services/mock_ai.py`), three quality profiles. No API keys needed. Swap in Gemini/Claude/GPT here |
| LLM-as-judge | **Stub:** heuristic rubric; swap for a cross-provider judge |
| RAG | **Stub:** keyword retrieval over `rag.py`; swap for pgvector with the same chunk IDs |
| Database / Auth | **Stub:** in-memory store (`store.py`) and a fixed demo SME / selectable demo seller. Swap for Supabase Postgres + JWT |
| Receipt images / PDF upload | Not implemented — receipts are text; vision OCR plugs in at the gateway |
| LHDN code table | **Illustrative seed only** (see `seed/lhdn_myinvois_codes.md`) — replace with the official table |
| Cached Verified Replay fallback (NFR-7) | Not implemented |
| Payments | Always simulated and watermarked |

Data resets on backend restart (or `POST /v1/admin/reset-demo` in development).

## Demo script (3 minutes)

1. Home → Smart Match with the Manglish prompt → **Continue with the job form** (receipts).
2. **Load sample batch** (7 RMB + 3 MYR receipts), *Balanced* → **Find my AI**.
3. Matches: DocuScan ★ with *"70% of your receipts are RMB…"*, each card shows **RM min – max · likely**. Swap to the MYR-heavy batch → MyInvois Vision+RAG ★. Tick *data must stay inside kedAI* → the webhook is listed as excluded.
4. **Portfolio** (evidence drawer, Arif Labs profile) → **Demo** on item 1 (PII masking, citations, field diff).
5. **Hire** → top up via DuitNow QR (**Simulate Instant Payment**) → the task runs → **charged vs refunded**, results table, CSV export.
6. With `?demo=1`, tick *force over-estimate* → the task **pauses** → approve or stop. A failed item costs **RM 0.00**.
7. *Developer Studio* (Arif Labs) → live earnings → edit the prompt → badge flips to **Re-test Required** → verify.

## Layout

```
backend/              FastAPI app (app/main.py, services/, store.py, seed_cases.py) + tests/
frontend/             Next.js 15 App Router (src/app pages, src/components, src/lib)
demo-webhook-seller/  Standalone third-party seller that verifies X-kedAI-Signature
seed/  scripts/       Corpus notes, dev launchers
```
