from fastapi.testclient import TestClient

from app import store
from app.main import app
from app.seed_cases import RECEIPTS, public_samples

client = TestClient(app)


def receipts(n: int) -> list[str]:
    samples = [s["text"] for s in public_samples(RECEIPTS)]
    return [samples[i % len(samples)] for i in range(n)]


def quote(**body) -> dict:
    return client.post("/v1/tasks/quote", json={"category_slug": RECEIPTS, **body})


# ------------------------------------------------------------------ Task 6: quote
def test_quote_happy_path():
    r = quote(items=receipts(10))
    assert r.status_code == 200, r.text
    q = r.json()
    assert q["quote_id"] and q["expires_at"] and q["task_profile"]["n_items"] == 10
    assert len(q["matches"]) >= 1 and "excluded" in q and "coverage_gaps" in q
    assert q["baseline"]["is_reference_baseline"] is True
    for m in q["matches"]:
        assert m["quote"]["min_sen"] <= m["quote"]["likely_sen"] <= m["quote"]["max_sen"]
    stored = store.QUOTES[q["quote_id"]]
    assert stored["org_id"] == store.SME_ORG_ID and len(stored["items"]) == 10
    assert set(stored["per_service"]) == {m["slug"] for m in q["matches"]}


def test_quote_items_text_split_on_separator_lines():
    r = quote(items_text="---\nA\n---\n\n---\nB\n---")
    assert r.status_code == 200, r.text
    assert r.json()["task_profile"]["n_items"] == 2


def test_quote_rejects_no_items():
    r = quote(items=["  ", ""])
    assert r.status_code == 422 and "Add at least one item" in r.json()["detail"]


def test_quote_rejects_too_many_items():
    assert quote(items=["x"] * 51).status_code == 422


def test_quote_rejects_long_item():
    assert quote(items=["x" * 2001]).status_code == 422


def test_quote_unknown_category():
    r = client.post("/v1/tasks/quote", json={"category_slug": "nope", "items": ["a"]})
    assert r.status_code == 404


def test_quote_priority_must_be_known():
    assert quote(items=["a"], priority="CHEAPEST").status_code == 422
