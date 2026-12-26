-- Web Push subscriptions — Wonder OS upgrade (approved Dec 26, 2026)
--
-- Adds:
--   push_subscriptions — one row per browser/device push subscription
--                        a member has turned on (My Profile →
--                        "Reminders from Wondrissa"). A member can hold
--                        several rows (phone + laptop); the endpoint is
--                        globally unique per browser subscription, so
--                        re-subscribing the same device upserts its row.
--                        p256dh / auth are the subscription's public
--                        encryption keys (Push API standard) — they are
--                        not secrets and cannot sign anything.
--
-- ACCESS: rows are written only by the service role through
-- /api/push/subscribe (the caller's id comes from their verified
-- Supabase access token — never from the request body). The own-row
-- RLS policies below mirror migration 019 so a signed-in member could
-- read/remove only their own subscriptions if a client path is ever
-- added; the anon role gets nothing.
--
-- Wondrissa's rounds (src/lib/push.ts) read subscriptions with the
-- service role and delete rows whose endpoints the push service
-- reports gone (404/410), so dead devices prune themselves.
--
-- Deleting an account removes these rows via the auth.users cascade
-- (and /api/account/delete's auth-user deletion is the backstop).

create extension if not exists pgcrypto;

-- ---------------------------------------------------- push_subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions (user_id);

-- ------------------------------------------------------------ row security
alter table public.push_subscriptions enable row level security;

-- push_subscriptions: touch your own subscriptions only.
drop policy if exists push_subscriptions_select_own on public.push_subscriptions;
create policy push_subscriptions_select_own on public.push_subscriptions
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists push_subscriptions_insert_own on public.push_subscriptions;
create policy push_subscriptions_insert_own on public.push_subscriptions
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists push_subscriptions_update_own on public.push_subscriptions;
create policy push_subscriptions_update_own on public.push_subscriptions
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists push_subscriptions_delete_own on public.push_subscriptions;
create policy push_subscriptions_delete_own on public.push_subscriptions
  for delete to authenticated
  using (auth.uid() = user_id);

-- Table grants: RLS above still restricts every row; the service role
-- bypasses RLS and keeps full access for the subscribe route + rounds.
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
