# Campus Crave — Supabase Setup & Operations Guide (Phase 4.1)

This guide documents how to provision, configure, and operate the PostgreSQL database backend for **Campus Crave** using Supabase.

---

## 1. Creating a Supabase Project

1. Navigate to [Supabase](https://supabase.com) and sign in to your organization.
2. Click **New Project**.
3. Configure project details:
   - **Name:** `campus-crave`
   - **Database Password:** Generate and securely store a strong random password (never commit this password).
   - **Region:** Select **South Asia (Mumbai) - `ap-south-1`** for lowest latency across Indian university campuses (SRHU, BITS, IIT Delhi, MIT Manipal).
   - **Pricing Plan:** Free tier is sufficient for prototyping and hackathon demos.
4. Click **Create new project** and wait for the database instances to provision (typically 1–2 minutes).

---

## 2. Locating API Credentials

Once the project is created:
1. In the Supabase Dashboard, click on **Project Settings** (gear icon in the left sidebar).
2. Click on **API** under Configuration.
3. Locate the following two values:
   - **Project URL:** e.g., `https://abcdefghijklmnopqrst.supabase.co`
   - **Project API Keys → `anon` `public`:** A long JWT string starting with `eyJ...`

> [!CAUTION]
> **NEVER** copy or expose the `service_role` key in frontend code or repository commits. The `service_role` key bypasses all Row Level Security policies and must only be used in secure server environments.

---

## 3. Configuring Local Environment Variables

1. In your local project directory, create a `.env.local` file by copying the template:
   ```bash
   cp .env.example .env.local
   ```
2. Populate `.env.local` with your actual Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```
3. Verify that `.env.local` is ignored by git:
   ```bash
   git status --ignored
   ```
   *`.env.local` should appear in the ignored section, never in staged changes.*

---

## 4. Applying Database Migrations

You can apply the migrations using either the **Supabase Dashboard SQL Editor** or the **Supabase CLI**.

### Option A: Via Supabase Dashboard (Recommended for Quick Setup)
1. Open your project on [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** in the left sidebar.
3. Click **New Query**.
4. Sequentially copy, paste, and run the contents of each migration file from `supabase/migrations/`:
   1. `20261130000001_initial_schema.sql` (Creates core tables & extensions)
   2. `20261130000002_constraints_and_indexes.sql` (Adds validation, triggers & indexes)
   3. `20261130000003_rls_policies.sql` (Enables Row Level Security on all tables)
   4. `20261130000004_seed_data.sql` (Populates reference campuses, restaurants & menu items)
5. Click **Run** for each file. Ensure all executions return `Success`.

### Option B: Via Supabase CLI (Recommended for CI/CD)
1. Login to Supabase CLI:
   ```bash
   npx supabase login
   ```
2. Link your local repository to your remote project:
   ```bash
   npx supabase link --project-ref your-project-id
   ```
3. Push all migrations:
   ```bash
   npx supabase db push
   ```

---

## 5. Verifying Tables and Relationships

1. Open **Table Editor** in the Supabase Dashboard.
2. Confirm the presence of the following 7 tables:
   - `campuses` (4 seeded campuses)
   - `profiles` (Auto-managed via auth trigger)
   - `restaurants` (7 seeded food partners)
   - `menu_items` (13 seeded menu items)
   - `craving_pools`
   - `pool_participants`
   - `deal_tiers`
3. Verify the convenience view under **Database → Views**:
   - `craving_pools_with_counts`

---

## 6. Verifying Row Level Security (RLS)

1. Open **Authentication → Policies** in the Supabase Dashboard.
2. Verify that **RLS is enabled** (green badge) on:
   - `campuses`
   - `profiles`
   - `restaurants`
   - `menu_items`
   - `craving_pools`
   - `pool_participants`
   - `deal_tiers`
3. Test least-privilege security:
   - Anonymous requests can `SELECT` from `campuses`, `restaurants`, `menu_items`, `craving_pools`.
   - Anonymous requests **CANNOT** `INSERT`, `UPDATE`, or `DELETE` on any table.
   - Authenticated users can only modify their own profile (`auth.uid() = id`).
   - Authenticated users can only insert pool participation for themselves (`auth.uid() = user_id`).

---

## 7. Frontend Integration Readiness (Phase 4.1 Boundary)

In Phase 4.1, the frontend has been equipped with a typed client module at:
[src/lib/supabase.ts](file:///d:/Swiggy/campus-crave/src/lib/supabase.ts)

- **Non-breaking design:** If `VITE_SUPABASE_URL` is unset or contains placeholders, `isSupabaseConfigured()` returns `false`, and `supabase` exports `null`.
- **Zero interference with local demo:** The current working LocalStorage prototype remains 100% functional.
- **Ready for future phases:** When Phase 4.2 (Auth) and Phase 4.3 (Live sync) are rolled out, components can import `supabase` directly.

---

## 8. Troubleshooting

| Issue | Cause | Resolution |
| :--- | :--- | :--- |
| `TypeError: Failed to construct 'URL': Invalid URL` | `VITE_SUPABASE_URL` is empty or invalid | Ensure URL starts with `https://` in `.env.local`. |
| `PostgresError: relation "auth.users" does not exist` | Ran migration on pure local PostgreSQL without Supabase Auth schema | Run migrations on a Supabase project where the `auth` schema is provisioned. |
| `new row violates row-level security policy` | User not authenticated or inserting record for another `user_id` | Ensure user is signed in and `user_id` matches `auth.uid()`. |
