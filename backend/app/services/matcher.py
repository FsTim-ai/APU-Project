"""Smart Matching: BM / EN / ZH / Manglish business description -> ranked categories & services (FR-SM)."""
from __future__ import annotations

import re

from ..seed_cases import REPLIES, RECEIPTS
from . import mock_ai

KEYWORDS = {
    REPLIES: ["customer", "pelanggan", "chat", "whatsapp", "balas", "reply", "shopee", "order", "pesanan", "tanya", "inquiry",
              "客户", "订单", "回复", "聊天", "lazada", "tiktok", "jawab", "message"],
    RECEIPTS: ["resit", "receipt", "invoice", "invois", "myinvois", "lhdn", "supplier", "bil", "bill", "sst", "e-invoice",
               "发票", "收据", "ocr", "accounting", "akaun", "bookkeeping"],
}
CROSS_BORDER = re.compile(r"\b(sg|singapore|singapura|china|cina|rmb|sgd|cross.?border|import|guangzhou)\b|新加坡|中国|进口", re.I)
PRIVACY = re.compile(r"(privacy|privasi|pdpa|sensitive|data peribadi|隐私)", re.I)
BUDGET = re.compile(r"(?:rm|myr)\s?(\d{1,5})(?:\.\d{1,2})?|(\d{1,5})\s?(?:ringgit|令吉)|bajet\D{0,12}(\d{1,5})|budget\D{0,12}(\d{1,5})", re.I)


def parse_budget_rm(text: str) -> int | None:
    m = BUDGET.search(text)
    if not m:
        return None
    return int(next(g for g in m.groups() if g))


def _explain(lang: str, cats: list[dict], budget: int | None, cross: bool) -> str:
    names = " + ".join(c["title_bm" if lang == "BM" else "title_en"] for c in cats)
    if lang == "BM":
        s = f"Berdasarkan keperluan anda, kami cadangkan: {names}."
        if cross: s += " Perkhidmatan yang menyokong urusan rentas sempadan (MY–SG–CN) diutamakan."
        if budget: s += f" Disaring ikut bajet RM {budget}."
        return s
    if lang == "ZH":
        return f"根据您的需求，推荐：{names}。" + ("已优先考虑跨境场景。" if cross else "") + (f"预算上限 RM {budget}。" if budget else "")
    s = f"Based on what you described, we recommend: {names}."
    if cross: s += " Services that handle cross-border (MY–SG–CN) work are ranked first."
    if budget: s += f" Filtered to your RM {budget} budget."
    return s


def match(text: str, budget_rm: int | None, prefs: list[str], categories: dict, services: dict, active_version) -> dict:
    low = text.lower()
    scores = {slug: sum(1 for kw in kws if kw in low) for slug, kws in KEYWORDS.items()}
    chosen = [s for s, v in sorted(scores.items(), key=lambda t: -t[1]) if v > 0]
    langs = mock_ai.detect_languages(text)
    ui_lang = "ZH" if "ZH" in langs else ("BM" if ("BM" in langs or "MANGLISH" in langs) else "EN")
    budget = budget_rm if budget_rm is not None else parse_budget_rm(text)
    cross = bool(CROSS_BORDER.search(text))
    if not chosen:
        msg = {"BM": "Kami belum jumpa kategori yang sesuai. Buat masa ini kami menyokong: Balasan Pelanggan Pelbagai Bahasa dan Ekstrak Resit MyInvois.",
               "ZH": "暂未匹配到合适类别。目前支持：多语言客户回复、MyInvois 收据提取。",
               "EN": "We couldn't match that yet. Currently supported: Multilingual Customer Replies and MyInvois Receipt/Invoice Extraction."}[ui_lang]
        return {"matched": False, "message": msg, "detected_languages": langs, "cross_border": cross, "max_budget_rm": budget,
                "categories": [], "sample_prompts": [
                    "Kedai saya jual barang dapur ke SG, customer WhatsApp BM campur Cina, bajet RM50 sebulan",
                    "Resit supplier bersepah, nak sedia MyInvois. Bajet bawah RM60 sebulan"]}
    out_cats = []
    for slug in chosen:
        rows = []
        for svc in services.values():
            if svc["category"] != slug:
                continue
            v = active_version(svc["slug"])
            if not v:
                continue
            fits = True
            if budget is not None:
                cheapest_month = svc["monthly_plan_price_sen"]
                fits = (cheapest_month is not None and cheapest_month <= budget * 100) or svc["price_per_run_sen"] <= budget * 100 / 300
            bonus = 0
            if cross and svc["slug"] in ("pasarchat-pro", "myinvois-vision-rag", "docuscan-cross-border"): bonus += 3
            if "ZH" in langs and slug == REPLIES and svc["slug"] != "quickreply-basic": bonus += 1
            if PRIVACY.search(text) and v["privacy"]["enforcement"] == "PLATFORM_ENFORCED": bonus += 3
            rows.append({"slug": svc["slug"], "name": svc["name"], "tier": v["tier"], "composite": v["benchmark"]["composite_score"],
                         "price_per_run_sen": svc["price_per_run_sen"], "monthly_plan_price_sen": svc["monthly_plan_price_sen"],
                         "fits_budget": fits, "rank": v["benchmark"]["composite_score"] + bonus * 3 + (0 if fits else -1000),
                         "privacy": v["privacy"]["enforcement"]})
        rows.sort(key=lambda r: -r["rank"])
        out_cats.append({**{k: categories[slug][k] for k in ("slug", "title_en", "title_bm")}, "services": [r for r in rows if r["fits_budget"]]})
    return {"matched": True, "message": _explain(ui_lang, [categories[c] for c in chosen], budget, cross), "detected_languages": langs,
            "cross_border": cross, "max_budget_rm": budget, "categories": out_cats}
