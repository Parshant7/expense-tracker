-- One-time seed script: December 2026 expenses
-- Run this in Supabase SQL Editor.
-- Ensures Breakfast, Lunch, Dinner, Food & Dining, Groceries, Bills & Utilities,
-- Rent/Housing, Shopping, and Other exist for your user before inserting.

DO $$
DECLARE
  v_user_id UUID;
  v_breakfast_id UUID;
  v_lunch_id UUID;
  v_dinner_id UUID;
  v_food_id UUID;
  v_groceries_id UUID;
  v_bills_id UUID;
  v_rent_id UUID;
  v_shopping_id UUID;
  v_other_id UUID;
BEGIN
  -- 1. Resolve your user ID
  SELECT id INTO v_user_id
  FROM auth.users
  -- WHERE email = 'your-email@example.com'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No user found in auth.users';
  END IF;

  -- 2. Ensure all required categories exist for this user
  INSERT INTO public.categories (user_id, name, icon, color, is_default, sort_order)
  VALUES
    (v_user_id, 'Breakfast',         'Coffee',         '#F59E0B', FALSE, 0),
    (v_user_id, 'Lunch',             'Utensils',       '#EA580C', FALSE, 0),
    (v_user_id, 'Dinner',            'Utensils',       '#DC2626', FALSE, 0),
    (v_user_id, 'Food & Dining',     'Utensils',       '#F97316', TRUE,  1),
    (v_user_id, 'Groceries',         'ShoppingBasket', '#10B981', TRUE,  3),
    (v_user_id, 'Bills & Utilities', 'Receipt',        '#EAB308', TRUE,  4),
    (v_user_id, 'Shopping',          'ShoppingBag',    '#EC4899', TRUE,  5),
    (v_user_id, 'Rent/Housing',      'Home',           '#06B6D4', TRUE,  8),
    (v_user_id, 'Other',             'MoreHorizontal', '#64748B', TRUE,  9)
  ON CONFLICT (user_id, name) DO NOTHING;

  -- 3. Resolve category IDs
  SELECT id INTO v_breakfast_id FROM public.categories WHERE user_id = v_user_id AND name = 'Breakfast';
  SELECT id INTO v_lunch_id     FROM public.categories WHERE user_id = v_user_id AND name = 'Lunch';
  SELECT id INTO v_dinner_id    FROM public.categories WHERE user_id = v_user_id AND name = 'Dinner';
  SELECT id INTO v_food_id      FROM public.categories WHERE user_id = v_user_id AND name = 'Food & Dining';
  SELECT id INTO v_groceries_id FROM public.categories WHERE user_id = v_user_id AND name = 'Groceries';
  SELECT id INTO v_bills_id     FROM public.categories WHERE user_id = v_user_id AND name = 'Bills & Utilities';
  SELECT id INTO v_shopping_id  FROM public.categories WHERE user_id = v_user_id AND name = 'Shopping';
  SELECT id INTO v_rent_id      FROM public.categories WHERE user_id = v_user_id AND name = 'Rent/Housing';
  SELECT id INTO v_other_id     FROM public.categories WHERE user_id = v_user_id AND name = 'Other';

  -- 4. Insert December 2026 expenses (25 entries)
  INSERT INTO public.expenses (user_id, category_id, amount, expense_date, note)
  VALUES
    (v_user_id, v_breakfast_id, 35,   '2026-12-12', 'breakfast'),
    (v_user_id, v_other_id,     120,  '2026-12-12', 'haircut'),
    (v_user_id, v_lunch_id,     45,   '2026-12-12', 'lunch'),
    (v_user_id, v_other_id,     200,  '2026-12-12', 'lottery'),
    (v_user_id, v_rent_id,      3170, '2026-12-12', 'rent'),
    (v_user_id, v_dinner_id,    60,   '2026-12-12', 'dinner'),
    (v_user_id, v_groceries_id, 30,   '2026-12-12', 'peanuts'),

    (v_user_id, v_breakfast_id, 25,   '2026-12-13', 'breakfast'),
    (v_user_id, v_bills_id,     606,  '2026-12-13', 'airtel bill'),
    (v_user_id, v_lunch_id,     45,   '2026-12-13', 'lunch'),

    (v_user_id, v_lunch_id,     40,   '2026-12-14', 'lunch'),
    (v_user_id, v_food_id,      30,   '2026-12-14', 'snacks'),
    (v_user_id, v_dinner_id,    45,   '2026-12-14', 'dinner'),
    (v_user_id, v_groceries_id, 50,   '2026-12-14', 'peanuts'),
    (v_user_id, v_groceries_id, 10,   '2026-12-14', 'guava'),

    (v_user_id, v_breakfast_id, 20,   '2026-12-15', 'breakfast'),

    (v_user_id, v_breakfast_id, 10,   '2026-12-16', 'breakfast'),
    (v_user_id, v_lunch_id,     50,   '2026-12-16', 'lunch'),
    (v_user_id, v_food_id,      10,   '2026-12-16', 'snacks'),
    (v_user_id, v_shopping_id,  150,  '2026-12-16', 'water rod'),

    (v_user_id, v_breakfast_id, 20,   '2026-12-17', 'breakfast'),
    (v_user_id, v_lunch_id,     40,   '2026-12-17', 'lunch'),
    (v_user_id, v_groceries_id, 30,   '2026-12-17', 'peanuts'),
    (v_user_id, v_food_id,      22,   '2026-12-17', 'snacks'),
    (v_user_id, v_food_id,      10,   '2026-12-17', 'snacks');
END $$;
