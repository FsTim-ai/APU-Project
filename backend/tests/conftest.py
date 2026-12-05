import os, sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
os.environ.setdefault("SIM_SPEED", "0")

import pytest  # noqa: E402

SAMPLE_RECEIPT_OUTPUT = {
    "original_currency": "MYR", "subtotal_minor": 5000, "tax_total_minor": 300, "grand_total_minor": 5300,
    "arithmetic_warning": False, "needs_human_review": False, "supplier_tin": None, "invoice_number": "A1",
    "invoice_date_iso": "2025-11-14", "supplier_ssm_or_reg": "202101009876",
    "line_items": [{"line_total_minor": 2500}, {"line_total_minor": 2500}],
}


@pytest.fixture(autouse=True)
def _fresh_store():
    from app import store
    store.reset_all()
    yield
