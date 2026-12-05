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
BUDGET_SEN = re.compile(r"(\d{1,4})\s?sen\b", re.I)
BUDGET_RM = re.compile(r"(?:rm|myr)\s?(\d{1,5}(?:\.\d{1,2})?)|(\d{1,5}(?:\.\d{1,2})?)\s?(?:ringgit|令吉)", re.I)
# kedAI charges per task, so a monthly figure says nothing about what one task may cost
MONTHLY = re.compile(r"(sebulan|se-bulan|per\s?month|a\s?month|monthly|/\s?mo|/\s?bulan|setiap\s?bulan|每月|一个月)", re.I)


def parse_budget_sen(text: str) -> int | None:
    """A budget in the text is the most the SME will pay for one task ('12 sen satu reply', 'RM0.20').
    Monthly phrasing ('RM 300 sebulan') is ignored: it is not a per-task budget."""
    if MONTHLY.search(text):
        return None
    m = BUDGET_SEN.search(text)
    if m:
        return int(m.group(1))
    m = BUDGET_RM.search(text)
    if m:
        rm = next(g for g in m.groups() if g)
        whole, _, frac = rm.partition(".")
        return int(whole) * 100 + int((frac + "00")[:2])
    return None


def _rm(sen: int) -> str:
    return f"RM {sen / 100:.2f}"


def _explain(lang: str, cats: list[dict], budget: int | None, cross: bool) -> str:
    names = " + ".join(c["title_bm" if lang == "BM" else "title_en"] for c in cats)
    if lang == "BM":
        s = f"Berdasarkan keperluan anda, kami cadangkan: {names}."
        if cross: s += " Perkhidmatan yang menyokong urusan rentas sempadan (MY–SG–CN) diutamakan."
        if budget: s += f" Disaring ikut bajet {_rm(budget)} bagi satu tugasan."
        return s
    if lang == "ZH":
        return f"根据您的需求，推荐：{names}。" + ("已优先考虑跨境场景。" if cross else "") + (f"每个任务预算上限 {_rm(budget)}。" if budget else "")
    s = f"Based on what you described, we recommend: {names}."
    if cross: s += " Services that handle cross-border (MY–SG–CN) work are ranked first."
    if budget: s += f" Filtered to freelancers whose typical item costs {_rm(budget)} or less."
    return s


def match(text: str, budget_sen: int | None, prefs: list[str], categories: dict, services: dict, active_version,
          next_categories: list[dict], item_likely_sen) -> dict:
    """item_likely_sen(svc) -> likely price of one typical item for that freelancer (None if unmeasured)."""
    low = text.lower()
    scores = {slug: sum(1 for kw in kws if kw in low) for slug, kws in KEYWORDS.items()}
    chosen = [s for s, v in sorted(scores.items(), key=lambda t: -t[1]) if v > 0]
    langs = mock_ai.detect_languages(text)
    ui_lang = "ZH" if "ZH" in langs else ("BM" if ("BM" in langs or "MANGLISH" in langs) else "EN")
    budget = budget_sen if budget_sen is not None else parse_budget_sen(text)
    cross = bool(CROSS_BORDER.search(text))
    if not chosen:
        msg = {"BM": "Kami belum jumpa kategori yang sesuai. Buat masa ini kami menyokong: Balasan Pelanggan Pelbagai Bahasa dan Ekstrak Resit MyInvois. Akan datang: Semakan Audit Lejar, Analitik Jualan, Unjuran Aliran Tunai.",
               "ZH": "暂未匹配到合适类别。目前支持：多语言客户回复、MyInvois 收据提取。即将推出：账簿审计检查、销售分析、现金流预测。",
               "EN": "We couldn't match that yet. Currently supported: Multilingual Customer Replies and MyInvois Receipt/Invoice Extraction. Coming soon: Ledger Audit Review, Sales Analytics, Cash-Flow Projection."}[ui_lang]
        return {"matched": False, "message": msg, "detected_languages": langs, "cross_border": cross, "budget_sen": budget,
                "categories": [], "next_categories": next_categories, "sample_prompts": [
                    "Kedai saya jual barang dapur ke SG, customer WhatsApp BM campur Cina, bajet 20 sen satu reply",
                    "Resit supplier bersepah, nak sedia MyInvois. Bajet bawah RM0.40 satu resit"]}
    out_cats = []
    for slug in chosen:
        rows = []
        for svc in services.values():
            if svc["category"] != slug:
                continue
            v = active_version(svc["slug"])
            if not v:
                continue
            item_sen = item_likely_sen(svc)
            fits = budget is None or (item_sen is not None and item_sen <= budget)
            bonus = 0
            if cross and svc["slug"] in ("pasarchat-pro", "myinvois-vision-rag", "docuscan-cross-border"): bonus += 3
            if "ZH" in langs and slug == REPLIES and svc["slug"] != "quickreply-basic": bonus += 1
            if PRIVACY.search(text) and v["privacy"]["enforcement"] == "PLATFORM_ENFORCED": bonus += 3
            rows.append({"slug": svc["slug"], "name": svc["name"], "tier": v["tier"], "composite": v["benchmark"]["composite_score"],
                         "item_likely_sen": item_sen, "job_unit": svc["job_unit"],
                         "fits_budget": fits, "rank": v["benchmark"]["composite_score"] + bonus * 3 + (0 if fits else -1000),
                         "privacy": v["privacy"]["enforcement"]})
        rows.sort(key=lambda r: -r["rank"])
        out_cats.append({**{k: categories[slug][k] for k in ("slug", "title_en", "title_bm")}, "services": [r for r in rows if r["fits_budget"]]})
    return {"matched": True, "message": _explain(ui_lang, [categories[c] for c in chosen], budget, cross), "detected_languages": langs,
            "cross_border": cross, "budget_sen": budget, "categories": out_cats}
