# SpendLog — Personal Expense Tracker

An expense-only personal finance tracker built with **React, TypeScript, Tailwind CSS, and Supabase**.

## Project Structure

- `.agents/rules/` — Agent rules defining folder structure, comment standards, and immutable migration rules.
- `scripts/migrations/` — Timestamped, immutable SQL migration scripts (`YYYYMMDDHHMMSS_description.sql`).
- `src/` — React + TypeScript frontend organized by feature (`auth`, `categories`, `dashboard`, `expenses`).

## Setup Instructions

1. **Create a Supabase Project**
   - In the Supabase Dashboard, open **SQL Editor**.
   - Run the migration script in `scripts/migrations/20261218152200_initial_expense_schema.sql`.
   - This creates `profiles`, `categories`, and `expenses` tables, enables Row Level Security (RLS), and sets up the signup trigger that seeds the 9 default categories automatically.

2. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   ```
   Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase Project Settings → API.

3. **Run Locally**
   ```bash
   npm install
   npm run dev
   ```
