-- Avatar credits (owner's ruling, Dec 31, 2026): the Avatar Builder
-- becomes a client product — members build their OWN avatar, and
-- because generation costs real money per image, generations run on
-- purchased credits:
--   Avatar Credit — Single      $1.99   1 credit
--   Avatar Credits — 10 Pack    $4.99   10 credits
--   Avatar Credits — 30 Pack    $9.99   30 credits
-- One credit = one generated portrait in /portal/avatar-builder
-- (client "My Avatar" mode). Refining a prompt is free. The owner's
-- account (profiles.role = 'admin') and any member holding the
-- 'avatar-unlimited' entitlement are unlimited and never spend.
--
-- This migration adds:
--   avatar_credit_accounts — one row per member: the live balance.
--   avatar_credit_ledger   — every grant / purchase / spend, in order.
--   apply_avatar_credit()  — the ONLY way balances move: one atomic
--                            function that checks funds, moves the
--                            balance and writes the ledger row.
--   store_products rows    — the three packs join the catalog
--                            (square_item_id NULL until the Square
--                            listings exist; the app also ships these
--                            rows as built-ins in src/lib/products.ts,
--                            so the library shows them either way).
--
-- NOTE: the builder behaves honestly WITHOUT this migration — the
-- credit state reads as "not switched on yet", member generation is
-- blocked with a clear notice, and nothing is charged or invented.
-- The owner applies this in the Supabase SQL Editor when he chooses,
-- same as 022/023/024. Until then purchases cannot be credited.

create extension if not exists pgcrypto;

-- ------------------------------------------------ avatar_credit_accounts
create table if not exists public.avatar_credit_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------- avatar_credit_ledger
create table if not exists public.avatar_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  delta integer not null check (delta <> 0),
  kind text not null check (kind in ('purchase', 'spend', 'grant', 'adjust')),
  ref text,
  balance_after integer not null check (balance_after >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_avatar_credit_ledger_user_created
  on public.avatar_credit_ledger (user_id, created_at desc);

-- ------------------------------------------------------- the only mover
-- Applies one credit movement atomically: creates the account row on
-- first use, refuses a spend that would take the balance negative
-- (raises 'insufficient avatar credits'), writes the ledger row, and
-- returns the new balance.
create or replace function public.apply_avatar_credit(
  p_user_id uuid,
  p_delta integer,
  p_kind text,
  p_ref text
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if p_delta = 0 then
    raise exception 'avatar credit delta must be non-zero';
  end if;
  if p_kind not in ('purchase', 'spend', 'grant', 'adjust') then
    raise exception 'unknown avatar credit kind: %', p_kind;
  end if;

  insert into public.avatar_credit_accounts (user_id, balance)
  values (p_user_id, 0)
  on conflict (user_id) do nothing;

  select balance into v_balance
  from public.avatar_credit_accounts
  where user_id = p_user_id
  for update;

  if v_balance + p_delta < 0 then
    raise exception 'insufficient avatar credits';
  end if;

  v_balance := v_balance + p_delta;

  update public.avatar_credit_accounts
  set balance = v_balance, updated_at = now()
  where user_id = p_user_id;

  insert into public.avatar_credit_ledger
    (user_id, delta, kind, ref, balance_after)
  values (p_user_id, p_delta, p_kind, p_ref, v_balance);

  return v_balance;
end;
$$;

-- ------------------------------------------------------------ row security
alter table public.avatar_credit_accounts enable row level security;
alter table public.avatar_credit_ledger enable row level security;

-- Members may READ their own balance and ledger (the builder shows
-- both); every write goes through apply_avatar_credit() as the
-- service role — there are no client insert/update/delete policies,
-- so a balance can never be edited from the browser.
drop policy if exists avatar_credit_accounts_select_own
  on public.avatar_credit_accounts;
create policy avatar_credit_accounts_select_own
  on public.avatar_credit_accounts
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists avatar_credit_ledger_select_own
  on public.avatar_credit_ledger;
create policy avatar_credit_ledger_select_own
  on public.avatar_credit_ledger
  for select to authenticated
  using (auth.uid() = user_id);

revoke all on public.avatar_credit_accounts, public.avatar_credit_ledger
  from anon;
grant select on public.avatar_credit_accounts, public.avatar_credit_ledger
  to authenticated;
grant all on public.avatar_credit_accounts, public.avatar_credit_ledger
  to service_role;
revoke execute on function public.apply_avatar_credit(uuid, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.apply_avatar_credit(uuid, integer, text, text)
  to service_role;

-- ------------------------------------------------------- catalog rows
insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'avatar-credit-single',
    'Avatar Credit — Single',
    'One credit for the Wonder OS Avatar Builder: generate one AI portrait and make it your profile avatar across Wonder OS. Refining your prompt is always free — a credit is spent only when a portrait is generated.',
    '/portal/avatar-builder',
    null,
    57
  ),
  (
    'avatar-credit-10',
    'Avatar Credits — 10 Pack',
    'Ten credits for the Wonder OS Avatar Builder: ten generated portraits of you, in the Wonder look — try the styles, keep the one that feels like you, swap any time. One credit per generated portrait; refining is free.',
    '/portal/avatar-builder',
    null,
    58
  ),
  (
    'avatar-credit-30',
    'Avatar Credits — 30 Pack',
    'Thirty credits for the Wonder OS Avatar Builder: a full season of portraits — every style, every mood, one unmistakably you. One credit per generated portrait; refining is free.',
    '/portal/avatar-builder',
    null,
    59
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      sort_order = excluded.sort_order;
