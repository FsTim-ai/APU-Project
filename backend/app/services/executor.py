"""Unified Hybrid Execution Router: runs HOSTED and WEBHOOK services through one code path
that the benchmark engine and live SME runs share (design.md §1.1 guardrail 3)."""
from __future__ import annotations

import asyncio
import re
import time
import uuid
from collections import Counter
from typing import Awaitable, Callable

from pydantic import ValidationError

from .. import config, store
from ..schemas import SCHEMA_REGISTRY
from ..seed_cases import REPLIES
from . import mock_ai, pii_shield
from .benchmark import LATENCY_BAND, _sim_latencies
from .ssrf_client import WebhookError, call_webhook

Emit = Callable[[str], Awaitable[None]]


def _validate(schema_key: str, output: dict) -> dict:
    try:
        return SCHEMA_REGISTRY[schema_key].model_validate(output).model_dump()
    except ValidationError as e:
        raise WebhookError("FAILED_SCHEMA", f"Output failed schema validation ({e.error_count()} errors)")


async def execute(svc: dict, version: dict, text: str, pii_mask: bool, emit: Emit, force_fail: str | None = None) -> dict:
    cat = store.CATEGORIES[svc["category"]]
    schema_key = cat["schema_key"]
    started = time.perf_counter()
    redacted = 0
    run_id = str(uuid.uuid4())
    try:
        await emit("queued")
        if svc["execution_mode"] == "HOSTED":
            stages = ["ocr_parsing"] if svc["category"] != REPLIES else []
            if svc["profile"] == "high":
                stages.append("retrieving_sources")
            stages += ["generating", "validating_schema"]
            lo, hi = LATENCY_BAND[svc["profile"]]
            total_ms = _sim_latencies(version["id"] + text[:20], svc["profile"], 1)[0]
            for st in stages:
                await emit(st)
                await asyncio.sleep(total_ms / 1000 / len(stages) * config.SIM_SPEED)
                if st == "generating" and force_fail:
                    raise WebhookError({"timeout": "FAILED_TIMEOUT", "schema": "FAILED_SCHEMA"}.get(force_fail, "FAILED_UPSTREAM"),
                                       f"Simulated {force_fail} failure")
            raw = mock_ai.run_extractor(svc["category"], text, svc["profile"])
            output = _validate(schema_key, raw)
        else:
            mapping: dict[str, str] = {}
            send_text = text
            if pii_mask:
                await emit("redacting_pii")
                send_text, mapping = pii_shield.mask(text)
                redacted = len(mapping)
            await emit("calling_webhook")
            if force_fail:
                await asyncio.sleep(0.4 * config.SIM_SPEED)
                raise WebhookError({"timeout": "FAILED_TIMEOUT", "schema": "FAILED_SCHEMA"}.get(force_fail, "FAILED_UPSTREAM"),
                                   f"Simulated {force_fail} failure")
            body = {"run_id": run_id, "category_slug": svc["category"], "schema_key": schema_key,
                    "pii_shield_applied": pii_mask, "input": {"text": send_text, "files": []}}
            data = await call_webhook(version["config"].get("webhook_url") or svc["webhook_url"], config.DEMO_WEBHOOK_SECRET, run_id, body)
            await emit("validating_schema")
            output = _validate(schema_key, pii_shield.rehydrate(data["output"], mapping))
        latency = int((time.perf_counter() - started) * 1000)
        return {"status": "COMPLETED", "output": output, "citations": output.get("citations", []), "latency_ms": latency,
                "pii_redacted_count": redacted, "error": None}
    except WebhookError as e:
        return {"status": e.kind, "output": None, "citations": [], "latency_ms": int((time.perf_counter() - started) * 1000),
                "pii_redacted_count": redacted, "error": str(e)}


# ----------------------------------------------------------------------------- field diff
def _rows(category: str, out: dict) -> dict[str, str]:
    if category == REPLIES:
        item = (out.get("extracted_items") or [None])[0]
        return {"Intent": out["intent"], "Destination": out["destination_country"],
                "Quantity": str(item["quantity"]) if item else "—", "Item": item["item_name"] if item else "—",
                "Needs human": "yes" if out["requires_human_escalation"] else "no",
                "Sources cited": str(len(out["citations"]))}
    rows = {"Supplier": out["supplier_name"], "SSM": out["supplier_ssm_or_reg"] or "—", "Currency": out["original_currency"],
            "Subtotal (sen)": str(out["subtotal_minor"]), "Tax (sen)": str(out["tax_total_minor"]),
            "Grand total (sen)": str(out["grand_total_minor"]), "Lines": str(len(out["line_items"]))}
    for i, li in enumerate(out["line_items"][:4]):
        rows[f"Line {i + 1} LHDN code"] = li["suggested_lhdn_classification_code"]
    rows["Sources cited"] = str(len(out["citations"]))
    return rows


def build_diff(category: str, results: dict[str, dict]) -> dict:
    done = {vid: _rows(category, r["output"]) for vid, r in results.items() if r["status"] == "COMPLETED"}
    if len(done) < 2:
        return {"fields": [], "discrepancies": []}
    labels = list(dict.fromkeys(k for rows in done.values() for k in rows))
    fields, disc = [], []
    for label in labels:
        values = {vid: rows.get(label, "—") for vid, rows in done.items()}
        if label == "Sources cited":
            fields.append({"label": label, "values": values, "consensus": None, "differs": []})
            continue
        consensus = Counter(values.values()).most_common(1)[0][0]
        differs = [vid for vid, v in values.items() if v != consensus] if len(set(values.values())) > 1 else []
        if differs:
            disc.append(label)
        fields.append({"label": label, "values": values, "consensus": consensus, "differs": differs})
    return {"fields": fields, "discrepancies": disc}
