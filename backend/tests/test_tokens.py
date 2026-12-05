from app import config, store
from app.services import calculator
from app.services.tokens import count_tokens, simulated_usage
from conftest import SAMPLE_RECEIPT_OUTPUT


def test_count_tokens_mixed_scripts():
    assert count_tokens("") == 0
    assert count_tokens("abcd") == 1 and count_tokens("abcde") == 2
    assert count_tokens("纯棉布") == 3
    assert count_tokens("Cotton 纯棉布") == 3 + 2  # "Cotton " = 7 chars -> 2


def test_simulated_usage_is_deterministic_and_bounded():
    svc = store.SERVICES["myinvois-vision-rag"]
    a = simulated_usage(svc, "x" * 400, "v1:t1:0")
    b = simulated_usage(svc, "x" * 400, "v1:t1:0")
    assert a == b
    assert a["input_tokens"] == svc["base_input_tokens"] + 100
    lo, hi = config.USAGE_JITTER
    assert svc["base_output_tokens"] * lo <= a["output_tokens"] <= svc["base_output_tokens"] * hi


def test_simulated_usage_varies_by_seed():
    svc = store.SERVICES["myinvois-vision-rag"]
    outs = {simulated_usage(svc, "x", f"s{i}")["output_tokens"] for i in range(20)}
    assert len(outs) > 5


def test_force_overrun_triples_output():
    svc = store.SERVICES["myinvois-vision-rag"]
    n = simulated_usage(svc, "x", "s")
    f = simulated_usage(svc, "x", "s", force_overrun=True)
    assert f["output_tokens"] == n["output_tokens"] * 3


def test_webhook_services_have_a_true_profile():
    assert store.SERVICES["docuscan-cross-border"]["base_input_tokens"] == 3000
    assert store.SERVICES["docuscan-cross-border"]["base_output_tokens"] == 700
    assert store.SERVICES["warungbot-webhook-v2"]["base_input_tokens"] == 1800


def test_calculator_unknown_currency_does_not_crash():
    out = calculator.check_receipt({**SAMPLE_RECEIPT_OUTPUT, "original_currency": "THB"})
    assert out["fx_rate_to_myr"] is None and out["grand_total_myr_sen"] is None
    assert out["needs_human_review"] is True
    assert out["kedai_check"]["fx_note"] == "No reference rate for THB"
