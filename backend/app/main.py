"""kedAI FastAPI backend — /v1 API (design.md §4.1)."""
from __future__ import annotations

import asyncio
import json
import re
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response, StreamingResponse
from pydantic import BaseModel, Field

from . import config, store
from .seed_cases import REPLIES, public_samples
from .sample_batches import sample_batch
from .schemas import TaskCreateIn, TaskQuoteIn
from .services import executor, ledger, matcher, pricing, tasks
from .services.benchmark import run_benchmark
from .services.ssrf_client import WebhookError, resolve_and_validate


@asynccontextmanager
async def lifespan(_: FastAPI):
    config.assert_safe_startup()
    yield


app = FastAPI(title="kedAI API", version="1.0.0", lifespan=lifespan)
# In development accept any origin (LAN IPs for phone/tablet testing); production uses the explicit allow-list.
_dev = config.APP_ENV == "development"
app.add_middleware(CORSMiddleware, allow_origins=[] if _dev else config.CORS_ORIGINS, allow_origin_regex=".*" if _dev else config.CORS_ORIGIN_REGEX, allow_methods=["*"], allow_headers=["*"],
                   expose_headers=["Idempotency-Key"])

SSM_NEW = re.compile(r"^(19|20)\d{2}(0[1-9]|1[0-6])\d{6}$")
SSM_LEGACY = re.compile(r"^\d{5,7}-[A-Z]$")


def validate_ssm(value: str) -> bool:
    v = value.strip().upper()
    return bool(SSM_NEW.match(v) or SSM_LEGACY.match(v))


# ----------------------------------------------------------------------------- serializers
def _privacy(v: dict) -> dict:
    return v["privacy"]


def _version_out(v: dict | None) -> dict | None:
    if not v:
        return None
    bm = v["benchmark"]
    return {"id": v["id"], "version_number": v["version_number"], "config_hash": v["config_hash"][:12], "status": v["status"],
            "tier": v["tier"], "privacy": _privacy(v), "created_at": v["created_at"],
            "scorecard": None if not bm else {k: bm[k] for k in (
                "composite_score", "total_cases", "passed_cases", "schema_field_score", "rubric_judge_score",
                "citation_faithfulness_score", "language_breakdown", "cases_by_language", "latency_p50_ms", "latency_p95_ms",
                "error_rate_pct", "judge_provider_used", "completed_at")}}


def _service_out(svc: dict) -> dict:
    seller = store.ORGS[svc["seller_org_id"]]
    active = store.active_version(svc["slug"])
    latest = store.latest_version(svc["slug"])
    return {
        "slug": svc["slug"], "name": svc["name"], "tagline": svc["tagline"], "category": svc["category"],
        "execution_mode": svc["execution_mode"], "price_per_job_sen": svc["price_per_job_sen"], "job_unit": svc["job_unit"],
        "price_per_run_sen": svc["price_per_job_sen"],  # LEGACY alias for the current frontend; remove with it
        "source_badge": svc["source_badge"], "is_reference_baseline": False,
        "seller": {"id": seller["id"], "name": seller["name"], "badge": seller["verification_badge"]},
        "verified_version": _version_out(active),
        "latest_version": _version_out(latest) if latest["id"] != (active or {}).get("id") else None,
        "pii_shield_recommended": svc["execution_mode"] == "WEBHOOK",
        "trailing_success_rate": round(100 * (1 - svc["runs_failed"] / svc["runs_total"]), 1) if svc["runs_total"] else 100.0,
    }


def _category_out(c: dict) -> dict:
    svcs = [s for s in store.SERVICES.values() if s["category"] == c["slug"] and store.active_version(s["slug"])]
    return {**c, "service_count": len(svcs), "job_unit": store.JOB_UNIT[c["slug"]],
            "from_price_sen": min((s["price_per_job_sen"] for s in svcs), default=0)}


def _ssm_display(org: dict) -> str | None:
    return org["ssm_number"]


# ----------------------------------------------------------------------------- public
@app.get("/v1/health/warmup")
async def warmup():
    return {"status": "warm", "db": "in-memory", "gateway": "mock-ai", "env": config.APP_ENV}


