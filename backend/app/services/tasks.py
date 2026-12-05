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
