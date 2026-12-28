# JailShield — AI-Powered Prison Voice Intelligence & Real-Time Threat Detection

**Event:** Code for the District – District Innovation Hackathon 2026 (Karnataka Prisons)

> **Core Principle:** AI performs the first contextual screening. A human officer verifies every alert and makes every decision.

## Architecture

- **Backend (`backend/`)**: Python + FastAPI + SQLAlchemy (SQLite by default for local dev, PostgreSQL-ready via `DATABASE_URL`).
  - **Swappable Speech-to-Text (`app/services/stt/`)**: `mock` (offline Kannada-English codemix demo) or `sarvam` (`saaras:v4`, `kn-IN`, `codemix`, diarization).
  - **Swappable Threat Analyzer (`app/services/llm/`)**: `mock` (context-aware demo distinguishing cricket `"we will finish them"` from escape/violence plans) or `openai_compatible` (JSON output + quote verification).
  - **Audio Pipeline (`app/services/audio.py` & `pipeline.py`)**: SHA-256 tamper hash, ffmpeg 16 kHz conversion, privileged/lawyer number exclusion, background status tracking (`uploaded` → `transcribing` → `analysing` → `done`/`failed`).
  - **Real-Time WebSockets (`app/api/routes/live.py`)**: `/ws/alerts` and `/ws/live/{call_id}` with rolling 90s context window and simulated call demo.
- **Frontend (`frontend/`)**: React + TypeScript + Vite + Tailwind CSS.
  - Role-based login (`officer`, `supervisor`, `admin`)
  - Central Command Dashboard (KPIs, Priority Alert Queue, Officer Feedback Accuracy, Audit Logs)
  - Recorded Audio Upload, Search, Audio Player with click-to-seek timestamps, Speaker label correction, and Correct/False Alert feedback
  - Live Call Monitoring with WebSocket stream & Simulated Call Demo
  - Administration & Privileged Lawyer Number Exclusions

## Quick Start

### 1. Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs: http://127.0.0.1:8000/docs

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

### Demo Credentials
- **Officer:** `officer` / `officer123`
- **Supervisor:** `supervisor` / `supervisor123`
- **Admin:** `admin` / `admin123`

### Switching to Live Sarvam STT & LLM
Copy `.env.example` to `backend/.env` and set:
```env
STT_PROVIDER=sarvam
SARVAM_API_KEY=your_key
LLM_PROVIDER=openai_compatible
LLM_API_KEY=your_key
```
