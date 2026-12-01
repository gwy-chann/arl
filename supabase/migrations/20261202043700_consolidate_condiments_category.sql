-- Migration: 20261202043700_consolidate_condiments_category.sql
-- Consolidate individual condiment categories (Soy Sauce, Vinegar, Fish Sauce)
-- into a single 'Condiments' category with Toyo, Suka, and Patis under it.

DO $$
DECLARE
    condiments_cat_id UUID;
BEGIN
    -- 1. Find or create the 'Condiments' category (case-insensitive)
    SELECT id INTO condiments_cat_id
    FROM public.categories
    WHERE lower(trim(name)) = 'condiments'
    LIMIT 1;

    IF condiments_cat_id IS NULL THEN
        INSERT INTO public.categories (name)
        VALUES ('Condiments')
        RETURNING id INTO condiments_cat_id;
    END IF;

    -- 2. Reassign Toyo, Suka, Patis and any products linked to the old categories
    UPDATE public.products
    SET category_id = condiments_cat_id
    WHERE lower(trim(name)) IN ('toyo', 'suka', 'patis')
       OR category_id IN (
           SELECT id
           FROM public.categories
           WHERE lower(trim(name)) IN ('soy sauce', 'vinegar', 'fish sauce')
       );

    -- 3. Remove the redundant individual categories
    DELETE FROM public.categories
    WHERE lower(trim(name)) IN ('soy sauce', 'vinegar', 'fish sauce');
END $$;
