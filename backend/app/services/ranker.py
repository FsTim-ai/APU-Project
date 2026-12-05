"""Personalised matching: code ranks, a template explains (form-first design §7).

Eligibility → hard filters (privacy, budget vs the quote's min) → expected accuracy on *this* batch
(Σ segment share × the freelancer's measured score on that segment, renormalised over tested
segments) → weighted score. Explanations only use numbers computed here.
"""
from __future__ import annotations

from .. import config
from ..seed_cases import RECEIPTS
from .estimator import display_rm, estimate

SEGMENT_LABEL = {"CNY": "RMB", "MANGLISH": "Manglish", "ZH": "中文"}
ITEM_NOUN = {"en": ("receipts", "messages"), "bm": ("resit", "mesej"), "zh": ("收据", "消息")}


def _label(segment: str) -> str:
    return SEGMENT_LABEL.get(segment, segment)


def _noun(category_slug: str, lang: str) -> str:
    receipts, messages = ITEM_NOUN[lang]
    return receipts if category_slug == RECEIPTS else messages


def _accuracy(shares: dict[str, float], breakdown: dict[str, float]) -> tuple[float | None, float]:
    """Expected accuracy over the tested segments (renormalised) and the share no test covers."""
    tested = {s: sh for s, sh in shares.items() if s in breakdown}
    unknown = sum(sh for s, sh in shares.items() if s not in breakdown)
    covered = sum(tested.values())
    if not covered:
        return None, unknown
    return round(sum(sh * breakdown[s] for s, sh in tested.items()) / covered, 1), unknown


def _exclusion(svc: dict, code: str, reason: str) -> dict:
    return {"slug": svc["slug"], "name": svc["name"], "reason_code": code, "reason_en": reason}


def _evidence(task: dict, bench: dict) -> list[str]:
    counts = bench.get("cases_by_language", {})
    lines = [f"{_label(s)}: {bench['language_breakdown'][s]:.0f}% on {counts.get(s, 0)} test cases"
             for s in task["segment_share"] if s in bench["language_breakdown"]]
    lines += [f"{tag}: {bench['tag_breakdown'][tag]:.0f}% on cases with {tag}"
              for tag in task["tag_counts"] if tag in bench.get("tag_breakdown", {})]
    return lines


def _candidate(task: dict, svc: dict, version: dict) -> dict:
    bench = version["benchmark"]
    acc, unknown = _accuracy(task["segment_share"], bench["language_breakdown"])
    enforcement = version["privacy"]["enforcement"]
    return {
        "slug": svc["slug"], "name": svc["name"], "seller_id": svc["seller_org_id"], "version_id": version["id"], "tier": version["tier"],
        "privacy_tier": enforcement, "expected_accuracy": acc, "unknown_share": unknown,
        "quote": estimate(bench["token_profile"], task["item_input_tokens"], svc["rate_sen_per_1k"]),
        "segment_scores": {s: bench["language_breakdown"][s] for s in task["segment_share"] if s in bench["language_breakdown"]},
        "evidence": _evidence(task, bench), "overall_score": bench["composite_score"],
    }


def _covered_by_someone(task: dict, candidates: list[tuple[dict, dict]]) -> set[str]:
    tested = {s for _, v in candidates for s in v["benchmark"]["language_breakdown"]}
    return {s for s in task["segment_share"] if s in tested}


def _filter(task: dict, candidates: list[tuple[dict, dict]], privacy_strict: bool,
            budget_sen: int | None) -> tuple[list[dict], list[dict]]:
    """Design §7 step 2. A segment only removes a freelancer if some other freelancer was tested on it."""
    covered = _covered_by_someone(task, candidates)
    eligible, excluded = [], []
    for svc, version in candidates:
        c = _candidate(task, svc, version)
        missing = [s for s in covered if s not in version["benchmark"]["language_breakdown"]]
        if missing:
            excluded.append(_exclusion(svc, "UNTESTED_SEGMENT", f"Not tested on {', '.join(map(_label, missing))} items in your batch."))
        elif privacy_strict and c["privacy_tier"] != "PLATFORM_ENFORCED":
            excluded.append(_exclusion(svc, "PRIVACY", "Privacy is self-declared by the seller; you asked for platform-enforced privacy."))
        elif budget_sen is not None and c["quote"]["min_sen"] > budget_sen:
            excluded.append(_exclusion(svc, "OVER_BUDGET", f"Lowest estimate {c['quote']['display']['min']} is above your budget."))
        else:
            eligible.append(c)
    return eligible, excluded


