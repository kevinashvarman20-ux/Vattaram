# Deployment Guide — VATTARAM AgriVoice

## Architecture Stack (Strict)
- **Frontend:** React 19 + Vite + TypeScript -> **Vercel** (`frontend/`, SPA routing configured in [vercel.json](../frontend/vercel.json)).
- **Backend:** Python 3.13 + FastAPI -> **Render** (`backend/`, service blueprint in [render.yaml](../render.yaml)).
- **Database & Auth:** **Supabase PostgreSQL + Supabase Auth** (`database/migrations/` and `database/seed/`).
- **AI Gateway:** **OpenRouter** called exclusively server-side from FastAPI (`backend/app/services/ai_service.py`).

---

## 1. Supabase Database Setup
Run SQL scripts in order inside the Supabase SQL Editor (or Supabase CLI):
1. [001_initial_schema.sql](../database/migrations/001_initial_schema.sql) — Creates all 11 tables and constraints.
2. [002_rls_and_triggers.sql](../database/migrations/002_rls_and_triggers.sql) — Enables Row Level Security on all 11 tables and attaches signup/role-guard/consent triggers.
3. [001_pilot_data.sql](../database/seed/001_pilot_data.sql) — Seeds 3 Tamil Nadu pilot districts, Groundnut (`வேர்க்கடலை`), and 7 `pending` seed expressions with `district_id = NULL`.

> **Admin & Expert Promotion:** Public signups default strictly to `farmer` via `on_auth_user_created`. Initial Expert/Admin accounts must be promoted manually in Supabase SQL Editor (`UPDATE public.profiles SET role = 'admin' WHERE email = '...';`).

---

## 2. Render Backend Deployment (`backend/`)
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check:** `/api/v1/health`
- **Required Server-Side Environment Variables:**
  - `APP_ENV=production`
  - `CORS_ORIGINS=https://<your-vercel-domain>`
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (server-side only, never `VITE_*`)
  - `SUPABASE_JWT_SECRET` (optional fallback; `ES256` tokens verify via Supabase JWKS)
  - `OPENROUTER_API_KEY` (server-side only, never `VITE_*`)
  - `OPENROUTER_MODEL=openrouter/free`
  - `OPENROUTER_FALLBACK_MODELS=nvidia/nemotron-3.5-lightning:free,google/gemma-4-26b-a4b-it:free,google/gemma-4-31b-it:free`
  - `OPENROUTER_SITE_URL=https://<your-vercel-domain>`
  - `OPENROUTER_APP_NAME=VATTARAM AgriVoice`

---

## 3. Vercel Frontend Deployment (`frontend/`)
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Client-Safe Environment Variables ONLY:**
  - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`
  - `VITE_SUPABASE_URL=https://<your-project>.supabase.co`
  - `VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>`

> **HTTPS Requirement for Web Speech API:** Browser microphone access (`SpeechRecognition` / `getUserMedia`) requires HTTPS in production (`localhost` is treated as secure for local development). Ensure both Vercel and Render serve over TLS (`https://`).
