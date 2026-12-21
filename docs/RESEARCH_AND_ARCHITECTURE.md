# DSA Saathi — Research & Architecture Report

## 1. Initial Project Inspection
- **Workspace**: `dsasaathi` (initialized from a clean directory).
- **Detected Environment (Windows)**:
  - Node.js `v26.15.1` / npm `11.21.3`
  - Python `3.11.9`
  - Git `2.56.1`
  - C++ compiler (`g++` via MinGW) available; Java runtime (`java`) available (`javac` not installed locally); Docker not installed locally.
- **Implication for Architecture**:
  - Local development must run smoothly without requiring Docker (FastAPI + SQLite/PostgreSQL + isolated local executor worker on a separate port), while shipping production-ready `docker-compose.yml` configurations for PostgreSQL, Redis, and Judge0 CE.

## 2. Platform & Pedagogical Research Synthesis
| Reference | Key Pattern Adopted | How DSA Saathi Improves / Adapts |
|---|---|---|
| **NeetCode / LeetCode** | Topic + Pattern grouping, split coding workspace, multiple approaches | Adds **Understand Mode** (11-stage guided thinking before code) so beginners don't jump straight to memorizing solutions. |
| **VisuAlgo / Brilliant** | Step-by-step visual state transitions & interactive intuition | Embeds synchronized **Dry Run** & dedicated **Algorithm Visualiser** directly linked to the problem's variables and pointers. |
| **Exercism / Cursor** | Mentor feedback & context-aware AI assistance | **SAATHI AI** receives actual execution results, compiler errors, and selected line context; never fabricates test passes. |
| **Linear / Vercel / Raycast** | Crisp charcoal surfaces, violet/cyan accents, keyboard-first UX, zero clutter | Clean dark/light theme system with high readability for long study sessions. |

## 3. Open-Source Stack & License Review
- **Frontend**: Next.js (MIT), React (MIT), TypeScript (Apache-2.0), Tailwind CSS (MIT), `@monaco-editor/react` (MIT), `recharts` (MIT), `lucide-react` (ISC), `framer-motion` (MIT).
- **Backend**: FastAPI (MIT), Pydantic v2 (MIT), SQLAlchemy 2.0 (MIT), Alembic (MIT), `passlib`/`bcrypt` (BSD/Apache-2.0), `PyJWT` (MIT), `httpx` (BSD-3-Clause).
- **Execution Sandbox**: Judge0 Community Edition (GPL-3.0 / AGPL-3.0 self-hosted service via HTTP API) + isolated local subprocess worker (`executor/`) for non-Docker local dev.
- **Testing**: `pytest` (MIT), `vitest` (MIT), `@playwright/test` (Apache-2.0).

## 4. System Architecture
```
+-------------------+       HTTPS / REST       +------------------------+
|   Next.js 15 App  | <----------------------> |   FastAPI Backend      |
|  (React, TS, TW)  |                          |  (Auth, API, AI, SM-2) |
+-------------------+                          +-----------+------------+
                                                           |
                 +-----------------------------------------+-----------------------------------------+
                 |                                         |                                         |
                 v                                         v                                         v
      +---------------------+                   +---------------------+                   +---------------------+
      | PostgreSQL / SQLite |                   |  Isolated Executor  |                   |  SAATHI AI Service  |
      | (SQLAlchemy+Alembic)|                   | (Judge0 CE / Worker)|                   | (Gemini/OpenAI/etc) |
      +---------------------+                   +---------------------+                   +---------------------+
```

## 5. Key Security & Scalability Decisions
1. **No Untrusted Execution in Main Server**: Student code is sent to the isolated `executor` service (or Judge0 CE) with strict wall-clock timeouts, memory/output caps, temp directory isolation, and automatic cleanup.
2. **Provider-Independent AI Layer**: Server-side keys only (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `OLLAMA_BASE_URL`), per-user daily quotas, and deterministic pedagogical fallback when offline.
3. **VS Code Extension-Ready API**: Clean REST endpoints (`/api/v1/questions`, `/api/v1/submissions`, `/api/v1/drafts`, `/api/v1/ai`, `/api/v1/progress`) with JWT Bearer auth.
4. **Pagination & Indexing**: Question library queries are paginated server-side (`page`, `page_size`) with indexed filters on difficulty, topic, and pattern.
