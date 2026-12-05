@echo off
REM One command to start kedAI: run now   (opens 3 windows: webhook, backend, frontend)
set ROOT=%~dp0
python -m pip install -q -r "%ROOT%backend\requirements.txt"
if not exist "%ROOT%frontend\node_modules" (pushd "%ROOT%frontend" && call npm install --no-audit --no-fund && popd)
start "kedAI webhook" cmd /k "cd /d %ROOT%demo-webhook-seller && python -m uvicorn main:app --port 9000"
start "kedAI backend"  cmd /k "cd /d %ROOT%backend && python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"
start "kedAI frontend" cmd /k "cd /d %ROOT%frontend && npm run dev"
echo Frontend: http://localhost:3000   API docs: http://localhost:8000/docs
