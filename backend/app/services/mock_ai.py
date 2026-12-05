"""Deterministic, offline stand-in for the Multi-Model LLM & Vision Gateway.

It is a *rule-based* extractor (no API keys needed) with three quality profiles so the
Verified Scorecards are genuinely measured rather than hard-coded:

  high  -> platform-hosted + RAG: handles corrections, noisy OCR, cites sources
  mid   -> typical third-party webhook: solid but misses edge cases, never cites
  low   -> naive single-prompt baseline: misses corrections, hallucinates codes

Swap `extract_replies` / `extract_receipt` for a real gateway call in production; the
executor, validator, benchmark and ledger do not need to change.
"""
from __future__ import annotations

import re
from typing import Any

from .rag import retrieve, get_chunk

# ----------------------------------------------------------------------------- helpers
CJK = re.compile(r"[一-鿿]")
BM_WORDS = {"nak", "boleh", "saya", "ya", "tak", "kak", "bagi", "hantar", "pesanan", "salam", "ingin",
            "tukar", "dan", "untuk", "berapa", "harga", "kotak", "tolong", "terima", "kasih", "bila",
            "dah", "lagi", "yang", "tadi", "jadi", "borong", "sebut", "majlis", "rosak", "pulang", "duit"}
EN_WORDS = {"order", "can", "ship", "please", "hi", "hello", "how", "much", "refund", "want", "need",
            "change", "cancel", "box", "ar", "lah", "pls", "thanks", "delivery", "item", "broken", "to"}
CORRECTION = re.compile(r"(tak jadi|tidak jadi|tukar|cancel|change|ganti|改成|改为|不要了)", re.I)
UNITS = r"(set|kotak|box|pcs|unit|biji|pack|pek|botol|bottle|carton|箱|盒|个|包)"
QTY_RE = re.compile(rf"(\d+)\s*{UNITS}", re.I)
STOP = r"(untuk|for|can|boleh|ya\b|ar\b|lah\b|ok\b|\?|!|\.|,|，|。|\n)"


def detect_languages(text: str) -> list[str]:
    words = set(re.findall(r"[a-zA-Z']+", text.lower()))
    bm = len(words & BM_WORDS)
    en = len(words & EN_WORDS)
    if CJK.search(text):
        return ["ZH", "EN"] if en else ["ZH"]
    if bm and en:
        return ["MANGLISH"]
    if bm:
        return ["BM"]
    return ["EN"]


def _reply_lang(langs: list[str]) -> str:
    if "ZH" in langs:
        return "ZH"
    if "BM" in langs or "MANGLISH" in langs:
        return "BM"
    return "EN"


def _money_minor(raw: str) -> int:
    raw = raw.replace(",", "").replace("O", "0").replace("o", "0")
    whole, _, frac = raw.partition(".")
    return int(whole or 0) * 100 + int((frac + "00")[:2])


# ----------------------------------------------------------------------------- category 1
def _extract_items(text: str, profile: str) -> tuple[list[dict], bool]:
    """Return (items, correction_applied)."""
    matches = list(QTY_RE.finditer(text))
    if not matches:
        return [], False
    first = matches[0]
    after = re.split(STOP, text[first.end():], maxsplit=1)[0].strip()
    name = after
    if len(name) < 3:
        before = text[:first.start()]
        before = re.sub(r"(?i)\b(hi|hello|kak|salam|nak|order|pesan(an)?|saya|ingin|membuat|borong|mau|want|i)\b", " ", before)
        before = re.sub(r"[^\w一-鿿 ]", " ", before)
        name = " ".join(before.split()[-4:]) or "item"
    name = re.sub(r"(?i)^(borong|untuk)\s+", "", name).strip() or "item"
    qty = int(first.group(1))
    note = None
    applied = False
    if len(matches) > 1:
        corr = {
            "high": CORRECTION,
            "mid": re.compile(r"(tak jadi|tidak jadi|change|改成|改为)", re.I),
            "low": None,
        }[profile]
        if corr is not None and corr.search(text[first.end():]):
            newq = int(matches[-1].group(1))
            note = f"changed from {qty} to {newq}"
            qty = newq
            applied = True
    return [{"item_name": name, "sku_or_variant": None, "quantity": qty, "modification_note": note}], applied


def _cite(chunk_id: str) -> dict:
    ch = get_chunk(chunk_id)
    return {"chunk_id": ch["id"], "excerpt": ch["text"][:140]}


