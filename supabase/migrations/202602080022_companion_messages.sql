-- Wondrissa, the Companion (owner's ruling, Dec 29, 2026 — item 1 of
-- the six Wondrissa builds: "The Wonder Companion is what Wondrissa
-- should be doing")
--
-- Adds the persistence table behind the portal Companion page at
-- /portal/wondrissa and POST /api/wondrissa/chat:
--   companion_messages — one row per message in a member's
--                        conversation with Wondrissa (role
--                        'user' | 'assistant').
--
-- The chat route writes with the service role (server-side only,
-- after verifying the member's own access token) and reads back the
-- member's own rows the same way. Until this migration is applied the
-- companion still works: the route's persistence calls fail soft and
-- the client carries the conversation for the session — the same
-- pattern as coach_messages (migration 202602080009).
--
-- SECURITY: RLS is on. Signed-in users can read and insert ONLY their
-- own messages (auth.uid() checks), exactly like coach_messages. The
-- service role keeps full access.

create extension if not exists pgcrypto;

-- --------------------------------------------------- companion_messages
create table if not exists public.companion_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_companion_messages_user_created
  on public.companion_messages (user_id, created_at);

-- ------------------------------------------------------------ row security
alter table public.companion_messages enable row level security;

drop policy if exists companion_messages_select_own on public.companion_messages;
create policy companion_messages_select_own on public.companion_messages
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists companion_messages_insert_own on public.companion_messages;
create policy companion_messages_insert_own on public.companion_messages
  for insert to authenticated
  with check (auth.uid() = user_id);

-- Table grants: RLS above still restricts every row; the service role
-- bypasses RLS and keeps full access for server-side use.
revoke all on public.companion_messages from anon;
grant select, insert on public.companion_messages to authenticated;
grant all on public.companion_messages to service_role;
