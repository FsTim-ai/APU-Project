#!/usr/bin/env bash
# Starts the whole kedAI stack for local development (macOS/Linux/Git Bash).
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
python -m pip install -q -r "$ROOT/backend/requirements.txt"
[ -d "$ROOT/frontend/node_modules" ] || (cd "$ROOT/frontend" && npm install)
trap 'kill 0' EXIT
(cd "$ROOT/demo-webhook-seller" && python -m uvicorn main:app --port 9000) &
(cd "$ROOT/backend" && python -m uvicorn app.main:app --reload --port 8000) &
(cd "$ROOT/frontend" && npm run dev) &
wait
