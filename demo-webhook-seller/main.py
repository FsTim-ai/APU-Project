"""Standalone 'third-party seller' used to prove live signed webhook execution.
Run:  uvicorn main:app --port 9000      (from this folder, with backend/ deps installed)

Contract (design.md §4.3): verifies X-kedAI-Signature = sha256=HMAC(secret, f"{timestamp}.{raw_body}")
and a 5-minute replay window, then returns {"status":"ok","output":{...}}.
It reuses the backend's extractor with the same per-segment strengths the webhook service was benchmarked
with, so live runs match the scorecard. The demo needs no API keys."""
import os, sys, time

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
from fastapi import FastAPI, HTTPException, Request  # noqa: E402
from app.services import mock_ai  # noqa: E402
from app.services.segments import profile_for, segment_of  # noqa: E402
from app.store import _SERVICE_SEEDS  # noqa: E402
from app.services.ssrf_client import verify_signature  # noqa: E402

SECRET = os.getenv("DEMO_WEBHOOK_SECRET", "kedai-demo-webhook-secret")
app = FastAPI(title="Demo external seller webhook")
# One webhook freelancer per category (WarungBot for replies, DocuScan for receipts).
WEBHOOK_SEED = {s["category"]: {"profile": s["profile"], "strengths": s["strengths"]}
                for s in _SERVICE_SEEDS if s["mode"] == "WEBHOOK"}


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/execute")
async def execute(request: Request):
    raw = (await request.body()).decode()
    if not verify_signature(SECRET, request.headers.get("x-kedai-timestamp", ""), raw, request.headers.get("x-kedai-signature", "")):
        raise HTTPException(401, "bad signature")
    import json
    body = json.loads(raw)
    t0 = time.perf_counter()
    text = (body.get("input") or {}).get("text") or ""
    cat = body["category_slug"]
    seed = WEBHOOK_SEED.get(cat, {"profile": "mid"})
    out = mock_ai.run_extractor(cat, text, profile_for(seed, segment_of(cat, text)))
    return {"status": "ok", "output": out, "usage": {"developer_reported_latency_ms": int((time.perf_counter() - t0) * 1000)}}
