"""Runtime configuration (env driven). Defaults make the MVP runnable with zero setup."""
import os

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
MAX_CUSTOM_TEXT = 2000


def assert_safe_startup() -> None:
    if APP_ENV == "production" and ALLOW_LOCAL_WEBHOOKS:
        raise RuntimeError("ALLOW_LOCAL_WEBHOOKS=true is forbidden when APP_ENV=production")
