-- ============================================================================
-- VATTARAM AgriVoice — Phase 3 Migration 002: Triggers & Row Level Security
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Helper Role Lookup Function (avoids recursive RLS self-queries)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, anon;

-- ----------------------------------------------------------------------------
-- 2. Auth Signup Trigger (always defaults new profiles to 'farmer')
--    Users can NEVER self-assign 'admin' or 'expert' via client metadata.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_full_name TEXT;
    v_phone TEXT;
    v_pref_lang TEXT;
    v_speech_lang TEXT;
    v_district_id UUID;
BEGIN
    v_full_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), 'Farmer');
    v_phone := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'phone'), '');

    v_pref_lang := CASE
        WHEN (NEW.raw_user_meta_data ->> 'preferred_language') IN ('ta', 'en')
            THEN NEW.raw_user_meta_data ->> 'preferred_language'
        ELSE 'ta'
    END;

    v_speech_lang := CASE
        WHEN (NEW.raw_user_meta_data ->> 'speech_language') IN ('ta-IN', 'en-IN')
            THEN NEW.raw_user_meta_data ->> 'speech_language'
        ELSE 'ta-IN'
    END;

    BEGIN
        v_district_id := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'district_id'), '')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
        v_district_id := NULL;
    END;

    INSERT INTO public.profiles (
        id, full_name, phone, email, role, district_id, preferred_language, speech_language
    )
    VALUES (
        NEW.id, v_full_name, v_phone, NEW.email, 'farmer', v_district_id, v_pref_lang, v_speech_lang
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Role Escalation Guard Trigger on profiles UPDATE
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_self_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
        -- Allow changes only from service_role / postgres or an existing admin
        IF current_setting('role', TRUE) NOT IN ('service_role', 'postgres', 'supabase_admin')
           AND public.current_user_role() IS DISTINCT FROM 'admin' THEN
            RAISE EXCEPTION 'Only administrators may change profile roles.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_role_guard ON public.profiles;
CREATE TRIGGER trg_profiles_role_guard
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.prevent_self_role_escalation();

-- ----------------------------------------------------------------------------
-- 4. Conversation Consent Trigger on conversation_messages INSERT
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_conversation_consent()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_consent BOOLEAN;
BEGIN
    SELECT consent_to_store INTO v_consent
    FROM public.conversation_sessions
    WHERE id = NEW.session_id;

    IF v_consent IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Cannot store conversation message without explicit farmer consent.';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_conversation_consent ON public.conversation_messages;
CREATE TRIGGER trg_enforce_conversation_consent
    BEFORE INSERT ON public.conversation_messages
    FOR EACH ROW EXECUTE FUNCTION public.enforce_conversation_consent();

-- ----------------------------------------------------------------------------
-- 5. Enable Row Level Security on All Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regional_names ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agricultural_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expert_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 6. Policies: districts
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS districts_public_read ON public.districts;
CREATE POLICY districts_public_read
    ON public.districts FOR SELECT
    TO anon, authenticated
    USING (is_active = TRUE OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS districts_admin_manage ON public.districts;
CREATE POLICY districts_admin_manage
    ON public.districts FOR ALL
    TO authenticated
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- 7. Policies: profiles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_admin
    ON public.profiles FOR SELECT
    TO authenticated
    USING (
        id = auth.uid()
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS profiles_insert_own_farmer ON public.profiles;
CREATE POLICY profiles_insert_own_farmer
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (
        id = auth.uid()
        AND role = 'farmer'
    );

DROP POLICY IF EXISTS profiles_update_own_permitted ON public.profiles;
CREATE POLICY profiles_update_own_permitted
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (id = auth.uid() OR public.current_user_role() = 'admin')
    WITH CHECK (
        (id = auth.uid() AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()))
        OR public.current_user_role() = 'admin'
    );

-- ----------------------------------------------------------------------------
-- 8. Policies: products
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS products_read_active_or_admin ON public.products;
CREATE POLICY products_read_active_or_admin
    ON public.products FOR SELECT
    TO anon, authenticated
    USING (is_active = TRUE OR public.current_user_role() IN ('admin', 'expert'));

DROP POLICY IF EXISTS products_admin_manage ON public.products;
CREATE POLICY products_admin_manage
    ON public.products FOR ALL
    TO authenticated
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- 9. Policies: regional_names
--    Public & Farmers ONLY read verified vocabulary. Experts & Admins read all.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS regional_names_read_verified_or_reviewer ON public.regional_names;
CREATE POLICY regional_names_read_verified_or_reviewer
    ON public.regional_names FOR SELECT
    TO anon, authenticated
    USING (
        verification_status = 'verified'
        OR public.current_user_role() IN ('expert', 'admin')
    );

DROP POLICY IF EXISTS regional_names_reviewer_write ON public.regional_names;
CREATE POLICY regional_names_reviewer_write
    ON public.regional_names FOR ALL
    TO authenticated
    USING (public.current_user_role() IN ('expert', 'admin'))
    WITH CHECK (public.current_user_role() IN ('expert', 'admin'));

-- ----------------------------------------------------------------------------
-- 10. Policies: vocabulary_contributions
--     Farmers submit pending contributions & view only their own.
--     Farmers CANNOT approve or modify other farmers' contributions.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS contributions_farmer_insert ON public.vocabulary_contributions;
CREATE POLICY contributions_farmer_insert
    ON public.vocabulary_contributions FOR INSERT
    TO authenticated
    WITH CHECK (
        farmer_id = auth.uid()
        AND status = 'pending'
        AND reviewer_id IS NULL
    );

DROP POLICY IF EXISTS contributions_read_own_or_reviewer ON public.vocabulary_contributions;
CREATE POLICY contributions_read_own_or_reviewer
    ON public.vocabulary_contributions FOR SELECT
    TO authenticated
    USING (
        farmer_id = auth.uid()
        OR public.current_user_role() IN ('expert', 'admin')
    );

DROP POLICY IF EXISTS contributions_reviewer_update ON public.vocabulary_contributions;
CREATE POLICY contributions_reviewer_update
    ON public.vocabulary_contributions FOR UPDATE
    TO authenticated
    USING (public.current_user_role() IN ('expert', 'admin'))
    WITH CHECK (public.current_user_role() IN ('expert', 'admin'));

-- ----------------------------------------------------------------------------
-- 11. Policies: verification_logs
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS verification_logs_reviewer_read ON public.verification_logs;
CREATE POLICY verification_logs_reviewer_read
    ON public.verification_logs FOR SELECT
    TO authenticated
    USING (public.current_user_role() IN ('expert', 'admin'));

DROP POLICY IF EXISTS verification_logs_reviewer_insert ON public.verification_logs;
CREATE POLICY verification_logs_reviewer_insert
    ON public.verification_logs FOR INSERT
    TO authenticated
    WITH CHECK (
        public.current_user_role() IN ('expert', 'admin')
        AND reviewer_id = auth.uid()
    );

-- ----------------------------------------------------------------------------
-- 12. Policies: agricultural_knowledge
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS knowledge_read_published_or_staff ON public.agricultural_knowledge;
CREATE POLICY knowledge_read_published_or_staff
    ON public.agricultural_knowledge FOR SELECT
    TO anon, authenticated
    USING (
        review_status = 'published'
        OR public.current_user_role() IN ('expert', 'admin')
    );

DROP POLICY IF EXISTS knowledge_expert_admin_insert ON public.agricultural_knowledge;
CREATE POLICY knowledge_expert_admin_insert
    ON public.agricultural_knowledge FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() IN ('expert', 'admin'));

DROP POLICY IF EXISTS knowledge_expert_admin_update ON public.agricultural_knowledge;
CREATE POLICY knowledge_expert_admin_update
    ON public.agricultural_knowledge FOR UPDATE
    TO authenticated
    USING (public.current_user_role() IN ('expert', 'admin'))
    WITH CHECK (public.current_user_role() IN ('expert', 'admin'));

DROP POLICY IF EXISTS knowledge_admin_delete ON public.agricultural_knowledge;
CREATE POLICY knowledge_admin_delete
    ON public.agricultural_knowledge FOR DELETE
    TO authenticated
    USING (public.current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- 13. Policies: expert_referrals
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS referrals_farmer_insert ON public.expert_referrals;
CREATE POLICY referrals_farmer_insert
    ON public.expert_referrals FOR INSERT
    TO authenticated
    WITH CHECK (
        farmer_id = auth.uid()
        AND status = 'open'
    );

DROP POLICY IF EXISTS referrals_read_scoped ON public.expert_referrals;
CREATE POLICY referrals_read_scoped
    ON public.expert_referrals FOR SELECT
    TO authenticated
    USING (
        farmer_id = auth.uid()
        OR expert_id = auth.uid()
        OR (public.current_user_role() = 'expert' AND expert_id IS NULL)
        OR public.current_user_role() = 'admin'
    );

DROP POLICY IF EXISTS referrals_expert_admin_update ON public.expert_referrals;
CREATE POLICY referrals_expert_admin_update
    ON public.expert_referrals FOR UPDATE
    TO authenticated
    USING (
        (public.current_user_role() = 'expert' AND (expert_id = auth.uid() OR expert_id IS NULL))
        OR public.current_user_role() = 'admin'
    )
    WITH CHECK (
        public.current_user_role() IN ('expert', 'admin')
    );

-- ----------------------------------------------------------------------------
-- 14. Policies: conversation_sessions & conversation_messages (Consent-gated)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS conv_sessions_farmer_own ON public.conversation_sessions;
CREATE POLICY conv_sessions_farmer_own
    ON public.conversation_sessions FOR ALL
    TO authenticated
    USING (farmer_id = auth.uid())
    WITH CHECK (farmer_id = auth.uid());

DROP POLICY IF EXISTS conv_sessions_admin_consented_read ON public.conversation_sessions;
CREATE POLICY conv_sessions_admin_consented_read
    ON public.conversation_sessions FOR SELECT
    TO authenticated
    USING (public.current_user_role() = 'admin' AND consent_to_store = TRUE);

DROP POLICY IF EXISTS conv_messages_farmer_own_consented ON public.conversation_messages;
CREATE POLICY conv_messages_farmer_own_consented
    ON public.conversation_messages FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.conversation_sessions s
            WHERE s.id = session_id
              AND s.farmer_id = auth.uid()
              AND s.consent_to_store = TRUE
        )
    );