def _score(c: dict, top_price: int, weights: tuple[float, float, float]) -> None:
    """Weighted score with its per-factor parts (for the explanation). If no item in the batch was ever
    tested, quality falls back to the freelancer's overall benchmark score."""
    wq, wp, wv = weights
    quality = c["expected_accuracy"] if c["expected_accuracy"] is not None else c["overall_score"]
    price_fit = 1 - c["quote"]["likely_sen"] / top_price if top_price else 0.0
    c["parts"] = {"ACCURACY_ON_SEGMENT": wq * quality / 100, "PRICE": wp * price_fit,
                  "PRIVACY": wv * config.PRIVACY_FIT[c["privacy_tier"]]}
    c["score"] = round(sum(c["parts"].values()), 4)


def rank(category_slug: str, task: dict, candidates: list[tuple[dict, dict]], priority: str,
         privacy_strict: bool, budget_sen: int | None) -> dict:
    """candidates = (service, active version) pairs; only verified versions with a benchmark are eligible."""
    candidates = [(s, v) for s, v in candidates if v and v.get("status") == "VERIFIED" and v.get("benchmark")]
    eligible, excluded = _filter(task, candidates, privacy_strict, budget_sen)
    top_price = max((c["quote"]["likely_sen"] for c in eligible), default=0)
    for c in eligible:
        _score(c, top_price, config.MATCH_WEIGHTS[priority])
    eligible.sort(key=lambda c: (-c["score"], c["quote"]["likely_sen"], c["slug"]))
    for i, c in enumerate(eligible):
        c["is_top"] = i == 0
        other = (eligible[1] if len(eligible) > 1 else None) if i == 0 else eligible[0]
        c["reason"] = {lang: explain_match(c, other, task, lang, category_slug) for lang in ("en", "bm", "zh")}
    covered = _covered_by_someone(task, candidates)
    gaps = [{"segment": s, "share": sh} for s, sh in task["segment_share"].items() if s not in covered]
    return {"matches": eligible, "excluded": excluded, "coverage_gaps": gaps}


def _deciding_factor(top: dict, other: dict | None) -> str:
    """The factor that added the most to this match's lead over the other (design §7 step 6)."""
    if other is None:
        return "ACCURACY_ON_SEGMENT"
    lead = {k: top["parts"][k] - other["parts"][k] for k in top["parts"]}
    return max(lead, key=lambda k: (lead[k], k == "ACCURACY_ON_SEGMENT"))


UNKNOWN = {"en": "No test covers the items in your batch yet; ranked on overall score and price.",
           "bm": "Belum ada ujian untuk item dalam kumpulan anda; disusun mengikut skor keseluruhan dan harga.",
           "zh": "目前还没有针对您这批数据的测试；按总体得分和价格排序。"}

TEMPLATES = {
    "en": {"lead": "{pct}% of your {noun} are {seg}; {name} scored {score:.0f}% on {seg} test cases.",
           "ACCURACY_ON_SEGMENT": " Expected accuracy on your batch: {acc:.0f}%.",
           "PRICE": " About {saving} cheaper than {other} for this task (likely {likely}).",
           "PRIVACY": " Privacy is platform-enforced, unlike {other}."},
    "bm": {"lead": "{pct}% {noun} anda dalam {seg}; {name} mendapat {score:.0f}% pada kes ujian {seg}.",
           "ACCURACY_ON_SEGMENT": " Jangkaan ketepatan untuk kumpulan anda: {acc:.0f}%.",
           "PRICE": " Lebih murah kira-kira {saving} berbanding {other} untuk tugasan ini (anggaran {likely}).",
           "PRIVACY": " Privasi dikuatkuasakan oleh platform, tidak seperti {other}."},
    "zh": {"lead": "您的{noun}中有{pct}%是{seg}；{name}在{seg}测试中得分{score:.0f}%。",
           "ACCURACY_ON_SEGMENT": " 预计在您这批数据上的准确率：{acc:.0f}%。",
           "PRICE": " 此任务比{other}便宜约{saving}（预计{likely}）。",
           "PRIVACY": " 隐私由平台强制执行，而{other}没有。"},
}


def explain_match(top: dict, runner_up: dict | None, task: dict, lang: str, category_slug: str = RECEIPTS) -> str:
    """One or two sentences built only from numbers already computed for this match."""
    seg = next((s for s in task["segment_share"] if s in top["segment_scores"]), None)
    t = TEMPLATES[lang]
    text = ""
    if seg is not None:
        text = t["lead"].format(pct=round(task["segment_share"][seg] * 100), noun=_noun(category_slug, lang), seg=_label(seg),
                                name=top["name"], score=top["segment_scores"][seg])
    factor = _deciding_factor(top, runner_up)
    other = runner_up["name"] if runner_up else ""
    saving = display_rm(runner_up["quote"]["likely_sen"] - top["quote"]["likely_sen"]) if runner_up else ""
    if factor == "ACCURACY_ON_SEGMENT" and top["expected_accuracy"] is None:
        return (text + " " + UNKNOWN[lang]).strip()
    text += t[factor].format(acc=top["expected_accuracy"], other=other, saving=saving, likely=top["quote"]["display"]["likely"])
    return text.strip()
