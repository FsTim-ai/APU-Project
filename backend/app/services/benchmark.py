"""Automated Scorecard Engine: runs the hidden Malaysian cases through the *same*
extractor used in production runs and computes the tri-metric score (FR-B.2)."""
from __future__ import annotations

import hashlib
import statistics
from collections import defaultdict

from ..seed_cases import REPLIES, hidden_cases
from . import mock_ai
from .profiles import build_profile
from .rag import chunk_exists
from .segments import profile_for, segment_of, tags_of
from .ssrf_client import WebhookError
from .tokens import count_tokens, simulated_usage
from .validation import RECEIPT_SCHEMA, validate_and_check

WEIGHTS = {REPLIES: (0.55, 0.25, 0.20)}
DEFAULT_WEIGHTS = (0.60, 0.15, 0.25)
SCHEMA_KEY = {REPLIES: "CustomerReplyAndOrderOutput.v1"}
LATENCY_BAND = {"high": (1700, 3300), "mid": (1000, 2900), "low": (600, 1500)}


def tier_for(score: float) -> str:
    return "TIER_A" if score >= 85 else "TIER_B" if score >= 70 else "TIER_C"


def _fuzzy_name(a: str, b: str) -> bool:
    return bool(a) and bool(b) and (a.lower() in b.lower() or b.lower() in a.lower())


def score_reply_case(case: dict, out: dict) -> tuple[float, float, list[str]]:
    t = case["truth"]
    checks = [out["intent"] == t["intent"], out["destination_country"] == t["destination_country"]]
    if t["qty"] is not None:
        items = out.get("extracted_items") or []
        checks.append(bool(items) and items[0]["quantity"] == t["qty"])
    if t["needs_citation"]:
        checks.append(bool(out.get("citations")))
    field = sum(checks) / len(checks) * 100
    # judge rubric (heuristic stand-in for the cross-provider LLM judge): register match + politeness + no uncited fee claims
    reply = out["suggested_reply"]
    rl = mock_ai._reply_lang(mock_ai.detect_languages(case["text"]))
    lang_ok = (rl == "ZH" and mock_ai.CJK.search(reply)) or (rl != "ZH" and not mock_ai.CJK.search(reply))
    polite = any(w in reply.lower() for w in ("terima kasih", "thank", "感谢", "maaf", "sorry", "boleh kongsi", "could you"))
    uncited_fee = ("RM 5 only" in reply) and not out.get("citations")
    judge = (50 if lang_ok else 0) + (30 if polite else 0) + (20 if not uncited_fee else 0)
    return field, float(judge), [c["chunk_id"] for c in out.get("citations", [])]


def score_receipt_case(case: dict, out: dict) -> tuple[float, float, list[str]]:
    t = case["truth"]
    checks = [out["supplier_name"] == t["supplier_name"], out["supplier_ssm_or_reg"] == t["supplier_ssm_or_reg"],
              out["original_currency"] == t["original_currency"], out["subtotal_minor"] == t["subtotal_minor"],
              out["tax_total_minor"] == t["tax_total_minor"], out["grand_total_minor"] == t["grand_total_minor"]]
    got = [li["suggested_lhdn_classification_code"] for li in out["line_items"]]
    for i, code in enumerate(t["line_codes"]):
        checks.append(i < len(got) and got[i] == code)
    field = sum(checks) / len(checks) * 100
    consistent = (not out["arithmetic_warning"]) and (out["original_currency"] == t["original_currency"])
    judge = 100.0 if consistent else 0.0  # arithmetic + currency integrity stands in for rubric on structured tasks
    return field, judge, [c["chunk_id"] for c in out.get("citations", [])]


def _sim_latencies(version_key: str, profile: str, n: int) -> list[int]:
    lo, hi = LATENCY_BAND[profile]
    out = []
    for i in range(n):
        h = int(hashlib.sha256(f"{version_key}:{i}".encode()).hexdigest()[:6], 16) / 0xFFFFFF
        out.append(int(lo + (hi - lo) * h))
    return out