class MatchIn(BaseModel):
    text: str = Field(..., min_length=3, max_length=2000)
    budget_per_job_sen: int | None = Field(None, ge=1, le=100_000)
    languages: list[str] = []


@app.post("/v1/match")
async def match(body: MatchIn):
    return matcher.match(body.text, body.budget_per_job_sen, body.languages, store.CATEGORIES, store.SERVICES,
                         lambda s: store.active_version(s), store.NEXT_CATEGORIES)


@app.get("/v1/next-categories")
async def next_categories():
    return store.NEXT_CATEGORIES


@app.get("/v1/categories")
async def categories():
    return [_category_out(c) for c in store.CATEGORIES.values()]


@app.get("/v1/categories/{slug}/services")
async def category_services(slug: str):
    cat = store.CATEGORIES.get(slug)
    if not cat:
        raise HTTPException(404, "Unknown category")
    svcs = [_service_out(s) for s in store.SERVICES.values() if s["category"] == slug]
    samples = [{k: s[k] for k in ("id", "title", "language_tag", "text", "hint")} for s in public_samples(slug)]
    return {"category": _category_out(cat), "services": svcs, "baseline": store.BASELINES[slug], "samples": samples}


@app.get("/v1/sellers/{org_id}")
async def seller(org_id: str):
    org = store.ORGS.get(org_id)
    if not org or org["org_type"] == "SME_BUYER":
        raise HTTPException(404, "Unknown seller")
    svcs = [s for s in store.SERVICES.values() if s["seller_org_id"] == org_id]
    versions = [{"service": s["name"], **{k: v[k] for k in ("id", "version_number", "status", "tier", "created_at")},
                 "config_hash": v["config_hash"][:12]} for s in svcs for v in (store.VERSIONS[i] for i in s["versions"])]
    runs = sum(s["runs_total"] for s in svcs); failed = sum(s["runs_failed"] for s in svcs)
    p95 = max((store.active_version(s["slug"])["benchmark"]["latency_p95_ms"] for s in svcs if store.active_version(s["slug"])), default=None)
    jobs_done = sum(1 for r in store.RUNS if r["seller_id"] == org_id and r["status"] == "COMPLETED")
    modes = {s["execution_mode"] for s in svcs}
    return {"id": org["id"], "name": org["name"], "bio": org["bio"], "badge": org["verification_badge"], "ssm_number": _ssm_display(org),
            "services": [_service_out(s) for s in svcs], "version_log": versions, "success_rate_30d": round(100 * (1 - failed / runs), 1) if runs else 100.0,
            "p95_latency_ms": p95, "paid_runs": jobs_done,
            "privacy_attestation": ("Hosted services run on kedAI infrastructure: Platform-Enforced storage in Singapore." if modes == {"HOSTED"}
                                    else "Includes external webhook services: privacy is Self-Declared by the seller."),
            "reviews": [{"author": a, "rating": r, "text": t, "verified": False, "simulated": True, "label": "Simulated"}
                        for a, r, t in store.REVIEWS.get(org_id, [])]}


# ----------------------------------------------------------------------------- sandbox (steps 4-6)
class CompareIn(BaseModel):
    category_slug: str
    version_ids: list[str] = Field(..., min_length=1, max_length=3)
    sample_id: str | None = None
    custom_text: str | None = Field(None, max_length=config.MAX_CUSTOM_TEXT)
    pii_mask: bool = True
    simulate_failure_for: str | None = None  # service slug; demonstrates zero-charge/graceful degradation


def _client_key(request: Request) -> str:
    return request.client.host if request.client else "anon"


def _check_rate_limit(key: str) -> None:
    now = time.time()
    hits = [t for t in store.RATE_LIMIT.get(key, []) if now - t < 3600]
    if len(hits) >= config.FREE_CUSTOM_RUNS_PER_HOUR:
        raise HTTPException(429, f"Free custom sandbox limit reached ({config.FREE_CUSTOM_RUNS_PER_HOUR}/hour). Try a curated sample.")
    hits.append(now)
    store.RATE_LIMIT[key] = hits


