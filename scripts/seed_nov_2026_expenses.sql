-- One-time seed script: November 2026 expenses
-- Run this in Supabase SQL Editor.
-- Creates custom 'Breakfast', 'Lunch', and 'Dinner' categories separate from 'Food & Dining' (snacks, maggi).

DO $$
DECLARE
  v_user_id UUID;
  v_breakfast_id UUID;
  v_lunch_id UUID;
  v_dinner_id UUID;
  v_food_id UUID;
  v_groceries_id UUID;
  v_entertainment_id UUID;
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
    (v_user_id, 'Breakfast',     'Coffee',         '#F59E0B', FALSE, 0),
    (v_user_id, 'Lunch',         'Utensils',       '#EA580C', FALSE, 0),
    (v_user_id, 'Dinner',        'Utensils',       '#DC2626', FALSE, 0),
    (v_user_id, 'Food & Dining', 'Utensils',       '#F97316', TRUE,  1),
    (v_user_id, 'Groceries',     'ShoppingBasket', '#10B981', TRUE,  3),
    (v_user_id, 'Entertainment', 'Film',           '#8B5CF6', TRUE,  6),
    (v_user_id, 'Other',         'MoreHorizontal', '#64748B', TRUE,  9)
  ON CONFLICT (user_id, name) DO NOTHING;

  -- 3. Resolve category IDs
  SELECT id INTO v_breakfast_id FROM public.categories WHERE user_id = v_user_id AND name = 'Breakfast';
  SELECT id INTO v_lunch_id FROM public.categories WHERE user_id = v_user_id AND name = 'Lunch';
  SELECT id INTO v_dinner_id FROM public.categories WHERE user_id = v_user_id AND name = 'Dinner';
  SELECT id INTO v_food_id FROM public.categories WHERE user_id = v_user_id AND name = 'Food & Dining';
  SELECT id INTO v_groceries_id FROM public.categories WHERE user_id = v_user_id AND name = 'Groceries';
  SELECT id INTO v_entertainment_id FROM public.categories WHERE user_id = v_user_id AND name = 'Entertainment';
  SELECT id INTO v_other_id FROM public.categories WHERE user_id = v_user_id AND name = 'Other';

  -- 4. Insert November 2026 expenses
  INSERT INTO public.expenses (user_id, category_id, amount, expense_date, note)
  VALUES
    (v_user_id, v_groceries_id,      30,   '2026-11-16', 'milk'),
    (v_user_id, v_lunch_id,          40,   '2026-11-18', 'lunch'),
    (v_user_id, v_food_id,           10,   '2026-11-18', 'Snacks'),
    (v_user_id, v_dinner_id,         24,   '2026-11-18', 'dinner'),
    (v_user_id, v_food_id,           10,   '2026-11-19', 'Snacks'),
    (v_user_id, v_food_id,           20,   '2026-11-19', 'Snacks'),
    (v_user_id, v_lunch_id,          24,   '2026-11-20', 'lunch'),
    (v_user_id, v_food_id,           10,   '2026-11-20', 'snacks'),
    (v_user_id, v_groceries_id,      60,   '2026-11-20', 'Banana'),
    (v_user_id, v_breakfast_id,      50,   '2026-11-21', 'Breakfast'),
    (v_user_id, v_food_id,           60,   '2026-11-21', 'maggi'),
    (v_user_id, v_food_id,           20,   '2026-11-21', 'snacks'),
    (v_user_id, v_breakfast_id,      75,   '2026-11-22', 'breakfast'),
    (v_user_id, v_food_id,           20,   '2026-11-22', 'snacks'),
    (v_user_id, v_lunch_id,          50,   '2026-11-23', 'lunch'),
    (v_user_id, v_food_id,           40,   '2026-11-23', 'snacks'),
    (v_user_id, v_groceries_id,      50,   '2026-11-23', 'apple'),
    (v_user_id, v_lunch_id,          90,   '2026-11-24', 'lunch'),
    (v_user_id, v_entertainment_id,  390,  '2026-11-24', 'Movie'),
    (v_user_id, v_food_id,           10,   '2026-11-24', 'snacks'),
    (v_user_id, v_lunch_id,          40,   '2026-11-25', 'lunch'),
    (v_user_id, v_dinner_id,         250,  '2026-11-25', 'dinner'),
    (v_user_id, v_lunch_id,          40,   '2026-11-26', 'lunch'),
    (v_user_id, v_food_id,           20,   '2026-11-26', 'snacks'),
    (v_user_id, v_dinner_id,         60,   '2026-11-26', 'Dinner'),
    (v_user_id, v_groceries_id,      25,   '2026-11-26', 'Peanuts'),
    (v_user_id, v_lunch_id,          40,   '2026-11-27', 'lunch'),
    (v_user_id, v_dinner_id,         90,   '2026-11-27', 'Dinner'),
    (v_user_id, v_groceries_id,      40,   '2026-11-27', 'Banana'),
    (v_user_id, v_breakfast_id,      35,   '2026-11-28', 'Breakfast'),
    (v_user_id, v_groceries_id,      20,   '2026-11-28', 'tofu'),
    (v_user_id, v_breakfast_id,      35,   '2026-11-29', 'Breakfast'),
    (v_user_id, v_other_id,          1500, '2026-11-29', 'Naukri'),
    (v_user_id, v_food_id,           30,   '2026-11-29', 'maggi'),
    (v_user_id, v_breakfast_id,      20,   '2026-11-30', 'Breakfast - milk'),
    (v_user_id, v_groceries_id,      129,  '2026-11-30', 'oats');
END $$;
