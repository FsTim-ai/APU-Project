import asyncio, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
os.environ["SIM_SPEED"] = "0"
from fastapi.testclient import TestClient
from app.main import app, validate_ssm
from app import store
from app.services import ledger, pii_shield
from app.services.ssrf_client import sign, verify_signature, resolve_and_validate, WebhookError
import pytest

client = TestClient(app)


def setup_function(_):
    store.reset_all()


def test_pii_mask_roundtrip():
    t, m = pii_shield.mask("IC 900101-14-5566 call +6012-3456789 or +65 9123 4567")
    assert "900101" not in t and "6012" not in t and "9123" not in t and len(m) == 3
    assert pii_shield.rehydrate({"r": t}, m)["r"].startswith("IC 900101-14-5566")


def test_ssm_not_masked_as_mykad():
    t, m = pii_shield.mask('SSM: 202101009876 IC 900101-14-5566')
    assert '202101009876' in t and len(m) == 1


def test_ssm_validation():
    assert validate_ssm("202301012345") and validate_ssm("1412345-X")
    assert not validate_ssm("123") and not validate_ssm("202317012345")


def test_hmac_and_replay_window():
    import time
    ts = str(int(time.time()))
    assert verify_signature("s", ts, "{}", sign("s", ts, "{}"))
    assert not verify_signature("s", "1", "{}", sign("s", "1", "{}"))


def test_ssrf_blocks_metadata_and_http(monkeypatch):
    from app import config
    monkeypatch.setattr(config, "ALLOW_LOCAL_WEBHOOKS", False)
    for url in ("http://example.com/x", "https://169.254.169.254/latest", "https://127.0.0.1/x"):
        with pytest.raises(WebhookError):
            resolve_and_validate(url)


def test_scorecards_are_tiered_and_hidden_cases_not_exposed():
    r = client.get("/v1/categories/myinvois-receipt-extraction/services").json()
    tiers = {s["slug"]: s["verified_version"]["tier"] for s in r["services"]}
    assert tiers["myinvois-vision-rag"] == "TIER_A" and tiers["fastocr-lite"] == "TIER_C"
    assert "chat-h00" not in json.dumps(r) and "rcpt-h00" not in json.dumps(r)
    assert all(s["id"].endswith(("s1", "s2", "s3")) for s in r["samples"])


def test_manglish_correction_high_vs_low():
    from app.services import mock_ai
    t = "Hi kak! nak order cawan kopi corak bunga 3 set. eh tak jadi 3, bagi 5 set ya"
    assert mock_ai.extract_replies(t, "high")["extracted_items"][0]["quantity"] == 5
    assert mock_ai.extract_replies(t, "low")["extracted_items"][0]["quantity"] == 3


def test_smart_matching_bm_filters_by_price_per_job():
    r = client.post("/v1/match", json={"text": "Kedai saya jual baju ke Singapura, customer tanya dalam BM dengan Cina, bajet 12 sen satu reply"}).json()
    assert r["matched"] and r["categories"][0]["slug"] == "multilingual-customer-replies"
    assert r["max_budget_per_job_sen"] == 12
    slugs = {s["slug"] for s in r["categories"][0]["services"]}
    assert slugs == {"warungbot-webhook-v2", "quickreply-basic"}  # PasarChat (15 sen) is over budget
    assert all(s["price_per_job_sen"] <= 12 and s["job_unit"] == "REPLY" for s in r["categories"][0]["services"])
    assert r["message"].startswith("Berdasarkan")


def test_unmatched_lists_next_categories():
    r = client.post("/v1/match", json={"text": "nak buat poster untuk kedai"}).json()
    assert not r["matched"]
    assert {c["slug"] for c in r["next_categories"]} == {"ledger-audit-review", "sales-analytics", "cash-flow-projection"}


