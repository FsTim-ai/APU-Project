import csv
import io
import json
import random

import pytest
from fastapi.testclient import TestClient

from app import store
from app.main import app
from app.seed_cases import RECEIPTS, REPLIES, public_samples
from app.services import executor, ledger
from app.services.estimator import estimate
from app.services.tokens import count_tokens, simulated_usage

client = TestClient(app)


def items(cat: str, n: int) -> list[str]:
    s = [x["text"] for x in public_samples(cat)]
    return [s[i % len(s)] for i in range(n)]


def make_task(slug: str = "myinvois-vision-rag", n: int = 3, force_overrun: bool = False, fund_sen: int = 50_000) -> str:
    ledger.simulate_payment(store.SME_ORG_ID, f"fund-{len(store.PAYMENTS)}", "WALLET_TOPUP", "SIM_FPX", fund_sen)
    cat = store.SERVICES[slug]["category"]
    q = client.post("/v1/tasks/quote", json={"category_slug": cat, "items": items(cat, n)}).json()
    r = client.post("/v1/tasks", json={"quote_id": q["quote_id"], "service_slug": slug, "force_overrun": force_overrun})
    assert r.status_code == 201, r.text
    return r.json()["task_id"]


def run(task_id: str) -> list[dict]:
    r = client.post(f"/v1/tasks/{task_id}/run/stream")
    assert r.status_code == 200, r.text
    return [json.loads(line[6:]) for line in r.text.splitlines() if line.startswith("data: ")]


def task(task_id: str) -> dict:
    return client.get(f"/v1/tasks/{task_id}").json()


def all_balanced() -> bool:
    return all(ledger.is_balanced(tx) for tx in {e["tx_group_id"] for e in store.LEDGER})


def test_completed_charges_actual_and_refunds():
    seller = store.SERVICES["myinvois-vision-rag"]["seller_org_id"]
    before = ledger.earnings(seller)["net_earned_sen"]
    tid = make_task(n=3)
    held = task(tid)["approved_sen"]
    events = run(tid)
    types = [e["type"] for e in events]
    assert types.count("item_started") == 3 and types.count("item_done") == 3 and types[-1] == "completed"
    done = events[-1]
    assert 0 < done["charged_sen"] <= held and done["refunded_sen"] == held - done["charged_sen"]
    t = task(tid)
    assert t["status"] == "COMPLETED" and len(t["results"]) == 3 and t["charged_sen"] == done["charged_sen"]
    assert store.WALLETS[store.SME_ORG_ID]["held_balance_sen"] == 0
    assert all_balanced() and ledger.earnings(seller)["net_earned_sen"] > before
    assert [e["charged_sen_so_far"] for e in events if e["type"] == "item_done"] == sorted(
        e["charged_sen_so_far"] for e in events if e["type"] == "item_done")


