-- ============================================================================
-- VATTARAM AgriVoice — Phase 3 Seed Data (Idempotent)
-- Rules:
--   1. Seed Tirunelveli, Thanjavur, Coimbatore pilot districts.
--   2. Seed Groundnut — வேர்க்கடலை standardized demonstration product.
--   3. Seed 7 Tamil groundnut expressions as 'pending' with district_id = NULL
--      and is_seed_data = TRUE (never auto-verified, never guessed districts).
-- ============================================================================

INSERT INTO public.districts (name, name_ta, state, is_active)
VALUES
    ('Tirunelveli', 'திருநெல்வேலி', 'Tamil Nadu', TRUE),
    ('Thanjavur', 'தஞ்சாவூர்', 'Tamil Nadu', TRUE),
    ('Coimbatore', 'கோயம்புத்தூர்', 'Tamil Nadu', TRUE)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.products (
    code,
    standard_name_en,
    standard_name_ta,
    category,
    description_en,
    description_ta,
    is_active
)
VALUES (
    'AGR-OIL-001',
    'Groundnut',
    'வேர்க்கடலை',
    'oilseed_crop',
    'Demonstration oilseed crop illustrating how multiple Tamil regional and colloquial expressions connect to one standardized agricultural product.',
    'பல்வேறு தமிழ் வட்டார மற்றும் பேச்சுவழக்குச் சொற்கள் எவ்வாறு ஒரே நிலையான வேளாண் பயிருடன் இணைகின்றன என்பதைக் காட்டும் மாதிரி எண்ணெய் வித்துப் பயிர்.',
    TRUE
)
ON CONFLICT (standard_name_en) DO NOTHING;

DO $$
DECLARE
    v_groundnut_id UUID;
BEGIN
    SELECT id INTO v_groundnut_id
    FROM public.products
    WHERE standard_name_en = 'Groundnut'
    LIMIT 1;

    IF v_groundnut_id IS NOT NULL THEN
        INSERT INTO public.regional_names (
            product_id,
            district_id,
            expression,
            normalized_expression,
            language,
            expression_type,
            verification_status,
            source,
            is_seed_data,
            verification_notes
        )
        VALUES
            (v_groundnut_id, NULL, 'வேர்க்கடலை', 'வேர்க்கடலை', 'ta', 'standard', 'pending', 'phase3_groundnut_demo_seed', TRUE, 'Seed demonstration record; awaiting formal expert verification.'),
            (v_groundnut_id, NULL, 'நிலக்கடலை', 'நிலக்கடலை', 'ta', 'regional', 'pending', 'phase3_groundnut_demo_seed', TRUE, 'Seed demonstration record; district association unassigned.'),
            (v_groundnut_id, NULL, 'மல்லாட்டை', 'மல்லாட்டை', 'ta', 'colloquial', 'pending', 'phase3_groundnut_demo_seed', TRUE, 'Seed demonstration record; district association unassigned.'),
            (v_groundnut_id, NULL, 'மல்லாக்கொட்டை', 'மல்லாக்கொட்டை', 'ta', 'colloquial', 'pending', 'phase3_groundnut_demo_seed', TRUE, 'Seed demonstration record; district association unassigned.'),
            (v_groundnut_id, NULL, 'மணிலாக்கொட்டை', 'மணிலாக்கொட்டை', 'ta', 'colloquial', 'pending', 'phase3_groundnut_demo_seed', TRUE, 'Seed demonstration record; district association unassigned.'),
            (v_groundnut_id, NULL, 'கடலைக்காய்', 'கடலைக்காய்', 'ta', 'colloquial', 'pending', 'phase3_groundnut_demo_seed', TRUE, 'Seed demonstration record; district association unassigned.'),
            (v_groundnut_id, NULL, 'கச்சான்', 'கச்சான்', 'ta', 'colloquial', 'pending', 'phase3_groundnut_demo_seed', TRUE, 'Seed demonstration record; district association unassigned.')
        ON CONFLICT DO NOTHING;
    END IF;
END;
$$;
