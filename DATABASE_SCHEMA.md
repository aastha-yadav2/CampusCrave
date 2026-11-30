# Campus Crave — PostgreSQL Database Schema Specification

This document details the normalized relational database architecture for **Campus Crave** hosted on Supabase (PostgreSQL 15+).

```mermaid
erDiagram
    CAMPUSES ||--o{ PROFILES : "has students"
    CAMPUSES ||--o{ RESTAURANTS : "has partners"
    CAMPUSES ||--o{ CRAVING_POOLS : "located in"
    RESTAURANTS ||--o{ MENU_ITEMS : "offers"
    RESTAURANTS ||--o{ CRAVING_POOLS : "craved at"
    PROFILES ||--o{ CRAVING_POOLS : "creates"
    PROFILES ||--o{ POOL_PARTICIPANTS : "joins"
    CRAVING_POOLS ||--o{ POOL_PARTICIPANTS : "includes"
    CRAVING_POOLS ||--o{ DEAL_TIERS : "defines"
```

---

## 1. Table Definitions

### 1.1 `campuses`
Represents educational institutions and university campuses supporting Campus Crave hubs.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique internal identifier |
| `slug` | `text` | `NOT NULL, UNIQUE` | Human-readable identifier (e.g. `srhu-dehradun`) |
| `name` | `text` | `NOT NULL, CHECK (trim(name) <> '')` | Display name (e.g. `SRHU Campus, Dehradun`) |
| `university_name` | `text` | `NULLABLE` | Formal university name |
| `city` | `text` | `NOT NULL` | City location |
| `state` | `text` | `NULLABLE` | State / province |
| `country` | `text` | `NOT NULL, DEFAULT 'India'` | Country |
| `zones` | `text[]` | `NOT NULL, DEFAULT '{}'` | Array of official delivery drop-off zones |
| `is_active` | `boolean` | `NOT NULL, DEFAULT true` | Operational status flag |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Record creation timestamp |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Automatic trigger-updated timestamp |

---

