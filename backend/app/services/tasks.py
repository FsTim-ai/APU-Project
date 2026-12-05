"""Form-first tasks: quote → hold the max → run item by item → settle actual (form-first design §8).

Service-layer errors are raised as TaskError(status, detail, extra); main.py turns them into responses.
"""
from __future__ import annotations

import hashlib
import time
import uuid
from datetime import datetime, timezone

from .. import config, store
from ..schemas import TaskQuoteIn
from . import ledger
from .estimator import display_rm
from .ranker import rank
from .task_profile import profile_items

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


def create_quote(org_id: str, body: TaskQuoteIn) -> dict:
    if body.category_slug not in store.CATEGORIES:
        raise TaskError(404, "Category not found.")
    items = split_items(body)
    task_profile = profile_items(body.category_slug, items)
    ranked = rank(body.category_slug, task_profile, _candidates(body.category_slug), body.priority,
                  body.privacy_strict, body.budget_sen)
    quote_id = str(uuid.uuid4())
    expires = clock() + config.QUOTE_TTL_MIN * 60
    store.QUOTES[quote_id] = {
        "id": quote_id, "org_id": org_id, "category_slug": body.category_slug, "items": items,
        "details": body.details, "input_hash": hashlib.sha256("\x1e".join(items).encode()).hexdigest(),
        "per_service": {m["slug"]: {"version_id": store.active_version(m["slug"])["id"], "quote": m["quote"]}
                        for m in ranked["matches"]},
        "task_profile": task_profile, "expires_ts": expires, "expires_at": _iso(expires),
    }
    public_matches = [{k: v for k, v in m.items() if k != "parts"} for m in ranked["matches"]]
    return {"quote_id": quote_id, "expires_at": _iso(expires), "task_profile": task_profile,
            "matches": public_matches, "excluded": ranked["excluded"], "coverage_gaps": ranked["coverage_gaps"],
            "baseline": store.BASELINES[body.category_slug]}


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
    return stored, entry


def create_task(org_id: str, quote_id: str, service_slug: str, force_overrun: bool = False) -> dict:
    """Hold the quoted max for this freelancer and create the task (status HELD)."""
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
        "status": "HELD", "approved_sen": q["max_sen"], "approved_tokens": q["max_tokens"], "used_tokens": 0,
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
