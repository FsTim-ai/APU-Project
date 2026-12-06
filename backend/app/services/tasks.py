"""Form-first tasks: quote → hold the max → run item by item → settle actual (form-first design §8).

Service-layer errors are raised as TaskError(status, detail, extra); main.py turns them into responses.
"""
from __future__ import annotations

import asyncio
import csv
import hashlib
import io
import time
import uuid
from collections.abc import AsyncIterator
from datetime import datetime, timezone

from .. import config, store
from ..schemas import TaskQuoteIn
from ..seed_cases import REPLIES
from . import executor, ledger, matcher, pricing
from .estimator import charge_sen, display_rm, estimate
from .ranker import rank
from .task_profile import profile_items
from .tokens import count_tokens, simulated_usage

SEPARATOR = "---"


class TaskError(Exception):
    def __init__(self, status: int, detail: str, **extra: object) -> None:
        super().__init__(detail)
        self.status, self.detail, self.extra = status, detail, extra


def clock() -> float:
    """Seconds since the epoch; tests monkeypatch this to expire quotes."""
    return time.time()


def _iso(ts: float) -> str:
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()


def split_items(body: TaskQuoteIn) -> list[str]:
    """Items from the list, or from items_text split on lines equal to '---'; blanks dropped, then validated."""
    if body.items_text is not None:
        blocks, current = [], []
        for line in body.items_text.splitlines():
            if line.strip() == SEPARATOR:
                blocks.append("\n".join(current)); current = []
            else:
                current.append(line)
        blocks.append("\n".join(current))
        raw = blocks
    else:
        raw = body.items
    items = [t.strip() for t in raw if t.strip()]
    if not items:
        raise TaskError(422, "Add at least one item.")
    if len(items) > config.MAX_TASK_ITEMS:
        raise TaskError(422, f"A task can hold at most {config.MAX_TASK_ITEMS} items; split the rest into another task.")
    too_long = [i + 1 for i, t in enumerate(items) if len(t) > config.MAX_CUSTOM_TEXT]
    if too_long:
        raise TaskError(422, f"Item {too_long[0]} is over {config.MAX_CUSTOM_TEXT} characters.")
    return items


def _candidates(category_slug: str) -> list[tuple[dict, dict]]:
    out = []
    for svc in store.SERVICES.values():
        version = store.active_version(svc["slug"]) if svc["category"] == category_slug else None
        if version:
            out.append((svc, version))
    return out


NO_ROUTE_MESSAGE = ("We don't have AI freelancers for this job yet. Describe it in other words, e.g. "
                    "'extract receipts for MyInvois' or 'reply to customer chats'.")


def route_job(job_title: str, items: list[str]) -> dict:
    """Which category (and so which AI freelancers) can do the job the SME described."""
    slug = matcher.route_job(job_title, items)
    if slug is None:
        return {"category_slug": None, "message": NO_ROUTE_MESSAGE}
    cat = store.CATEGORIES[slug]
    return {"category_slug": slug, "title_en": cat["title_en"], "title_bm": cat["title_bm"],
            "service_count": len(_candidates(slug)), "message": None}


def _resolve_category(body: TaskQuoteIn, items: list[str]) -> str:
    """An explicit category wins; otherwise the job title + job details pick one."""
    if body.category_slug is not None:
        if body.category_slug not in store.CATEGORIES:
            raise TaskError(404, "Category not found.")
        return body.category_slug
    slug = matcher.route_job(body.job_title, items)
    if slug is None:
        raise TaskError(422, NO_ROUTE_MESSAGE)
    return slug


