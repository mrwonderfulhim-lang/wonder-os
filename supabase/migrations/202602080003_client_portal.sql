-- Client Portal V1 (The Heart Reset™)
--
-- Adds the tables behind the client portal at /portal:
--   profiles        — one row per Supabase Auth user, carrying their role
--   client_progress — where a client is in the 8-week program
--   client_checkins — a client's daily check-in notes
--
-- ROLE MODEL (how AuthGate decides where a signed-in user lands):
--   * A profiles row with role = 'admin'  → Mission Control dashboard.
--   * A profiles row with role = 'client' → redirected to /portal, and the
--     admin dashboard is never rendered for them.
--   * NO profiles row (or this migration not applied yet) → the user is
--     treated as ADMIN. This is deliberate: the portal must never lock the
--     owner out of his own Mission Control just because a row is missing.
--   * If NEXT_PUBLIC_ADMIN_EMAIL is set in the app environment, a signed-in
--     user with NO profiles row whose email does NOT match it is treated as
--     a client instead (new sign-ups default to the portal). A matching
--     email, or the variable being unset, keeps the admin fallback above.
--
-- HOW TO FLIP A USER TO CLIENT (owner, run here in the SQL Editor):
--   insert into public.profiles (id, role)
--   values ('<auth-user-uuid>', 'client')
--   on conflict (id) do update set role = excluded.role;
-- (Find the uuid under Authentication → Users in the Supabase dashboard.)
-- Flip back to admin the same way with role = 'admin', or delete the row.
--
-- New profiles default to role 'client' when a row is created without one.
--
-- SECURITY: RLS is on for all three tables. Signed-in users can read and
-- write ONLY their own rows (auth.uid() checks). Clients cannot touch the
-- profiles table beyond reading their own row, so nobody can promote
-- themselves to admin from the browser. The service role (server-side /
-- SQL Editor) keeps full access.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'client' check (role in ('admin', 'client')),
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------- client_progress
create table if not exists public.client_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  phase integer not null default 1 check (phase between 1 and 4),
  current_day integer not null default 1 check (current_day >= 1),
  updated_at timestamptz not null default now()
);

create index if not exists idx_client_progress_user_id
  on public.client_progress (user_id);

-- --------------------------------------------------------- client_checkins
create table if not exists public.client_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  checkin_date date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_client_checkins_user_date
  on public.client_checkins (user_id, checkin_date desc);

-- ------------------------------------------------------------ row security
alter table public.profiles enable row level security;
alter table public.client_progress enable row level security;
alter table public.client_checkins enable row level security;

-- profiles: a signed-in user may read only their own row. No client-side
-- insert/update/delete at all — role changes happen via the SQL Editor or
-- the service role, so a client can never promote themselves.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (auth.uid() = id);

-- client_progress: full read/write on your own row only.
drop policy if exists client_progress_select_own on public.client_progress;
create policy client_progress_select_own on public.client_progress
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists client_progress_insert_own on public.client_progress;
create policy client_progress_insert_own on public.client_progress
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists client_progress_update_own on public.client_progress;
create policy client_progress_update_own on public.client_progress
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- client_checkins: read/write your own check-ins only.
drop policy if exists client_checkins_select_own on public.client_checkins;
create policy client_checkins_select_own on public.client_checkins
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists client_checkins_insert_own on public.client_checkins;
create policy client_checkins_insert_own on public.client_checkins
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists client_checkins_update_own on public.client_checkins;
create policy client_checkins_update_own on public.client_checkins
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Table grants: RLS above still restricts every row; the service role
-- bypasses RLS and keeps full access for server-side use.
revoke all on public.profiles, public.client_progress, public.client_checkins
  from anon;
grant select on public.profiles to authenticated;
grant select, insert, update on public.client_progress to authenticated;
grant select, insert, update on public.client_checkins to authenticated;
grant all on public.profiles, public.client_progress, public.client_checkins
  to service_role;
