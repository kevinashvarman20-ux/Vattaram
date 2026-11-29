# VATTARAM AgriVoice

**Speak Local. Connect Agriculture.**

VATTARAM AgriVoice is an AI-powered, voice-first agricultural vocabulary and farmer assistance platform built initially for farmers in Tamil Nadu. It connects regional and colloquial Tamil expressions with verified standardized agricultural products, trusted cultivation guidance, and expert review across three role-based workspaces: **Farmer**, **Administrator**, and **Agricultural Expert**.

---

## Problem Statement

Farmers across different districts in Tamil Nadu use distinct regional and colloquial terms for the same agricultural produce (for example, `மல்லாட்டை`, `மணிலா`, `நிலக்கடலை`, and `கச்சான்` for Groundnut / `வேர்க்கடலை`). Conventional digital platforms rely strictly on single standardized names, making it difficult for farmers to discover relevant crop guidance or interact naturally by voice in Tamil.

## Project Objectives

- Enable **voice-first Tamil and English crop identification** and assistance using browser Web Speech API and `SpeechSynthesis`.
- Normalize regional and colloquial Tamil queries without inventing unverified district mappings.
- Separate **verified vocabulary** from **pending farmer contributions** until reviewed by agricultural experts or administrators.
- Provide grounded, bilingual agricultural knowledge backed by published guidance and expert referral escalation.
- Enforce privacy, server-side role-based access control (RBAC), Supabase Row Level Security (RLS), and explicit storage consent (`consent_to_store`).

## Key Features

- **Tamil Voice Assistant (`ta-IN` / `en-IN`):** Browser speech recognition, live interim transcription, Play/Pause/Resume/Stop `SpeechSynthesis` controls, manual text fallback, and opt-in foreground `"Hey Vattaram"` wake-word activation.
- **Regional Vocabulary & Crop Identification:** Tamil Unicode normalization (`NFC`), stem matching, ambiguous match clarification prompts, and transparent separation of verified vs. pending terms.
- **Farmer Contributions & Verification Queue:** Authenticated regional term submissions (`status = 'pending'`, nullable `district_id`) reviewed by Experts and Admins with full verification and audit logs.
- **Grounded AI Intelligence:** Server-side OpenRouter integration with configurable free models, fallback switching, anti-fabrication prompts, published-only citations, and automatic high-risk referral flagging.
- **Role-Based Portals & Bilingual UI:** 100% EN/TA (`i18next`) interface with protected Farmer, Expert, and Admin workspaces.

## Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, Lucide React, Framer Motion, React Router DOM, `i18next`, Web Speech API & `SpeechSynthesis`
- **Backend:** Python 3.12 (`win_amd64` on Windows), FastAPI, Pydantic, HTTPX, PyJWT
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS)
- **AI Gateway:** OpenRouter API (server-side only, configurable model chain + fallbacks)

## Architecture Overview

1. **Client (`frontend/`):** Renders responsive Public, Farmer, Expert, and Admin routes over React Router (`vercel.json`), handles browser-only speech capture/playback (`ta-IN`/`en-IN`), and attaches Supabase JWT access tokens to FastAPI calls without exposing service-role or OpenRouter keys.
2. **API & AI Orchestration (`backend/`):** FastAPI verifies `ES256`/`HS256` Supabase JWTs server-side, enforces DB-authoritative roles (`farmer`, `expert`, `admin`), runs Tamil normalization and grounded matching against Supabase, invokes OpenRouter server-side, and enforces consent before saving text conversation turns.
3. **Database & Security (`database/`):** 11 PostgreSQL tables protected by RLS policies, signup role triggers (`farmer` default), role-escalation protection, and consent triggers.

See [Architecture Overview](docs/ARCHITECTURE.md) for the full design breakdown.

---

## Project Structure