def create_quote(org_id: str, body: TaskQuoteIn) -> dict:
    items = split_items(body)
    category_slug = _resolve_category(body, items)
    task_profile = profile_items(category_slug, items)
    ranked = rank(category_slug, task_profile, _candidates(category_slug), body.priority,
                  body.privacy_strict, body.budget_sen)
    quote_id = str(uuid.uuid4())
    expires = clock() + config.QUOTE_TTL_MIN * 60
    store.QUOTES[quote_id] = {
        "id": quote_id, "org_id": org_id, "category_slug": category_slug, "job_title": body.job_title, "items": items,
        "details": body.details, "input_hash": hashlib.sha256("\x1e".join(items).encode()).hexdigest(),
        "per_service": {m["slug"]: {"version_id": store.active_version(m["slug"])["id"], "quote": m["quote"],
                                    "rate_sen_per_1k": store.SERVICES[m["slug"]]["rate_sen_per_1k"]}
                        for m in ranked["matches"]},
        "task_profile": task_profile, "expires_ts": expires, "expires_at": _iso(expires),
    }
    public_matches = [{k: v for k, v in m.items() if k != "parts"} for m in ranked["matches"]]
    return {"quote_id": quote_id, "expires_at": _iso(expires), "category_slug": category_slug, "job_title": body.job_title,
            "task_profile": task_profile,
            "matches": public_matches, "excluded": ranked["excluded"], "coverage_gaps": ranked["coverage_gaps"],
            "baseline": store.BASELINES[category_slug]}


# ----------------------------------------------------------------------------- create a task (hold the max)
def _quote_for(org_id: str, quote_id: str, service_slug: str) -> tuple[dict, dict]:
    stored = store.QUOTES.get(quote_id)
    if not stored or service_slug not in stored["per_service"]:
        raise TaskError(404, "Quote not found for this freelancer. Get a new quote.")
    if stored["org_id"] != org_id:
        raise TaskError(403, "This quote belongs to another account.")
    if clock() > stored["expires_ts"]:
        raise TaskError(410, f"This quote expired after {config.QUOTE_TTL_MIN} minutes. Get a new quote.")
    entry = stored["per_service"][service_slug]
    active = store.active_version(service_slug)
    if not active or active["id"] != entry["version_id"]:
        raise TaskError(409, "This freelancer changed their setup after your quote. Get a new quote.")
    if store.SERVICES[service_slug]["rate_sen_per_1k"] != entry["rate_sen_per_1k"]:
        raise TaskError(409, "This freelancer changed their price after your quote. Get a new quote.")
    return stored, entry


def create_task(org_id: str, quote_id: str, service_slug: str, force_overrun: bool = False) -> dict:
    """Hold the quoted max for this freelancer and create the task (status HELD)."""
    if force_overrun and config.APP_ENV != "development":
        raise TaskError(403, "The force-overrun demo switch is only available in development.")
    stored, entry = _quote_for(org_id, quote_id, service_slug)
    q = entry["quote"]
    task_id = str(uuid.uuid4())
    try:
        ledger.hold_task(org_id, task_id, q["max_sen"])
    except ledger.InsufficientFunds:
        have = store.WALLETS.get(org_id, {}).get("available_balance_sen", 0)
        raise TaskError(402, f"Top up {display_rm(q['max_sen'] - have)} to hold this task's maximum of {q['display']['max']}.",
                        need_sen=q["max_sen"] - have)
    store.TASKS[task_id] = {
        "id": task_id, "quote_id": quote_id, "org_id": org_id, "service_slug": service_slug,
        "category_slug": stored["category_slug"], "version_id": entry["version_id"], "items": stored["items"],
        "per_item_likely_tokens": q["per_item_likely_tokens"], "original_max_sen": q["max_sen"],
        "rate_sen_per_1k": entry["rate_sen_per_1k"], "status": "HELD", "approved_sen": q["max_sen"], "approved_tokens": q["max_tokens"], "used_tokens": 0,
        "charged_sen": 0, "refunded_sen": 0, "absorbed_sen": 0, "results": [], "next_index": 0,
        "force_overrun": force_overrun, "pause": None, "created_at": _iso(clock()),
    }
    return {"task_id": task_id, "held_sen": q["max_sen"], "status": "HELD"}


def get_task(org_id: str, task_id: str) -> dict:
    task = store.TASKS.get(task_id)
    if not task or task["org_id"] != org_id:
        raise TaskError(404, "Task not found.")
    return task


def task_out(task: dict) -> dict:
    return {**task, "display": {"approved": display_rm(task["approved_sen"]), "charged": display_rm(task["charged_sen"]),
                                "refunded": display_rm(task["refunded_sen"])}}


# ----------------------------------------------------------------------------- run, pause, approve, stop
_RUN_LOCKS: dict[str, asyncio.Lock] = {}


def _svc_version(task: dict) -> tuple[dict, dict]:
    return store.SERVICES[task["service_slug"]], store.VERSIONS[task["version_id"]]


