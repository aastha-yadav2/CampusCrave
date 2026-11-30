-- ==============================================================================
-- CAMPUS CRAVE — Migration 0003: Row Level Security (RLS) Policies
-- Phase 4.1: Secure Data Access & Multi-tenant Protection
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Enable RLS on All Tables
-- ------------------------------------------------------------------------------
alter table public.campuses enable row level security;
alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.menu_items enable row level security;
alter table public.craving_pools enable row level security;
alter table public.pool_participants enable row level security;
alter table public.deal_tiers enable row level security;

-- ------------------------------------------------------------------------------
-- 2. Campuses Policies
-- Public read-only catalog; modifications restricted to admin service_role
-- ------------------------------------------------------------------------------
create policy "campuses_public_read"
    on public.campuses for select
    using (is_active = true);

-- ------------------------------------------------------------------------------
-- 3. Profiles Policies
-- Users can view profiles; users can only modify their own profile
-- ------------------------------------------------------------------------------
create policy "profiles_authenticated_read"
    on public.profiles for select
    to authenticated
    using (true);

create policy "profiles_user_insert_own"
    on public.profiles for insert
    to authenticated
    with check (auth.uid() = id);

create policy "profiles_user_update_own"
    on public.profiles for update
    to authenticated
    using (auth.uid() = id)
    with check (
        auth.uid() = id 
        and role = (select p.role from public.profiles p where p.id = auth.uid()) -- Prevents self-elevation of role
    );

-- ------------------------------------------------------------------------------
-- 4. Restaurants & Menu Items Policies
-- Public read-only; writes restricted to service_role / administrative accounts
-- ------------------------------------------------------------------------------
create policy "restaurants_public_read"
    on public.restaurants for select
    using (is_active = true);

create policy "menu_items_public_read"
    on public.menu_items for select
    using (true);

-- ------------------------------------------------------------------------------
-- 5. Craving Pools Policies
-- Public discovery; authenticated pool creation; creator-scoped modifications
-- ------------------------------------------------------------------------------
-- Anyone can discover active/unlocked pools on campus
create policy "craving_pools_public_read"
    on public.craving_pools for select
    using (true);

-- Authenticated students can start a craving pool as creator
create policy "craving_pools_authenticated_insert"
    on public.craving_pools for insert
    to authenticated
    with check (
        auth.uid() = creator_id
        and status = 'ACTIVE'
    );

-- Creators can update pool metadata only while the pool is ACTIVE
create policy "craving_pools_creator_update"
    on public.craving_pools for update
    to authenticated
    using (
        auth.uid() = creator_id 
        and status = 'ACTIVE'
    )
    with check (
        auth.uid() = creator_id
    );

-- Creators can cancel/delete their pool only while it is ACTIVE
create policy "craving_pools_creator_delete"
    on public.craving_pools for delete
    to authenticated
    using (
        auth.uid() = creator_id 
        and status = 'ACTIVE'
    );

-- ------------------------------------------------------------------------------
-- 6. Pool Participants Policies
-- Public participant viewing (avatar stacks); self-only join/leave
-- ------------------------------------------------------------------------------
-- Anyone can see who is in a pool
create policy "pool_participants_public_read"
    on public.pool_participants for select
    using (true);

-- Authenticated users can only join as themselves
create policy "pool_participants_self_insert"
    on public.pool_participants for insert
    to authenticated
    with check (
        auth.uid() = user_id
        -- Ensure the pool is active and not already closed
        and exists (
            select 1 from public.craving_pools
            where id = pool_id and status = 'ACTIVE' and now() < expires_at
        )
    );

-- Users can leave a pool by deleting their own record (while pool is ACTIVE)
create policy "pool_participants_self_delete"
    on public.pool_participants for delete
    to authenticated
    using (
        auth.uid() = user_id
        and exists (
            select 1 from public.craving_pools
            where id = pool_id and status = 'ACTIVE'
        )
    );

-- ------------------------------------------------------------------------------
-- 7. Deal Tiers Policies
-- Public read for milestone rewards; creator or backend insert
-- ------------------------------------------------------------------------------
create policy "deal_tiers_public_read"
    on public.deal_tiers for select
    using (true);

create policy "deal_tiers_creator_insert"
    on public.deal_tiers for insert
    to authenticated
    with check (
        exists (
            select 1 from public.craving_pools
            where id = pool_id and creator_id = auth.uid() and status = 'ACTIVE'
        )
    );

-- ------------------------------------------------------------------------------
-- 8. Auth Hook Trigger: Auto-create public.profiles on auth.users Signup
-- ------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
declare
    user_name text;
    user_initials text;
begin
    user_name := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1));
    user_initials := upper(substring(user_name from 1 for 2));

    insert into public.profiles (id, display_name, initials, avatar_bg, role)
    values (
        new.id,
        user_name,
        user_initials,
        'bg-brand-500 text-white font-bold',
        'student'
    )
    on conflict (id) do nothing;

    return new;
end;
$$ language plpgsql security definer;

-- Trigger firing on every new user sign-up in Supabase Auth
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();