def test_failed_item_costs_zero_others_charged(monkeypatch):
    real = executor.execute
    calls = {"n": 0}

    async def flaky(svc, version, text, pii_mask, emit, force_fail=None):
        calls["n"] += 1
        return await real(svc, version, text, pii_mask, emit, force_fail="timeout" if calls["n"] == 2 else None)

    monkeypatch.setattr(executor, "execute", flaky)
    tid = make_task(n=3)
    events = run(tid)
    assert [e["index"] for e in events if e["type"] == "item_failed"] == [1]
    t = task(tid)
    svc = store.SERVICES["myinvois-vision-rag"]
    billed = sum(r["tokens"] for r in t["results"] if r["status"] == "COMPLETED")
    assert t["used_tokens"] == billed and t["charged_sen"] == -(-billed * svc["rate_sen_per_1k"] // 1000)
    assert t["absorbed_sen"] > 0 and t["status"] == "COMPLETED" and all_balanced()


def test_force_overrun_pauses_then_approve_completes():
    tid = make_task(n=4, force_overrun=True)
    first = run(tid)
    paused = next(e for e in first if e["type"] == "paused")
    assert paused["remaining_items"] > 0 and 0 < paused["more_min_sen"] <= paused["more_max_sen"]
    assert task(tid)["status"] == "PAUSED"
    original_max = task(tid)["original_max_sen"]
    assert original_max // 10 <= paused["more_max_sen"] <= original_max
    a = client.post(f"/v1/tasks/{tid}/approve-more")
    assert a.status_code == 200 and a.json()["status"] == "HELD"
    rounds = 0
    while task(tid)["status"] != "COMPLETED":
        if task(tid)["status"] == "PAUSED":
            assert client.post(f"/v1/tasks/{tid}/approve-more").status_code == 200
        run(tid)
        rounds += 1
        assert rounds < 10
    t = task(tid)
    assert rounds == 1, "the demo switch should pause exactly once"
    assert t["charged_sen"] <= t["approved_sen"] and len(t["results"]) == 4 and all_balanced()
    assert store.WALLETS[store.SME_ORG_ID]["held_balance_sen"] == 0


def test_stop_keeps_partial_and_charges_used():
    tid = make_task(n=4, force_overrun=True)
    run(tid)
    t = task(tid)
    assert t["status"] == "PAUSED"
    r = client.post(f"/v1/tasks/{tid}/stop").json()
    svc = store.SERVICES["myinvois-vision-rag"]
    assert r["status"] == "STOPPED_PARTIAL"
    assert r["charged_sen"] == min(-(-t["used_tokens"] * svc["rate_sen_per_1k"] // 1000), t["approved_sen"])
    assert r["refunded_sen"] == t["approved_sen"] - r["charged_sen"]
    after = task(tid)
    assert after["results"] == t["results"] and after["status"] == "STOPPED_PARTIAL" and all_balanced()


def test_stop_before_running_refunds_everything():
    tid = make_task(n=2)
    r = client.post(f"/v1/tasks/{tid}/stop").json()
    assert r["charged_sen"] == 0 and r["refunded_sen"] == task(tid)["approved_sen"]


def test_wrong_state_calls_conflict():
    tid = make_task(n=2)
    assert client.post(f"/v1/tasks/{tid}/approve-more").status_code == 409  # not paused
    store.TASKS[tid]["status"] = "RUNNING"
    assert client.post(f"/v1/tasks/{tid}/run/stream").status_code == 409
    store.TASKS[tid]["status"] = "HELD"
    assert client.post(f"/v1/tasks/{tid}/stop").status_code == 200
    assert client.post(f"/v1/tasks/{tid}/approve-more").status_code == 409
    assert client.post(f"/v1/tasks/{tid}/stop").status_code == 409
    assert client.post(f"/v1/tasks/{tid}/run/stream").status_code == 409


def test_approve_more_402_when_wallet_short():
    cat = RECEIPTS
    q = client.post("/v1/tasks/quote", json={"category_slug": cat, "items": items(cat, 4)}).json()
    max_sen = next(m["quote"]["max_sen"] for m in q["matches"] if m["slug"] == "myinvois-vision-rag")
    ledger.simulate_payment(store.SME_ORG_ID, "exact-max", "WALLET_TOPUP", "SIM_FPX", max_sen)
    tid = client.post("/v1/tasks", json={"quote_id": q["quote_id"], "service_slug": "myinvois-vision-rag",
                                         "force_overrun": True}).json()["task_id"]
    paused = next(e for e in run(tid) if e["type"] == "paused")
    r = client.post(f"/v1/tasks/{tid}/approve-more")
    assert r.status_code == 402 and r.json()["need_sen"] == paused["more_max_sen"]
    assert task(tid)["status"] == "PAUSED"


def test_replies_task_completes():
    tid = make_task(slug="pasarchat-pro", n=2)
    assert run(tid)[-1]["type"] == "completed" and task(tid)["status"] == "COMPLETED"


def test_hit_rate_under_two_percent():
    """Quoted max vs simulated actual usage across all six services: < 2% of tasks exceed the max."""
    rng = random.Random(7)
    hits = total = 0
    for svc in store.SERVICES.values():
        v = store.active_version(svc["slug"])
        pool = [x["text"] for x in public_samples(svc["category"])]
        for k in range(200 // 6 + 1):
            n = 1 if k % 2 else 5
            batch = [rng.choice(pool) for _ in range(n)]
            q = estimate(v["benchmark"]["token_profile"], [count_tokens(t) for t in batch], svc["rate_sen_per_1k"])
            used = sum(sum(simulated_usage(svc, t, f"hit:{svc['slug']}:{k}:{i}").values()) for i, t in enumerate(batch))
            hits += used > q["max_tokens"]
            total += 1
    assert total >= 200 and hits / total < 0.02


@pytest.mark.parametrize("slug", ["myinvois-vision-rag", "pasarchat-pro"])
def test_export_csv_has_one_row_per_item(slug):
    tid = make_task(slug=slug, n=3)
    run(tid)
    r = client.get(f"/v1/tasks/{tid}/export?format=csv")
    assert r.status_code == 200 and r.headers["content-type"].startswith("text/csv")
    rows = list(csv.DictReader(io.StringIO(r.text)))
    assert len(rows) == 3
    if slug == "myinvois-vision-rag":
        assert {"currency", "grand_total_minor", "grand_total_myr_sen"} <= set(rows[0])
    else:
        assert {"suggested_reply", "intent", "quantity"} <= set(rows[0])
    j = client.get(f"/v1/tasks/{tid}/export?format=json").json()
    assert len(j["rows"]) == 3


def test_export_rejects_unknown_format():
    tid = make_task(n=1)
    assert client.get(f"/v1/tasks/{tid}/export?format=xml").status_code == 422


# ----------------------------------------------------------------------------- final-review fixes
def test_disconnect_mid_run_leaves_a_resumable_task():
    """Closing the stream (tab closed, back link) must not strand the task in RUNNING with its money held."""
    import asyncio
    from app.services import tasks

    tid = make_task(n=3)

    async def take_one_then_close():
        gen = tasks.start_run(store.SME_ORG_ID, tid)
        await gen.__anext__()
        await gen.aclose()

    asyncio.run(take_one_then_close())
    assert task(tid)["status"] == "HELD"
    r = client.post(f"/v1/tasks/{tid}/stop")
    assert r.status_code == 200 and r.json()["status"] == "STOPPED_PARTIAL"
    assert store.WALLETS[store.SME_ORG_ID]["held_balance_sen"] == 0 and all_balanced()


def test_task_is_charged_at_the_quoted_rate_and_a_rate_change_needs_a_new_quote():
    slug = "myinvois-vision-rag"
    ledger.simulate_payment(store.SME_ORG_ID, "fund-rate", "WALLET_TOPUP", "SIM_FPX", 50_000)
    cat = store.SERVICES[slug]["category"]
    q = client.post("/v1/tasks/quote", json={"category_slug": cat, "items": items(cat, 3)}).json()
    tid = client.post("/v1/tasks", json={"quote_id": q["quote_id"], "service_slug": slug}).json()["task_id"]
    quoted_rate = store.SERVICES[slug]["rate_sen_per_1k"]
    store.SERVICES[slug]["rate_sen_per_1k"] = quoted_rate * 3  # developer edits the rate after the quote
    events = run(tid)
    t = task(tid)
    assert events[-1]["type"] == "completed"
    assert t["charged_sen"] == -(-t["used_tokens"] * quoted_rate // 1000)  # the quoted rate, not the new one
    r = client.post("/v1/tasks", json={"quote_id": q["quote_id"], "service_slug": slug})
    assert r.status_code == 409


def test_force_overrun_is_refused_outside_development(monkeypatch):
    from app import config
    monkeypatch.setattr(config, "APP_ENV", "production")
    ledger.simulate_payment(store.SME_ORG_ID, "fund-prod", "WALLET_TOPUP", "SIM_FPX", 50_000)
    cat = store.SERVICES["myinvois-vision-rag"]["category"]
    q = client.post("/v1/tasks/quote", json={"category_slug": cat, "items": items(cat, 2)}).json()
    r = client.post("/v1/tasks", json={"quote_id": q["quote_id"], "service_slug": "myinvois-vision-rag", "force_overrun": True})
    assert r.status_code == 403 and store.WALLETS[store.SME_ORG_ID]["held_balance_sen"] == 0
