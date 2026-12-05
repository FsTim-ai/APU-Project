"""Freelancer token profile from benchmark runs (token spec §5.3)."""
from __future__ import annotations

import math
import statistics

from .. import config

FIELDS = ("a", "b", "m_p10", "m_p50", "m_p95")


def _pct(sorted_vals: list[float], p: float) -> float:
    """Nearest-rank percentile."""
    idx = max(0, math.ceil(p * len(sorted_vals)) - 1)
    return sorted_vals[idx]


def _fit(points: list[tuple[int, int]]) -> tuple[float, float, bool]:
    xs = [x for x, _ in points]
    ys = [y for _, y in points]
    mean_x = statistics.mean(xs)
    spread = statistics.pstdev(xs) / mean_x if mean_x else 0.0
    if spread < float(config.MIN_SIZE_SPREAD):
        return 0.0, statistics.median(y / x for x, y in points if x), True
    mean_y = statistics.mean(ys)
    sxx = sum((x - mean_x) ** 2 for x in xs)
    b = sum((x - mean_x) * (y - mean_y) for x, y in points) / sxx
    a = mean_y - b * mean_x
    if b <= 0:
        return 0.0, statistics.median(y / x for x, y in points if x), True
    if a < 0:  # refit through the origin
        b = sum(x * y for x, y in points) / sum(x * x for x in xs)
        a = 0.0
    return a, b, False


def build_profile(points: list[tuple[int, int]]) -> dict:
    """points = (input_tokens, total_tokens) per benchmark case."""
    a, b, ratio_only = _fit(points)
    mult = sorted(y / (a + b * x) for x, y in points)
    return {"a": round(a, 3), "b": round(b, 6), "m_p10": _pct(mult, 0.10), "m_p50": _pct(mult, 0.50),
            "m_p95": _pct(mult, 0.95), "n_cases": len(points), "ratio_only": ratio_only}


def category_default_profile(profiles: list[dict]) -> dict:
    """Pooled fallback for a freelancer version without its own profile (token spec §5.3)."""
    out = {f: statistics.median(p[f] for p in profiles) for f in FIELDS}
    return {**out, "n_cases": sum(p["n_cases"] for p in profiles), "ratio_only": all(p["ratio_only"] for p in profiles)}