def _charge_for(task: dict, svc: dict) -> int:
    """Actual tokens at the rate the SME was quoted (a later rate edit never reaches an existing task)."""
    return min(charge_sen(task["used_tokens"], task["rate_sen_per_1k"]), task["approved_sen"])


def _ai_cost(svc: dict, usage: dict, tokens: int) -> int:
    """kedAI's AI cost for `tokens` of this usage (in/out split proportionally); webhooks bear their own."""
    total = usage["input_tokens"] + usage["output_tokens"]
    if svc["execution_mode"] != "HOSTED" or tokens <= 0 or total <= 0:
        return 0
    tin = round(usage["input_tokens"] * tokens / total)
    return pricing.inference_cost_sen(svc["model_alias"], tin, tokens - tin)


def _require(task: dict, *states: str) -> None:
    if task["status"] not in states:
        raise TaskError(409, f"Task is {task['status']}; this needs {' or '.join(states)}.")


def start_run(org_id: str, task_id: str) -> AsyncIterator[dict]:
    """Validate and mark RUNNING now (so a second call gets 409), then return the event stream."""
    task = get_task(org_id, task_id)
    lock = _RUN_LOCKS.setdefault(task_id, asyncio.Lock())
    if lock.locked():
        raise TaskError(409, "Task is already running.")
    _require(task, "HELD")
    task["status"] = "RUNNING"
    return _run(task, lock)


async def _run(task: dict, lock: asyncio.Lock) -> AsyncIterator[dict]:
    async with lock:
        try:
            async for event in _run_items(task):
                yield event
        finally:
            # Client went away (tab closed, back link, network): next_index / used_tokens only move after an item
            # finishes, so handing the task back as HELD lets the SME resume or stop it with nothing lost.
            if task["status"] == "RUNNING":
                task["status"] = "HELD"


async def _run_items(task: dict) -> AsyncIterator[dict]:
    svc, version = _svc_version(task)
    while task["next_index"] < len(task["items"]):
        i = task["next_index"]
        if task["approved_tokens"] - task["used_tokens"] < task["per_item_likely_tokens"][i]:
            yield _pause(task, svc)
            return
        yield {"type": "item_started", "index": i}
        overran, event = await _run_item(task, svc, version, i)
        task["next_index"] = i + 1
        yield event
        if overran and task["next_index"] < len(task["items"]):
            yield _pause(task, svc)
            return
    yield _complete(task, svc)


async def _run_item(task: dict, svc: dict, version: dict, i: int) -> tuple[bool, dict]:
    async def emit(_: str) -> None:
        return None

    text = task["items"][i]
    res = await executor.execute(svc, version, text, True, emit, force_fail=None)
    forced = task["force_overrun"] and i == 0
    usage = simulated_usage(svc, text, f"{version['id']}:{task['id']}:{i}", forced)
    allowed = task["approved_tokens"] - task["used_tokens"]
    if forced:
        # Demo switch (design §8 "making the 1-in-50 pause demoable"): the first item reaches the max, once.
        usage = {**usage, "output_tokens": max(usage["output_tokens"], allowed - usage["input_tokens"] + 1)}
    total = usage["input_tokens"] + usage["output_tokens"]
    if res["status"] != "COMPLETED":
        task["absorbed_sen"] += _ai_cost(svc, usage, total)
        task["results"].append({"index": i, "status": res["status"], "output": None, "tokens": 0, "error": res["error"]})
        return False, {"type": "item_failed", "index": i, "error_code": res["status"]}
    billable = max(0, min(total, allowed))
    task["absorbed_sen"] += _ai_cost(svc, usage, total - billable)
    task["ai_cost_sen"] = task.get("ai_cost_sen", 0) + _ai_cost(svc, usage, billable)
    task["used_tokens"] += billable
    task["results"].append({"index": i, "status": "COMPLETED", "output": res["output"], "tokens": billable, "error": None})
    return total > allowed, {"type": "item_done", "index": i, "output": res["output"], "tokens": billable,
                             "charged_sen_so_far": _charge_for(task, svc)}


