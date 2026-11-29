# Testing & Verification — VATTARAM AgriVoice

## Automated Test Suites

### Backend (`backend/.venv/Scripts/pytest.exe -v`)

1. **`tests/test_health.py` (Phase 1):**
   - Health endpoint returns `200 OK` without Supabase/OpenRouter credentials.
   - Unknown routes return structured JSON `ErrorResponse`.
   - CORS permits configured Vite origins.
   - `AppException` and unhandled errors serialize safely without leaking tracebacks.
2. **`tests/test_phase3_api_and_security.py` (Phase 3):**
   - Unconfigured database returns honest `503 DATABASE_NOT_CONFIGURED`.
   - Unauthorized and malformed Bearer requests return `401`.
   - Auto-provisioned signup profiles default strictly to `farmer`; expert/farmer attempts to escalate `role` via `PUT /profiles/me` fail (`422`).
   - Districts and Groundnut products retrieve cleanly; product mutations are restricted to `admin` (`403` for farmer/expert).
   - Unverified (`pending`) regional expressions are hidden from public and farmer queries (`GET /vocabulary`, `/search`, `/{id}`) and remain `district_id = None`.
   - Farmer contributions enforce `status = 'pending'`, preserve nullable `district_id`, and isolate private history per farmer.
   - Farmers cannot access pending review queues or approve contributions (`403`); self-review is blocked; expert approval writes `verification_logs` and `audit_logs`.
   - Unpublished knowledge drafts are hidden from public/farmer access.
   - Conversation message writes require `consent_to_store = True` (`403 CONSENT_REQUIRED` otherwise).
   - SQL migration & seed files assert all 11 tables, RLS enabled on all 11 tables, triggers, districts, and 7 pending Groundnut expressions.
3. **`tests/test_phase4_ai_and_intelligence.py` (Phase 4):**
   - Tamil Unicode normalization, inflection stem tokenization, language detection, and agricultural intent classification.
   - `ProductMatcherService` strictly distinguishes `pending_verification`, `verified`, `ambiguous`, and `unknown` (with `offer_contribution=True`) without inventing district associations.
   - `KnowledgeService.retrieve_relevant` and `GET /api/v1/knowledge?q=` return only `published` entries and flag high-risk pesticide dosage/disease queries for expert referral.
   - `OpenRouterAIService` handles unconfigured keys (`not_configured`), mocked `200 OK`, mocked `429` model fallback switching, timeout (`fallback_after_error`), and `503` failures gracefully.
   - `/api/v1/assistant/identify`, `/api/v1/assistant/chat`, and `/api/v1/conversations` enforce authentication + explicit `consent_to_store=True` persistence, session ownership (`404` for other farmers), and consent revocation (`403` on message reads).

4. **`tests/test_phase6_integration_and_e2e.py` (Phase 6):**
   - Full end-to-end backend workflow across Farmer, Expert, and Admin roles (product creation, contribution -> approval -> verification history -> searchable vocabulary, knowledge publishing, referral submission -> expert response, admin farmer masking, admin consented conversation inspection, and role-guard `403` enforcement).
   - Verifies strict privacy and anti-fabrication guarantees across newly integrated staff endpoints.

> **Live vs Mocked Test Summary (Phase 7 Localhost & Cloud QA):**
> - **Automated CI suites** (`pytest` and `vitest`) use `FakeDatabaseRepository`, `FakeTokenVerifier`, mocked `httpx.MockTransport`, and `jsdom` mocks for offline reproducibility (`20` backend tests including timeout-switch and root `/health` coverage; `11` frontend Vitest tests; `0` TypeScript/ESLint errors).
> - **Live Localhost + Supabase E2E verification (`http://127.0.0.1:8000` + `http://localhost:5173`):** Confirmed `GET /health`, `GET /api/v1/health`, `GET /docs`, invalid UUID `422 INVALID_IDENTIFIER` with `X-Request-ID` + HTTP/1.1 keep-alive stability, `PUT /api/v1/profiles/me` (`422` on `"dist-tirunelveli"`, `200` on real district UUID), live `POST /api/v1/assistant/chat` Tamil (`12.83s`) and English (`9.05s`) OpenRouter `:free` responses, consented session storage (`2` saved messages), `POST /api/v1/contributions` (`201`), and clean test-user/row deletion.
> - **Live Chrome DevTools Status:** Automated Chrome DevTools connection remained blocked without `DevToolsActivePort` (`chrome://inspect/#remote-debugging`); interactive browser rendering and host Web Speech mic/TTS should be verified directly in Chrome at `http://localhost:5173`.

### Frontend (`frontend/`)

```powershell
npm test            # Vitest + React Testing Library voice integration suite (jsdom)
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint rules across src/ and tests/
npm run build       # Production Vite bundle build
```

5. **`tests/voiceAssistant.test.tsx` (Phase 5):**
   - `voiceSupport` unit tests: Tamil (`ta-IN` -> `ta`) voice prioritization, missing Tamil voice detection (`hasTamilVoice=false`), `"Hey Vattaram"` / `"ஹே வட்டாரம்"` wake phrase extraction without false positives, and Web Speech error code mapping.
   - `VoiceAssistantPage` integration (mocked Web Speech / `SpeechSynthesis` / API in `jsdom`):
     - Tamil (`ta-IN`) and English (`en-IN`) speech recognition transcript flow without unprompted auto-speech.
     - Microphone permission denial (`not-allowed`) & unsupported browser fallbacks with Retry + auto-focused text input.
     - Tamil `SpeechSynthesis` playback with Play, Pause, Resume, Stop controls + missing Tamil voice notice banner.
     - Live API failure Retry recovery, consented `session_id` reuse on follow-up questions, opt-in foreground `"Hey Vattaram"` wake word, keyboard focus, mobile touch-target assertions (`min-h-[96px]`, `min-h-[48px]`, `min-h-[44px]`), and spoken crop search on `ProductIdentificationPage`.
   - **Mocked vs Real Browser Clarification:** Automated Vitest tests mock browser speech APIs (`SpeechRecognition`, `speechSynthesis`, `getUserMedia`). Real Chrome browser mic permission, host OS `ta-IN` TTS voice presence, and interactive live acoustic capture require manual interactive Chrome testing (automated Chrome DevTools inspection in this session could not connect because Chrome remote debugging was unavailable).