```text
vattaram-agrivoice/
├── frontend/                   # React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── auth/           # ProtectedRoute role guards
│   │   │   ├── charts/
│   │   │   ├── common/
│   │   │   ├── dashboard/
│   │   │   ├── forms/
│   │   │   ├── navigation/
│   │   │   ├── ui/             # shadcn/ui primitives
│   │   │   └── voice/          # VoiceOrb and speech state UI
│   │   ├── pages/
│   │   │   ├── public/
│   │   │   ├── farmer/
│   │   │   ├── admin/
│   │   │   ├── expert/
│   │   │   └── auth/
│   │   ├── layouts/
│   │   ├── dashboards/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── contexts/
│   │   ├── i18n/locales/{en,ta}/
│   │   ├── routes/
│   │   ├── types/
│   │   ├── utils/
│   │   └── styles/
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── backend/                    # Python 3.12+ + FastAPI + Pydantic
│   ├── app/
│   │   ├── api/routes/
│   │   ├── core/
│   │   ├── database/repositories/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── utils/
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   └── requirements.txt
├── database/
│   ├── migrations/             # Supabase PostgreSQL schema & RLS policies
│   └── seed/                   # Pilot districts, Groundnut, and 7 pending expressions
├── docs/                       # Architecture, API, schema, progress, testing & QA reports
├── .env.example
├── .gitignore
├── render.yaml
└── README.md
```

---

## Prerequisites

- **Node.js** 20+ and **npm**
- **Python** 3.12+ (`win_amd64` standard CPython on Windows; avoid MSYS2 MinGW `python` when creating `.venv`)

---

## Quick Start (Local Development)

Frontend and backend are independently executable. External Supabase and OpenRouter credentials are **not required** for Phase 1 health checks and startup.

### 1. Environment Templates (Optional for Phase 1)

Copy the example files if you want local overrides:

```powershell
# PowerShell (from vattaram-agrivoice/)
Copy-Item frontend\.env.example frontend\.env
Copy-Item backend\.env.example backend\.env
```

> **Security Note:** Never place `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, or any private key inside `frontend/.env` or `VITE_*` variables.

### 2. Backend Setup & Run (FastAPI)

Create and activate the Python virtual environment inside `backend/`, install dependencies, and start the server from the `vattaram-agrivoice/` root directory:

#### Windows (PowerShell)

```powershell
cd d:\Documents\Vattaram\vattaram-agrivoice\backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip setuptools wheel
python -m pip install -r requirements.txt

cd ..
uvicorn app.main:app --reload --app-dir backend
```

> **Windows Note:** Use `py -3.12 -m venv .venv` (standard CPython `win_amd64`) rather than bare `python -m venv .venv` if MSYS2 MinGW Python (`C:\msys64\mingw64\bin\python.exe`) appears earlier in your `PATH`, because `mingw_x86_64` lacks PyPI binary wheels for `pydantic-core`.

#### macOS / Linux

```bash
cd vattaram-agrivoice/backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt

cd ..
uvicorn app.main:app --reload --app-dir backend
```

The backend runs at `http://127.0.0.1:8000` with interactive Swagger docs at `http://127.0.0.1:8000/docs` and health checks at `GET http://127.0.0.1:8000/health` and `GET http://127.0.0.1:8000/api/v1/health`.

### 3. Frontend Setup & Run (React + Vite)

In a separate terminal:

```powershell
cd d:\Documents\Vattaram\vattaram-agrivoice\frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

### 4. Database Setup (Supabase)

Run the SQL scripts in your Supabase SQL Editor in the following order:

1. `database/migrations/001_initial_schema.sql` — Creates all 11 tables and constraints.
2. `database/migrations/002_rls_and_triggers.sql` — Enables Row Level Security on all 11 tables and installs signup/role/consent triggers.
3. `database/seed/001_pilot_data.sql` — Seeds 3 Tamil Nadu pilot districts, standardized `Groundnut` (`வேர்க்கடலை`), and 7 `pending` expressions (`district_id = NULL`).

---

## Verification & Testing Commands

### Frontend

```powershell
cd d:\Documents\Vattaram\vattaram-agrivoice\frontend
npm test
npm run typecheck
npm run lint
npm run build
```

### Backend

```powershell
cd d:\Documents\Vattaram\vattaram-agrivoice\backend
.\.venv\Scripts\pytest.exe -v
```

---

## Documentation Index

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Implementation Plan](docs/IMPLEMENTATION_PLAN.md)
- [Development Progress](docs/DEVELOPMENT_PROGRESS.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema Plan](docs/DATABASE_SCHEMA.md)
- [Testing Guide](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Phase 8 GitHub Integration Report](docs/PHASE_8_GITHUB_REPORT.md)