def _pause(task: dict, svc: dict) -> dict:
    """Re-estimate what is left; more_max is clamped to 10%..100% of the original max (token spec §5.6)."""
    remaining = task["items"][task["next_index"]:]
    version = store.VERSIONS[task["version_id"]]
    est = estimate(version["benchmark"]["token_profile"], [count_tokens(t) for t in remaining], task["rate_sen_per_1k"])
    floor_sen = max(1, -(-task["original_max_sen"] // 10))
    more_max = min(max(est["max_sen"], floor_sen), task["original_max_sen"])
    more_min = min(est["min_sen"], more_max)
    task["status"] = "PAUSED"
    task["pause"] = {"completed": task["next_index"], "remaining_items": len(remaining),
                     "more_min_sen": more_min, "more_max_sen": more_max}
    return {"type": "paused", **task["pause"],
            "display": {"more_min": display_rm(more_min), "more_max": display_rm(more_max),
                        "charged_so_far": display_rm(_charge_for(task, svc))}}


def _settle(task: dict, svc: dict, status: str) -> dict:
    charged = _charge_for(task, svc)
    r = ledger.settle_task(task["org_id"], svc, task["id"], charged, min(task.get("ai_cost_sen", 0), charged),
                           task["absorbed_sen"])
    task.update(status=status, charged_sen=r["charged_sen"], refunded_sen=r["refunded_sen"], pause=None)
    return {"charged_sen": r["charged_sen"], "refunded_sen": r["refunded_sen"],
            "display": {"charged": display_rm(r["charged_sen"]), "refunded": display_rm(r["refunded_sen"])}}


def _complete(task: dict, svc: dict) -> dict:
    return {"type": "completed", **_settle(task, svc, "COMPLETED")}


def approve_more(org_id: str, task_id: str) -> dict:
    task = get_task(org_id, task_id)
    _require(task, "PAUSED")
    svc, _ = _svc_version(task)
    extra = task["pause"]["more_max_sen"]
    try:
        ledger.topup_task_hold(org_id, task_id, extra)
    except ledger.InsufficientFunds:
        have = store.WALLETS.get(org_id, {}).get("available_balance_sen", 0)
        raise TaskError(402, f"Top up {display_rm(extra - have)} to approve up to {display_rm(extra)} more.", need_sen=extra - have)
    task["approved_sen"] += extra
    task["approved_tokens"] += extra * 1000 // task["rate_sen_per_1k"]
    task.update(status="HELD", pause=None)
    return {"approved_sen": task["approved_sen"], "status": "HELD"}


def stop(org_id: str, task_id: str) -> dict:
    """Keep the results so far and pay only for what was used."""
    task = get_task(org_id, task_id)
    _require(task, "HELD", "PAUSED")
    svc, _ = _svc_version(task)
    return {"status": "STOPPED_PARTIAL", **_settle(task, svc, "STOPPED_PARTIAL")}


# ----------------------------------------------------------------------------- export
RECEIPT_COLUMNS = ["index", "status", "supplier", "invoice_number", "currency", "grand_total_minor", "grand_total_myr_sen",
                   "needs_human_review"]
REPLY_COLUMNS = ["index", "status", "intent", "destination", "item", "quantity", "suggested_reply", "needs_human"]


def _row(category_slug: str, r: dict) -> dict:
    out = r["output"] or {}
    if category_slug == REPLIES:
        item = (out.get("extracted_items") or [{}])[0]
        return {"index": r["index"] + 1, "status": r["status"], "intent": out.get("intent"),
                "destination": out.get("destination_country"), "item": item.get("item_name"),
                "quantity": item.get("quantity"), "suggested_reply": out.get("suggested_reply"),
                "needs_human": out.get("requires_human_escalation")}
    return {"index": r["index"] + 1, "status": r["status"], "supplier": out.get("supplier_name"),
            "invoice_number": out.get("invoice_number"), "currency": out.get("original_currency"),
            "grand_total_minor": out.get("grand_total_minor"), "grand_total_myr_sen": out.get("grand_total_myr_sen"),
            "needs_human_review": out.get("needs_human_review")}


def export_rows(org_id: str, task_id: str) -> tuple[list[str], list[dict]]:
    task = get_task(org_id, task_id)
    cols = REPLY_COLUMNS if task["category_slug"] == REPLIES else RECEIPT_COLUMNS
    return cols, [_row(task["category_slug"], r) for r in task["results"]]


def export_csv(org_id: str, task_id: str) -> str:
    cols, rows = export_rows(org_id, task_id)
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=cols)
    writer.writeheader()
    writer.writerows(rows)
    return buf.getvalue()
