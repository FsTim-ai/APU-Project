"""In-memory data store seeded at startup.

Mirrors the SQL schema in design.md (organizations, task_categories, ai_services,
service_versions, wallets, payments, execution_runs, ledger_entries). Prices are fixed per job;
there are no monthly plans or quotas (PRD §6.2).
Swap this module for async SQLAlchemy repositories over Supabase Postgres without touching
the executor / ledger / benchmark logic.
"""
from __future__ import annotations

import copy
import hashlib
import json
import threading
from datetime import datetime, timezone

from . import config
from .seed_cases import REPLIES, RECEIPTS
from .services.benchmark import run_benchmark

LOCK = threading.RLock()
SME_ORG_ID = "org-sme-demo"


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def config_hash(cfg: dict) -> str:
    return hashlib.sha256(json.dumps(cfg, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


ORGS = {
    SME_ORG_ID: {"id": SME_ORG_ID, "name": "Kedai Aisyah Enterprise", "org_type": "SME_BUYER", "ssm_number": None,
                 "verification_badge": "UNVERIFIED", "bio": "Homeware & packaged food, Petaling Jaya."},
    "org-arif": {"id": "org-arif", "name": "Arif Labs", "org_type": "DEV_SELLER", "ssm_number": None,
                 "verification_badge": "INDIE_KYC_VERIFIED",
                 "bio": "Indie Python/LLM developer in Cyberjaya. Builds Vision-OCR + RAG pipelines for MyInvois."},
    "org-lembah": {"id": "org-lembah", "name": "Lembah Digital Sdn Bhd", "org_type": "DEV_SELLER", "ssm_number": "202301012345",
                   "verification_badge": "SSM_VERIFIED", "bio": "Social-commerce automation studio serving MY–SG sellers."},
    "org-cyberai": {"id": "org-cyberai", "name": "CyberAI Sdn Bhd", "org_type": "DEV_SELLER", "ssm_number": "201901037788",
                    "verification_badge": "SSM_VERIFIED", "bio": "Cross-border document AI for Guangzhou & Singapore trade lanes."},
    "org-basicbot": {"id": "org-basicbot", "name": "BasicBot Studio", "org_type": "DEV_SELLER", "ssm_number": None,
                     "verification_badge": "INDIE_KYC_VERIFIED", "bio": "Low-cost generic AI wrappers."},
}

REVIEWS = {
    "org-arif": [("Puan Aisyah, PJ retail SME", 5, "Resit RMB dari Guangzhou terus siap. Jimat masa betul."),
                 ("Mr. Tan, accounting ops", 5, "Kod LHDN siap ada sumber. Senang audit.")],
    "org-lembah": [("Kedai Kek Hana, JB", 5, "Faham Manglish — customer tukar order pun dia tangkap.")],
    "org-cyberai": [("Syarikat Import Johor", 4, "Bagus untuk invois SGD & RMB. Privasi self-declared, jadi kami hidupkan PII mask.")],
    "org-basicbot": [("Warung Ali", 3, "Murah, tapi kena semak balik jawapan dia.")],
}

CATEGORIES = {
    REPLIES: {"slug": REPLIES, "title_en": "Multilingual Customer Replies & Order Extraction",
              "title_bm": "Balasan Pelanggan Pelbagai Bahasa & Ekstrak Pesanan",
              "description_en": "Turn messy WhatsApp / Shopee chats in BM, English, Mandarin or Manglish into a polite reply plus a structured order.",
              "supported_languages": ["BM", "EN", "中文", "Manglish"], "input_modality": "TEXT",
              "schema_key": "CustomerReplyAndOrderOutput.v1", "disclaimer": None},
    RECEIPTS: {"slug": RECEIPTS, "title_en": "Invoice & Receipt → MyInvois Field Extraction",
               "title_bm": "Ekstrak Resit & Invois untuk MyInvois",
               "description_en": "Extract supplier, totals, SST and suggested LHDN classification codes from Malaysian and cross-border receipts.",
               "supported_languages": ["BM", "EN", "中文", "MYR", "SGD", "RMB"], "input_modality": "DOCUMENT_VISION",
               "schema_key": "MyInvoisExtractionOutput.v1",
               "disclaimer": "MyInvois-Ready Draft Fields — Verify Before Official LHDN Submission"},
}

# profile: high / mid / low  (see services/mock_ai.py)
# rate = SME price per 1K tokens in sen (FastOCR 8: still cheapest, but a 52%-accurate tool must not tie the leader); strengths = quality level per data segment ("*" = default).
# price = fixed SME price per job in sen (LEGACY until Task 12). base_in/out = each freelancer's true token profile,
# used for simulated metering; webhooks have one too (their AI cost is theirs, so pricing.meter still charges 0).
_SERVICE_SEEDS = [
    dict(slug="pasarchat-pro", name="PasarChat Pro MY-SG", tagline="Manglish-native replies with store-policy citations.",
         seller="org-lembah", category=REPLIES, mode="HOSTED", profile="high", price=15, model="opus-5.5", base_in=2800, base_out=500,
         rate=5, strengths={"*": "high"},
         source_badge="MERCHANT_RAG", zdr=True, region="Global (Zero-Retention API)"),
    dict(slug="warungbot-webhook-v2", name="WarungBot Webhook v2", tagline="Fast, cheap third-party Python webhook.",
         seller="org-arif", category=REPLIES, mode="WEBHOOK", profile="mid", price=12, model=None, base_in=1800, base_out=400,
         rate=5, strengths={"BM": "high", "MANGLISH": "high", "EN": "mid", "ZH": "low"},
         source_badge="UNCITED", zdr=False, region="Seller infrastructure (self-declared)"),
    dict(slug="quickreply-basic", name="QuickReply Basic", tagline="Single-prompt wrapper, no knowledge base.",
         seller="org-basicbot", category=REPLIES, mode="HOSTED", profile="low", price=5, model="haiku-5.5", base_in=800, base_out=200,
         rate=5, strengths={"*": "low"},
         source_badge="UNCITED", zdr=True, region="Global (Zero-Retention API)"),
    dict(slug="myinvois-vision-rag", name="MyInvois Vision+RAG Extractor", tagline="Vision extraction + LHDN code RAG with citations.",
         seller="org-arif", category=RECEIPTS, mode="HOSTED", profile="high", price=35, model="opus-5.5", base_in=4800, base_out=1000,
         rate=6, strengths={"*": "high"},
         source_badge="OFFICIAL_RAG", zdr=True, region="Global (Zero-Retention API)"),
    dict(slug="docuscan-cross-border", name="DocuScan Cross-Border API", tagline="Strong on bilingual CN/EN & SG supplier invoices.",
         seller="org-cyberai", category=RECEIPTS, mode="WEBHOOK", profile="mid", price=25, model=None, base_in=3000, base_out=700,
         rate=5, strengths={"CNY": "high", "SGD": "high", "MYR": "low"},
         source_badge="UNCITED", zdr=False, region="Seller VPC, Singapore (self-declared)"),
    dict(slug="fastocr-lite", name="FastOCR Lite", tagline="Text-only OCR baseline. Cheapest option.",
         seller="org-basicbot", category=RECEIPTS, mode="HOSTED", profile="low", price=10, model="haiku-5.5", base_in=1500, base_out=400,
         rate=8, strengths={"*": "low"},
         source_badge="UNCITED", zdr=True, region="Global (Zero-Retention API)"),
]

JOB_UNIT = {REPLIES: "REPLY", RECEIPTS: "RECEIPT"}

# Free general chatbot run by hand on the same hidden cases with the same brief (FR-2.3, FR-B.3).
# Shown on every comparison page for reference; never hireable; "Not yet measured" until recorded.
BASELINE_TOOL = "Free general chatbot (ChatGPT free tier)"
BASELINES: dict[str, dict] = {}
# Fill in after running the baseline by hand, e.g.
# {REPLIES: {"passed_cases": 11, "total_cases": 20, "composite_score": 58.5, "measured_on": "2026-12-06", "tool": BASELINE_TOOL}}
MEASURED_BASELINES: dict[str, dict] = {}

# Shown when Smart Matching finds no live category (FR-SM.3).
NEXT_CATEGORIES = [
    {"slug": "ledger-audit-review", "title_en": "Ledger Audit Review", "title_bm": "Semakan Audit Lejar",
     "pitch_en": "For audit-exempt companies: flags duplicates, SST mismatches and FX errors with the row and rule. Not a statutory audit."},
    {"slug": "sales-analytics", "title_en": "Sales Analytics", "title_bm": "Analitik Jualan",
     "pitch_en": "Trends and plain-language insights from your sales data."},
    {"slug": "cash-flow-projection", "title_en": "Cash-Flow Projection", "title_bm": "Unjuran Aliran Tunai",
     "pitch_en": "Best, base and worst-case scenarios from past P&L. Not financial advice."},
]

SERVICES: dict[str, dict] = {}
VERSIONS: dict[str, dict] = {}


def _make_version(svc: dict, number: int, cfg: dict, verified: bool) -> dict:
    hosted = svc["execution_mode"] == "HOSTED"
    v = {
        "id": f"{svc['slug']}@v{number}", "service_slug": svc["slug"], "version_number": number,
        "config": cfg, "config_hash": config_hash(cfg), "created_at": now(),
        "privacy": {
            "enforcement": "PLATFORM_ENFORCED" if hosted else "SELF_DECLARED",
            "app_storage_region": "ap-southeast-1 (Singapore)",
            "inference_provider_region": svc["_region"],
            "zero_data_retention": svc["_zdr"], "no_model_training": True,
        },
        "status": "UNVERIFIED_RETEST_REQUIRED", "tier": None, "benchmark": None,
    }
    if verified:
        _apply_benchmark(svc, v)
    return v


def _apply_benchmark(svc: dict, v: dict) -> dict:
    bm = run_benchmark(svc["category"], svc, v["id"] + v["config_hash"])
    bm["completed_at"] = now()
    v["benchmark"] = bm
    v["tier"] = bm["tier"]
    v["status"] = "VERIFIED" if bm["schema_valid_cases"] / bm["total_cases"] >= 0.7 and bm["composite_score"] >= 50 else "REJECTED_LOW_SCORE"
    if v["status"] == "VERIFIED":
        svc["active_verified_version_id"] = v["id"]
    return bm


def reset_services() -> None:
    SERVICES.clear(); VERSIONS.clear()
    for s in _SERVICE_SEEDS:
        svc = {
            "slug": s["slug"], "name": s["name"], "tagline": s["tagline"], "seller_org_id": s["seller"], "category": s["category"],
            "execution_mode": s["mode"], "profile": s["profile"], "strengths": s["strengths"], "rate_sen_per_1k": s["rate"], "price_per_job_sen": s["price"], "job_unit": JOB_UNIT[s["category"]],
            "model_alias": s["model"], "base_input_tokens": s["base_in"], "base_output_tokens": s["base_out"],
            "source_badge": s["source_badge"], "_zdr": s["zdr"], "_region": s["region"],
            "webhook_url": config.DEMO_WEBHOOK_URL if s["mode"] == "WEBHOOK" else None,
            "active_verified_version_id": None, "versions": [], "runs_total": 0, "runs_failed": 0,
        }
        cfg = ({"model_alias": s["model"], "system_prompt": f"You are {s['name']}.",
                "temperature": 0.1, "top_k": 4} if s["mode"] == "HOSTED" else {"webhook_url": svc["webhook_url"], "schema_key": CATEGORIES[s["category"]]["schema_key"]})
        v = _make_version(svc, 1, cfg, verified=True)
        svc["versions"].append(v["id"]); VERSIONS[v["id"]] = v
        SERVICES[svc["slug"]] = svc
    reset_baselines()


def reset_baselines() -> None:
    BASELINES.clear()
    for slug in CATEGORIES:
        BASELINES[slug] = {"slug": f"baseline-{slug}", "name": "Free chatbot baseline", "category": slug, "tool": BASELINE_TOOL,
                           "is_reference_baseline": True, "status": "NOT_MEASURED", "scorecard": None}
        if slug in MEASURED_BASELINES:
            record_baseline(slug, MEASURED_BASELINES[slug])


def record_baseline(category_slug: str, result: dict) -> dict:
    base = BASELINES[category_slug]
    base.update(status="MEASURED", tool=result["tool"], scorecard={
        "passed_cases": result["passed_cases"], "total_cases": result["total_cases"],
        "composite_score": result["composite_score"], "measured_on": result["measured_on"], "notes": result.get("notes")})
    return base


# ---- money state ---------------------------------------------------------------------
WALLETS: dict[str, dict] = {}
PAYMENTS: dict[str, dict] = {}       # keyed by idempotency key
RUNS: list[dict] = []
LEDGER: list[dict] = []
RATE_LIMIT: dict[str, list[float]] = {}
QUOTES: dict[str, dict] = {}       # quote_id -> stored quote (form-first design §8)
TASKS: dict[str, dict] = {}        # task_id -> task record
TASK_HOLDS: dict[str, int] = {}    # task_id -> sen currently held in escrow for that task


def reset_money() -> None:
    WALLETS.clear(); PAYMENTS.clear(); RUNS.clear(); LEDGER.clear(); RATE_LIMIT.clear(); TASK_HOLDS.clear(); QUOTES.clear(); TASKS.clear()
    WALLETS[SME_ORG_ID] = {"org_id": SME_ORG_ID, "available_balance_sen": 0, "held_balance_sen": 0}


def reset_all() -> None:
    reset_services(); reset_money()


def active_version(slug: str) -> dict | None:
    svc = SERVICES[slug]
    vid = svc["active_verified_version_id"]
    return VERSIONS.get(vid) if vid else None


def latest_version(slug: str) -> dict:
    return VERSIONS[SERVICES[slug]["versions"][-1]]


reset_all()