@app.post("/v1/sandbox/compare/stream")
async def sandbox_stream(body: CompareIn, request: Request):
    if body.category_slug not in store.CATEGORIES:
        raise HTTPException(404, "Unknown category")
    versions = []
    for vid in body.version_ids:
        v = store.VERSIONS.get(vid)
        if not v or store.SERVICES[v["service_slug"]]["category"] != body.category_slug:
            raise HTTPException(422, f"Invalid service version: {vid}")
        versions.append(v)
    if body.sample_id:
        sample = next((s for s in public_samples(body.category_slug) if s["id"] == body.sample_id), None)
        if not sample:
            raise HTTPException(422, "Unknown sample")
        text = sample["text"]
    elif body.custom_text and body.custom_text.strip():
        _check_rate_limit(_client_key(request))
        text = body.custom_text
    else:
        raise HTTPException(422, "Provide a sample_id or custom_text")

    queue: asyncio.Queue = asyncio.Queue()
    results: dict[str, dict] = {}

    async def run_one(v: dict):
        svc = store.SERVICES[v["service_slug"]]
        t0 = time.perf_counter()

        async def emit(stage: str):
            await queue.put({"type": "stage", "version_id": v["id"], "stage": stage, "elapsed_ms": int((time.perf_counter() - t0) * 1000)})

        fail = "timeout" if body.simulate_failure_for == svc["slug"] else None
        res = await executor.execute(svc, v, text, body.pii_mask, emit, force_fail=fail)
        results[v["id"]] = res
        await queue.put({"type": "result", "version_id": v["id"], "service": svc["name"], **res})

    async def gen():
        yield _sse({"type": "started", "services": [{"version_id": v["id"], "name": store.SERVICES[v["service_slug"]]["name"],
                                                     "mode": store.SERVICES[v["service_slug"]]["execution_mode"]} for v in versions],
                    "pii_mask": body.pii_mask})
        tasks = [asyncio.create_task(run_one(v)) for v in versions]
        pending = len(tasks)
        while pending:
            ev = await queue.get()
            yield _sse(ev)
            if ev["type"] == "result":
                pending -= 1
        await asyncio.gather(*tasks)
        yield _sse({"type": "diff", **executor.build_diff(body.category_slug, results)})
        yield _sse({"type": "done"})

    return StreamingResponse(gen(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


def _sse(obj: dict) -> str:
    return f"data: {json.dumps(obj, ensure_ascii=False)}\n\n"


# ----------------------------------------------------------------------------- checkout + workspace (step 7)
class CheckoutIn(BaseModel):
    service_slug: str
    plan: str = "WALLET"  # only the prepaid wallet exists; monthly plans were removed (PRD §6.2)
    topup_sen: int | None = None
    method: str = Field("SIM_DUITNOW_QR", pattern="^(SIM_DUITNOW_QR|SIM_FPX|SIM_GRABPAY|SIM_CARD)$")


def _is_baseline(slug: str) -> bool:
    return any(b["slug"] == slug for b in store.BASELINES.values())


@app.post("/v1/checkout/simulate")
async def checkout(body: CheckoutIn, idempotency_key: str = Header(...)):
    if body.plan != "WALLET":
        raise HTTPException(422, "Monthly plans are no longer offered. Top up your wallet and pay a fixed price per job.")
    if _is_baseline(body.service_slug):
        raise HTTPException(422, "The free-chatbot baseline is shown for comparison only and cannot be hired.")
    svc = store.SERVICES.get(body.service_slug)
    if not svc:
        raise HTTPException(404, "Unknown service")
    if body.topup_sen not in config.WALLET_TOPUP_OPTIONS_SEN:
        raise HTTPException(422, "Top-up must be RM 10, RM 25 or RM 50")
    pay, created = ledger.simulate_payment(store.SME_ORG_ID, idempotency_key, "WALLET_TOPUP", body.method, body.topup_sen, svc["slug"])
    return {"payment": pay, "created": created, "banner": "SIMULATION — NO REAL MONEY CHARGED", "workspace": _workspace()}


def _hired_slugs() -> list[str]:
    return list(dict.fromkeys(p["service_slug"] for p in store.PAYMENTS.values() if p["org_id"] == store.SME_ORG_ID and p.get("service_slug")))


def _workspace() -> dict:
    w = store.WALLETS[store.SME_ORG_ID]
    hired = [_service_out(store.SERVICES[s]) for s in _hired_slugs()]
    return {"org": store.ORGS[store.SME_ORG_ID], "wallet": w, "hired_services": hired,
            "rented_services": hired, "subscriptions": [],  # LEGACY keys for the current frontend; remove with it
            "runs": [r for r in reversed(store.RUNS) if r["buyer_org_id"] == store.SME_ORG_ID][:15]}


@app.get("/v1/workspace")
async def workspace():
    return _workspace()


class RunIn(BaseModel):
    service_slug: str
    input_text: str = Field(..., min_length=1, max_length=config.MAX_CUSTOM_TEXT)
    pii_mask: bool = True
    simulate_failure: str | None = Field(None, pattern="^(timeout|upstream|schema)$")


@app.post("/v1/runs/execute")
async def run_paid(body: RunIn):
    svc = store.SERVICES.get(body.service_slug)
    if not svc:
        raise HTTPException(404, "Unknown service")
    if body.service_slug not in _hired_slugs():
        raise HTTPException(402, "Hire this freelancer first: top up your wallet (simulated checkout).")
    version = store.active_version(svc["slug"])
    run_id = str(uuid.uuid4())
    try:
        hold = ledger.authorize(store.SME_ORG_ID, svc, run_id)
    except ledger.InsufficientFunds as e:
        raise HTTPException(402, str(e))

    async def _noop(_: str): ...
    res = await executor.execute(svc, version, body.input_text, body.pii_mask, _noop, force_fail=body.simulate_failure)
    svc["runs_total"] += 1
    split = None
    usage = res["usage"]
    if res["status"] == "COMPLETED":
        split = ledger.capture(store.SME_ORG_ID, svc, run_id, hold, usage["inference_cost_sen"])
        settlement = "CAPTURED"
    else:
        svc["runs_failed"] += 1
        ledger.release(store.SME_ORG_ID, run_id, hold)
        settlement = "RELEASED_VOID"
    run = {"id": run_id, "buyer_org_id": store.SME_ORG_ID, "service_slug": svc["slug"], "service_name": svc["name"], "seller_id": svc["seller_org_id"],
           "billing_mode": hold["mode"], "settlement_state": settlement, "status": res["status"], "latency_ms": res["latency_ms"],
           "charged_sen": split["gross_sen"] if split else 0, "pii_redacted_count": res["pii_redacted_count"],
           "input_tokens": usage["input_tokens"], "output_tokens": usage["output_tokens"],
           "inference_cost_sen": split["inference"] if split else 0, "created_at": store.now()}
    store.RUNS.append(run)
    return {"run": run, "result": res, "split": split, "workspace": _workspace(),
            "message": None if split else "Service failed — RM 0.00 charged (Auto-Protected by kedAI)"}


# ----------------------------------------------------------------------------- developer studio
def _seller(org: str | None) -> dict:
    o = store.ORGS.get(org or "")
    if not o or o["org_type"] != "DEV_SELLER":
        raise HTTPException(403, "Developer seller account required (send X-Demo-Seller).")
    return o


@app.get("/v1/developer/sellers")
async def dev_sellers():
    return [{"id": o["id"], "name": o["name"]} for o in store.ORGS.values() if o["org_type"] == "DEV_SELLER"]


@app.get("/v1/developer/overview")
async def dev_overview(x_demo_seller: str | None = Header(None)):
    o = _seller(x_demo_seller)
    svcs = []
    for s in store.SERVICES.values():
        if s["seller_org_id"] != o["id"]:
            continue
        typical = pricing.meter(s, "x" * 200)  # a typical short input, for the developer's cost view
        svcs.append({**_service_out(s), "config": store.latest_version(s["slug"])["config"], "versions": [_version_out(store.VERSIONS[i]) for i in s["versions"]],
                     "model_alias": s["model_alias"],
                     "estimated_tokens": {"input": typical["input_tokens"], "output": typical["output_tokens"]},
                     "estimated_inference_cost_sen": typical["inference_cost_sen"],
                     "price_floor_sen": pricing.price_floor_sen(s),
                     "rate_sen_per_1k": s["rate_sen_per_1k"], "rate_floor_sen_per_1k": pricing.rate_floor_sen_per_1k(s)})
    return {"seller": o, "services": svcs, "earnings": ledger.earnings(o["id"]), "verification_fee_sen": config.DEV_VERIFICATION_FEE_SEN}


class EditIn(BaseModel):
    system_prompt: str | None = None
    temperature: float | None = Field(None, ge=0, le=1)
    webhook_url: str | None = None
    price_per_job_sen: int | None = Field(None, ge=1)
    rate_sen_per_1k: int | None = Field(None, ge=1)


@app.post("/v1/developer/services/{slug}/edit")
async def dev_edit(slug: str, body: EditIn, x_demo_seller: str | None = Header(None)):
    o = _seller(x_demo_seller)
    svc = store.SERVICES.get(slug)
    if not svc or svc["seller_org_id"] != o["id"]:
        raise HTTPException(404, "Service not found")
    if body.price_per_job_sen is not None:
        floor = pricing.price_floor_sen(svc)
        if body.price_per_job_sen < floor:
            raise HTTPException(422, f"Price below floor: must be at least {floor} sen (estimated max AI cost × {config.PRICE_FLOOR_FACTOR}).")
    if body.rate_sen_per_1k is not None:
        rate_floor = pricing.rate_floor_sen_per_1k(svc)
        if body.rate_sen_per_1k < rate_floor:
            raise HTTPException(422, f"Rate below floor: must be at least {rate_floor} sen per 1K tokens "
                                     f"(AI cost per 1K tokens × {config.PRICE_FLOOR_FACTOR}).")
    # validate everything before changing anything, so a rejected edit leaves the service untouched
    if body.price_per_job_sen is not None:
        svc["price_per_job_sen"] = body.price_per_job_sen
    if body.rate_sen_per_1k is not None:
        svc["rate_sen_per_1k"] = body.rate_sen_per_1k
    cfg = dict(store.latest_version(slug)["config"])
    if svc["execution_mode"] == "HOSTED":
        if body.system_prompt is not None: cfg["system_prompt"] = body.system_prompt
        if body.temperature is not None: cfg["temperature"] = body.temperature
    elif body.webhook_url is not None:
        try:
            resolve_and_validate(body.webhook_url)
        except WebhookError as e:
            raise HTTPException(422, str(e))
        cfg["webhook_url"] = body.webhook_url
    if cfg == store.latest_version(slug)["config"]:
        return {"changed": False, "message": "No execution-affecting change."}
    number = len(svc["versions"]) + 1
    v = store._make_version(svc, number, cfg, verified=False)
    store.VERSIONS[v["id"]] = v
    svc["versions"].append(v["id"])
    return {"changed": True, "version": _version_out(v),
            "message": f"v{number} saved. Badge reset to 'Re-test Required' until verification passes."}


@app.post("/v1/developer/versions/{vid}/verify")
async def dev_verify(vid: str, x_demo_seller: str | None = Header(None)):
    o = _seller(x_demo_seller)
    v = store.VERSIONS.get(vid)
    svc = store.SERVICES.get(v["service_slug"]) if v else None
    if not v or svc["seller_org_id"] != o["id"]:
        raise HTTPException(404, "Version not found")
    fee = None
    if v["version_number"] > 1:  # first verification is complimentary
        fee, _ = ledger.simulate_payment(o["id"], f"verify-{vid}", "DEV_VERIFICATION_FEE", "SIM_FPX", config.DEV_VERIFICATION_FEE_SEN)
    v["status"] = "BENCHMARKING"
    await asyncio.sleep(0.6 * config.SIM_SPEED)
    store._apply_benchmark(svc, v)
    return {"version": _version_out(v), "fee_charged_sen": fee["amount_sen"] if fee else 0, "banner": "SIMULATION — RM 50.00 verification fee is simulated"}


@app.get("/v1/developer/earnings")
async def dev_earnings(x_demo_seller: str | None = Header(None)):
    o = _seller(x_demo_seller)
    entries = [e for e in reversed(store.LEDGER) if e.get("seller_id") == o["id"]][:25]
    return {"earnings": ledger.earnings(o["id"]), "recent_entries": entries}


@app.post("/v1/developer/payout/simulate")
async def dev_payout(x_demo_seller: str | None = Header(None)):
    o = _seller(x_demo_seller)
    amount = ledger.payout(o["id"])
    return {"paid_out_sen": amount, "banner": "SIMULATION — no real bank transfer", "earnings": ledger.earnings(o["id"])}


class BaselineIn(BaseModel):
    passed_cases: int = Field(..., ge=0)
    total_cases: int = Field(..., ge=1)
    composite_score: float = Field(..., ge=0, le=100)
    measured_on: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    tool: str = Field(..., min_length=1, max_length=120)
    notes: str | None = Field(None, max_length=500)


@app.post("/v1/admin/baseline/{category_slug}")
async def record_baseline(category_slug: str, body: BaselineIn):
    """Record the hand-run free-chatbot baseline for a category (FR-B.3). Development only:
    for a deployed demo, put the measured numbers in store.MEASURED_BASELINES instead."""
    if config.APP_ENV != "development":
        raise HTTPException(403, "Disabled outside development")
    if category_slug not in store.CATEGORIES:
        raise HTTPException(404, "Unknown category")
    if body.passed_cases > body.total_cases:
        raise HTTPException(422, "passed_cases cannot exceed total_cases")
    return store.record_baseline(category_slug, body.model_dump())


@app.post("/v1/admin/reset-demo")
async def reset_demo():
    if config.APP_ENV != "development":
        raise HTTPException(403, "Disabled outside development")
    store.reset_all()
    return {"ok": True}


@app.get("/v1/validate-ssm")
async def ssm(value: str):
    return {"valid": validate_ssm(value)}


# ----------------------------------------------------------------------------- form-first tasks (form-first design §8)
@app.exception_handler(tasks.TaskError)
async def _task_error(_: Request, e: tasks.TaskError) -> JSONResponse:
    return JSONResponse(status_code=e.status, content={"detail": e.detail, **e.extra})


@app.get("/v1/tasks/sample-batch")
async def task_sample_batch(kind: str = "rmb"):
    """Demo batches for the job form: rmb (7 RMB + 3 MYR receipts), myr (9 MYR + 1 RMB) or chats (6 mixed)."""
    batch = sample_batch(kind)
    if batch is None:
        raise HTTPException(422, "kind must be rmb, myr or chats")
    return batch


@app.post("/v1/tasks/quote")
async def task_quote(body: TaskQuoteIn):
    """The job form: profile the items, rank freelancers for this batch and price the task per freelancer."""
    return tasks.create_quote(store.SME_ORG_ID, body)


@app.post("/v1/tasks", status_code=201)
async def task_create(body: TaskCreateIn):
    """Hire: holds the quoted max for the chosen freelancer. The SME cannot send their own max."""
    return tasks.create_task(store.SME_ORG_ID, body.quote_id, body.service_slug, body.force_overrun)


@app.get("/v1/tasks/{task_id}")
async def task_get(task_id: str):
    return tasks.task_out(tasks.get_task(store.SME_ORG_ID, task_id))


@app.post("/v1/tasks/{task_id}/run/stream")
async def task_run_stream(task_id: str):
    """Runs the task's items one by one (POST + SSE). Pauses when the approved budget can't fit the next item."""
    events = tasks.start_run(store.SME_ORG_ID, task_id)

    async def gen():
        async for ev in events:
            yield _sse(ev)

    return StreamingResponse(gen(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.post("/v1/tasks/{task_id}/approve-more")
async def task_approve_more(task_id: str):
    return tasks.approve_more(store.SME_ORG_ID, task_id)


@app.post("/v1/tasks/{task_id}/stop")
async def task_stop(task_id: str):
    return tasks.stop(store.SME_ORG_ID, task_id)


@app.get("/v1/tasks/{task_id}/export")
async def task_export(task_id: str, format: str = "csv"):
    if format not in ("csv", "json"):
        raise HTTPException(422, "format must be csv or json")
    if format == "json":
        cols, rows = tasks.export_rows(store.SME_ORG_ID, task_id)
        return {"columns": cols, "rows": rows}
    return Response(tasks.export_csv(store.SME_ORG_ID, task_id), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="kedai-task-{task_id[:8]}.csv"'})
