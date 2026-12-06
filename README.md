# kedAI — AI services for Malaysian SMEs, tested before you trust them

Hackathon MVP built from [PRD.md](PRD.md), [requirements.md](requirements.md) and [design.md](design.md).
The full 7-step flow works end to end: **Job form → Compare scorecards → Seller profile → Try samples →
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

Deploying (e.g. Railway): set `APP_ENV=production` on the API. That turns off the demo-only admin endpoints (`/v1/admin/reset-demo`) and refuses local webhook URLs.

## What is real vs. stubbed

| Area | Status |
| --- | --- |
| Hybrid router, SSE streaming, Pydantic schema enforcement, field diff | **Real** |
| External webhook: HMAC-SHA256 signing, replay window, DNS-pinned SSRF guard, 1 MB / 20 s caps | **Real** (live against `demo-webhook-seller`) |
| PII Shield (MyKad, +60/+65), re-hydration | **Real** |
| Benchmark engine (20 hidden cases/category, tri-metric score, tiers, version hash → badge reset) | **Real**, scores are *measured* |
| Token estimation engine (per-freelancer token profile from the benchmark, min / likely / max per task) and segment-weighted matching | **Real**, numbers are *measured* |
| Double-entry `sen` ledger: per-task hold of the quoted max, charge actual tokens, refund the rest, pause-and-approve, idempotent top-ups | **Real** (in memory) |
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

1. Home → **Start a job**: the job form opens right on the landing page. Type the job in *What's the job?* (e.g. *Ekstrak resit supplier untuk MyInvois*); the form shows which AI freelancers fit.
2. **Fill demo data → Receipts · mostly RMB (10)** fills the job title and 10 receipts (or write your own prompt in **Job details**), *Balanced* → **See matches & prices for 10 items**.
3. Matches: DocuScan ★ with *"70% of your receipts are RMB…"*, each card shows **RM min – max · likely**. Back on the form, **Receipts · mostly MYR (10)** → MyInvois Vision+RAG ★. Tick *data must stay inside kedAI* → the webhook is listed as excluded.
4. **Portfolio** (evidence drawer) or **Seller profile** → **Demo on your item 1** runs that one freelancer on the SME's own first receipt (PII masking, citations).
5. **Hire** → wallet is short, so top up via DuitNow QR (**Pay RM 10 (simulated) and continue**) → the task runs item by item → **charged vs refunded**, results table, CSV / JSON export. *My tasks* (`/workspace`) lists it.
6. Open `/hire/matches?demo=1`, tick *Demo: force over-estimate* → Hire → the task **pauses** after item 1 with *"about RM X – RM Y more"* → **Approve** (top up if needed) and it finishes, or **Stop** and the finished item is kept. A failed item costs **RM 0.00**.
7. *Developer Studio* (Arif Labs) → live earnings → edit the prompt → badge flips to **Re-test Required** → verify.

## Layout

```
backend/              FastAPI app (app/main.py, services/, store.py, seed_cases.py) + tests/
frontend/             Next.js 15 App Router (src/app pages, src/components, src/lib)
demo-webhook-seller/  Standalone third-party seller that verifies X-kedAI-Signature
seed/  scripts/       Corpus notes, dev launchers
```
