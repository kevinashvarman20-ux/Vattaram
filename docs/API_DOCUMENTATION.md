# API Documentation — VATTARAM AgriVoice

- **Base URL (Local):** `http://127.0.0.1:8000`
- **API Prefixes:** `/api/v1` (canonical versioned prefix) and `/api` (Phase 3 route alias)
- **Interactive Docs (Swagger UI):** `/docs`
- **OpenAPI Spec:** `/api/v1/openapi.json`

---

## Implemented Endpoints

### Health (`Phase 1`)
- `GET /` — Service summary links.
- `GET /health` and `GET /api/v1/health` (`GET /api/health`) — Returns service metadata and configuration readiness (`database_status` is `"not_initialized"` when unconfigured, `"configured_not_verified"` when env keys exist).

### Authentication & Profiles (`Phase 3` & `Phase 6`)
- `GET /api/v1/auth/me` (`GET /api/auth/me`) — Requires `Authorization: Bearer <token>`. Validates Supabase token server-side and returns profile + authoritative DB `role`.
- `GET /api/v1/profiles/me` (`GET /api/profiles/me`) — Returns authenticated user's profile.
- `PUT /api/v1/profiles/me` (`PUT /api/profiles/me`) — Updates permitted profile fields (`full_name`, `phone`, `district_id`, `preferred_language`, `speech_language`). Rejects any `role` field (`422`).
- `GET /api/v1/profiles/farmers` (`GET /api/profiles/farmers`) — **Admin only (`403` for farmer/expert)**. Lists registered farmer profile summaries with masked phone numbers.

### Districts & Products (`Phase 3`)
- `GET /api/v1/districts` (`GET /api/districts`) — Lists active Tamil Nadu pilot districts.
- `GET /api/v1/products` (`GET /api/products`) — Lists active standardized products (optional `?category=` filter).
- `GET /api/v1/products/{product_id}` (`GET /api/products/{product_id}`) — Fetches single product details.
- `POST /api/v1/products` (`POST /api/products`) — **Admin only (`403` for farmer/expert)**. Creates standardized product + `audit_logs` record.
- `PUT /api/v1/products/{product_id}` (`PUT /api/products/{product_id}`) — **Admin only**. Updates standardized product + `audit_logs` record.
- `GET /api/v1/products/{product_id}/names` (`GET /api/products/{product_id}/names`) — Lists verified (or staff-visible unverified via `?include_unverified=true`) regional names for the given standardized product.

### Regional Vocabulary (`Phase 3` & `Phase 6`)
- `GET /api/v1/vocabulary` (`GET /api/vocabulary`) — Lists regional names. Public and farmer callers receive **verified** records only. Experts/Admins may pass `?include_unverified=true`.
- `GET /api/v1/vocabulary/search?q=...` (`GET /api/vocabulary/search`) — Normalizes Tamil Unicode (`NFC`) query and searches regional expressions (verified-only for public/farmers).
- `GET /api/v1/vocabulary/{vocabulary_id}` (`GET /api/vocabulary/{vocabulary_id}`) — Fetches vocabulary record (`404` if unverified and caller is not Expert/Admin).
- `PATCH /api/v1/vocabulary/{vocabulary_id}/status` (`PATCH /api/vocabulary/{vocabulary_id}/status`) — **Expert / Admin only**. Updates regional vocabulary verification status without inventing district associations.

### Farmer Contributions (`Phase 3`)
- `POST /api/v1/contributions` (`POST /api/contributions`) — Authenticated submission; forces `farmer_id` from token, `status = 'pending'`, and preserves nullable `district_id`.
- `GET /api/v1/contributions/me` (`GET /api/contributions/me`) — Returns only the caller's own submissions.

### Expert & Admin Verification (`Phase 3` & `Phase 6`)
- `GET /api/v1/verification/pending` (`GET /api/verification/pending`) — **Expert / Admin only**. Lists `pending` and `clarification_required` submissions.
- `GET /api/v1/verification/history` (`GET /api/verification/history`) — **Expert / Admin only**. Lists past verification log decisions with expression and product metadata.
- `POST /api/v1/verification/{contribution_id}/approve` — **Expert / Admin only** (blocks self-review). Marks verified, upserts verified `regional_names`, writes `verification_logs` and `audit_logs`.
- `POST /api/v1/verification/{contribution_id}/reject` — **Expert / Admin only**. Requires non-empty `notes`, updates status, writes audit logs.
- `POST /api/v1/verification/{contribution_id}/request-clarification` — **Expert / Admin only**. Requires `notes`, transitions status to `clarification_required`.

