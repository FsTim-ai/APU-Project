"""Token metering and AI cost in sen (developer-facing only; SMEs see a fixed price per job).

Token counts are kedAI's own estimate for hosted freelancers, never developer-reported.
"""
from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

from .. import config

CHARS_PER_TOKEN = 4


def inference_cost_sen(model_alias: str, input_tokens: int, output_tokens: int) -> int:
    """AI cost of one job in whole sen, rounded half-up."""
    prices = config.MODEL_PRICES_NUSD_PER_TOKEN[model_alias]
    nano_usd = input_tokens * prices["input"] + output_tokens * prices["output"]
    sen = Decimal(nano_usd) * config.SEN_PER_USD / Decimal(1_000_000_000)
    return int(sen.quantize(Decimal(1), rounding=ROUND_HALF_UP))


def meter(service: dict, text: str) -> dict:
    """Token usage for one hosted job: the freelancer's fixed overhead plus the SME's input."""
    if service["execution_mode"] != "HOSTED":
        return {"input_tokens": 0, "output_tokens": 0, "inference_cost_sen": 0}
    input_tokens = service["base_input_tokens"] + -(-len(text) // CHARS_PER_TOKEN)
    output_tokens = service["base_output_tokens"]
    return {"input_tokens": input_tokens, "output_tokens": output_tokens,
            "inference_cost_sen": inference_cost_sen(service["model_alias"], input_tokens, output_tokens)}


def estimated_max_cost_sen(service: dict) -> int:
    """AI cost for the largest input the platform accepts; the basis of the price floor."""
    return meter(service, "x" * config.MAX_CUSTOM_TEXT)["inference_cost_sen"]


def price_floor_sen(service: dict) -> int:
    if service["execution_mode"] != "HOSTED":
        return 1
    floor = Decimal(estimated_max_cost_sen(service)) * config.PRICE_FLOOR_FACTOR
    return max(1, int(floor.to_integral_value(rounding="ROUND_CEILING")))
