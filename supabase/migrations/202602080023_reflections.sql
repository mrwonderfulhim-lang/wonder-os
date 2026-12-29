-- The Reflections journal (owner's ruling, Dec 29, 2026 — item 3 of
-- the six Wondrissa builds; ported from The Wonder Companion's
-- "My Reflections")
--
-- Adds the member journal table behind /portal/reflections:
--   reflections — one row per saved piece of a member's own writing.
--                 Entries are written free-form or from a prompt; the
--                 five Heart Reset reflection modules (item 4) save
--                 here with their module_id and prompt attached.
--
-- The portal page reads and writes with the member's own session
-- (the client_checkins pattern), so RLS carries the privacy: a
-- member can select, insert, update, and delete ONLY their own rows.
-- The service role keeps full access for server-side use.
--
-- Until this migration is applied the Reflections page shows its
-- friendly "being set up" state instead of failing.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------ reflections
create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  module_id text,
  prompt text,
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reflections_user_created
  on public.reflections (user_id, created_at desc);

-- ------------------------------------------------------------ row security
alter table public.reflections enable row level security;

drop policy if exists reflections_select_own on public.reflections;
create policy reflections_select_own on public.reflections
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists reflections_insert_own on public.reflections;
create policy reflections_insert_own on public.reflections
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists reflections_update_own on public.reflections;
create policy reflections_update_own on public.reflections
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists reflections_delete_own on public.reflections;
create policy reflections_delete_own on public.reflections
  for delete to authenticated
  using (auth.uid() = user_id);

-- Table grants: RLS above still restricts every row; the service role
-- bypasses RLS and keeps full access for server-side use.
revoke all on public.reflections from anon;
grant select, insert, update, delete on public.reflections to authenticated;
grant all on public.reflections to service_role;
