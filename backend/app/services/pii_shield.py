"""Malaysian PII Shield: masks MyKad IC numbers and +60 / +65 phone numbers before any
payload leaves kedAI for a Self-Declared external webhook, then re-hydrates tokens on return."""
from __future__ import annotations

import re
from typing import Any

# YYMMDD must be a plausible birth date, so 12-digit SSM numbers (e.g. 202101009876) are not mistaken for MyKad.
MYKAD = re.compile(r"\b\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])-?\d{2}-?\d{4}\b")
PHONE_MY = re.compile(r"(?<!\d)(?:\+?60|0)1\d[-\s]?\d{3,4}[-\s]?\d{4}(?!\d)")
PHONE_SG = re.compile(r"(?<!\d)\+65[-\s]?\d{4}[-\s]?\d{4}(?!\d)")


def mask(text: str) -> tuple[str, dict[str, str]]:
    mapping: dict[str, str] = {}
    counters = {"MYKAD": 0, "PHONE": 0}

    def sub(kind: str):
        def _inner(m: re.Match) -> str:
            counters[kind] += 1
            token = f"[{kind}_REDACTED_{counters[kind]}]"
            mapping[token] = m.group(0)
            return token
        return _inner

    text = MYKAD.sub(sub("MYKAD"), text)
    text = PHONE_SG.sub(sub("PHONE"), text)
    text = PHONE_MY.sub(sub("PHONE"), text)
    return text, mapping


def rehydrate(obj: Any, mapping: dict[str, str]) -> Any:
    """Restore masked tokens inside a returned JSON structure (volatile memory only)."""
    if not mapping:
        return obj
    if isinstance(obj, str):
        for token, original in mapping.items():
            obj = obj.replace(token, original)
        return obj
    if isinstance(obj, list):
        return [rehydrate(v, mapping) for v in obj]
    if isinstance(obj, dict):
        return {k: rehydrate(v, mapping) for k, v in obj.items()}
    return obj
