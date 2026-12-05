"""Runtime configuration (env driven). Defaults make the MVP runnable with zero setup."""
import os
from decimal import Decimal

APP_ENV = os.getenv("APP_ENV", "development")
ALLOW_LOCAL_WEBHOOKS = os.getenv("ALLOW_LOCAL_WEBHOOKS", "true").lower() == "true"
WEBHOOK_TIMEOUT_S = float(os.getenv("WEBHOOK_TIMEOUT_S", "20"))
WEBHOOK_MAX_BYTES = 1_048_576
HMAC_REPLAY_WINDOW_S = 300
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if o.strip()]
# Optional regex, e.g. https://.*\.vercel\.app, to also allow preview deployments.
CORS_ORIGIN_REGEX = os.getenv("CORS_ORIGIN_REGEX") or None
DEMO_WEBHOOK_SECRET = os.getenv("DEMO_WEBHOOK_SECRET", "kedai-demo-webhook-secret")
DEMO_WEBHOOK_URL = os.getenv("DEMO_WEBHOOK_URL", "http://127.0.0.1:9000/execute")
DEMO_WEBHOOK_URL_CAT2 = os.getenv("DEMO_WEBHOOK_URL_CAT2", "http://127.0.0.1:9000/execute")
# Simulation speed multiplier for stage delays (0 = instant, used by tests/benchmarks)
SIM_SPEED = float(os.getenv("SIM_SPEED", "1.0"))

PLATFORM_FEE_HOSTED_BPS = 2000   # 20 %
PLATFORM_FEE_WEBHOOK_BPS = 1500  # 15 %
DEV_VERIFICATION_FEE_SEN = 5000  # RM 50.00 (simulated)
FREE_CUSTOM_RUNS_PER_HOUR = 5
WALLET_TOPUP_OPTIONS_SEN = (1000, 2500, 5000)  # RM 10 / 25 / 50
PRICE_FLOOR_FACTOR = Decimal("1.35")            # hosted price >= estimated max AI cost x 1.35 (EC-10)

# Model prices in nano-USD per token (USD per million tokens x 1000). TO VERIFY at anthropic.com/pricing.
MODEL_PRICES_NUSD_PER_TOKEN = {
    "opus-5.5": {"input": 4000, "output": 20000},   # USD 4 / USD 20 per million
    "haiku-5.5": {"input": 100, "output": 500},     # USD 0.10 / USD 0.50 per million (prompts up to 100K)
}
SEN_PER_USD = int(os.getenv("SEN_PER_USD", "420"))  # USD 1 = RM 4.20. TO VERIFY.

# Demo reference rates (MYR per 1 unit of currency), used by the deterministic calculator.
# TO VERIFY / REPLACE with the Bank Negara reference rate for each invoice date.
REFERENCE_FX_TO_MYR = {"MYR": Decimal("1"), "SGD": Decimal("3.30"), "CNY": Decimal("0.60"), "USD": Decimal("4.20")}
FX_RATE_SOURCE = "Demo static reference table (to verify; production uses the BNM rate for the invoice date)"
MAX_CUSTOM_TEXT = 2000           # characters per item
MAX_TASK_ITEMS = 50              # items per task (one form submission)

# Token estimation engine (token spec §5.4, form-first design §8)
SAFETY_BUFFER = Decimal("1.25")                         # max = pred x m_p95 x buffer
MIN_SIZE_SPREAD = Decimal("0.25")                       # below this input-size CV, fit ratio-only
USAGE_JITTER = (Decimal("0.85"), Decimal("1.30"))       # simulated output-token spread around the true profile
FORCE_OVERRUN_FACTOR = Decimal("3")                     # demo switch: force a task to reach its max


def assert_safe_startup() -> None:
    if APP_ENV == "production" and ALLOW_LOCAL_WEBHOOKS:
        raise RuntimeError("ALLOW_LOCAL_WEBHOOKS=true is forbidden when APP_ENV=production")

# Personalised matching (form-first design §7): (quality, price, privacy) weights per SME priority.
MATCH_WEIGHTS = {"QUALITY": (0.75, 0.15, 0.10), "BALANCED": (0.55, 0.35, 0.10), "PRICE": (0.35, 0.55, 0.10)}
PRIVACY_FIT = {"PLATFORM_ENFORCED": 1.0, "SELF_DECLARED": 0.5}
QUOTE_TTL_MIN = 30  # a quote's prices hold this long (quote integrity, form-first design §8)