def test_checkout_idempotent_and_zero_charge_on_failure():
    h = {"Idempotency-Key": "k1"}
    body = {"service_slug": "pasarchat-pro", "topup_sen": 1000}
    a = client.post("/v1/checkout/simulate", json=body, headers=h).json()
    b = client.post("/v1/checkout/simulate", json=body, headers=h).json()
    assert a["payment"]["id"] == b["payment"]["id"] and b["workspace"]["wallet"]["available_balance_sen"] == 1000
    fail = client.post("/v1/runs/execute", json={"service_slug": "pasarchat-pro", "input_text": "order 2 set kek", "simulate_failure": "timeout"}).json()
    assert fail["workspace"]["wallet"]["available_balance_sen"] == 1000 and fail["run"]["charged_sen"] == 0
    ok = client.post("/v1/runs/execute", json={"service_slug": "pasarchat-pro", "input_text": "nak order kek lapis 2 kotak"}).json()
    assert ok["split"]["gross_sen"] == 15 and ok["workspace"]["wallet"]["available_balance_sen"] == 985
    assert ok["split"]["platform_fee"] + ok["split"]["inference"] + ok["split"]["developer_net"] == 15
    assert all(ledger.is_balanced(t) for t in {e["tx_group_id"] for e in store.LEDGER})


def test_unhired_service_requires_checkout():
    assert client.post("/v1/runs/execute", json={"service_slug": "pasarchat-pro", "input_text": "hi"}).status_code == 402


def test_edit_resets_badge_and_verification_fee():
    h = {"X-Demo-Seller": "org-lembah"}
    r = client.post("/v1/developer/services/pasarchat-pro/edit", json={"system_prompt": "new prompt"}, headers=h).json()
    assert r["changed"] and r["version"]["status"] == "UNVERIFIED_RETEST_REQUIRED"
    svc = client.get("/v1/categories/multilingual-customer-replies/services").json()["services"][0]
    assert svc["verified_version"]["version_number"] == 1 and svc["latest_version"]["status"] == "UNVERIFIED_RETEST_REQUIRED"
    v = client.post(f"/v1/developer/versions/{r['version']['id']}/verify", headers=h).json()
    assert v["version"]["status"] == "VERIFIED" and v["fee_charged_sen"] == 5000


def test_sandbox_stream_survives_webhook_failure():
    ids = ["myinvois-vision-rag@v1", "docuscan-cross-border@v1", "fastocr-lite@v1"]
    with client.stream("POST", "/v1/sandbox/compare/stream", json={"category_slug": "myinvois-receipt-extraction", "version_ids": ids,
                       "sample_id": "rcpt-s1", "simulate_failure_for": "docuscan-cross-border"}) as r:
        events = [json.loads(l[6:]) for l in r.iter_lines() if l.startswith("data: ")]
    res = {e["version_id"]: e for e in events if e["type"] == "result"}
    assert res["docuscan-cross-border@v1"]["status"] == "FAILED_TIMEOUT" and res["myinvois-vision-rag@v1"]["status"] == "COMPLETED"
    diff = next(e for e in events if e["type"] == "diff")
    assert "Line 1 LHDN code" in diff["discrepancies"] or "Tax (sen)" in diff["discrepancies"]
    assert events[-1]["type"] == "done"


def test_date_not_taken_from_mykad():
    from app.services import mock_ai
    from app.seed_cases import PUBLIC_RECEIPTS
    for profile in ("high", "mid", "low"):
        assert mock_ai.extract_receipt(PUBLIC_RECEIPTS[0]["text"], profile)["invoice_date_iso"] == "2025-11-14"


# ----------------------------------------------------------------------------- AI-freelancer realignment
def _topup(slug="pasarchat-pro", key="k-topup", amount=1000):
    return client.post("/v1/checkout/simulate", json={"service_slug": slug, "topup_sen": amount}, headers={"Idempotency-Key": key})


def test_services_have_fixed_price_per_job_and_no_monthly_plans():
    svcs = client.get("/v1/categories/multilingual-customer-replies/services").json()["services"]
    pasar = next(s for s in svcs if s["slug"] == "pasarchat-pro")
    assert pasar["price_per_job_sen"] == 15 and pasar["job_unit"] == "REPLY"
    assert "monthly_plan_price_sen" not in pasar and "monthly_plan_quota" not in pasar
    assert "input_tokens" not in json.dumps(svcs)  # no token jargon on SME-facing endpoints
    rcpt = client.get("/v1/categories/myinvois-receipt-extraction/services").json()["services"]
    assert {s["job_unit"] for s in rcpt} == {"RECEIPT"}


