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


def test_smart_matching_bm():
    r = client.post("/v1/match", json={"text": "Kedai saya jual baju ke Singapura, customer tanya dalam BM dengan Cina, bajet RM45 sebulan"}).json()
    assert r["matched"] and r["categories"][0]["slug"] == "multilingual-customer-replies"
    assert all((s["monthly_plan_price_sen"] or 10**9) <= 4500 or s["price_per_run_sen"] <= 15 for s in r["categories"][0]["services"])
    assert r["message"].startswith("Berdasarkan")


def test_checkout_idempotent_and_zero_charge_on_failure():
    h = {"Idempotency-Key": "k1"}
    body = {"service_slug": "pasarchat-pro", "plan": "WALLET", "topup_sen": 1000}
    a = client.post("/v1/checkout/simulate", json=body, headers=h).json()
    b = client.post("/v1/checkout/simulate", json=body, headers=h).json()
    assert a["payment"]["id"] == b["payment"]["id"] and b["workspace"]["wallet"]["available_balance_sen"] == 1000
    fail = client.post("/v1/runs/execute", json={"service_slug": "pasarchat-pro", "input_text": "order 2 set kek", "simulate_failure": "timeout"}).json()
    assert fail["workspace"]["wallet"]["available_balance_sen"] == 1000 and fail["run"]["charged_sen"] == 0
    ok = client.post("/v1/runs/execute", json={"service_slug": "pasarchat-pro", "input_text": "nak order kek lapis 2 kotak"}).json()
    assert ok["split"]["gross_sen"] == 15 and ok["workspace"]["wallet"]["available_balance_sen"] == 985
    assert ok["split"]["platform_fee"] + ok["split"]["inference"] + ok["split"]["developer_net"] == 15
    assert all(ledger.is_balanced(t) for t in {e["tx_group_id"] for e in store.LEDGER})


def test_unrented_service_requires_checkout():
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
