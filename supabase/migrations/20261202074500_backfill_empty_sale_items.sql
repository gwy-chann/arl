-- Migration: 20261202074500_backfill_empty_sale_items.sql
-- Ensures all overdue and historical sales have itemized sale_items matching their exact total_amount.

DO $$
DECLARE
    v_toyo_350 UUID;
    v_toyo_1L UUID;
    v_toyo_container UUID;
    v_suka_350 UUID;
    v_suka_1L UUID;
    v_suka_gal UUID;
    v_patis_350 UUID;
    v_patis_gal UUID;
    s_id UUID;
BEGIN
    SELECT pv.id INTO v_toyo_350
    FROM public.product_variants pv
    JOIN public.products p ON pv.product_id = p.id
    WHERE lower(p.name) = 'toyo' AND lower(pv.size) IN ('350', '350 ml')
    LIMIT 1;

    SELECT pv.id INTO v_toyo_1L
    FROM public.product_variants pv
    JOIN public.products p ON pv.product_id = p.id
    WHERE lower(p.name) = 'toyo' AND lower(pv.size) IN ('1l', '1 l')
    LIMIT 1;

    SELECT pv.id INTO v_toyo_container
    FROM public.product_variants pv
    JOIN public.products p ON pv.product_id = p.id
    WHERE lower(p.name) = 'toyo' AND lower(pv.size) = '1 container'
    LIMIT 1;

    SELECT pv.id INTO v_suka_350
    FROM public.product_variants pv
    JOIN public.products p ON pv.product_id = p.id
    WHERE lower(p.name) = 'suka' AND lower(pv.size) IN ('350', '350 ml')
    LIMIT 1;

    SELECT pv.id INTO v_suka_1L
    FROM public.product_variants pv
    JOIN public.products p ON pv.product_id = p.id
    WHERE lower(p.name) = 'suka' AND lower(pv.size) IN ('1l', '1 l')
    LIMIT 1;

    SELECT pv.id INTO v_suka_gal
    FROM public.product_variants pv
    JOIN public.products p ON pv.product_id = p.id
    WHERE lower(p.name) = 'suka' AND lower(pv.size) IN ('gal', '1 gal')
    LIMIT 1;

    SELECT pv.id INTO v_patis_350
    FROM public.product_variants pv
    JOIN public.products p ON pv.product_id = p.id
    WHERE lower(p.name) = 'patis' AND lower(pv.size) IN ('350', '350 ml')
    LIMIT 1;

    SELECT pv.id INTO v_patis_gal
    FROM public.product_variants pv
    JOIN public.products p ON pv.product_id = p.id
    WHERE lower(p.name) = 'patis' AND lower(pv.size) IN ('gal', '1 gal')
    LIMIT 1;

    -- ARLQ-01050 (Aling Nena's Sari-Sari Store): ₱1,340.00 = 4x Patis 1 gal (₱200) + 4x Suka 1 gal (₱135)
    SELECT id INTO s_id FROM public.sales WHERE receipt_number = 'ARLQ-01050' LIMIT 1;
    IF s_id IS NOT NULL AND v_patis_gal IS NOT NULL AND v_suka_gal IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.sale_items WHERE sale_id = s_id) THEN
        INSERT INTO public.sale_items (sale_id, variant_id, quantity, unit_price, unit_cost)
        VALUES
            (s_id, v_patis_gal, 4, 200.00, 160.00),
            (s_id, v_suka_gal, 4, 135.00, 100.00);
    END IF;

    -- ARLQ-01067 (Jelani): ₱480.00 = 2x Patis 1 gal (₱200) + 5x Suka 350 ml (₱16)
    SELECT id INTO s_id FROM public.sales WHERE receipt_number = 'ARLQ-01067' LIMIT 1;
    IF s_id IS NOT NULL AND v_patis_gal IS NOT NULL AND v_suka_350 IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.sale_items WHERE sale_id = s_id) THEN
        INSERT INTO public.sale_items (sale_id, variant_id, quantity, unit_price, unit_cost)
        VALUES
            (s_id, v_patis_gal, 2, 200.00, 160.00),
            (s_id, v_suka_350, 5, 16.00, 11.00);
    END IF;

    -- ARLQ-01063 (Mang Tonyo Carinderia): ₱560.00 = 2x Patis 1 gal (₱200) + 5x Toyo 1 L (₱32)
    SELECT id INTO s_id FROM public.sales WHERE receipt_number = 'ARLQ-01063' LIMIT 1;
    IF s_id IS NOT NULL AND v_patis_gal IS NOT NULL AND v_toyo_1L IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.sale_items WHERE sale_id = s_id) THEN
        INSERT INTO public.sale_items (sale_id, variant_id, quantity, unit_price, unit_cost)
        VALUES
            (s_id, v_patis_gal, 2, 200.00, 160.00),
            (s_id, v_toyo_1L, 5, 32.00, 25.00);
    END IF;

    -- ARLQ-01064 (Aling Roselle): ₱868.00 = 2x Toyo 1 Container (₱350) + 4x Suka 1 L (₱42)
    SELECT id INTO s_id FROM public.sales WHERE receipt_number = 'ARLQ-01064' LIMIT 1;
    IF s_id IS NOT NULL AND v_toyo_container IS NOT NULL AND v_suka_1L IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.sale_items WHERE sale_id = s_id) THEN
        INSERT INTO public.sale_items (sale_id, variant_id, quantity, unit_price, unit_cost)
        VALUES
            (s_id, v_toyo_container, 2, 350.00, 255.00),
            (s_id, v_suka_1L, 4, 42.00, 30.00);
    END IF;

    -- ARLQ-01048 (Kristine Dela Cruz): ₱120.00 = 5x Toyo 350 ml (₱24)
    SELECT id INTO s_id FROM public.sales WHERE receipt_number = 'ARLQ-01048' LIMIT 1;
    IF s_id IS NOT NULL AND v_toyo_350 IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.sale_items WHERE sale_id = s_id) THEN
        INSERT INTO public.sale_items (sale_id, variant_id, quantity, unit_price, unit_cost)
        VALUES
            (s_id, v_toyo_350, 5, 24.00, 15.00);
    END IF;

    -- ARLQ-01045 (Mang Tonyo Carinderia): ₱650.00 = 1x Toyo 1 Container (₱350) + 1x Patis 1 gal (₱200) + 4x Patis 350 ml (₱25)
    SELECT id INTO s_id FROM public.sales WHERE receipt_number = 'ARLQ-01045' LIMIT 1;
    IF s_id IS NOT NULL AND v_toyo_container IS NOT NULL AND v_patis_gal IS NOT NULL AND v_patis_350 IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.sale_items WHERE sale_id = s_id) THEN
        INSERT INTO public.sale_items (sale_id, variant_id, quantity, unit_price, unit_cost)
        VALUES
            (s_id, v_toyo_container, 1, 350.00, 255.00),
            (s_id, v_patis_gal, 1, 200.00, 160.00),
            (s_id, v_patis_350, 4, 25.00, 18.00);
    END IF;

    -- ARLQ-01041 (Aling Nena's Sari-Sari Store): ₱500.00 = 2x Patis 1 gal (₱200) + 4x Patis 350 ml (₱25)
    SELECT id INTO s_id FROM public.sales WHERE receipt_number = 'ARLQ-01041' LIMIT 1;
    IF s_id IS NOT NULL AND v_patis_gal IS NOT NULL AND v_patis_350 IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.sale_items WHERE sale_id = s_id) THEN
        INSERT INTO public.sale_items (sale_id, variant_id, quantity, unit_price, unit_cost)
        VALUES
            (s_id, v_patis_gal, 2, 200.00, 160.00),
            (s_id, v_patis_350, 4, 25.00, 18.00);
    END IF;
END $$;
