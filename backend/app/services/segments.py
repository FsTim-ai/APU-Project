"""What kind of data an item is: its primary segment and secondary tags (form-first design §7).

Receipts: primary segment = currency. Replies: primary segment = language. These match the
`language_tag` labels of the benchmark cases, so a freelancer's per-segment scores can be
looked up for an SME's batch.
"""
from __future__ import annotations

import re

from ..seed_cases import REPLIES
from . import mock_ai

EXTRA_CURRENCIES = [("THB", re.compile(r"฿|THB")), ("IDR", re.compile(r"\bIDR\b|\bRp\b")), ("EUR", re.compile(r"€|EUR"))]
LATIN_WORD = re.compile(r"[A-Za-z]{3,}")
SG_RE = re.compile(r"(?i)singapore|\bsg\b|jurong|新加坡")
MANGLISH_PARTICLES = {"ar", "lah", "leh", "mah", "lor", "meh"}
BM_LOANWORDS = {"order", "refund"}  # used unchanged in everyday BM; not a sign of code-switching


def _language(text: str) -> str:
    if mock_ai.CJK.search(text):
        return "ZH"
    words = re.findall(r"[a-zA-Z']+", text.lower())
    if any(w in MANGLISH_PARTICLES for w in words):
        return "MANGLISH"
    bm = any(w in mock_ai.BM_WORDS for w in words)
    en = any(w in mock_ai.EN_WORDS and w not in BM_LOANWORDS for w in words)
    if bm and en:
        return "MANGLISH"
    return "BM" if bm else "EN"


def segment_of(category_slug: str, text: str) -> str:
    if category_slug == REPLIES:
        return _language(text)
    for code, rx in EXTRA_CURRENCIES:
        if rx.search(text):
            return code
    return mock_ai._currency(text, "high")


def tags_of(category_slug: str, text: str) -> set[str]:
    tags: set[str] = set()
    if category_slug == REPLIES:
        if SG_RE.search(text):
            tags.add("SG_DELIVERY")
        if mock_ai.CORRECTION.search(text):
            tags.add("QTY_CHANGE")
        return tags
    if re.search(r"\bSST\b", text):
        tags.add("SST")
    if "S5T" in text or re.search(r"\d[O]\d|\d\.[O]", text):
        tags.add("THERMAL")
    if mock_ai.CJK.search(text) and LATIN_WORD.search(text):
        tags.add("BILINGUAL")
    return tags


def profile_for(svc: dict, segment: str) -> str:
    """The simulated quality level a freelancer has on this kind of data."""
    strengths = svc.get("strengths") or {}
    return strengths.get(segment, strengths.get("*", svc["profile"]))
