# System Architecture — VATTARAM AgriVoice

## 1. Architectural Overview

VATTARAM AgriVoice uses a decoupled client-server architecture separating a TypeScript single-page application (`frontend/`) from a Python FastAPI service (`backend/`), backed by Supabase PostgreSQL/Auth/Storage (Phase 3+) and OpenRouter AI inference (Phase 6+).

```text
┌──────────────────────────────────────────────────────────┐
│                  Frontend (React + Vite)                 │
│  React Router · Tailwind CSS · shadcn/ui · Framer Motion │
│  Web Speech API (ta-IN) & SpeechSynthesis (Phase 7)      │
└────────────────────────────┬─────────────────────────────┘
                             │ HTTPS / JSON (/api/v1)
                             ▼
┌──────────────────────────────────────────────────────────┐
│                 Backend (FastAPI, Python)                │
│  Config (pydantic-settings) · CORS · Error Envelope      │
│  Auth Validation · Vocabulary Engine · AI Orchestration  │
└──────────────┬───────────────────────────┬───────────────┘
               │ (Phase 3+)                │ (Phase 6+)
               ▼                           ▼
┌────────────────────────────┐  ┌──────────────────────────┐
│  Supabase (Postgres, Auth, │  │  OpenRouter API (HTTPX)  │
│  Storage, RLS Policies)    │  │  Server-side API Key     │
└────────────────────────────┘  └──────────────────────────┘
```

## 2. Technology Stack & Boundaries

| Layer | Technologies | Architectural Responsibility |
| --- | --- | --- |
| **Frontend** | React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Lucide React, Framer Motion, React Router DOM | Bilingual UI, role dashboards, Web Speech recognition/playback, client validation. No secrets stored client-side. |
| **Backend** | Python 3.12+, FastAPI, Pydantic, pydantic-settings, HTTPX | Token & role verification, Tamil normalization & vocabulary matching, OpenRouter proxy, structured error envelopes. |
| **Database & Auth** | Supabase PostgreSQL, Supabase Auth, Supabase Storage, Row Level Security | Authoritative storage for regional vocabulary, contributions, audit logs, agricultural knowledge, and user profiles (Phase 3+). |
| **AI Layer** | OpenRouter API via server-side HTTPX | Grounded Tamil/English agricultural assistance using verified vocabulary and reviewed knowledge (Phase 6+). |

## 3. Phase 1 Implemented Components

- **Frontend (`frontend/`)**:
  - `src/styles/globals.css`: Tailwind CSS v4 + VATTARAM semantic CSS variables and font stacks (`Outfit`, `Geist`, `Geist Mono`, `Noto Sans Tamil`).
  - `src/utils/cn.ts` & `src/utils/env.ts`: Tailwind class merging and typed public `VITE_*` config access.
  - `src/services/apiClient.ts` & `src/services/healthService.ts`: Typed fetch client with `AbortController` timeout and structured backend error parsing.
  - `src/layouts/RootLayout.tsx`, `src/components/common/BrandMark.tsx`, `src/pages/public/FoundationStatusPage.tsx`, `src/routes/AppRouter.tsx`: Minimal foundation shell verifying routing, Framer Motion, shadcn/ui components, Tamil glyph rendering, and live backend health integration.
- **Backend (`backend/`)**:
  - `app/core/config.py`: `Settings` via `pydantic-settings` loading optional `.env` from project root and `backend/.env`.
  - `app/core/errors.py`: Request ID injection (`X-Request-ID`) and unified JSON error handlers (`AppException`, `HTTPException`, `RequestValidationError`, unhandled `Exception`).
  - `app/core/logging.py`: Safe logging configuration.
  - `app/api/router.py` & `app/api/routes/health.py`: `/api/v1/health` route delegating to `app/services/health_service.py`.
  - `app/main.py`: FastAPI factory (`create_app`) configuring CORS from environment-based `CORS_ORIGINS`.

## 4. Folder Structure Note

The workspace `d:\Documents\Vattaram` was empty on project initialization, so the complete repository was created inside `d:\Documents\Vattaram\vattaram-agrivoice\`, matching the reference structure. Additionally, `frontend/src/components/ui/` was included for `shadcn/ui` primitives as configured in `frontend/components.json`, and `frontend/.env.example` / `backend/.env.example` accompany the root `.env.example` so each service can run independently.
