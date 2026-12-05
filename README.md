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

1. Home → paste the Manglish prompt (Example 1, budget ≤ RM 60) → **Find Right AI**.
2. *MyInvois Receipt Extraction* → tap a tier badge for the Evidence Drawer → open **Arif Labs**.
3. Select Vision+RAG + DocuScan + FastOCR → **Compare** → run sample 1 (see PII masking, citations, field diff).
4. **Rent This AI** → DuitNow QR → **Simulate Instant Payment** → run your own text in the workspace.
5. *Developer Studio* (Arif Labs) → see live earnings → edit the prompt → badge flips to **Re-test Required** → verify.
6. Workspace → "simulate failure: timeout" → **RM 0.00 charged**.

## Layout

```
backend/              FastAPI app (app/main.py, services/, store.py, seed_cases.py) + tests/
frontend/             Next.js 15 App Router (src/app pages, src/components, src/lib)
demo-webhook-seller/  Standalone third-party seller that verifies X-kedAI-Signature
seed/  scripts/       Corpus notes, dev launchers
```
