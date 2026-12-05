import math

from app.services.estimator import display_rm, estimate
from app.services.profiles import build_profile, category_default_profile

P = {"a": 500, "b": 1.5, "m_p10": 0.9, "m_p50": 1.0, "m_p95": 1.2, "n_cases": 20, "ratio_only": False}


def test_ratio_only_when_inputs_barely_vary():
    p = build_profile([(1000, 2000)] * 19 + [(1050, 2100)])
    assert p["ratio_only"] and p["a"] == 0 and abs(p["b"] - 2.0) < 0.01
    assert p["n_cases"] == 20


def test_linear_fit_when_inputs_vary():
    pts = [(x, 400 + 2 * x) for x in (100, 500, 1000, 2000, 4000)]
    p = build_profile(pts)
    assert not p["ratio_only"]
    assert abs(p["a"] - 400) < 1 and abs(p["b"] - 2) < 0.01
    assert abs(p["m_p50"] - 1.0) < 0.001


def test_fit_is_clamped():
    p = build_profile([(100, 5000), (5000, 5100), (10000, 5200)])  # negative-looking intercept slope combos
    assert p["a"] >= 0 and p["b"] > 0


def test_estimate_ordering_and_formula():
    q1 = estimate(P, [1000], 6)
    assert q1["min_sen"] <= q1["likely_sen"] <= q1["max_sen"]
    assert q1["max_tokens"] == math.ceil((500 + 1500) * 1.2 * 1.25)  # pred = N*a + b*sum(in)
    assert q1["likely_sen"] == math.ceil(q1["likely_tokens"] * 6 / 1000)


def test_estimate_scales_with_batch():
    q1 = estimate(P, [1000], 6)
    q2 = estimate(P, [1000, 1000], 6)
    assert q2["likely_tokens"] == 2 * q1["likely_tokens"]
    assert q2["per_item_likely_tokens"] == [q1["likely_tokens"]] * 2


def test_display_rounding():
    assert display_rm(35) == "RM 0.35"
    assert display_rm(1234) == "RM 13"
    assert display_rm(1000) == "RM 10"
    assert display_rm(999) == "RM 9.99"
    q = estimate(P, [1000], 6)
    assert q["display"] == {"min": display_rm(q["min_sen"]), "likely": display_rm(q["likely_sen"]), "max": display_rm(q["max_sen"])}


def test_category_default_is_median():
    d = category_default_profile([{**P, "b": 1}, {**P, "b": 2}, {**P, "b": 9}])
    assert d["b"] == 2
