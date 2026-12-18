---
trigger: always_on
---

# Project Architecture & Coding Standards

This project is an expense-only personal finance tracker built with **React + TypeScript + Vite + Tailwind CSS** and **Supabase** (PostgreSQL, Auth, Row Level Security).

## 1. Folder Structure

Maintain a clean, feature-oriented folder structure:

```text
├── .agents/
│   └── rules/                  # Agent rules and project conventions
├── scripts/
│   └── migrations/             # Immutable, timestamped SQL migration scripts
├── src/
│   ├── components/             # Shared, reusable UI primitives (Modal, Toast, IconPicker)
│   ├── features/               # Domain-driven feature modules
│   │   ├── auth/               # Login, registration, auth context/hooks
│   │   ├── categories/         # Category management, icon/color helpers, reassign modal
│   │   ├── dashboard/          # Monthly overview, summary cards, donut chart, recent widget
│   │   ├── expenses/           # Quick-add modal, history ledger, search & filter chips
│   │   └── settings/           # Monthly limit & user preferences
│   ├── lib/                    # External clients & pure utilities (supabase.ts, format.ts, dates.ts)
│   ├── types/                  # Shared TypeScript interfaces & database types
│   ├── App.tsx                 # Top-level layout, navigation, and global shortcuts
│   └── main.tsx                # Application entry point
├── .env.example                # Required environment variables template
└── package.json
```

## 2. Backend & Migration Rules

- **Location**: All database schema changes live in `scripts/migrations/`.
- **Naming Convention**: Every migration file MUST follow the timestamped format:
  `YYYYMMDDHHMMSS_short_snake_case_description.sql`
  Example: `20261218152200_initial_expense_schema.sql`
- **Immutability**: **Never modify existing migration files** once created. To alter tables, policies, indexes, or functions, always create a new timestamped migration file.
- **Security (RLS)**: Every user-owned table MUST have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` and explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies scoped to `auth.uid() = user_id`.

## 3. Comments & Documentation

- Add concise JSDoc/TSDoc comments to exported functions, hooks, and non-obvious helper utilities.
- Comment *why* a non-obvious decision or edge-case guard exists (e.g., timezone-safe date parsing, optimistic UI rollback, RLS assumptions), rather than restating *what* simple code does.
- Keep SQL migrations well-commented with section headers (`-- 1. Tables`, `-- 2. RLS Policies`, `-- 3. Triggers & Functions`).

## 4. UI & Domain Rules

- **Expense-Only**: Every transaction is an expense (`amount > 0`). Never introduce income/expense type toggles or negative math.
- **Currency & Numbers**: Format amounts in INR (`₹`) with `en-IN` grouping and `tabular-nums` alignment.
- **Optimistic & Fast**: Quick-add must validate `amount > 0` and a selected category, close immediately on submit, and update UI state optimistically with error rollback.
