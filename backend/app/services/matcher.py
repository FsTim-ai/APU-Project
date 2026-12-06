"""Job routing: the SME's job title + job details (BM / EN / 中文 / Manglish) -> the category of AI freelancers that can do it."""
from __future__ import annotations

from ..seed_cases import REPLIES, RECEIPTS

KEYWORDS = {
    REPLIES: ["customer", "pelanggan", "chat", "whatsapp", "balas", "reply", "shopee", "order", "pesanan", "tanya", "inquiry",
              "客户", "订单", "回复", "聊天", "lazada", "tiktok", "jawab", "message"],
    RECEIPTS: ["resit", "receipt", "invoice", "invois", "myinvois", "lhdn", "supplier", "bil", "bill", "sst", "e-invoice",
               "发票", "收据", "ocr", "accounting", "akaun", "bookkeeping"],
}

TITLE_WEIGHT = 3  # the SME's one-line job title says more about the job than the data pasted under it


def _keyword_hits(text: str) -> dict[str, int]:
    low = text.lower()
    return {slug: sum(1 for kw in kws if kw in low) for slug, kws in KEYWORDS.items()}


def route_job(job_title: str, details: list[str]) -> str | None:
    """Pick the one category whose AI freelancers can do this job, from the free-text title and job details.
    None when nothing matches or two categories score the same (the SME must say more)."""
    title, body = _keyword_hits(job_title), _keyword_hits("\n".join(details))
    scores = sorted(((TITLE_WEIGHT * title[s] + body[s], s) for s in KEYWORDS), reverse=True)
    (best, slug), (runner_up, _) = scores[0], scores[1]
    if best == 0 or best == runner_up:
        return None
    return slug