### 1.2 `profiles`
Represents student accounts. Foreign key strictly links 1:1 to Supabase `auth.users`.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, REFERENCES auth.users(id) ON DELETE CASCADE` | Matches Supabase Auth user ID |
| `display_name` | `text` | `NOT NULL` | Student full name (e.g. `Aastha Sharma`) |
| `initials` | `text` | `NULLABLE` | 2-letter avatar initials (e.g. `AS`) |
| `avatar_bg` | `text` | `NOT NULL, DEFAULT 'bg-brand-500 text-white font-bold'` | Tailwind color token for badge avatar |
| `avatar_url` | `text` | `NULLABLE` | Optional profile image URL |
| `campus_id` | `uuid` | `NULLABLE, REFERENCES campuses(id) ON DELETE SET NULL` | Student's primary campus |
| `primary_zone` | `text` | `NULLABLE` | Preferred hostel/block drop-off zone |
| `role` | `text` | `NOT NULL, DEFAULT 'student', CHECK (role IN ('student', 'campus_lead', 'admin'))` | System role |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Account creation timestamp |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Automatic trigger-updated timestamp |

---

### 1.3 `restaurants`
Represents restaurant partners, food trucks, and campus cafes.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique internal identifier |
| `name` | `text` | `NOT NULL, CHECK (trim(name) <> '')` | Restaurant commercial name (e.g. `Burger Barn`) |
| `slug` | `text` | `NOT NULL, UNIQUE, CHECK (trim(slug) <> '')` | URL slug (e.g. `burger-barn`) |
| `category` | `text` | `NOT NULL, DEFAULT 'Burgers'` | Primary food genre |
| `description` | `text` | `NULLABLE` | Promotional summary |
| `image_url` | `text` | `NULLABLE` | High-res food imagery |
| `campus_id` | `uuid` | `NULLABLE, REFERENCES campuses(id) ON DELETE SET NULL` | Linked campus (`NULL` if multi-campus chain) |
| `is_active` | `boolean` | `NOT NULL, DEFAULT true` | Whether accepting group cravings |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Record creation timestamp |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Automatic trigger-updated timestamp |

---

### 1.4 `menu_items`
Dishes available for individual student order selection during checkout.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique menu item identifier |
| `restaurant_id` | `uuid` | `NOT NULL, REFERENCES restaurants(id) ON DELETE CASCADE` | Owning restaurant |
| `name` | `text` | `NOT NULL` | Item title (e.g. `Classic Smash Burger + Fries`) |
| `price` | `numeric(10,2)` | `NOT NULL, CHECK (price >= 0)` | Standard regular menu price in INR |
| `description` | `text` | `NULLABLE` | Ingredients and description |
| `is_veg` | `boolean` | `NOT NULL, DEFAULT true` | Vegetarian indicator |
| `is_popular` | `boolean` | `NOT NULL, DEFAULT false` | "Popular" badge indicator |
| `image_url` | `text` | `NULLABLE` | Dish photo |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Record creation timestamp |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Automatic trigger-updated timestamp |

---

### 1.5 `craving_pools`
The core entity representing an active, locking, unlocked, or expired collective craving group.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Unique pool identifier |
| `creator_id` | `uuid` | `NOT NULL, REFERENCES profiles(id) ON DELETE CASCADE` | Student who initiated the craving |
| `restaurant_id` | `uuid` | `NULLABLE, REFERENCES restaurants(id) ON DELETE SET NULL` | Linked partner restaurant |
| `restaurant_name` | `text` | `NOT NULL, CHECK (trim(restaurant_name) <> '')` | Display restaurant name |
| `normalized_restaurant` | `text` | `NOT NULL` | Cleaned lowercase string for fuzzy matching |
| `food_name` | `text` | `NOT NULL, CHECK (trim(food_name) <> '')` | Craving title (e.g. `Double smash burgers`) |
| `category` | `text` | `NOT NULL` | Genre (`Burgers`, `Momos`, `Pizza`, etc.) |
| `campus_id` | `uuid` | `NOT NULL, REFERENCES campuses(id) ON DELETE CASCADE` | Associated campus |
| `zone` | `text` | `NOT NULL, CHECK (trim(zone) <> '')` | Targeted campus delivery drop-off zone |
| `time_window` | `text` | `NOT NULL` | Delivery time slot (e.g. `Tonight · 8:30 PM - 9:00 PM`) |
| `target_participants` | `integer` | `NOT NULL, CHECK (target_participants >= 2)` | Threshold to achieve full unlock |
| `budget_per_person` | `numeric(10,2)` | `NOT NULL, CHECK (budget_per_person > 0)` | Target budget per student in INR |
| `price_range` | `text` | `NOT NULL, DEFAULT ''` | Display price range (e.g. `₹140 - ₹240`) |
| `deal_description` | `text` | `NOT NULL, DEFAULT ''` | Summary description of top deal |
| `image_url` | `text` | `NULLABLE` | Card visual |
| `status` | `text` | `NOT NULL, DEFAULT 'ACTIVE', CHECK (status IN ('ACTIVE', 'LOCKING', 'UNLOCKED', 'EXPIRED', 'CANCELLED'))` | Central lifecycle state |
| `deadline_minutes` | `integer` | `NOT NULL, DEFAULT 15` | Total active lifespan in minutes |
| `expires_at` | `timestamptz` | `NOT NULL` | Wall-clock expiration timestamp |
| `locked_at` | `timestamptz` | `NULLABLE` | Timestamp entered `LOCKING` state |
| `unlocked_at` | `timestamptz` | `NULLABLE` | Timestamp achieved `UNLOCKED` state |
| `expired_at` | `timestamptz` | `NULLABLE` | Timestamp transitioned to `EXPIRED` |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Pool creation timestamp |
| `updated_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Automatic trigger-updated timestamp |

---