def run_benchmark(category_slug: str, svc: dict, version_key: str) -> dict:
    """Execute all hidden cases and return the benchmark_runs payload, including the token profile
    that per-task estimates are built from (token-estimation spec) and per-tag scores (evidence lines)."""
    profile = svc["profile"]
    cases = hidden_cases(category_slug)
    scorer = score_reply_case if category_slug == REPLIES else score_receipt_case
    schema_key = SCHEMA_KEY.get(category_slug, RECEIPT_SCHEMA)
    fields, judges, cited, valid_cited, passed, schema_valid = [], [], 0, 0, 0, 0
    by_lang: dict[str, list[float]] = defaultdict(list)
    by_tag: dict[str, list[float]] = defaultdict(list)
    points: list[tuple[int, int]] = []
    usages: list[tuple[int, int]] = []
    for i, case in enumerate(cases):
        usage = simulated_usage(svc, case["text"], f"{version_key}:bench:{i}")
        usages.append((usage["input_tokens"], usage["output_tokens"]))
        # x = the item's own tokens (what an SME supplies), so estimate(profile, item tokens) lines up; the
        # freelancer's fixed overhead lands in the intercept a.
        points.append((count_tokens(case["text"]), usage["input_tokens"] + usage["output_tokens"]))
        case_profile = profile_for(svc, segment_of(category_slug, case["text"]))
        raw = mock_ai.run_extractor(category_slug, case["text"], case_profile)
        try:
            out = validate_and_check(schema_key, raw)
            schema_ok = True
        except WebhookError:
            schema_ok = False
        schema_valid += 1 if schema_ok else 0
        f, j, cites = scorer(case, out) if schema_ok else (0.0, 0.0, [])
        fields.append(f); judges.append(j)
        cited += len(cites)
        valid_cited += sum(1 for c in cites if chunk_exists(c))
        by_lang[case["language_tag"]].append(f)
        for tag in tags_of(category_slug, case["text"]):
            by_tag[tag].append(f)
        passed += 1 if f >= 75 and schema_ok else 0
    n = len(cases)
    field_score = statistics.mean(fields)
    judge_score = statistics.mean(judges)
    faith = (valid_cited / cited * 100) if cited else 0.0
    wf, wj, wc = WEIGHTS.get(category_slug, DEFAULT_WEIGHTS)
    # Services that return no citations at all get a neutral 50 on this pillar (not 0), but still display
    # 0% faithfulness / 'Uncited' in the scorecard, so cited services are rewarded without wiping out solid extractors.
    cite_component = faith if cited else 50.0
    composite = wf * field_score + wj * judge_score + wc * cite_component
    lats = sorted(_sim_latencies(version_key, profile, n))
    return {
        "total_cases": n, "passed_cases": passed, "schema_valid_cases": schema_valid,
        "schema_field_score": round(field_score, 1), "rubric_judge_score": round(judge_score, 1),
        "citation_faithfulness_score": round(faith, 1), "composite_score": round(composite, 1),
        "tier": tier_for(composite),
        "language_breakdown": {k: round(statistics.mean(v), 1) for k, v in sorted(by_lang.items())},
        "cases_by_language": {k: len(v) for k, v in sorted(by_lang.items())},
        "tag_breakdown": {k: round(statistics.mean(v), 1) for k, v in sorted(by_tag.items())},
        "token_profile": build_profile(points),
        "token_mix": {"input": round(statistics.mean(u[0] for u in usages)), "output": round(statistics.mean(u[1] for u in usages))},
        "latency_p50_ms": lats[n // 2], "latency_p95_ms": lats[min(n - 1, int(n * 0.95))],
        "judge_provider_used": "cross-provider rubric judge (heuristic stand-in)",
        "error_rate_pct": round((n - passed) / n * 100, 1),
    }
