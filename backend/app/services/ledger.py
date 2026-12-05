"""Double-entry integer-`sen` ledger with hold / capture / release (FR-L, FR-7.4).

Every public function appends balanced DEBIT/CREDIT legs; existing rows are never mutated.
"""
from __future__ import annotations

import uuid

from .. import config, store

CASH = "PLATFORM_CASH_SIM"  # simulated external money in/out


class InsufficientFunds(Exception):
    pass


def _entry(tx: str, owner: str | None, account: str, direction: str, amount: int, note: str,
           run_id: str | None = None, payment_id: str | None = None, seller_id: str | None = None) -> None:
    assert amount > 0
    store.LEDGER.append({"id": str(uuid.uuid4()), "tx_group_id": tx, "account_owner_org_id": owner, "account_type": account,
                         "direction": direction, "amount_sen": amount, "reference_run_id": run_id,
                         "reference_payment_id": payment_id, "seller_id": seller_id, "note": note, "created_at": store.now()})


def is_balanced(tx: str) -> bool:
    rows = [e for e in store.LEDGER if e["tx_group_id"] == tx]
    return sum(e["amount_sen"] for e in rows if e["direction"] == "DEBIT") == sum(e["amount_sen"] for e in rows if e["direction"] == "CREDIT")


# ---------------------------------------------------------------- payments
def simulate_payment(org_id: str, key: str, purpose: str, method: str, amount_sen: int, service_slug: str | None = None) -> tuple[dict, bool]:
    """Idempotent: returns (payment, created). Duplicate keys return the original payment (EC-3)."""
    with store.LOCK:
        if key in store.PAYMENTS:
            return store.PAYMENTS[key], False
        pid = str(uuid.uuid4())
        pay = {"id": pid, "org_id": org_id, "idempotency_key": key, "payment_purpose": purpose, "payment_method": method,
               "amount_sen": amount_sen, "status": "SIMULATED_PAID", "service_slug": service_slug, "created_at": store.now()}
        store.PAYMENTS[key] = pay
        tx = str(uuid.uuid4())
        if purpose == "WALLET_TOPUP":
            store.WALLETS.setdefault(org_id, {"org_id": org_id, "available_balance_sen": 0, "held_balance_sen": 0})
            store.WALLETS[org_id]["available_balance_sen"] += amount_sen
            _entry(tx, None, CASH, "DEBIT", amount_sen, f"Simulated {method} top-up", payment_id=pid)
            _entry(tx, org_id, "SME_WALLET", "CREDIT", amount_sen, "Wallet top-up", payment_id=pid)
        elif purpose == "MONTHLY_SUBSCRIPTION":
            svc = store.SERVICES[service_slug]
            store.SUBSCRIPTIONS.append({"id": str(uuid.uuid4()), "buyer_org_id": org_id, "service_slug": service_slug,
                                        "quota_total": svc["monthly_plan_quota"], "quota_used": 0, "quota_held": 0,
                                        "paid_sen": amount_sen, "status": "ACTIVE", "created_at": store.now()})
            _entry(tx, None, CASH, "DEBIT", amount_sen, f"Simulated {method} monthly plan", payment_id=pid)
            _entry(tx, org_id, "SME_SUBSCRIPTION_PREPAID", "CREDIT", amount_sen, f"Monthly plan: {svc['name']}", payment_id=pid)
        elif purpose == "DEV_VERIFICATION_FEE":
            _entry(tx, None, CASH, "DEBIT", amount_sen, "Simulated developer verification fee", payment_id=pid)
            _entry(tx, None, "PLATFORM_VERIFICATION_FEE", "CREDIT", amount_sen, "Verification fee revenue", payment_id=pid)
        return pay, True


# ---------------------------------------------------------------- paid-run lifecycle
def split(service: dict, gross: int) -> dict[str, int]:
    if service["execution_mode"] == "WEBHOOK":
        fee = gross * config.PLATFORM_FEE_WEBHOOK_BPS // 10_000
        return {"platform_fee": fee, "inference": 0, "developer_net": gross - fee}
    fee = gross * config.PLATFORM_FEE_HOSTED_BPS // 10_000
    inference = min(service["inference_cost_sen"], gross - fee)
    return {"platform_fee": fee, "inference": inference, "developer_net": gross - fee - inference}


def find_subscription(org_id: str, slug: str) -> dict | None:
    for s in store.SUBSCRIPTIONS:
        if s["buyer_org_id"] == org_id and s["service_slug"] == slug and s["status"] == "ACTIVE":
            return s
    return None


