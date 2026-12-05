import pytest

from app import seed_cases, store
from app.seed_cases import RECEIPTS, REPLIES, render_receipt
from app.services.ranker import explain_match, rank
from app.services.task_profile import profile_items

# Suppliers and items that are NOT in the hidden benchmark set.
MY_ITEMS = [("Lampu LED 9W", 12.00, "016"), ("Beras wangi 10kg", 38.00, "011")]
XB_ITEMS = [("LED bulb 9W 100pcs (灯泡)", 300.00, "016"), ("Tea leaves 5kg (茶叶)", 260.00, "011")]


def myr_receipt(i: int) -> str:
    return render_receipt("Kedai Lampu Seri Gombak", "202301234567", f"T-{100 + i}", "2026-11-02", "MYR",
                          MY_ITEMS, [1 + i % 3, 2], 6)[0]


def cny_receipt(i: int) -> str:
    return render_receipt("Shenzhen Mingde Trading", "91440300MA5", f"SZ-{200 + i}", "2026-11-03", "CNY",
                          XB_ITEMS, [1 + i % 2, 1], None)[0]


def thb_receipt() -> str:
    saved = dict(seed_cases.SYMBOL)
    seed_cases.SYMBOL["THB"] = "฿"
    try:
        return render_receipt("Bangkok Silk House", "0105559000000", "BK-1", "2026-11-04", "THB",
                              [("Silk scarf", 450.00, "031")], [2], None)[0]
    finally:
        seed_cases.SYMBOL.clear()
        seed_cases.SYMBOL.update(saved)


def rmb_batch() -> list[str]:
    return [cny_receipt(i) for i in range(7)] + [myr_receipt(i) for i in range(3)]


def myr_batch() -> list[str]:
    return [myr_receipt(i) for i in range(9)] + [cny_receipt(0)]


def rank_for(cat: str, items: list[str], priority: str, privacy_strict: bool = False, budget_sen: int | None = None) -> dict:
    cands = [(s, store.active_version(s["slug"])) for s in store.SERVICES.values() if s["category"] == cat]
    return rank(cat, profile_items(cat, items), cands, priority, privacy_strict, budget_sen)


def top(r: dict) -> str:
    return next(m["slug"] for m in r["matches"] if m["is_top"])


def test_profile_items_shares():
    t = profile_items(RECEIPTS, rmb_batch())
    assert t["segment_share"] == {"CNY": 0.7, "MYR": 0.3}
    assert t["n_items"] == 10 and len(t["item_input_tokens"]) == 10
    assert t["total_input_tokens"] == sum(t["item_input_tokens"])
    assert t["tag_counts"].get("SST") == 3


def test_balanced_ranking_flips_with_batch():  # the demo moment
    assert top(rank_for(RECEIPTS, rmb_batch(), "BALANCED")) == "docuscan-cross-border"
    assert top(rank_for(RECEIPTS, myr_batch(), "BALANCED")) == "myinvois-vision-rag"


def test_matches_sorted_by_score_with_one_top():
    m = rank_for(RECEIPTS, rmb_batch(), "BALANCED")["matches"]
    assert [x["score"] for x in m] == sorted((x["score"] for x in m), reverse=True)
    assert sum(x["is_top"] for x in m) == 1 and m[0]["is_top"]


def test_privacy_strict_excludes_self_declared():
    r = rank_for(RECEIPTS, rmb_batch(), "BALANCED", privacy_strict=True)
    assert "docuscan-cross-border" in {e["slug"] for e in r["excluded"] if e["reason_code"] == "PRIVACY"}
    assert "docuscan-cross-border" not in {m["slug"] for m in r["matches"]}


def test_budget_excludes_on_min():
    r = rank_for(RECEIPTS, rmb_batch(), "BALANCED", budget_sen=1)
    assert r["excluded"] and all(e["reason_code"] == "OVER_BUDGET" for e in r["excluded"]) and r["matches"] == []


def test_untested_currency_reports_coverage_gap():
    r = rank_for(RECEIPTS, rmb_batch() + [thb_receipt()], "BALANCED")
    assert r["coverage_gaps"] == [{"segment": "THB", "share": pytest.approx(1 / 11)}]
    assert r["matches"] and all(m["unknown_share"] == pytest.approx(1 / 11) for m in r["matches"])


def test_batch_nobody_was_tested_on_removes_nobody():
    r = rank_for(RECEIPTS, [thb_receipt()], "BALANCED")
    assert r["excluded"] == [] and len(r["matches"]) == 3
    assert r["coverage_gaps"] == [{"segment": "THB", "share": 1.0}]
    assert all(m["expected_accuracy"] is None and m["unknown_share"] == 1.0 for m in r["matches"])


def test_untested_segment_removes_only_freelancers_missing_it():
    version = store.active_version("fastocr-lite")
    version["benchmark"] = {**version["benchmark"],
                            "language_breakdown": {k: v for k, v in version["benchmark"]["language_breakdown"].items() if k != "CNY"}}
    r = rank_for(RECEIPTS, rmb_batch(), "BALANCED")
    assert [(e["slug"], e["reason_code"]) for e in r["excluded"]] == [("fastocr-lite", "UNTESTED_SEGMENT")]


def test_unverified_version_is_not_eligible():
    store.active_version("fastocr-lite")["status"] = "UNVERIFIED_RETEST_REQUIRED"
    r = rank_for(RECEIPTS, rmb_batch(), "BALANCED")
    assert "fastocr-lite" not in {m["slug"] for m in r["matches"]} | {e["slug"] for e in r["excluded"]}


@pytest.mark.parametrize("batch", [rmb_batch, myr_batch])
def test_cheap_low_accuracy_option_never_wins_balanced(batch):
    m = {x["slug"]: x["score"] for x in rank_for(RECEIPTS, batch(), "BALANCED")["matches"]}
    assert max(m.values()) - m["fastocr-lite"] >= 0.03


def test_quality_priority_prefers_accuracy():
    assert top(rank_for(RECEIPTS, myr_batch(), "QUALITY")) == "myinvois-vision-rag"


def test_replies_rank_too():
    msgs = ["Boss, order biskut kering 3 kotak can? tukar jadi 5 kotak lah"] * 5
    r = rank_for(REPLIES, msgs, "BALANCED")
    assert {m["slug"] for m in r["matches"]} == {"pasarchat-pro", "warungbot-webhook-v2", "quickreply-basic"}


def test_explanation_only_uses_numbers_given():
    m = rank_for(RECEIPTS, rmb_batch(), "BALANCED")["matches"]
    s = m[0]["reason"]["bm"]
    assert "70%" in s and "RMB" in s
    assert m[0]["reason"]["en"] and m[0]["reason"]["zh"]
    assert m[0]["evidence"]


def test_explain_match_without_runner_up():
    r = rank_for(RECEIPTS, rmb_batch(), "BALANCED", privacy_strict=True)
    t = profile_items(RECEIPTS, rmb_batch())
    only = [m for m in r["matches"]][:1]
    assert explain_match(only[0], None, t, "en")