def test_monthly_checkout_is_rejected():
    r = client.post("/v1/checkout/simulate", json={"service_slug": "pasarchat-pro", "plan": "MONTHLY"}, headers={"Idempotency-Key": "m1"})
    assert r.status_code == 422 and "wallet" in r.json()["detail"].lower()


def test_free_chatbot_baseline_row_is_unmeasured_until_recorded_and_never_hireable():
    data = client.get("/v1/categories/multilingual-customer-replies/services").json()
    assert all(not s.get("is_reference_baseline") for s in data["services"])
    base = data["baseline"]
    assert base["is_reference_baseline"] and base["status"] == "NOT_MEASURED" and base["scorecard"] is None
    assert _topup(base["slug"], "b1").status_code == 422
    rec = client.post(f"/v1/admin/baseline/multilingual-customer-replies",
                      json={"passed_cases": 11, "total_cases": 20, "composite_score": 58.5, "measured_on": "2026-12-06",
                            "tool": "ChatGPT free tier", "notes": "same brief pasted in"})
    assert rec.status_code == 200
    base = client.get("/v1/categories/multilingual-customer-replies/services").json()["baseline"]
    assert base["status"] == "MEASURED" and base["scorecard"]["passed_cases"] == 11 and base["scorecard"]["measured_on"] == "2026-12-06"
    cat = next(c for c in client.get("/v1/categories").json() if c["slug"] == "multilingual-customer-replies")
    assert cat["service_count"] == 3  # baseline not counted as a hireable freelancer


def test_baseline_record_rejects_bad_counts():
    r = client.post("/v1/admin/baseline/multilingual-customer-replies",
                    json={"passed_cases": 25, "total_cases": 20, "composite_score": 50, "measured_on": "2026-12-06", "tool": "x"})
    assert r.status_code == 422


def test_hosted_job_is_metered_and_split_includes_ai_cost():
    from app.services import pricing
    _topup()
    text = "nak order kek lapis 2 kotak"
    ok = client.post("/v1/runs/execute", json={"service_slug": "pasarchat-pro", "input_text": text}).json()
    run, split = ok["run"], ok["split"]
    expected = pricing.inference_cost_sen(store.SERVICES["pasarchat-pro"]["model_alias"], run["input_tokens"], run["output_tokens"])
    assert run["input_tokens"] > 0 and run["inference_cost_sen"] == expected == split["inference"]
    assert split["gross_sen"] == 15 and split["platform_fee"] == 3 and split["developer_net"] == 15 - 3 - expected
    dev = client.get("/v1/developer/overview", headers={"X-Demo-Seller": "org-lembah"}).json()
    pasar = next(s for s in dev["services"] if s["slug"] == "pasarchat-pro")
    assert pasar["estimated_tokens"]["input"] > 0 and pasar["estimated_inference_cost_sen"] > 0


def test_inference_cost_matches_published_example():
    from app.services import pricing
    # Executive summary: 3K in / 0.5K out on the top-tier model ~ RM 0.09; 5K / 1K ~ RM 0.17
    assert pricing.inference_cost_sen("opus-5.5", 3000, 500) == 9
    assert pricing.inference_cost_sen("opus-5.5", 5000, 1000) == 17
    assert pricing.inference_cost_sen("haiku-5.5", 3000, 500) == 0


def test_webhook_job_has_no_platform_ai_cost():
    _topup("warungbot-webhook-v2", "k-w")
    r = client.post("/v1/runs/execute", json={"service_slug": "warungbot-webhook-v2", "input_text": "hi", "simulate_failure": "timeout"}).json()
    assert r["run"]["charged_sen"] == 0 and r["run"]["inference_cost_sen"] == 0


def test_price_floor_uses_metered_estimate():
    h = {"X-Demo-Seller": "org-lembah"}
    r = client.post("/v1/developer/services/pasarchat-pro/edit", json={"price_per_job_sen": 5}, headers=h)
    assert r.status_code == 422 and "floor" in r.json()["detail"].lower()
    ok = client.post("/v1/developer/services/pasarchat-pro/edit", json={"price_per_job_sen": 20}, headers=h).json()
    assert store.SERVICES["pasarchat-pro"]["price_per_job_sen"] == 20 and ok["changed"] is False