def authorize(org_id: str, service: dict, run_id: str) -> dict:
    """Place a hold. Prefers the monthly quota, else the wallet. Raises InsufficientFunds."""
    with store.LOCK:
        sub = find_subscription(org_id, service["slug"])
        if sub and sub["quota_used"] + sub["quota_held"] < sub["quota_total"]:
            sub["quota_held"] += 1
            return {"mode": "SUBSCRIPTION_QUOTA", "hold_sen": 0, "sub_id": sub["id"],
                    "gross": service["monthly_plan_price_sen"] // service["monthly_plan_quota"]}
        price = service["price_per_run_sen"]
        w = store.WALLETS.get(org_id)
        if not w or w["available_balance_sen"] < price:
            raise InsufficientFunds("Insufficient wallet balance or monthly quota exhausted — top up or upgrade plan.")
        w["available_balance_sen"] -= price
        w["held_balance_sen"] += price
        tx = str(uuid.uuid4())
        _entry(tx, org_id, "SME_WALLET", "DEBIT", price, "Hold for run", run_id=run_id)
        _entry(tx, org_id, "SME_HOLD_ESCROW", "CREDIT", price, "Hold for run", run_id=run_id)
        return {"mode": "WALLET_HOLD", "hold_sen": price, "gross": price}


def capture(org_id: str, service: dict, run_id: str, hold: dict) -> dict:
    with store.LOCK:
        gross = hold["gross"]
        parts = split(service, gross)
        tx = str(uuid.uuid4())
        seller = service["seller_org_id"]
        src = "SME_HOLD_ESCROW" if hold["mode"] == "WALLET_HOLD" else "SME_SUBSCRIPTION_PREPAID"
        if hold["mode"] == "WALLET_HOLD":
            store.WALLETS[org_id]["held_balance_sen"] -= hold["hold_sen"]
        else:
            sub = next(s for s in store.SUBSCRIPTIONS if s["id"] == hold["sub_id"])
            sub["quota_held"] -= 1; sub["quota_used"] += 1
        _entry(tx, org_id, src, "DEBIT", gross, "Capture valid run", run_id=run_id, seller_id=seller)
        if parts["developer_net"] > 0:
            _entry(tx, seller, "DEV_PAYABLE", "CREDIT", parts["developer_net"], "Developer net payout", run_id=run_id, seller_id=seller)
        if parts["platform_fee"] > 0:
            _entry(tx, None, "PLATFORM_COMMISSION", "CREDIT", parts["platform_fee"], "Platform commission", run_id=run_id, seller_id=seller)
        if parts["inference"] > 0:
            _entry(tx, None, "PLATFORM_INFERENCE_RECOVERY", "CREDIT", parts["inference"], "Hosted inference recovery", run_id=run_id, seller_id=seller)
        return {"gross_sen": gross, **parts}


def release(org_id: str, run_id: str, hold: dict) -> None:
    with store.LOCK:
        if hold["mode"] == "WALLET_HOLD":
            w = store.WALLETS[org_id]
            w["held_balance_sen"] -= hold["hold_sen"]; w["available_balance_sen"] += hold["hold_sen"]
            tx = str(uuid.uuid4())
            _entry(tx, org_id, "SME_HOLD_ESCROW", "DEBIT", hold["hold_sen"], "Release hold (run failed) — RM 0.00 charged", run_id=run_id)
            _entry(tx, org_id, "SME_WALLET", "CREDIT", hold["hold_sen"], "Release hold (run failed) — RM 0.00 charged", run_id=run_id)
        else:
            sub = next(s for s in store.SUBSCRIPTIONS if s["id"] == hold["sub_id"])
            sub["quota_held"] -= 1  # +1 run restored


# ---------------------------------------------------------------- developer earnings
def earnings(seller_id: str) -> dict:
    gross = net = fee = inf = paid_out = 0
    runs: dict[str, int] = {}
    for e in store.LEDGER:
        if e.get("seller_id") != seller_id:
            continue
        if e["account_type"] == "DEV_PAYABLE" and e["direction"] == "CREDIT":
            net += e["amount_sen"]
        elif e["account_type"] == "DEV_PAYABLE" and e["direction"] == "DEBIT":
            paid_out += e["amount_sen"]
        elif e["account_type"] == "PLATFORM_COMMISSION":
            fee += e["amount_sen"]
        elif e["account_type"] == "PLATFORM_INFERENCE_RECOVERY":
            inf += e["amount_sen"]
        elif e["direction"] == "DEBIT" and e["account_type"] in ("SME_HOLD_ESCROW", "SME_SUBSCRIPTION_PREPAID"):
            gross += e["amount_sen"]
            runs[e["reference_run_id"]] = 1
    return {"gross_sen": gross, "platform_fee_sen": fee, "inference_recovery_sen": inf, "net_earned_sen": net,
            "paid_out_sen": paid_out, "withdrawable_sen": net - paid_out, "paid_runs": len(runs)}


def payout(seller_id: str) -> int:
    with store.LOCK:
        amt = earnings(seller_id)["withdrawable_sen"]
        if amt <= 0:
            return 0
        tx = str(uuid.uuid4())
        _entry(tx, seller_id, "DEV_PAYABLE", "DEBIT", amt, "Simulated FPX payout to business bank account", seller_id=seller_id)
        _entry(tx, None, CASH, "CREDIT", amt, "Simulated FPX payout", seller_id=seller_id)
        return amt
