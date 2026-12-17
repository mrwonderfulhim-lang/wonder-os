-- Client Platform Phase 2 — community inside the app
-- (see files/wonder-os-client-platform-plan.md)
--
-- Adds:
--   community_posts    — posts in one of two channels:
--                          'general'   — every signed-in portal user
--                          'retention' — the Retention Room: only users with
--                                        a live retention-49 entitlement,
--                                        plus admins
--   community_comments — comments on a post; readable exactly when the
--                        parent post is readable.
--   profiles.display_name — optional display name for community bylines.
--   member_display_names() — SECURITY DEFINER helper the community page
--                        calls to render "first name + last initial"
--                        bylines WITHOUT exposing the profiles table (or
--                        anyone's email / role) to other clients.
--
-- Channel access lives in can_read_channel() so posts and comments share
-- one rule. Admin powers (pin, delete anything) go through is_admin()
-- from the entitlements migration.
--
-- SECURITY: RLS is on for both tables. Authors can insert only as
-- themselves and only into channels they can read; pinning is admin-only
-- (enforced in the insert/update checks); deletes are author-or-admin for
-- comments, admin-or-author for posts. The service role keeps full access.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------- display name
alter table public.profiles
  add column if not exists display_name text;

-- Bylines without opening the profiles table: returns id + display name
-- for every profile. Email and role are never exposed here.
create or replace function public.member_display_names()
returns table (id uuid, display_name text)
language sql
security definer
set search_path = public
as $$
  select p.id, p.display_name from public.profiles p;
$$;

grant execute on function public.member_display_names() to authenticated;

-- ------------------------------------------------------------ channel rule
create or replace function public.can_read_channel(p_channel text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_channel = 'general' then auth.uid() is not null
    when p_channel = 'retention' then
      public.is_admin() or public.has_active_entitlement('retention-49')
    else false
  end;
$$;

grant execute on function public.can_read_channel(text) to authenticated;

-- --------------------------------------------------------- community_posts
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  channel text not null default 'general'
    check (channel in ('general', 'retention')),
  body text not null,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_community_posts_channel_created
  on public.community_posts (channel, pinned desc, created_at desc);

-- ------------------------------------------------------ community_comments
create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_community_comments_post_created
  on public.community_comments (post_id, created_at asc);

-- ------------------------------------------------------------ row security
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;

-- posts: read posts in channels you may read.
drop policy if exists community_posts_select_channel on public.community_posts;
create policy community_posts_select_channel on public.community_posts
  for select to authenticated
  using (public.can_read_channel(channel));

-- posts: insert as yourself, into a channel you can read; only admins may
-- create an already-pinned post.
drop policy if exists community_posts_insert_own on public.community_posts;
create policy community_posts_insert_own on public.community_posts
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.can_read_channel(channel)
    and (pinned = false or public.is_admin())
  );

-- posts: updates are admin-only (pin / unpin / edit announcements).
drop policy if exists community_posts_update_admin on public.community_posts;
create policy community_posts_update_admin on public.community_posts
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- posts: the author or an admin may delete.
drop policy if exists community_posts_delete_own_or_admin on public.community_posts;
create policy community_posts_delete_own_or_admin on public.community_posts
  for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

-- comments: readable exactly when the parent post's channel is readable.
drop policy if exists community_comments_select_channel on public.community_comments;
create policy community_comments_select_channel on public.community_comments
  for select to authenticated
  using (
    exists (
      select 1 from public.community_posts p
      where p.id = post_id and public.can_read_channel(p.channel)
    )
  );

-- comments: insert as yourself on a post you can read.
drop policy if exists community_comments_insert_own on public.community_comments;
create policy community_comments_insert_own on public.community_comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.community_posts p
      where p.id = post_id and public.can_read_channel(p.channel)
    )
  );

-- comments: the author or an admin may delete.
drop policy if exists community_comments_delete_own_or_admin on public.community_comments;
create policy community_comments_delete_own_or_admin on public.community_comments
  for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

-- ------------------------------------------------------------------ grants
revoke all on public.community_posts, public.community_comments from anon;
grant select, insert, delete on public.community_posts to authenticated;
grant update (pinned) on public.community_posts to authenticated;
grant select, insert, delete on public.community_comments to authenticated;
grant all on public.community_posts, public.community_comments
  to service_role;