DROP POLICY IF EXISTS conv_messages_farmer_insert_consented ON public.conversation_messages;
CREATE POLICY conv_messages_farmer_insert_consented
    ON public.conversation_messages FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.conversation_sessions s
            WHERE s.id = session_id
              AND s.farmer_id = auth.uid()
              AND s.consent_to_store = TRUE
        )
    );

DROP POLICY IF EXISTS conv_messages_admin_consented_read ON public.conversation_messages;
CREATE POLICY conv_messages_admin_consented_read
    ON public.conversation_messages FOR SELECT
    TO authenticated
    USING (
        public.current_user_role() = 'admin'
        AND EXISTS (
            SELECT 1 FROM public.conversation_sessions s
            WHERE s.id = session_id AND s.consent_to_store = TRUE
        )
    );

-- ----------------------------------------------------------------------------
-- 15. Policies: audit_logs
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS audit_logs_admin_read ON public.audit_logs;
CREATE POLICY audit_logs_admin_read
    ON public.audit_logs FOR SELECT
    TO authenticated
    USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS audit_logs_staff_insert ON public.audit_logs;
CREATE POLICY audit_logs_staff_insert
    ON public.audit_logs FOR INSERT
    TO authenticated
    WITH CHECK (
        public.current_user_role() IN ('admin', 'expert')
        AND user_id = auth.uid()
    );
