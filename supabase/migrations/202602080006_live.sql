-- Client Platform Phase 3 — live on the app
-- (see files/wonder-os-client-platform-plan.md)
--
-- Adds live_sessions: one row per live session. The owner creates a
-- session in Mission Control (/admin/live), starts the stream on the
-- provider (YouTube unlisted live to start), and pastes the link here;
-- /portal/live embeds it for signed-in clients. After the stream the
-- replay_url goes on the same row and the session card becomes the
-- replay in the members' library.
--
-- AUDIENCE:
--   'all'       — any signed-in portal user
--   'group'     — program members (group or 1:1 entitlement) + admins
--   'retention' — Retention Tier members + admins
-- Enforced by can_view_live() so the rule lives in one place.
--
-- SECURITY: RLS is on. Clients only ever SELECT sessions their audience
-- allows; creating/editing/deleting sessions is admin-only (is_admin()).

create extension if not exists pgcrypto;

create or replace function public.can_view_live(p_audience text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_audience = 'all' then auth.uid() is not null
    when p_audience = 'group' then
      public.is_admin()
      or public.has_active_entitlement('program-group-597')
      or public.has_active_entitlement('program-11-997')
    when p_audience = 'retention' then
      public.is_admin() or public.has_active_entitlement('retention-49')
    else false
  end;
$$;

grant execute on function public.can_view_live(text) to authenticated;

-- ------------------------------------------------------------ live_sessions
create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null,
  stream_url text,
  replay_url text,
  audience text not null default 'all'
    check (audience in ('all', 'group', 'retention')),
  created_at timestamptz not null default now()
);

create index if not exists idx_live_sessions_starts_at
  on public.live_sessions (starts_at desc);

-- ------------------------------------------------------------ row security
alter table public.live_sessions enable row level security;

drop policy if exists live_sessions_select_audience on public.live_sessions;
create policy live_sessions_select_audience on public.live_sessions
  for select to authenticated
  using (public.can_view_live(audience));

drop policy if exists live_sessions_insert_admin on public.live_sessions;
create policy live_sessions_insert_admin on public.live_sessions
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists live_sessions_update_admin on public.live_sessions;
create policy live_sessions_update_admin on public.live_sessions
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists live_sessions_delete_admin on public.live_sessions;
create policy live_sessions_delete_admin on public.live_sessions
  for delete to authenticated
  using (public.is_admin());

-- ------------------------------------------------------------------ grants
revoke all on public.live_sessions from anon;
grant select on public.live_sessions to authenticated;
grant insert, update, delete on public.live_sessions to authenticated;
grant all on public.live_sessions to service_role;
