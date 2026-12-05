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


# ------------------------------------------------------------------ Task 7: create a task (hold the max)
from app.services import ledger, tasks  # noqa: E402


def fund(sen: int) -> None:
    ledger.simulate_payment(store.SME_ORG_ID, f"fund-{sen}-{len(store.PAYMENTS)}", "WALLET_TOPUP", "SIM_FPX", sen)


def balance() -> int:
    return store.WALLETS[store.SME_ORG_ID]["available_balance_sen"]


def quote_for(slug: str = "myinvois-vision-rag", n: int = 3) -> tuple[str, dict]:
    q = quote(items=receipts(n)).json()
    return q["quote_id"], next(m["quote"] for m in q["matches"] if m["slug"] == slug)


def test_create_task_holds_quoted_max():
    fund(5000)
    qid, q = quote_for()
    r = client.post("/v1/tasks", json={"quote_id": qid, "service_slug": "myinvois-vision-rag"})
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["status"] == "HELD" and body["held_sen"] == q["max_sen"]
    assert balance() == 5000 - q["max_sen"]
    t = client.get(f"/v1/tasks/{body['task_id']}").json()
    assert t["status"] == "HELD" and t["approved_sen"] == q["max_sen"] and t["results"] == [] and t["next_index"] == 0
    assert t["approved_tokens"] == q["max_tokens"] and len(t["per_item_likely_tokens"]) == 3
    assert t["display"]["approved"].startswith("RM ")


def test_create_task_402_when_wallet_short():
    fund(10)
    qid, q = quote_for()
    r = client.post("/v1/tasks", json={"quote_id": qid, "service_slug": "myinvois-vision-rag"})
    assert r.status_code == 402 and r.json()["need_sen"] == q["max_sen"] - 10
    assert balance() == 10 and store.TASKS == {}


def test_create_task_404_unknown_quote_or_service():
    qid, _ = quote_for()
    assert client.post("/v1/tasks", json={"quote_id": "nope", "service_slug": "myinvois-vision-rag"}).status_code == 404
    assert client.post("/v1/tasks", json={"quote_id": qid, "service_slug": "pasarchat-pro"}).status_code == 404


def test_create_task_410_when_quote_expired(monkeypatch):
    fund(5000)
    qid, _ = quote_for()
    later = tasks.clock() + 31 * 60
    monkeypatch.setattr(tasks, "clock", lambda: later)
    assert client.post("/v1/tasks", json={"quote_id": qid, "service_slug": "myinvois-vision-rag"}).status_code == 410


def test_create_task_403_for_other_org():
    fund(5000)
    qid, _ = quote_for()
    store.QUOTES[qid]["org_id"] = "org-someone-else"
    assert client.post("/v1/tasks", json={"quote_id": qid, "service_slug": "myinvois-vision-rag"}).status_code == 403


def test_get_unknown_task_404():
    assert client.get("/v1/tasks/nope").status_code == 404


def test_create_task_409_when_freelancer_changed_after_quote():
    fund(5000)
    qid, _ = quote_for()
    store.QUOTES[qid]["per_service"]["myinvois-vision-rag"]["version_id"] = "myinvois-vision-rag@v0"
    r = client.post("/v1/tasks", json={"quote_id": qid, "service_slug": "myinvois-vision-rag"})
    assert r.status_code == 409 and balance() == 5000
