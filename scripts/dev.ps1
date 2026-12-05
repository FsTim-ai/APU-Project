# Starts the whole kedAI stack for local development (Windows PowerShell).
#   ./scripts/dev.ps1
$root = Split-Path $PSScriptRoot -Parent
python -m pip install -q -r "$root/backend/requirements.txt"
if (-not (Test-Path "$root/frontend/node_modules")) { Push-Location "$root/frontend"; npm install; Pop-Location }
Start-Process powershell -ArgumentList "-NoExit","-Command","cd '$root/demo-webhook-seller'; python -m uvicorn main:app --port 9000"
Start-Process powershell -ArgumentList "-NoExit","-Command","cd '$root/backend'; python -m uvicorn app.main:app --reload --port 8000"
Start-Process powershell -ArgumentList "-NoExit","-Command","cd '$root/frontend'; npm run dev"
Write-Host "Frontend http://localhost:3000 | API http://localhost:8000/docs | Demo webhook http://localhost:9000/health"