def extract_replies(text: str, profile: str) -> dict[str, Any]:
    low = text.lower()
    langs = detect_languages(text)
    items, corrected = _extract_items(text, profile)
    wants_sg = profile != "low" and bool(re.search(r"\b(sg|singapore|singapura)\b|新加坡", low))
    if profile == "mid":
        shipping_q = bool(re.search(r"(ship|delivery|hantar)", low))
    else:
        shipping_q = bool(re.search(r"(ship|postage|poslaju|hantar|delivery|运费|寄)", low))
    refund = bool(re.search(r"(refund|return|rosak|broken|pulang|退|damaged)", low))

    if refund:
        intent = "REFUND_ISSUE"
    elif corrected:
        intent = "ORDER_MODIFICATION"
    elif wants_sg and shipping_q:
        intent = "SHIPPING_CROSS_BORDER"
    elif items:
        intent = "ORDER_PLACEMENT"
    else:
        intent = "GENERAL_FAQ"
    dest = "SG" if wants_sg else "MY"

    citations: list[dict] = []
    rl = _reply_lang(langs)
    greeting = {"BM": "Terima kasih kerana menghubungi kami! ", "ZH": "您好，感谢您的联系！", "EN": "Thank you for contacting us! "}[rl]
    body = ""
    if items:
        q, n = items[0]["quantity"], items[0]["item_name"]
        body = {
            "BM": f"Pesanan anda: {q} x {n} telah dicatat." + (" Kuantiti dah dikemas kini ikut permintaan terkini." if corrected else ""),
            "ZH": f"已为您记录订单：{q} x {n}。" + ("已按您最新的数量更新。" if corrected else ""),
            "EN": f"Your order of {q} x {n} has been noted." + (" Quantity updated as requested." if corrected else ""),
        }[rl]
    if intent == "REFUND_ISSUE":
        body = {"BM": "Maaf atas masalah ini. Sila hantar gambar barang dan nombor pesanan untuk proses refund.",
                "ZH": "很抱歉给您带来不便，请提供商品照片和订单号以便办理退款。",
                "EN": "Sorry about that. Please send a photo and your order number so we can process the refund."}[rl]
        if profile == "high":
            citations.append(_cite("MERCH-REFUND"))
    elif wants_sg or shipping_q:
        if profile == "high":
            citations.append(_cite("MERCH-SG-DELIVERY" if wants_sg else "MERCH-MY-DELIVERY"))
            fee = "RM 12 flat (free above RM 150)" if wants_sg else "RM 8 flat (free above RM 100)"
            where = {"BM": "Singapura" if wants_sg else "Semenanjung", "ZH": "新加坡" if wants_sg else "马来西亚半岛", "EN": "Singapore" if wants_sg else "Peninsular Malaysia"}[rl]
            body += {"BM": f" Penghantaran ke {where}: {fee}.", "ZH": f" 配送至{where}：{fee}。", "EN": f" Delivery to {where}: {fee}."}[rl]
        elif profile == "mid":
            body += {"BM": " Kos penghantaran akan disahkan oleh pasukan kami.", "ZH": " 运费将由我们的团队确认。",
                     "EN": " Our team will confirm the delivery fee."}[rl]
        else:
            body += " Delivery fee is RM 5 only!"  # confident, uncited guess
    if not body:
        body = {"BM": "Boleh kongsi butiran lanjut supaya kami dapat membantu?", "ZH": "请提供更多详情，我们很乐意协助。",
                "EN": "Could you share a few more details so we can help?"}[rl]
    return {
        "detected_customer_languages": langs,
        "intent": intent,
        "suggested_reply": greeting + body,
        "destination_country": dest,
        "extracted_items": items,
        "requires_human_escalation": intent in ("REFUND_ISSUE", "GENERAL_FAQ"),
        "citations": citations,
    }


# ----------------------------------------------------------------------------- category 2
CUR = [("SGD", re.compile(r"S\$|SGD")), ("CNY", re.compile(r"[¥￥]|RMB|CNY")), ("USD", re.compile(r"US\$|USD"))]
NUM = r"([\d,]+\.[\dO]{2})"
PFX = r"(?:RM|S\$|US\$|SGD|USD|CNY|RMB|[¥￥])?\s?"
LINE_RE = re.compile(rf"^(.+?)\s{{2,}}(\d+(?:\.\d+)?)\s*[xX×]\s*{PFX}{NUM}\s+{PFX}{NUM}\s*$")


def _currency(text: str, profile: str) -> str:
    if profile == "low":
        return "MYR"
    for code, rx in CUR:
        if rx.search(text):
            return code
    return "MYR"


def _find_total(text: str, label: str) -> int | None:
    m = re.search(rf"(?im)^\s*{label}\b[^\n]*?{PFX}{NUM}\s*$", text)
    return _money_minor(m.group(1)) if m else None


