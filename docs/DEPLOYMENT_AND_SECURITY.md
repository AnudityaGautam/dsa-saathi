# DSA Saathi — Deployment & Security Guide (Windows + Production)

## 1. Windows Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- Optional: `g++` (MinGW) for local C++ execution, JDK (`javac` + `java`) for local Java execution.

### Step 1: Isolated Code Executor (Port 8001)
```powershell
cd executor
..\backend\.venv\Scripts\python.exe server.py
```

### Step 2: Backend API (Port 8000)
```powershell
cd backend
.\.venv\Scripts\python.exe scripts\seed_and_validate.py
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```

### Step 3: Frontend App (Port 3000)
```powershell
cd frontend
npm run dev
```

## 2. Database Migrations (PostgreSQL / Supabase)
1. Set `DATABASE_URL` in `backend/.env` (e.g. `postgresql+psycopg://postgres:password@localhost:5432/dsasaathi`).
2. Run `alembic upgrade head` from `backend/` (or let SQLAlchemy `Base.metadata.create_all` initialize tables on first boot).

## 3. Configuring SAATHI AI
Set `AI_PROVIDER` in `backend/.env` to one of:
- `gemini` (requires `GEMINI_API_KEY`)
- `openai` (requires `OPENAI_API_KEY`)
- `anthropic` (requires `ANTHROPIC_API_KEY`)
- `ollama` (requires local Ollama at `OLLAMA_BASE_URL`)
- `fallback` (default offline mentor mode using verified question hints and actual execution output)

## 4. Configuring Judge0 CE (Production Sandbox)
For public production deployments, set `EXECUTOR_MODE=judge0`, `JUDGE0_URL`, and `JUDGE0_API_KEY` in `backend/.env`. Never expose the `local_worker` directly to the public internet without container/VM isolation.

## 5. Pre-Deployment Security Checklist
- [x] Passwords hashed with `bcrypt`.
- [x] JWT Bearer authentication with expiration.
- [x] Untrusted student code isolated in separate `executor` service / Judge0 CE (never executed inside FastAPI).
- [x] Shared secret (`X-Executor-Secret`) required by executor.
- [x] AI provider keys kept strictly server-side (`backend/.env`).
- [x] Per-user daily AI quota (`AI_DAILY_QUOTA`).
- [x] Role-based access control (`require_admin`) on `/api/v1/admin/*`.
- [x] `.env` excluded via `.gitignore`; `.env.example` uses placeholders only.
- [ ] Before public launch: Rotate `SECRET_KEY` and `EXECUTOR_SHARED_SECRET`, enable HTTPS/TLS, and switch `DATABASE_URL` to PostgreSQL with RLS.
