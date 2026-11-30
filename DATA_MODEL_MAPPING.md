# Campus Crave — Frontend to Database Data Model Mapping

This document provides a field-by-field mapping between the existing frontend TypeScript interfaces (defined in [src/types/index.ts](file:///d:/Swiggy/campus-crave/src/types/index.ts)) and the normalized Supabase PostgreSQL database schema.

---

## 1. Craving Pool Mapping (`Craving` → `craving_pools`)

| Frontend `Craving` Property | PostgreSQL Column | Type | Category | Mapping / Derivation Rule |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `uuid` | Direct | Local prototype used integer IDs (`Date.now()`); Supabase uses UUIDs (`gen_random_uuid()`). |
| `restaurant` | `restaurant_name` | `text` | Direct | Direct string mapping. |
| `normalizedRestaurant` | `normalized_restaurant` | `text` | Direct | Lowercased, stripped punctuation for fast fuzzy lookups. |
| `food` | `food_name` | `text` | Direct | Food craving title. |
| `category` | `category` | `text` | Direct | Food genre (`Burgers`, `Pizza`, etc.). |
| `campus` | `campus_id` | `uuid` | Normalized | In frontend this was a display string; in PostgreSQL it is a foreign key referencing `campuses(id)`. |
| `zone` | `zone` | `text` | Direct | Exact campus drop-off zone. |
| `timeWindow` | `time_window` | `text` | Direct | Delivery window string. |
| `count` | — | `integer` | **Derived** | **Never stored directly in DB.** Dynamically derived via `count(pp.id)` from `pool_participants` to guarantee integrity. |
| `target` | `target_participants` | `integer` | Direct | Minimum participant threshold to achieve 100% pool unlock. |
| `deal` | `deal_description` | `text` | Direct / Derived | Summary headline of active deal; derived from top achieved tier or stored default. |
| `dealDiscount` | — | `numeric` | **Derived** | Calculated at checkout via `calculateOrderDiscount()` based on cart subtotal and achieved tier. |
| `priceRange` | `price_range` | `text` | Direct | Display budget range (e.g. `₹140 - ₹240`). |
| `budgetPerPerson` | `budget_per_person` | `numeric(10,2)` | Direct | Target budget per person in INR. |
| `image` | `image_url` | `text` | Direct | Banner food imagery URL. |
| `deadlineMinutes` | `deadline_minutes` | `integer` | Direct | Pool active duration in minutes. |
| `status` | `status` | `text` | Direct | Centralized lifecycle state (`ACTIVE`, `LOCKING`, `UNLOCKED`, `EXPIRED`, `CANCELLED`). |
| `tiers` | — | Relation | Normalized | Extracted into separate `deal_tiers` table linked by `pool_id`. |
| `currentTierId` | — | `uuid` | **Derived** | Determined dynamically by comparing `participant_count` against `deal_tiers.participants_required`. |
| `createdAt` | `created_at` | `timestamptz` | Direct | Epoch ms in frontend; ISO-8601 timestamptz in PostgreSQL. |
| `expiresAt` | `expires_at` | `timestamptz` | Direct | Epoch ms in frontend; ISO-8601 timestamptz in PostgreSQL. |
| `joined` | — | `boolean` | **Derived** | Determined client-side by checking if `current_user.id` exists in `pool_participants`. |
| `isUserCreated` | — | `boolean` | **Derived** | Determined client-side: `craving_pools.creator_id === current_user.id`. |
| `participants` | — | Relation | Normalized | Extracted into `pool_participants` table joined with `profiles`. |
| `menu` | — | Relation | Normalized | Extracted into `menu_items` table linked by `restaurant_id`. |
| `unlockedAt` | `unlocked_at` | `timestamptz` | Direct | Timestamp deal unlocked. |
| `lockedAt` | `locked_at` | `timestamptz` | Direct | Timestamp pool entered locking state. |
| `expiredAt` | `expired_at` | `timestamptz` | Direct | Timestamp pool closed. |

---

## 2. Deal Tier Mapping (`DealTier` → `deal_tiers`)

| Frontend `DealTier` Property | PostgreSQL Column | Type | Category | Mapping / Derivation Rule |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `id` | `uuid` | Direct | Unique tier identifier. |
| `tierNumber` | `tier_number` | `integer` | Direct | 1, 2, 3 sequence index. |
| `participantsRequired` | `participants_required` | `integer` | Direct | Milestone participation threshold. |
| `rewardType` | `reward_type` | `text` | Direct | `'discount'`, `'free_item'`, or `'cashback'`. |
| `discountType` | `discount_type` | `text` | Direct | `'percent'` or `'fixed'`. |
| `rewardValue` | `reward_value` | `numeric(10,2)` | Direct | Discount amount (e.g. 20 for 20%, or 50 for ₹50). Strict 0 for `free_item`. |
| `title` | `title` | `text` | Direct | Tier headline (e.g. `Tier 1: 15% OFF`). |
| `description` | `description` | `text` | Direct | Explanatory description. |

---

## 3. Participant Mapping (`Participant` → `pool_participants` + `profiles`)

| Frontend `Participant` Property | Destination | Category | Mapping / Derivation Rule |
| :--- | :--- | :--- | :--- |
| `id` | `pool_participants.id` | Direct | Unique membership UUID. |
| `name` | `profiles.display_name` | Normalized | Student name stored in `profiles`. |
| `initial` | `profiles.initials` | Normalized | Avatar initials stored in `profiles`. |
| `avatarBg` | `profiles.avatar_bg` | Normalized | Tailwind color badge token stored in `profiles`. |
| `role` | `pool_participants.role` | Direct | `'Host'` or `'Participant'`. |
| `joinedAt` | `pool_participants.joined_at` | Direct | Join timestamp. |

---

## 4. Campus Mapping (`CampusOption` → `campuses`)

| Frontend `CampusOption` Property | PostgreSQL Column | Type | Category | Mapping / Derivation Rule |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `slug` / `id` | `text` / `uuid` | Normalized | Slug matches frontend key (`srhu-dehradun`, `bits-pilani`). UUID is primary key. |
| `name` | `name` | `text` | Direct | Campus title. |
| `city` | `city` | `text` | Direct | City location. |
| `zones` | `zones` | `text[]` | Direct | PostgreSQL native text array of drop-off locations. |
| `activeCravingsCount` | — | `integer` | **Derived** | Derived via `count(craving_pools.id)` where `status = 'ACTIVE'`. |
| `studentsCount` | — | `integer` | **Derived** | Derived via `count(profiles.id)` where `campus_id = campuses.id`. |

---

## 5. Security & Trust Boundaries

### Values That MUST NEVER Be Trusted from Client Input
1. **`participant_count`:** Clients cannot provide or update pool counts. All counts must be calculated by counting real `pool_participants` rows in PostgreSQL.
2. **`status` Transitions:** Clients cannot directly update a pool from `ACTIVE` to `UNLOCKED`. State transitions must only be performed by validated server functions or background cron workers.
3. **`dealDiscount` / Final Price:** Monetary discounts are strictly calculated server-side based on `calculateOrderDiscount()` against the cart total and verified achieved tier.
4. **`user_id` in Participation:** Clients can only insert `user_id = auth.uid()`. An authenticated student cannot join on behalf of another user.
5. **`role` Elevation:** Students cannot modify their role to `admin` or `campus_lead`.