### 1.6 `pool_participants`
Represents authentic user participation in a craving pool.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Membership record ID |
| `pool_id` | `uuid` | `NOT NULL, REFERENCES craving_pools(id) ON DELETE CASCADE` | Joined craving pool |
| `user_id` | `uuid` | `NOT NULL, REFERENCES profiles(id) ON DELETE CASCADE` | Participating student |
| `role` | `text` | `NOT NULL, DEFAULT 'Participant', CHECK (role IN ('Host', 'Participant'))` | Role in group |
| `joined_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Join timestamp |

> [!IMPORTANT]
> **Unique Constraint:** `UNIQUE(pool_id, user_id)` guarantees at the database engine level that no user can join the same pool more than once.

---

### 1.7 `deal_tiers`
Stores multi-tier milestones and structured reward specifications per pool.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Tier record identifier |
| `pool_id` | `uuid` | `NOT NULL, REFERENCES craving_pools(id) ON DELETE CASCADE` | Parent craving pool |
| `tier_number` | `integer` | `NOT NULL, CHECK (tier_number >= 1)` | Sequence order (1, 2, 3...) |
| `participants_required` | `integer` | `NOT NULL, CHECK (participants_required >= 1)` | Milestone threshold |
| `reward_type` | `text` | `NOT NULL, CHECK (reward_type IN ('discount', 'free_item', 'cashback'))` | Structured reward category |
| `discount_type` | `text` | `CHECK (discount_type IS NULL OR discount_type IN ('percent', 'fixed'))` | Calculation formula |
| `reward_value` | `numeric(10,2)` | `NOT NULL, DEFAULT 0, CHECK (reward_value >= 0)` | Numeric percentage or fixed rupee value |
| `title` | `text` | `NOT NULL, CHECK (trim(title) <> '')` | Display title (e.g. `Tier 1: 15% OFF`) |
| `description` | `text` | `NOT NULL, DEFAULT ''` | Detailed reward explanation |
| `sort_order` | `integer` | `NOT NULL, DEFAULT 1` | Sort priority |
| `created_at` | `timestamptz` | `NOT NULL, DEFAULT now()` | Tier creation timestamp |

> [!IMPORTANT]
> **Unique Constraint:** `UNIQUE(pool_id, tier_number)` prevents duplicate tier sequence entries for a pool.

---

## 2. Server-Derived Counts & The `craving_pools_with_counts` View

In consumer startup architectures, **client-provided counts cannot be trusted**. In the local prototype, `craving.count` was stored in memory. In PostgreSQL, the count is dynamically derived:

```sql
create or replace view public.craving_pools_with_counts as
select 
    p.*,
    coalesce(count(pp.id), 0)::integer as participant_count,
    case 
        when coalesce(count(pp.id), 0) >= p.target_participants then true 
        else false 
    end as is_target_met
from public.craving_pools p
left join public.pool_participants pp on pp.pool_id = p.id
group by p.id;
```

This architectural decision completely eliminates participant-vs-count drift bugs.

---

## 3. Query Optimization Indexes

1. **`idx_craving_pools_campus_status_created`:** `(campus_id, status, created_at desc)`
   - Accelerates the primary Campus Feed view filtering active cravings by campus.
2. **`idx_craving_pools_campus_zone`:** `(campus_id, zone, status)`
   - Optimizes delivery zone filtering and Smart Matching searches.
3. **`idx_craving_pools_status_expires`:** `(status, expires_at)`
   - Powers the real-time background expiry workers without scanning the entire table.
4. **`idx_craving_pools_normalized_restaurant`:** `(normalized_restaurant)`
   - Accelerates instant fuzzy restaurant matching when starting a new craving.
5. **`idx_pool_participants_pool` / `idx_pool_participants_user`:**
   - Instant avatar stack loading and "My Cravings" membership lookups.
6. **`idx_deal_tiers_pool_participants`:** `(pool_id, participants_required asc)`
   - Guarantees fast, ordered milestone lookups.

---

## 4. Row Level Security (RLS) Summary

All 7 tables enforce Row Level Security:

| Table | SELECT | INSERT | UPDATE | DELETE |
| :--- | :--- | :--- | :--- | :--- |
| `campuses` | Public | Admins only | Admins only | Admins only |
| `profiles` | Authenticated | User self-only (`auth.uid() = id`) | User self-only (`auth.uid() = id`, cannot elevate role) | Disallowed |
| `restaurants` | Public | Admins only | Admins only | Admins only |
| `menu_items` | Public | Admins only | Admins only | Admins only |
| `craving_pools` | Public | Authenticated (`creator_id = auth.uid()`, `ACTIVE` only) | Creator while `ACTIVE` | Creator while `ACTIVE` |
| `pool_participants` | Public | User self-only (`auth.uid() = user_id`, `ACTIVE` only) | Disallowed | User self-only (`auth.uid() = user_id`) |
| `deal_tiers` | Public | Pool creator on creation | Creator while `ACTIVE` | Creator while `ACTIVE` |
