-- ==============================================================================
-- CAMPUS CRAVE — Migration 0001: Initial Schema
-- Phase 4.1: Foundational Database Architecture
-- ==============================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Table: campuses
-- Represents college campuses supported by Campus Crave
-- ------------------------------------------------------------------------------
create table if not exists public.campuses (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique,
    name text not null,
    university_name text,
    city text not null,
    state text,
    country text not null default 'India',
    zones text[] not null default '{}',
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

comment on table public.campuses is 'College campuses and designated campus delivery zones';

-- ------------------------------------------------------------------------------
-- 2. Table: profiles
-- Application user profiles linked to Supabase Auth (auth.users)
-- ------------------------------------------------------------------------------
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    display_name text not null,
    initials text,
    avatar_bg text not null default 'bg-brand-500 text-white font-bold',
    avatar_url text,
    campus_id uuid references public.campuses(id) on delete set null,
    primary_zone text,
    role text not null default 'student' check (role in ('student', 'campus_lead', 'admin')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public student profiles strictly linked to Supabase auth accounts';

-- ------------------------------------------------------------------------------
-- 3. Table: restaurants
-- Food partners and campus dining providers
-- ------------------------------------------------------------------------------
create table if not exists public.restaurants (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    slug text not null unique,
    category text not null default 'Burgers',
    description text,
    image_url text,
    campus_id uuid references public.campuses(id) on delete set null,
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

comment on table public.restaurants is 'Campus restaurant partners and food outlets';

-- ------------------------------------------------------------------------------
-- 4. Table: menu_items
-- Catalog of dishes offered by restaurants for individual order checkout
-- ------------------------------------------------------------------------------
create table if not exists public.menu_items (
    id uuid primary key default gen_random_uuid(),
    restaurant_id uuid not null references public.restaurants(id) on delete cascade,
    name text not null,
    price numeric(10, 2) not null check (price >= 0),
    description text,
    is_veg boolean not null default true,
    is_popular boolean not null default false,
    image_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

comment on table public.menu_items is 'Restaurant menu items available for student checkout';

-- ------------------------------------------------------------------------------
-- 5. Table: craving_pools
-- Core shared craving pools with typed lifecycle states
-- ------------------------------------------------------------------------------
create table if not exists public.craving_pools (
    id uuid primary key default gen_random_uuid(),
    creator_id uuid not null references public.profiles(id) on delete cascade,
    restaurant_id uuid references public.restaurants(id) on delete set null,
    restaurant_name text not null,
    normalized_restaurant text not null,
    food_name text not null,
    category text not null,
    campus_id uuid not null references public.campuses(id) on delete cascade,
    zone text not null,
    time_window text not null,
    target_participants integer not null check (target_participants >= 2),
    budget_per_person numeric(10, 2) not null check (budget_per_person > 0),
    price_range text not null default '',
    deal_description text not null default '',
    image_url text,
    status text not null default 'ACTIVE' check (status in ('ACTIVE', 'LOCKING', 'UNLOCKED', 'EXPIRED', 'CANCELLED')),
    deadline_minutes integer not null default 15,
    expires_at timestamptz not null,
    locked_at timestamptz,
    unlocked_at timestamptz,
    expired_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

comment on table public.craving_pools is 'Collective student craving pools with lifecycle state machine';

-- ------------------------------------------------------------------------------
-- 6. Table: pool_participants
-- Authenticated user participation in craving pools
-- ------------------------------------------------------------------------------
create table if not exists public.pool_participants (
    id uuid primary key default gen_random_uuid(),
    pool_id uuid not null references public.craving_pools(id) on delete cascade,
    user_id uuid not null references public.profiles(id) on delete cascade,
    role text not null default 'Participant' check (role in ('Host', 'Participant')),
    joined_at timestamptz not null default now(),
    constraint unique_pool_participant unique (pool_id, user_id)
);

comment on table public.pool_participants is 'Live participant membership linking profiles to pools';

-- ------------------------------------------------------------------------------
-- 7. Table: deal_tiers
-- Structured milestone rewards per craving pool
-- ------------------------------------------------------------------------------
create table if not exists public.deal_tiers (
    id uuid primary key default gen_random_uuid(),
    pool_id uuid not null references public.craving_pools(id) on delete cascade,
    tier_number integer not null check (tier_number >= 1),
    participants_required integer not null check (participants_required >= 1),
    reward_type text not null check (reward_type in ('discount', 'free_item', 'cashback')),
    discount_type text check (discount_type is null or discount_type in ('percent', 'fixed')),
    reward_value numeric(10, 2) not null default 0 check (reward_value >= 0),
    title text not null,
    description text not null default '',
    sort_order integer not null default 1,
    created_at timestamptz not null default now(),
    constraint unique_pool_tier_number unique (pool_id, tier_number)
);

comment on table public.deal_tiers is 'Multi-tier discount and complimentary reward milestones per pool';
