"""Free-text job form: the job title + job details pick the category (and so the AI freelancers) for the task."""
from fastapi.testclient import TestClient

from app.main import app
from app.seed_cases import REPLIES, RECEIPTS, public_samples
from app.services.matcher import route_job

client = TestClient(app)


# ------------------------------------------------------------------ route_job (pure)
def test_route_job_title_picks_receipts():
    assert route_job("Ekstrak resit supplier untuk MyInvois", []) == RECEIPTS


def test_route_job_title_picks_replies():
    assert route_job("Balas chat WhatsApp pelanggan", []) == REPLIES


def test_route_job_details_used_when_title_is_vague():
    assert route_job("Tolong bantu saya", ["Ambil total dan SST dari invoice ini"]) == RECEIPTS


def test_route_job_title_outweighs_details():
    # title says receipts; one stray 'customer' in the details must not flip it
    assert route_job("Extract receipt fields", ["Receipt for customer Ali, total RM 20"]) == RECEIPTS


def test_route_job_no_match_returns_none():
    assert route_job("Design a logo", ["Make it blue"]) is None


def test_route_job_tie_returns_none():
    assert route_job("", ["receipt", "customer"]) is None


# ------------------------------------------------------------------ POST /v1/tasks/route
def test_route_endpoint_returns_category_and_freelancer_count():
    r = client.post("/v1/tasks/route", json={"job_title": "Extract receipts for LHDN", "items": []})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["category_slug"] == RECEIPTS
    assert body["title_en"] and body["title_bm"] and body["service_count"] >= 1


def test_route_endpoint_no_match_explains():
    r = client.post("/v1/tasks/route", json={"job_title": "Design a logo", "items": []})
    assert r.status_code == 200
    body = r.json()
    assert body["category_slug"] is None and body["message"]


def test_route_endpoint_rejects_overlong_title():
    r = client.post("/v1/tasks/route", json={"job_title": "x" * 201, "items": []})
    assert r.status_code == 422


# ------------------------------------------------------------------ quote without category_slug
def test_quote_routes_from_job_title():
    items = [public_samples(RECEIPTS)[0]["text"]]
    r = client.post("/v1/tasks/quote", json={"job_title": "Extract receipts for MyInvois", "items": items})
    assert r.status_code == 200, r.text
    q = r.json()
    assert q["category_slug"] == RECEIPTS and q["job_title"] == "Extract receipts for MyInvois"
    assert len(q["matches"]) >= 1


def test_quote_unroutable_job_is_422():
    r = client.post("/v1/tasks/quote", json={"job_title": "Design a logo", "items": ["blue please"]})
    assert r.status_code == 422
    assert "job" in r.json()["detail"].lower()


def test_quote_explicit_category_still_wins():
    items = [public_samples(REPLIES)[0]["text"]]
    r = client.post("/v1/tasks/quote", json={"category_slug": REPLIES, "job_title": "receipts", "items": items})
    assert r.status_code == 200, r.text
    assert r.json()["category_slug"] == REPLIES
