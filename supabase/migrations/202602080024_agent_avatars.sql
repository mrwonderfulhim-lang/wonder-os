-- Agent avatars (owner's Avatar Builder spec, Dec 13, 2026; built
-- Dec 31, 2026 — /portal/avatar-builder).
--
-- Adds the durable schema behind the Avatar Builder:
--   agents.avatar_url      — the agent's current portrait (public
--                            app-media URL), read by the Mission
--                            Control dashboard's agent cards.
--   avatar_generations     — one row per generated portrait: target,
--                            prompt, aspect, stored image URL, and
--                            which member generated it.
--
-- NOTE: the builder works WITHOUT this migration — generations are
-- stored in the app-media bucket under avatars/<target>/ and tracked
-- in avatars/manifest.json, which the dashboard already reads. This
-- migration is the long-term home; applying it lets the cards read
-- avatar_url straight from the agents table.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------ agents
alter table public.agents
  add column if not exists avatar_url text;

-- -------------------------------------------------- avatar_generations
create table if not exists public.avatar_generations (
  id uuid primary key default gen_random_uuid(),
  target_kind text not null check (target_kind in ('agent', 'personal')),
  target_name text not null,
  prompt text not null default '',
  aspect_ratio text not null default '4:5',
  image_url text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_avatar_generations_target_created
  on public.avatar_generations (target_name, created_at desc);

-- ------------------------------------------------------------ row security
alter table public.avatar_generations enable row level security;

-- Portraits are house dressing: any signed-in member may see them;
-- writes happen server-side through the service role only.
drop policy if exists avatar_generations_select_authenticated
  on public.avatar_generations;
create policy avatar_generations_select_authenticated
  on public.avatar_generations
  for select to authenticated
  using (true);

-- Table grants: RLS above still restricts every row; the service role
-- bypasses RLS and keeps full access for server-side use.
revoke all on public.avatar_generations from anon;
grant select on public.avatar_generations to authenticated;
grant all on public.avatar_generations to service_role;
