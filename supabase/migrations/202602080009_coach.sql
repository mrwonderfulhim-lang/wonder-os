-- GroundedGuide, the Wonder Coach (activated Dec 18, 2026)
--
-- Adds the persistence table behind the portal Coach page at
-- /portal/coach and POST /api/coach/chat:
--   coach_messages — one row per message in a member's conversation
--                    with GroundedGuide (role 'user' | 'assistant').
--
-- The chat route writes with the service role (server-side only, after
-- verifying the member's own access token) and reads back the member's
-- own rows the same way. Until this migration is applied the coach still
-- works: the route's persistence calls fail soft and the client carries
-- the conversation for the session.
--
-- SECURITY: RLS is on. Signed-in users can read and insert ONLY their
-- own messages (auth.uid() checks), exactly like client_checkins. The
-- service role keeps full access.

create extension if not exists pgcrypto;

-- --------------------------------------------------------- coach_messages
create table if not exists public.coach_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_coach_messages_user_created
  on public.coach_messages (user_id, created_at);

-- ------------------------------------------------------------ row security
alter table public.coach_messages enable row level security;

drop policy if exists coach_messages_select_own on public.coach_messages;
create policy coach_messages_select_own on public.coach_messages
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists coach_messages_insert_own on public.coach_messages;
create policy coach_messages_insert_own on public.coach_messages
  for insert to authenticated
  with check (auth.uid() = user_id);

-- Table grants: RLS above still restricts every row; the service role
-- bypasses RLS and keeps full access for server-side use.
revoke all on public.coach_messages from anon;
grant select, insert on public.coach_messages to authenticated;
grant all on public.coach_messages to service_role;
