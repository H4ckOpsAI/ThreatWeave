# Demo Startup Guide

## Starting Directory
Operate from the ThreatWeave repository root directory.

## 1. Activate Virtual Environment
Before running backend commands, activate the Python 3.12+ virtual environment:
```powershell
.\.venv\Scripts\Activate.ps1
```
*(Linux/macOS: `source .venv/bin/activate`)*

## 2. Start Backend
The backend utilizes FastAPI running on Uvicorn:
```powershell
$env:PYTHONPATH="backend"
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
*(Linux/macOS: `PYTHONPATH=backend uvicorn app.main:app --host 127.0.0.1 --port 8000`)*

**Backend URL**: `http://127.0.0.1:8000`

## 3. Start Frontend (Active React SOC Console)
In a new terminal window, navigate to `frontend-react/` and start the Vite development server:
```powershell
cd frontend-react
npm install
npm run dev
```
**Frontend URL**: `http://localhost:5174`

*(Note: `frontend/` contains the legacy Vanilla TypeScript UI on port `5173` and is superseded by `frontend-react/`.)*

## Expected Dashboard State
Upon opening `http://localhost:5174`:
- The Security Command Center loads with backend health status (`Healthy` when the API is running).
- Scenario Lab (`#scenarios`) and Attack Graph (`#graph`) render `TC-10` (and other enabled scenarios if local cache/model artifacts are present).
- Cytoscape.js renders the directed attack graph (`EV_01`–`EV_08` connected, `EV_09` isolated).
- AI Explanation (`#ai-explanation`) displays Groq-grounded analysis (if `GROQ_API_KEY` is configured) or deterministic fallback analysis.

## How to Stop Services
- In the backend terminal: Press `Ctrl + C`
- In the frontend terminal: Press `Ctrl + C` or `q` + `Enter`
