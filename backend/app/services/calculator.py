"""Deterministic calculator: code does the maths, never the model (FR-5.4).

It does not overwrite figures read from the document. It recomputes the expected totals from the
line items, compares, records the code's figures beside the extracted ones, and converts foreign
currency to MYR at the reference rate.
"""
from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

from .. import config

OPTIONAL_DOCUMENT_FIELDS = ("supplier_ssm_or_reg", "supplier_tin", "invoice_number", "invoice_date_iso")


def _myr_sen(amount_minor: int, currency: str) -> tuple[Decimal | None, int | None]:
    rate = config.REFERENCE_FX_TO_MYR.get(currency)
    if rate is None:
        return None, None
    return rate, int((Decimal(amount_minor) * rate).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def check_receipt(output: dict) -> dict:
    """Return a new output dict with kedAI's arithmetic check, MYR conversion and unsupported fields."""
    lines_sum = sum(li["line_total_minor"] for li in output["line_items"])
    expected = {
        "subtotal_minor": lines_sum,
        "grand_total_minor": output["subtotal_minor"] + output["tax_total_minor"],
    }
    mismatched = [field for field, value in expected.items() if output[field] != value]
    rate, grand_myr = _myr_sen(output["grand_total_minor"], output["original_currency"])
    unsupported = [f for f in OPTIONAL_DOCUMENT_FIELDS if f in output and output[f] is None]
    check = {
        "subtotal_from_lines_minor": lines_sum,
        "expected_grand_total_minor": expected["grand_total_minor"],
        "mismatched_fields": mismatched,
        "fx_rate_source": config.FX_RATE_SOURCE,
    }
    if rate is None:
        check["fx_note"] = f"No reference rate for {output['original_currency']}"
    return {
        **output,
        "kedai_check": check,
        "arithmetic_warning": bool(mismatched),
        "needs_human_review": bool(output.get("needs_human_review")) or bool(mismatched) or rate is None,
        "fx_rate_to_myr": float(rate) if rate is not None else None,
        "grand_total_myr_sen": grand_myr,
        "unsupported_fields": unsupported,
    }
