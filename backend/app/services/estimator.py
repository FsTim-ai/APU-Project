"""Per-task price estimate: min / likely / max (token spec §5.4, form-first design §8)."""
from __future__ import annotations

import math

from .. import config


def display_rm(sen: int) -> str:
    """Under RM 10: to the sen. RM 10 and above: rounded up to the ringgit."""
    if sen < 1000:
        return f"RM {sen / 100:.2f}"
    return f"RM {math.ceil(sen / 100)}"


def charge_sen(tokens: int, rate_sen_per_1k: int) -> int:
    return math.ceil(tokens * rate_sen_per_1k / 1000) if tokens > 0 else 0


def estimate(profile: dict, item_input_tokens: list[int], rate_sen_per_1k: int) -> dict:
    buffer = float(config.SAFETY_BUFFER)
    per_item_pred = [profile["a"] + profile["b"] * t for t in item_input_tokens]
    pred = sum(per_item_pred)
    min_t = math.ceil(pred * profile["m_p10"])
    likely_t = math.ceil(pred * profile["m_p50"])
    max_t = math.ceil(pred * profile["m_p95"] * buffer)
    q = {
        "min_tokens": min_t, "likely_tokens": likely_t, "max_tokens": max_t,
        "min_sen": charge_sen(min_t, rate_sen_per_1k),
        "likely_sen": charge_sen(likely_t, rate_sen_per_1k),
        "max_sen": charge_sen(max_t, rate_sen_per_1k),
        "per_item_likely_tokens": [math.ceil(p * profile["m_p50"]) for p in per_item_pred],
        "basis": f"{profile['n_cases']} measured runs",
    }
    q["display"] = {k: display_rm(q[f"{k}_sen"]) for k in ("min", "likely", "max")}
    return q
