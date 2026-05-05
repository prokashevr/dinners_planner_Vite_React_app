-- Run this in the Supabase SQL editor against a fresh project.
-- It creates the `recipes` table, enables RLS, and installs four
-- user-scoped policies. A dev-only public-read policy is at the
-- bottom — drop it before opening the app to other users.

create extension if not exists "pgcrypto";

create table if not exists public.recipes (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    name text not null,
    author text not null check (author in ('Katya', 'Roma')),
    proteins text[] not null default '{}',
    complexity text not null check (complexity in ('simple', 'medium', 'complex')),
    days_covered smallint not null check (days_covered between 1 and 2),
    ingredients text not null default '',
    instructions text not null default '',
    source_url text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists recipes_user_id_idx on public.recipes (user_id);
create index if not exists recipes_user_name_idx on public.recipes (user_id, name);

alter table public.recipes enable row level security;

-- Per-user CRUD policies. auth.uid() must equal user_id on every operation.

drop policy if exists "recipes_select_own" on public.recipes;
create policy "recipes_select_own"
    on public.recipes
    for select
    using (auth.uid() = user_id);

drop policy if exists "recipes_insert_own" on public.recipes;
create policy "recipes_insert_own"
    on public.recipes
    for insert
    with check (auth.uid() = user_id);

drop policy if exists "recipes_update_own" on public.recipes;
create policy "recipes_update_own"
    on public.recipes
    for update
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

drop policy if exists "recipes_delete_own" on public.recipes;
create policy "recipes_delete_own"
    on public.recipes
    for delete
    using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- DEV-ONLY public-read policy. Comment this out (or `drop policy ...`) before
-- inviting other users — it lets any authenticated user read every recipe.
-- ---------------------------------------------------------------------------
-- drop policy if exists "recipes_dev_public_read" on public.recipes;
-- create policy "recipes_dev_public_read"
--     on public.recipes
--     for select
--     using (true);
