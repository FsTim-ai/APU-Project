import pytest

from app import store
from app.seed_cases import RECEIPTS, REPLIES, hidden_cases, public_samples
from app.services import pricing
from app.services.estimator import estimate
from app.services.segments import profile_for, segment_of, tags_of
from app.services.tokens import count_tokens


@pytest.mark.parametrize("cat", [REPLIES, RECEIPTS])
def test_segment_of_matches_seed_labels(cat):
    for c in hidden_cases(cat) + public_samples(cat):
        assert segment_of(cat, c["text"]) == c["language_tag"], c["id"]


def test_segment_of_reports_unknown_currency():
    assert segment_of(RECEIPTS, "BANGKOK TRADING\nTOTAL   ฿1,200.00") == "THB"


def test_tags_of_receipts_and_replies():
    assert "SST" in tags_of(RECEIPTS, "Subtotal RM 10.00\nSST 6%   RM 0.60")
    assert "THERMAL" in tags_of(RECEIPTS, "S5T 6%   RM 0.60")
    assert "QTY_CHANGE" in tags_of(REPLIES, "nak 3 kotak. eh tak jadi 3, bagi 5 kotak")
    assert "SG_DELIVERY" in tags_of(REPLIES, "can ship to Singapore?")


def test_profile_for_uses_segment_strength_then_default():
    svc = store.SERVICES["docuscan-cross-border"]
    assert profile_for(svc, "CNY") == "high" and profile_for(svc, "MYR") == "low"
    assert profile_for(svc, "USD") == svc["profile"]
    assert profile_for(store.SERVICES["fastocr-lite"], "CNY") == "low"


def test_benchmark_stores_token_profile():
    v = store.active_version("myinvois-vision-rag")
    tp = v["benchmark"]["token_profile"]
    assert tp["n_cases"] == 20 and tp["b"] > 0
    assert v["benchmark"]["token_mix"]["input"] > 0


def test_docuscan_strong_on_cny_weak_on_myr():
    bd = store.active_version("docuscan-cross-border")["benchmark"]["language_breakdown"]
    assert bd["CNY"] >= 95 and bd["MYR"] <= 70


def test_warungbot_strong_on_bm_weak_on_zh():
    bd = store.active_version("warungbot-webhook-v2")["benchmark"]["language_breakdown"]
    assert bd["BM"] > bd["ZH"]


def test_benchmark_has_tag_breakdown():
    tb = store.active_version("myinvois-vision-rag")["benchmark"]["tag_breakdown"]
    assert "SST" in tb


def test_rates_respect_floor():
    for s in store.SERVICES.values():
        assert s["rate_sen_per_1k"] >= pricing.rate_floor_sen_per_1k(s), s["slug"]


@pytest.mark.parametrize("slug,old", [("myinvois-vision-rag", 35), ("pasarchat-pro", 15)])
def test_typical_item_likely_price_close_to_old_prices(slug, old):
    svc = store.SERVICES[slug]
    v = store.active_version(slug)
    sample = public_samples(svc["category"])[0]["text"]
    q = estimate(v["benchmark"]["token_profile"], [count_tokens(sample)], svc["rate_sen_per_1k"])
    assert 0.6 * old <= q["likely_sen"] <= 1.4 * old


def test_developer_rate_edit_respects_floor():
    from fastapi.testclient import TestClient
    from app.main import app

    client = TestClient(app)
    h = {"X-Demo-Seller": "org-lembah"}
    floor = pricing.rate_floor_sen_per_1k(store.SERVICES["pasarchat-pro"])
    low = client.post("/v1/developer/services/pasarchat-pro/edit", json={"rate_sen_per_1k": floor - 1}, headers=h)
    assert low.status_code == 422 and "floor" in low.json()["detail"].lower()
    ok = client.post("/v1/developer/services/pasarchat-pro/edit", json={"rate_sen_per_1k": floor + 2}, headers=h)
    assert ok.status_code == 200 and store.SERVICES["pasarchat-pro"]["rate_sen_per_1k"] == floor + 2


def test_developer_overview_shows_rate_floor():
    from fastapi.testclient import TestClient
    from app.main import app

    r = TestClient(app).get("/v1/developer/overview", headers={"X-Demo-Seller": "org-lembah"}).json()
    s = r["services"][0]
    assert s["rate_floor_sen_per_1k"] == pricing.rate_floor_sen_per_1k(store.SERVICES[s["slug"]])


def test_rejected_rate_edit_changes_nothing():
    from fastapi.testclient import TestClient
    from app.main import app

    h = {"X-Demo-Seller": "org-lembah"}
    before = store.latest_version("pasarchat-pro")["id"]
    r = TestClient(app).post("/v1/developer/services/pasarchat-pro/edit",
                             json={"system_prompt": "changed", "rate_sen_per_1k": 0 + 1}, headers=h)
    assert r.status_code == 422 and store.SERVICES["pasarchat-pro"]["rate_sen_per_1k"] == 5
    assert store.latest_version("pasarchat-pro")["id"] == before
