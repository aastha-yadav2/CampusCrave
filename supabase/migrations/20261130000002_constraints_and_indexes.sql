-- ==============================================================================
-- CAMPUS CRAVE — Migration 0002: Constraints, Triggers & Performance Indexes
-- Phase 4.1: Database Integrity & Query Optimization
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Automatic updated_at Trigger Function
-- ------------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

-- Apply updated_at triggers to all mutable tables
drop trigger if exists set_campuses_updated_at on public.campuses;
create trigger set_campuses_updated_at
    before update on public.campuses
    for each row execute function public.handle_updated_at();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
    before update on public.profiles
    for each row execute function public.handle_updated_at();

drop trigger if exists set_restaurants_updated_at on public.restaurants;
create trigger set_restaurants_updated_at
    before update on public.restaurants
    for each row execute function public.handle_updated_at();

drop trigger if exists set_menu_items_updated_at on public.menu_items;
create trigger set_menu_items_updated_at
    before update on public.menu_items
    for each row execute function public.handle_updated_at();

drop trigger if exists set_craving_pools_updated_at on public.craving_pools;
create trigger set_craving_pools_updated_at
    before update on public.craving_pools
    for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Enhanced Data Validation Constraints
-- ------------------------------------------------------------------------------
-- Non-empty strings
alter table public.campuses
    add constraint check_campus_name_not_empty check (trim(name) <> '');

alter table public.restaurants
    add constraint check_restaurant_name_not_empty check (trim(name) <> ''),
    add constraint check_restaurant_slug_not_empty check (trim(slug) <> '');

alter table public.craving_pools
    add constraint check_pool_food_name_not_empty check (trim(food_name) <> ''),
    add constraint check_pool_restaurant_not_empty check (trim(restaurant_name) <> ''),
    add constraint check_pool_zone_not_empty check (trim(zone) <> '');

alter table public.deal_tiers
    add constraint check_tier_title_not_empty check (trim(title) <> '');

-- ------------------------------------------------------------------------------
-- 3. Query Performance Indexes
-- Optimizes common application query patterns
-- ------------------------------------------------------------------------------

-- Campuses: Fast active lookup and slug search
create index if not exists idx_campuses_slug on public.campuses(slug);
create index if not exists idx_campuses_active on public.campuses(is_active);

-- Profiles: Campus filter and lookup
create index if not exists idx_profiles_campus on public.profiles(campus_id);

-- Restaurants: Slug & Campus lookup
create index if not exists idx_restaurants_slug on public.restaurants(slug);
create index if not exists idx_restaurants_campus on public.restaurants(campus_id);
create index if not exists idx_restaurants_category on public.restaurants(category);

-- Menu items: Restaurant lookup
create index if not exists idx_menu_items_restaurant on public.menu_items(restaurant_id);

-- Craving Pools: Core filtering patterns
-- 1. Active pools per campus ordered by recency
create index if not exists idx_craving_pools_campus_status_created 
    on public.craving_pools(campus_id, status, created_at desc);

-- 2. Zone filtering within campus
create index if not exists idx_craving_pools_campus_zone 
    on public.craving_pools(campus_id, zone, status);

-- 3. Expiry evaluation query (finding active pools needing transition)
create index if not exists idx_craving_pools_status_expires 
    on public.craving_pools(status, expires_at);

-- 4. Restaurant search / matching
create index if not exists idx_craving_pools_normalized_restaurant 
    on public.craving_pools(normalized_restaurant);

-- 5. Creator lookup (My Cravings)
create index if not exists idx_craving_pools_creator 
    on public.craving_pools(creator_id);

-- Pool Participants: Join and membership checks
create index if not exists idx_pool_participants_pool on public.pool_participants(pool_id);
create index if not exists idx_pool_participants_user on public.pool_participants(user_id);
create index if not exists idx_pool_participants_joined_at on public.pool_participants(pool_id, joined_at);

-- Deal Tiers: Ordered tier milestone lookup
create index if not exists idx_deal_tiers_pool_participants 
    on public.deal_tiers(pool_id, participants_required asc);

-- ------------------------------------------------------------------------------
-- 4. Convenience View: craving_pools_with_counts
-- Derives real participant count server-side without relying on client counts
-- ------------------------------------------------------------------------------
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

comment on view public.craving_pools_with_counts is 'Craving pools with server-derived participant counts';
