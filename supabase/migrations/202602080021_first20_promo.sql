-- First-20 promo — Wonder OS (owner's ruling, Dec 27, 2026)
--
-- Campaign 1: the first 20 Wonder OS accounts that sign up AND
-- complete their profile get free access to ALL products, including
-- the Retention Tier — forever (the grants carry no expiry).
--
-- Adds:
--   promo_claims          — one row per member who claimed a slot.
--                           The primary key makes a second claim by
--                           the same member impossible; the row count
--                           IS the promo counter (cap = 20).
--   claim_first20_promo() — security-definer claim function. Every
--                           eligibility rule lives here, in one place,
--                           so the two call sites (the portal home and
--                           Wondrissa's daily rounds) can never drift:
--                             * target profile role is 'client'
--                               (admins never consume a slot);
--                             * test/system accounts are excluded
--                               (any address @wonder-os.test — the
--                               test clients and Wondrissa herself);
--                             * the account signed up on/after
--                               2026-12-27 00:00 America/New_York
--                               (the day the promo was ruled);
--                             * the profile is complete — display
--                               name, avatar and bio all present, the
--                               same test src/lib/greeter.ts
--                               assessProfile() applies;
--                             * no existing claim by this member;
--                             * fewer than 20 claims so far.
--                           On success it inserts the claim row and
--                           one entitlement per store_products key
--                           (source 'manual', expires_at null),
--                           skipping products the member already holds
--                           live, so a buyer who later completes their
--                           profile is never double-granted.
--
-- CAP UNDER CONCURRENCY: the function takes a transaction-scoped
-- advisory lock before counting claims, so two members completing
-- their profiles in the same instant are serialized — the count
-- check and the claim insert can never interleave past 20.
--
-- The function never raises for an ineligible caller: it returns a
-- status string instead ('granted', 'already_claimed', 'cap_reached',
-- 'profile_incomplete', 'not_eligible', 'signed_up_before_promo',
-- 'not_signed_in'), so a call site can fire it best-effort and ignore
-- the result. A genuine database error still raises — and rolls back
-- the claim and its grants together (one transaction).
--
-- CALLERS: an authenticated member may claim only for themselves
-- (the target is forced to auth.uid()); the service role (Wondrissa's
-- rounds) and the SQL Editor may name any user. Anon gets nothing.
--
-- WHY NOT A TRIGGER on profiles: a trigger would fire inside the
-- member's own profile-save request — any surprise there risks
-- failing the save itself — and it would also fire on unrelated
-- profile writes (Wondrissa's byline fix, admin edits). The rounds +
-- portal-home call sites cover every realistic path (a member
-- completes their profile, then lands on /portal or is swept by the
-- next daily round) with zero risk to the write path.

create extension if not exists pgcrypto;

-- -------------------------------------------------------- promo_claims
create table if not exists public.promo_claims (
  user_id uuid primary key references auth.users (id) on delete cascade,
  claimed_at timestamptz not null default now(),
  products_granted integer not null default 0
);

-- ------------------------------------------------------------ row security
alter table public.promo_claims enable row level security;

-- promo_claims: no client policies at all — members never read or
-- write the table directly. Claims happen only through the
-- security-definer function below; the service role (rounds,
-- dashboard) bypasses RLS.
revoke all on public.promo_claims from anon, authenticated;
grant all on public.promo_claims to service_role;

-- ------------------------------------------------------- the claim function
create or replace function public.claim_first20_promo(
  p_user_id uuid default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_role text;
  v_email text;
  v_created_at timestamptz;
  v_display_name text;
  v_avatar_url text;
  v_bio text;
  v_claims integer;
  v_granted integer;
  -- Promo start: midnight at the start of Dec 27, 2026 in New York
  -- (EST, UTC-5) — the day the owner ruled the promo.
  c_promo_start constant timestamptz := '2026-12-27T05:00:00Z';
  c_cap constant integer := 20;
  -- Fixed advisory-lock key for this promo (serializes all claims).
  c_lock_key constant bigint := 20261227;
begin
  -- Resolve the target: a signed-in member can only ever claim for
  -- themselves; a caller with no auth identity (service role, SQL
  -- Editor) must name the user explicitly.
  if auth.uid() is not null then
    v_uid := auth.uid();
  else
    v_uid := p_user_id;
  end if;
  if v_uid is null then
    return 'not_signed_in';
  end if;

  -- Serialize every claim so the cap check below is race-free.
  perform pg_advisory_xact_lock(c_lock_key);

  -- Idempotency: one claim per member, ever.
  if exists (select 1 from public.promo_claims where user_id = v_uid) then
    return 'already_claimed';
  end if;

  -- Eligibility: a real client account created on/after the ruling.
  select p.role into v_role
    from public.profiles p
    where p.id = v_uid;
  select u.email, u.created_at into v_email, v_created_at
    from auth.users u
    where u.id = v_uid;

  if v_role is distinct from 'client' then
    return 'not_eligible';
  end if;
  if coalesce(v_email, '') like '%@wonder-os.test' then
    return 'not_eligible';
  end if;
  if v_created_at is null or v_created_at < c_promo_start then
    return 'signed_up_before_promo';
  end if;

  -- Profile completeness — the same three fields assessProfile()
  -- requires in src/lib/greeter.ts (display name, avatar, bio).
  select p.display_name, p.avatar_url, p.bio
    into v_display_name, v_avatar_url, v_bio
    from public.profiles p
    where p.id = v_uid;
  if not found
     or coalesce(btrim(v_display_name), '') = ''
     or coalesce(btrim(v_avatar_url), '') = ''
     or coalesce(btrim(v_bio), '') = '' then
    return 'profile_incomplete';
  end if;

  -- The hard cap.
  select count(*) into v_claims from public.promo_claims;
  if v_claims >= c_cap then
    return 'cap_reached';
  end if;

  -- Claim the slot first (the PK is the second line of defence),
  -- then grant every product the member does not already hold live.
  insert into public.promo_claims (user_id) values (v_uid);

  insert into public.entitlements (user_id, product_key, source)
  select v_uid, sp.product_key, 'manual'
    from public.store_products sp
    where not exists (
      select 1 from public.entitlements e
      where e.user_id = v_uid
        and e.product_key = sp.product_key
        and (e.expires_at is null or e.expires_at > now())
    );
  get diagnostics v_granted = row_count;

  update public.promo_claims
    set products_granted = v_granted
    where user_id = v_uid;

  return 'granted';
end;
$$;

-- Only signed-in members (for themselves) and the service role may
-- run a claim. Anon/public get nothing.
revoke all on function public.claim_first20_promo(uuid) from public, anon;
grant execute on function public.claim_first20_promo(uuid) to authenticated, service_role;
