-- ============================================================================
-- VATTARAM AgriVoice — Phase 3 Migration 001: Core Relational Schema
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Shared updated_at timestamp trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- B. districts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.districts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    name_ta TEXT,
    state TEXT NOT NULL DEFAULT 'Tamil Nadu',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_districts_active ON public.districts (is_active, name);

-- ----------------------------------------------------------------------------
-- A. profiles (linked 1:1 with Supabase auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    phone TEXT,
    email TEXT UNIQUE,
    role TEXT NOT NULL DEFAULT 'farmer'
        CHECK (role IN ('farmer', 'admin', 'expert')),
    district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
    preferred_language TEXT NOT NULL DEFAULT 'ta'
        CHECK (preferred_language IN ('ta', 'en')),
    speech_language TEXT NOT NULL DEFAULT 'ta-IN'
        CHECK (speech_language IN ('ta-IN', 'en-IN')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);
CREATE INDEX IF NOT EXISTS idx_profiles_district ON public.profiles (district_id);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- C. products
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE,
    standard_name_en TEXT NOT NULL,
    standard_name_ta TEXT NOT NULL,
    category TEXT NOT NULL
        CHECK (category IN ('oilseed_crop', 'cereal_crop', 'fruit_crop', 'spice_crop', 'pulse_crop', 'vegetable_crop', 'other')),
    description_en TEXT NOT NULL DEFAULT '',
    description_ta TEXT NOT NULL DEFAULT '',
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_products_standard_en UNIQUE (standard_name_en)
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_products_name_en_trgm ON public.products USING GIN (standard_name_en gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_name_ta_trgm ON public.products USING GIN (standard_name_ta gin_trgm_ops);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- D. regional_names (one product -> many regional expressions; district nullable)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.regional_names (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
    expression TEXT NOT NULL,
    normalized_expression TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'ta' CHECK (language IN ('ta', 'en')),
    expression_type TEXT NOT NULL DEFAULT 'regional'
        CHECK (expression_type IN ('standard', 'regional', 'colloquial')),
    verification_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (verification_status IN ('verified', 'pending', 'rejected', 'clarification_required')),
    source TEXT NOT NULL DEFAULT 'community',
    is_seed_data BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    verification_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent accidental duplicate normalized expressions per product & district (including NULL district)
CREATE UNIQUE INDEX IF NOT EXISTS uq_regional_names_product_expr_district
    ON public.regional_names (
        product_id,
        normalized_expression,
        COALESCE(district_id, '00000000-0000-0000-0000-000000000000'::uuid)
    );

CREATE INDEX IF NOT EXISTS idx_regional_names_product ON public.regional_names (product_id);
CREATE INDEX IF NOT EXISTS idx_regional_names_district ON public.regional_names (district_id);
CREATE INDEX IF NOT EXISTS idx_regional_names_status ON public.regional_names (verification_status);
CREATE INDEX IF NOT EXISTS idx_regional_names_norm_expr ON public.regional_names (normalized_expression);
CREATE INDEX IF NOT EXISTS idx_regional_names_norm_trgm ON public.regional_names USING GIN (normalized_expression gin_trgm_ops);

DROP TRIGGER IF EXISTS trg_regional_names_updated_at ON public.regional_names;
CREATE TRIGGER trg_regional_names_updated_at
    BEFORE UPDATE ON public.regional_names
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- E. vocabulary_contributions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vocabulary_contributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    expression TEXT NOT NULL,
    normalized_expression TEXT NOT NULL DEFAULT '',
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
    language TEXT NOT NULL DEFAULT 'ta' CHECK (language IN ('ta', 'en')),
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'verified', 'rejected', 'clarification_required')),
    reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewer_notes TEXT,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_contributions_farmer ON public.vocabulary_contributions (farmer_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_contributions_status ON public.vocabulary_contributions (status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_contributions_product ON public.vocabulary_contributions (product_id);

-- ----------------------------------------------------------------------------
-- F. verification_logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.verification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    regional_name_id UUID REFERENCES public.regional_names(id) ON DELETE CASCADE,
    contribution_id UUID REFERENCES public.vocabulary_contributions(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    previous_status TEXT NOT NULL
        CHECK (previous_status IN ('pending', 'verified', 'rejected', 'clarification_required')),
    new_status TEXT NOT NULL
        CHECK (new_status IN ('pending', 'verified', 'rejected', 'clarification_required')),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_verification_log_target CHECK (
        regional_name_id IS NOT NULL OR contribution_id IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_verification_logs_contrib ON public.verification_logs (contribution_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_verification_logs_regional ON public.verification_logs (regional_name_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- G. agricultural_knowledge
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.agricultural_knowledge (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title_en TEXT NOT NULL,
    title_ta TEXT NOT NULL,
    content_en TEXT NOT NULL,
    content_ta TEXT NOT NULL,
    category TEXT NOT NULL CHECK (
        category IN (
            'crop_selection',
            'cultivation',
            'irrigation',
            'pest_management',
            'disease_awareness',
            'weather',
            'market_information',
            'government_schemes'
        )
    ),
    source_name TEXT NOT NULL,
    source_url TEXT,
    review_status TEXT NOT NULL DEFAULT 'draft'
        CHECK (review_status IN ('draft', 'under_review', 'published', 'archived')),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_status_cat ON public.agricultural_knowledge (review_status, category);

DROP TRIGGER IF EXISTS trg_knowledge_updated_at ON public.agricultural_knowledge;
CREATE TRIGGER trg_knowledge_updated_at
    BEFORE UPDATE ON public.agricultural_knowledge
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- H. expert_referrals
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.expert_referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    expert_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    query TEXT NOT NULL,
    category TEXT NOT NULL CHECK (
        category IN (
            'crop_selection',
            'cultivation',
            'irrigation',
            'pest_management',
            'disease_awareness',
            'weather',
            'market_information',
            'government_schemes'
        )
    ),
    district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'high')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'answered')),
    expert_response TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_referrals_farmer ON public.expert_referrals (farmer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_referrals_expert_status ON public.expert_referrals (expert_id, status);

-- ----------------------------------------------------------------------------
-- I. conversation_sessions (consent-gated text history)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversation_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT '',
    consent_to_store BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conv_sessions_farmer ON public.conversation_sessions (farmer_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_conv_sessions_updated_at ON public.conversation_sessions;
CREATE TRIGGER trg_conv_sessions_updated_at
    BEFORE UPDATE ON public.conversation_sessions
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- J. conversation_messages (no raw audio stored; consent enforced in 002)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversation_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.conversation_sessions(id) ON DELETE CASCADE,
    sender TEXT NOT NULL CHECK (sender IN ('farmer', 'assistant')),
    message_text TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'ta-IN' CHECK (language IN ('ta-IN', 'en-IN')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conv_messages_session ON public.conversation_messages (session_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- K. audit_logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON public.audit_logs (user_id, created_at DESC);
