# Database Schema & Supabase Architecture — VATTARAM AgriVoice

> **Deployment Status:** SQL migrations, triggers, RLS policies, and seed scripts have been deployed to the configured Supabase project (`clvzzvoabbwmbntmaplf.supabase.co`) and verified live for all 11 tables, seed records, triggers, and RLS enforcement.

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    DISTRICTS ||--o{ PROFILES : "assigned_district"
    DISTRICTS ||--o{ REGIONAL_NAMES : "nullable_district_context"
    DISTRICTS ||--o{ VOCABULARY_CONTRIBUTIONS : "nullable_district_context"
    DISTRICTS ||--o{ EXPERT_REFERRALS : "district_context"

    PROFILES ||--o{ VOCABULARY_CONTRIBUTIONS : "submits"
    PROFILES ||--o{ VERIFICATION_LOGS : "reviews"
    PROFILES ||--o{ EXPERT_REFERRALS : "creates_or_answers"
    PROFILES ||--o{ CONVERSATION_SESSIONS : "owns"
    PROFILES ||--o{ AUDIT_LOGS : "actor"

    PRODUCTS ||--o{ REGIONAL_NAMES : "has_many_expressions"
    PRODUCTS ||--o{ VOCABULARY_CONTRIBUTIONS : "target_product"

    VOCABULARY_CONTRIBUTIONS ||--o{ VERIFICATION_LOGS : "audit_trail"
    REGIONAL_NAMES ||--o{ VERIFICATION_LOGS : "audit_trail"

    CONVERSATION_SESSIONS ||--o{ CONVERSATION_MESSAGES : "contains_when_consented"
```

---

## 2. Tables & Relationships ([001_initial_schema.sql](file:///d:/Documents/Vattaram/vattaram-agrivoice/database/migrations/001_initial_schema.sql))

1. **`districts`**: Pilot Tamil Nadu districts (`id`, `name`, `name_ta`, `state`, `is_active`, `created_at`). Seeded with `Tirunelveli`, `Thanjavur`, `Coimbatore`.
2. **`profiles`**: References `auth.users(id)` (`ON DELETE CASCADE`). Stores `full_name`, `phone`, `email`, `role` (`farmer | admin | expert`), `district_id` (nullable FK), `preferred_language` (`ta | en`), `speech_language` (`ta-IN | en-IN`), `is_active`, `created_at`, `updated_at`.
3. **`products`**: Standardized agricultural crops (`id`, `code`, `standard_name_en`, `standard_name_ta`, `category`, `description_en`, `description_ta`, `image_url`, `is_active`, `created_at`, `updated_at`) with trigram GIN indexes.
4. **`regional_names`**: One-to-many expressions per product (`id`, `product_id`, nullable `district_id`, `expression`, `normalized_expression`, `language`, `expression_type`, `verification_status`, `source`, `is_seed_data`, `created_by`, `verified_by`, `verification_notes`, `created_at`, `updated_at`). Unique index prevents duplicate `(product_id, normalized_expression, COALESCE(district_id, zero_uuid))`.
5. **`vocabulary_contributions`**: Farmer-submitted local terms (`id`, `farmer_id`, `expression`, `normalized_expression`, `product_id`, nullable `district_id`, `language`, `description`, `status`, `reviewer_id`, `reviewer_notes`, `submitted_at`, `reviewed_at`).
6. **`verification_logs`**: Immutable audit history (`id`, `regional_name_id`, `contribution_id`, `reviewer_id`, `previous_status`, `new_status`, `notes`, `created_at`) requiring at least one target FK.
7. **`agricultural_knowledge`**: Bilingual guidance (`id`, `title_en`, `title_ta`, `content_en`, `content_ta`, `category`, `source_name`, `source_url`, `review_status`, `created_by`, `reviewed_by`, `published_at`, `created_at`, `updated_at`).
8. **`expert_referrals`**: Escalated farmer questions (`id`, `farmer_id`, `expert_id`, `query`, `category`, `district_id`, `priority`, `status`, `expert_response`, `created_at`, `resolved_at`).
9. **`conversation_sessions`** & **`conversation_messages`**: Consent-gated text conversation storage (`consent_to_store`). Raw audio is never stored.
10. **`audit_logs`**: Platform-wide administrative and verification action log (`user_id`, `action`, `entity_type`, `entity_id`, `details`, `created_at`).

---

## 3. Row Level Security & Triggers ([002_rls_and_triggers.sql](file:///d:/Documents/Vattaram/vattaram-agrivoice/database/migrations/002_rls_and_triggers.sql))

- **Signup & Role Escalation Protection:**
  - `on_auth_user_created` (`handle_new_user`) provisions a `profiles` row with `role = 'farmer'` regardless of client metadata.
  - `trg_profiles_role_guard` (`prevent_self_role_escalation`) blocks non-admin updates to `profiles.role`.
  - `current_user_role()` uses `SECURITY DEFINER` (`STABLE`) to resolve `profiles.role` without RLS recursion.
- **Role Policies (RLS Enabled on all 11 tables):**
  - **Public / Farmer:** Read active `districts` and `products`; read `regional_names` ONLY where `verification_status = 'verified'`; read `agricultural_knowledge` ONLY where `review_status = 'published'`; insert `vocabulary_contributions` ONLY as `status = 'pending'` owned by `auth.uid()`; read own contributions, referrals, profile, and consented conversation records.
  - **Agricultural Expert:** Read all `regional_names` and pending/clarification contributions; approve/reject/request clarification and append `verification_logs`; author/review `agricultural_knowledge`; answer open/assigned `expert_referrals`.
  - **Administrator:** Full management over `districts`, `products`, `profiles`, `regional_names`, `agricultural_knowledge`, `audit_logs`, and consented conversations.
- **Consent Enforcement:** `trg_enforce_conversation_consent` and RLS `WITH CHECK` policies reject inserting into `conversation_messages` unless the parent session has `consent_to_store = TRUE`.

---

## 4. Groundnut Seed Data ([001_pilot_data.sql](file:///d:/Documents/Vattaram/vattaram-agrivoice/database/seed/001_pilot_data.sql))

- Seeds `Tirunelveli`, `Thanjavur`, and `Coimbatore` in `districts`.
- Seeds `Groundnut` (`வேர்க்கடலை`, `oilseed_crop`) in `products`.
- Seeds all 7 Tamil expressions (`வேர்க்கடலை`, `நிலக்கடலை`, `மல்லாட்டை`, `மல்லாக்கொட்டை`, `மணிலாக்கொட்டை`, `கடலைக்காய்`, `கச்சான்`) with `verification_status = 'pending'`, `district_id = NULL`, and `is_seed_data = TRUE`.

---

## 5. Supabase Setup Instructions

1. Create a Supabase project and copy your **Project URL**, **Anon Key**, and **Service Role Key**.
2. Open the Supabase **SQL Editor** and run in order:
   1. [001_initial_schema.sql](file:///d:/Documents/Vattaram/vattaram-agrivoice/database/migrations/001_initial_schema.sql)
   2. [002_rls_and_triggers.sql](file:///d:/Documents/Vattaram/vattaram-agrivoice/database/migrations/002_rls_and_triggers.sql)
   3. [001_pilot_data.sql](file:///d:/Documents/Vattaram/vattaram-agrivoice/database/seed/001_pilot_data.sql)
3. Configure `backend/.env` (from `backend/.env.example`) with `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and optionally `SUPABASE_JWT_SECRET`.
4. Configure `frontend/.env` (from `frontend/.env.example`) with `VITE_API_BASE_URL` and public `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` only. **Never** add `SUPABASE_SERVICE_ROLE_KEY` to `frontend/.env`.
5. To provision your first Admin or Expert account, sign up via Supabase Auth and promote that user's `profiles.role` inside the Supabase SQL Editor (`UPDATE public.profiles SET role = 'admin' WHERE email = '...';`).
