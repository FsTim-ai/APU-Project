"""Output validation shared by live runs and the benchmark, so scorecards measure the same path."""
from __future__ import annotations

from pydantic import ValidationError

from ..schemas import SCHEMA_REGISTRY
from . import calculator
from .ssrf_client import WebhookError

RECEIPT_SCHEMA = "MyInvoisExtractionOutput.v1"


def validate_and_check(schema_key: str, output: dict) -> dict:
    """Schema-validate a freelancer's output, then let kedAI's code check the maths (FR-5.3, FR-5.4)."""
    try:
        validated = SCHEMA_REGISTRY[schema_key].model_validate(output).model_dump()
    except ValidationError as e:
        raise WebhookError("FAILED_SCHEMA", f"Output failed schema validation ({e.error_count()} errors)")
    return calculator.check_receipt(validated) if schema_key == RECEIPT_SCHEMA else validated
