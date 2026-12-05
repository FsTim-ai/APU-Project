"""Token counting and seeded, simulated usage (token spec §5.2, §5.5 simulated mode).

`count_tokens` is a stand-in tokenizer kept behind one function so the provider's
count_tokens endpoint can replace it later. `simulated_usage` stands in for metering a real
model call: deterministic per seed, varying around the service's hidden "true" profile.
"""
from __future__ import annotations

import hashlib
import math
import re
from decimal import ROUND_HALF_UP, Decimal

from .. import config

CJK = re.compile(r"[\u3400-\u9fff\uf900-\ufaff]")


def count_tokens(text: str) -> int:
    """CJK characters count 1 token each; all other text counts ceil(chars / 4)."""
    cjk = len(CJK.findall(text))
    other = len(text) - cjk
    return cjk + math.ceil(other / 4)


def _unit(seed: str) -> Decimal:
    """Deterministic value in [0, 1] from a seed."""
    h = int(hashlib.sha256(seed.encode()).hexdigest()[:8], 16)
    return Decimal(h) / Decimal(0xFFFFFFFF)


def simulated_usage(service: dict, text: str, seed: str, force_overrun: bool = False) -> dict:
    lo, hi = config.USAGE_JITTER
    jitter = lo + (hi - lo) * _unit(seed)
    output = int((Decimal(service["base_output_tokens"]) * jitter).quantize(Decimal(1), rounding=ROUND_HALF_UP))
    if force_overrun:
        output = int(output * config.FORCE_OVERRUN_FACTOR)
    return {"input_tokens": service["base_input_tokens"] + count_tokens(text), "output_tokens": output}
