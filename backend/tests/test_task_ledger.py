import uuid

import pytest

from app import store
from app.services import ledger
from app.services.ledger import InsufficientFunds, hold_task, is_balanced, settle_task, task_hold_sen, topup_task_hold

ORG = "org-sme-test"


def fund(org: str, sen: int) -> None:
    ledger.simulate_payment(org, f"fund-{uuid.uuid4()}", "WALLET_TOPUP", "SIM_FPX", sen)


def wallet(org: str) -> int:
    return store.WALLETS[org]["available_balance_sen"]


def tx_ids() -> set[str]:
    return {e["tx_group_id"] for e in store.LEDGER}


def svc() -> dict:
    return store.SERVICES["myinvois-vision-rag"]


def test_hold_capture_refund_balanced():
    fund(ORG, 1000)
    hold_task(ORG, "t1", 600)
    assert wallet(ORG) == 400 and task_hold_sen("t1") == 600
    r = settle_task(ORG, svc(), "t1", charged_sen=240, ai_cost_sen=100, absorbed_cost_sen=30)
    assert r == {"charged_sen": 240, "refunded_sen": 360}
    assert wallet(ORG) == 760 and store.WALLETS[ORG]["held_balance_sen"] == 0
    assert task_hold_sen("t1") == 0
    assert all(is_balanced(tx) for tx in tx_ids())


def test_absorbed_cost_is_booked_as_platform_inference_cost():
    fund(ORG, 1000)
    hold_task(ORG, "t1", 600)
    settle_task(ORG, svc(), "t1", charged_sen=600, ai_cost_sen=100, absorbed_cost_sen=30)
    rows = [e for e in store.LEDGER if e["account_type"] == "PLATFORM_INFERENCE_COST"]
    assert [(e["direction"], e["amount_sen"]) for e in rows] == [("DEBIT", 30)]


def test_topup_then_settle_never_above_hold():
    fund(ORG, 1000)
    hold_task(ORG, "t2", 300)
    topup_task_hold(ORG, "t2", 200)
    assert task_hold_sen("t2") == 500 and wallet(ORG) == 500
    with pytest.raises(ValueError):
        settle_task(ORG, svc(), "t2", 501, 0, 0)
    assert task_hold_sen("t2") == 500  # a rejected settle changes nothing


def test_hold_more_than_wallet_raises():
    fund(ORG, 100)
    with pytest.raises(InsufficientFunds):
        hold_task(ORG, "t3", 101)
    with pytest.raises(InsufficientFunds):
        hold_task("org-never-funded", "t4", 1)


def test_topup_more_than_wallet_raises():
    fund(ORG, 100)
    hold_task(ORG, "t5", 80)
    with pytest.raises(InsufficientFunds):
        topup_task_hold(ORG, "t5", 21)
    assert task_hold_sen("t5") == 80


def test_settle_zero_refunds_everything():
    fund(ORG, 500)
    hold_task(ORG, "t6", 500)
    assert settle_task(ORG, svc(), "t6", 0, 0, 0) == {"charged_sen": 0, "refunded_sen": 500}
    assert wallet(ORG) == 500 and all(is_balanced(tx) for tx in tx_ids())


def test_earnings_count_task_captures():
    fund(ORG, 1000)
    hold_task(ORG, "t7", 600)
    settle_task(ORG, svc(), "t7", charged_sen=400, ai_cost_sen=100, absorbed_cost_sen=0)
    e = ledger.earnings(svc()["seller_org_id"])
    assert e["gross_sen"] == 400 and e["paid_runs"] == 1
    assert e["net_earned_sen"] + e["platform_fee_sen"] + e["inference_recovery_sen"] == 400