def _date_iso(text: str) -> str | None:
    # Prefer the value next to a "Date" label so IDs like 900101-14-5566 are never mistaken for a date.
    labelled = re.search(r"(?i)\bdate\b[:\s]*([0-9/\-]{8,10})", text)
    scopes = [labelled.group(1)] if labelled else []
    scopes.append(text)
    for scope in scopes:
        m = re.search(r"(?<![\d-])(\d{4})-(\d{2})-(\d{2})(?![\d-])", scope)
        if m:
            return m.group(0)
        m = re.search(r"(?<![\d/])(\d{1,2})/(\d{1,2})/(\d{4})(?![\d/])", scope)
        if m:
            return f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}"
    return None


def extract_receipt(text: str, profile: str) -> dict[str, Any]:
    lines = [l.rstrip() for l in text.strip().splitlines() if l.strip()]
    supplier = lines[0].strip() if lines else "Unknown supplier"
    ssm_m = re.search(r"(?i)SSM[:\s#]*([0-9]{12}|\d{5,7}-[A-Z])", text)
    ssm = ssm_m.group(1) if ssm_m else None
    inv = re.search(r"(?i)inv(?:oice)?(?:\s*no)?\.?[:\s]*([A-Z0-9][A-Z0-9-]{3,})", text)
    cur = _currency(text, profile)
    cross = cur != "MYR"

    items: list[dict] = []
    for l in lines:
        m = LINE_RE.match(l)
        if m:
            qty = float(m.group(2))
            qty = int(qty) if qty.is_integer() else qty
            items.append({"description": m.group(1).strip(), "quantity": qty,
                          "unit_price_minor": _money_minor(m.group(3)), "line_total_minor": _money_minor(m.group(4))})
    sub = _find_total(text, r"sub\s?total")
    if sub is None:
        sub = sum(i["line_total_minor"] for i in items)
    tax_label = r"S[S5]T" if profile == "high" else r"SST"   # only the strong profile tolerates faded OCR ("S5T")
    tm = re.search(rf"(?im)^\s*{tax_label}\s*\(?(\d+)%\)?[^\n]*?{PFX}{NUM}\s*$", text)
    rate = tm.group(1) if tm else None
    tax = _money_minor(tm.group(2)) if tm else 0
    if profile == "low":
        tax = 0  # drops the SST breakdown on faded thermal receipts
    gm = re.search(rf"(?im)^\s*(?:grand\s?)?total\b[^\n]*?{PFX}{NUM}\s*$", text)
    grand = _money_minor(gm.group(1)) if gm else sub + tax
    if profile == "low":
        grand = sub

    tax_type = "OUT_OF_SCOPE_CROSS_BORDER" if cross else {"6": "SST_6", "8": "SST_8", "10": "SST_10"}.get(rate or "", "EXEMPT")
    if profile == "low":
        tax_type = "EXEMPT"

    citations: list[dict] = []
    for it in items:
        if profile == "high":
            hits = retrieve(it["description"], corpus="LHDN", k=1)
            cid = hits[0]["id"] if hits else "LHDN-CLASS-045"
            code = cid.split("-")[-1]
            citations.append(_cite(cid))
        elif profile == "mid":
            hits = retrieve(it["description"], corpus="LHDN", k=1, limited=True)
            code = hits[0]["id"].split("-")[-1] if hits else "045"
        else:
            code = "099"
        it["suggested_lhdn_classification_code"] = code
        it["tax_type"] = tax_type
    if profile == "high":
        if tax_type.startswith("SST"):
            citations.append(_cite("LHDN-TAX-" + tax_type.replace("_", "-")))
        if cross:
            citations.append(_cite("LHDN-TAX-CROSSBORDER"))
        # de-duplicate by chunk id
        seen, uniq = set(), []
        for c in citations:
            if c["chunk_id"] not in seen:
                seen.add(c["chunk_id"]); uniq.append(c)
        citations = uniq

    arithmetic_bad = sum(i["line_total_minor"] for i in items) + tax != grand
    return {
        "supplier_name": supplier,
        "supplier_ssm_or_reg": ssm,
        "supplier_tin": None,
        "invoice_number": inv.group(1) if inv else None,
        "invoice_date_iso": _date_iso(text),
        "original_currency": cur,
        "cross_border_conversion_required": cross,
        "subtotal_minor": sub,
        "tax_total_minor": tax,
        "grand_total_minor": grand,
        "arithmetic_warning": bool(arithmetic_bad),
        "needs_human_review": bool(arithmetic_bad or not items),
        "line_items": items,
        "citations": citations,
    }


def run_extractor(category_slug: str, text: str, profile: str) -> dict[str, Any]:
    if category_slug == "multilingual-customer-replies":
        return extract_replies(text, profile)
    return extract_receipt(text, profile)