### Agricultural Knowledge & Referrals (`Phase 3`, `Phase 4` & `Phase 6`)
- `GET /api/v1/knowledge` (`GET /api/knowledge`) — Returns `published` guidance for public/farmers (`?category=` and `?q=` Tamil/English search supported; `?include_unpublished=true` allowed for Expert/Admin).
- `GET /api/v1/knowledge/{knowledge_id}` — Returns article details (`404` if unpublished for non-staff).
- `POST /api/v1/knowledge` (`POST /api/knowledge`) — **Expert / Admin only (`201 Created`)**. Creates a bilingual agricultural knowledge article.
- `PUT /api/v1/knowledge/{knowledge_id}` (`PUT /api/knowledge/{knowledge_id}`) — **Expert / Admin only**. Updates an agricultural knowledge article or transitions its review status.
- `POST /api/v1/referrals` (`POST /api/referrals`) — Authenticated farmer query escalation (`status = 'open'`).
- `GET /api/v1/referrals/me` (`GET /api/referrals/me`) — Lists only the authenticated farmer's own referrals.
- `GET /api/v1/referrals` (`GET /api/referrals`) — **Expert / Admin only**. Lists all farmer referrals for Expert and Admin review.
- `POST /api/v1/referrals/{referral_id}/respond` (`POST /api/referrals/{referral_id}/respond`) — **Expert / Admin only**. Records expert/administrator response on a referral.

### AI Intelligence & Consented Conversations (`Phase 4` & `Phase 6`)
- `POST /api/v1/assistant/identify` (`POST /api/assistant/identify`) — Normalizes Tamil/colloquial or English queries (`tamil_normalizer.py`) and matches against live Supabase `products` and `regional_names`. Strictly distinguishes `verified`, `pending_verification`, `ambiguous`, and `unknown`, lists verified vs pending alternatives separately, never invents district links, and flags `offer_contribution = true` on unknown terms.
- `POST /api/v1/assistant/chat` (`POST /api/assistant/chat`) — Executes bilingual (`ta`/`en`) AI orchestration: `ProductMatcherService` -> `KnowledgeService` (published-only citations + high-risk dosage/disease expert referral check) -> `ContextService` (PII-free context) -> `PromptService` (anti-fabrication rules) -> `OpenRouterAIService` (configurable model + fallback models + retries/timeout) -> `ResponseValidator` (honest DB-grounded fallback if OpenRouter is unconfigured or errors). Persists text turns ONLY when authenticated AND `consent_to_store = true` (never stores raw audio).
- `POST /api/v1/conversations` (`POST /api/conversations`) — Creates a conversation session for the authenticated farmer with explicit `consent_to_store`.
- `GET /api/v1/conversations` (`GET /api/conversations`) — Lists only owned sessions where `consent_to_store = true`.
- `GET /api/v1/conversations/consented` (`GET /api/conversations/consented`) — **Admin only (`403` for farmer/expert)**. Returns anonymized consented conversation session metadata.
- `GET /api/v1/conversations/{session_id}/messages` — Returns text messages only for the session owner and only when `consent_to_store = true` (`403 CONSENT_REQUIRED` otherwise).
- `PATCH /api/v1/conversations/{session_id}/consent` — Updates `consent_to_store` on an owned conversation session.

### Browser Voice Client Integration (`Phase 5` — Client-Side Only, No Audio Upload)
- Speech recognition (`ta-IN` / `en-IN`) runs strictly in the user's browser via Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) inside `useSpeechRecognition` and `useWakeWordSession`.
- Recognized text transcripts (never raw audio recordings or binary streams) are submitted as plain text `query` strings to existing Phase 4 endpoints: `POST /api/v1/assistant/chat` and `POST /api/v1/assistant/identify`.
- Text-to-speech output runs client-side via browser `window.speechSynthesis`, selecting `ta-IN`/`ta` voices when present without interrupting the user unexpectedly (`autoPlaySpeech` defaults to `false`).

---

## Standard Error Envelope

All errors return `{ "success": false, "error": { "code", "message", "details", "request_id", "timestamp" } }` with `X-Request-ID`. When Supabase credentials are not configured in `.env`, database routes return HTTP `503` (`DATABASE_NOT_CONFIGURED`) instead of fabricating records.
