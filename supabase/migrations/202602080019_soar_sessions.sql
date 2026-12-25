-- SOAR Into 17 Questions™ — Retention Tier experience
--
-- Adds:
--   soar_sessions — one row per completed SOAR session a member runs at
--                   /portal/soar. answers is a jsonb map of question
--                   number (as text) to the member's written answer;
--                   integration_rise / integration_action hold the
--                   integration page ("Today, I choose to rise by ___"
--                   and the one aligned action within 24 hours).
--
-- ACCESS: the experience itself is gated in the app by the Retention
-- Tier entitlement (entitlements.product_key = 'retention-49', the same
-- check the Retention Room uses). This table only stores sessions.
--
-- SECURITY: RLS is on. Signed-in users can read and write ONLY their own
-- rows (auth.uid() checks), mirroring client_checkins (migration 003).
-- The service role keeps full access.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------- soar_sessions
create table if not exists public.soar_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  integration_rise text not null default '',
  integration_action text not null default '',
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_soar_sessions_user_created
  on public.soar_sessions (user_id, created_at desc);

-- ------------------------------------------------------------ row security
alter table public.soar_sessions enable row level security;

-- soar_sessions: read/write your own sessions only.
drop policy if exists soar_sessions_select_own on public.soar_sessions;
create policy soar_sessions_select_own on public.soar_sessions
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists soar_sessions_insert_own on public.soar_sessions;
create policy soar_sessions_insert_own on public.soar_sessions
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists soar_sessions_update_own on public.soar_sessions;
create policy soar_sessions_update_own on public.soar_sessions
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Table grants: RLS above still restricts every row; the service role
-- bypasses RLS and keeps full access for server-side use.
revoke all on public.soar_sessions from anon;
grant select, insert, update on public.soar_sessions to authenticated;
grant all on public.soar_sessions to service_role;