def test_calculator_recomputes_totals_and_flags_mismatch():
    from app.services import calculator
    out = {"original_currency": "MYR", "subtotal_minor": 5000, "tax_total_minor": 300, "grand_total_minor": 5400,
           "arithmetic_warning": False, "needs_human_review": False, "supplier_tin": None, "invoice_number": "A1",
           "invoice_date_iso": "2025-11-14", "supplier_ssm_or_reg": "202101009876",
           "line_items": [{"line_total_minor": 2500}, {"line_total_minor": 2500}]}
    res = calculator.check_receipt(out)
    assert res["kedai_check"]["expected_grand_total_minor"] == 5300
    assert res["kedai_check"]["mismatched_fields"] == ["grand_total_minor"]
    assert res["arithmetic_warning"] and res["needs_human_review"]
    assert res["unsupported_fields"] == ["supplier_tin"]
    assert res["grand_total_minor"] == 5400  # the document's figure is kept; the code's figure sits beside it
    assert out["arithmetic_warning"] is False  # input not mutated


def test_calculator_converts_foreign_currency_to_myr_in_code():
    from app.services import calculator
    from app import config
    out = {"original_currency": "CNY", "subtotal_minor": 100000, "tax_total_minor": 0, "grand_total_minor": 100000,
           "arithmetic_warning": True, "needs_human_review": False, "line_items": [{"line_total_minor": 100000}]}
    res = calculator.check_receipt(out)
    rate = config.REFERENCE_FX_TO_MYR["CNY"]
    assert res["fx_rate_to_myr"] == float(rate)
    assert res["grand_total_myr_sen"] == int((100000 * rate).to_integral_value())
    assert res["arithmetic_warning"] is False  # model claimed a mismatch, code says the sums agree


def test_receipt_run_output_carries_code_check_and_myr_total():
    ids = ["myinvois-vision-rag@v1", "fastocr-lite@v1"]
    with client.stream("POST", "/v1/sandbox/compare/stream", json={"category_slug": "myinvois-receipt-extraction", "version_ids": ids,
                       "sample_id": "rcpt-s2"}) as r:
        events = [json.loads(l[6:]) for l in r.iter_lines() if l.startswith("data: ")]
    res = next(e for e in events if e["type"] == "result" and e["version_id"] == "myinvois-vision-rag@v1")
    out = res["output"]
    assert out["original_currency"] == "CNY" and out["grand_total_myr_sen"] > 0 and "kedai_check" in out


def test_scorecard_tiers_unchanged_by_calculator():
    tiers = {s["slug"]: s["verified_version"]["tier"] for s in client.get("/v1/categories/myinvois-receipt-extraction/services").json()["services"]}
    assert tiers == {"myinvois-vision-rag": "TIER_A", "docuscan-cross-border": "TIER_B", "fastocr-lite": "TIER_C"}


def test_insufficient_wallet_prompts_top_up():
    _topup("pasarchat-pro", "k-small", 1000)
    store.WALLETS[store.SME_ORG_ID]["available_balance_sen"] = 3
    r = client.post("/v1/runs/execute", json={"service_slug": "pasarchat-pro", "input_text": "hi"})
    assert r.status_code == 402 and "top up" in r.json()["detail"].lower()


def test_sandbox_stream_runs_a_single_version_demo():
    """Matches page 'Demo on your item 1' runs one freelancer on the SME's own item."""
    with client.stream("POST", "/v1/sandbox/compare/stream", json={"category_slug": "myinvois-receipt-extraction",
                       "version_ids": ["docuscan-cross-border@v1"], "custom_text": "KEDAI ABC\nTotal RM 12.50"}) as r:
        assert r.status_code == 200
        events = [json.loads(l[6:]) for l in r.iter_lines() if l.startswith("data: ")]
    assert [e["status"] for e in events if e["type"] == "result"] == ["COMPLETED"]
    assert events[-1]["type"] == "done"
