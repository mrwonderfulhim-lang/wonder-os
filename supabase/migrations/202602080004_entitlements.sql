-- Client Platform Phase 1 — purchases transfer into the app
-- (see files/wonder-os-client-platform-plan.md)
--
-- Adds:
--   store_products — the catalog the portal library renders from. One row per
--                  sellable product, keyed by a stable product_key. The
--                  square_item_id column is the Square → app mapping: the
--                  /api/square/webhook route looks a line item's catalog
--                  object ID up here to learn which product_key it grants.
--   entitlements — one row per (user, product) ownership grant. Written by
--                  the Square webhook (source 'square') or by hand
--                  (source 'manual'). expires_at null = never expires
--                  (the Retention Tier sets it when a subscription lapses).
--
-- MANUAL GRANT (comp a client, owner — run in the SQL Editor):
--   insert into public.entitlements (user_id, product_key, source)
--   values ('<auth-user-uuid>', 'program-group-597', 'manual');
-- The client also needs a profiles row with role 'client' to land in the
-- portal — see 202602080003_client_portal.sql for that insert.
--
-- SQUARE ITEM IDS still unknown (mapping left null on purpose — fill in
-- once the live catalog IDs are confirmed, then the webhook starts
-- granting those products automatically):
--   pack-wonderwork-97   — the $97 G.L.I.M.P.S.E. Practice Pack item
--   retention-49         — the $49/mo Retention Tier subscription item
--   workbook-marriage-27 — "Am I Ready to Be Married?" (listed Dec 17, 2026;
--                          item ID not yet captured)
--
-- SECURITY: RLS is on. Signed-in users read ONLY their own entitlements;
-- the store_products catalog is readable by any signed-in user (it carries no
-- prices and nothing private). All writes happen through the service role
-- (Square webhook) or the SQL Editor — there are no client-side write
-- policies, so a client can never grant themselves a product.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------- store_products
create table if not exists public.store_products (
  product_key text primary key,
  title text not null,
  description text not null default '',
  content_ref text,
  square_item_id text unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ entitlements
create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_key text not null references public.store_products (product_key),
  source text not null default 'square' check (source in ('square', 'manual')),
  square_order_id text,
  granted_at timestamptz not null default now(),
  expires_at timestamptz
);

create index if not exists idx_entitlements_user_id
  on public.entitlements (user_id);

-- One grant per Square order + product: makes webhook retries idempotent.
create unique index if not exists uq_entitlements_user_product_order
  on public.entitlements (user_id, product_key, square_order_id)
  where square_order_id is not null;

-- ------------------------------------------------------------ row security
alter table public.store_products enable row level security;
alter table public.entitlements enable row level security;

-- store_products: any signed-in user may read the catalog.
drop policy if exists store_products_select_authenticated on public.store_products;
create policy store_products_select_authenticated on public.store_products
  for select to authenticated
  using (true);

-- entitlements: read your own rows only. No insert/update/delete policies
-- for authenticated — grants are service-role only.
drop policy if exists entitlements_select_own on public.entitlements;
create policy entitlements_select_own on public.entitlements
  for select to authenticated
  using (auth.uid() = user_id);

-- ------------------------------------------------------------- entitlement
-- helper: does the signed-in user hold a live entitlement for a product?
-- Used by the community and live migrations for channel/audience checks.
create or replace function public.has_active_entitlement(p_product_key text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.entitlements
    where user_id = auth.uid()
      and product_key = p_product_key
      and (expires_at is null or expires_at > now())
  );
$$;

-- is_admin: is the signed-in user an admin per the profiles table?
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ------------------------------------------------------------------ grants
revoke all on public.store_products, public.entitlements from anon;
grant select on public.store_products to authenticated;
grant select on public.entitlements to authenticated;
grant all on public.store_products, public.entitlements to service_role;
grant execute on function public.has_active_entitlement(text) to authenticated;
grant execute on function public.is_admin() to authenticated;

-- -------------------------------------------------------------- seed rows
-- content_ref points at the primary in-app content for library items
-- (Google Drive view URLs until the files move into app storage).
insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'ebook-heart-reset',
    'The Heart Reset — 2nd Revised Edition (eBook)',
    'The book that starts the reset. Includes the bonus 21-Day Journal.',
    'https://drive.google.com/file/d/1tAEgMlgmebOJLOVKQTriaA5XB56pKAZC/view',
    '3732VQ7LWORSDSGTPHHQWZ3L',
    10
  ),
  (
    'book-better-sex',
    'Better Sex Through Better Communication',
    'The communication book, as written — read it inside the app.',
    'https://drive.google.com/file/d/1waC895O5cks3hYyR6qIeoJA_GcEz6EjO/view',
    'HFNYKEPTRL6BDHTRHCJFSMZ5',
    20
  ),
  (
    'pack-wonderwork-97',
    'G.L.I.M.P.S.E. Practice Pack (WONDERWORK)',
    'The first 7 days of The Heart Reset™, worked daily — the WONDERWORK practices in one pack.',
    null,
    null, -- TODO: confirm the live Square item ID for the $97 pack
    30
  ),
  (
    'program-group-597',
    'The Heart Reset™ — Group Program',
    'The full 8-week Heart Reset™ in a group setting: Awareness, Regulation, Identity Shift, Integration.',
    null,
    'GTT5DH5QBTHL2MBRHCLG7SDX',
    40
  ),
  (
    'program-11-997',
    'The Heart Reset™ — 1:1 Program',
    'The full 8-week Heart Reset™, one to one.',
    null,
    'LNRRBH6RKX4C7KPSMUEFE5OW',
    50
  ),
  (
    'retention-49',
    'Retention Tier',
    'What keeps you coming back after the program: ongoing community, the Retention Room, and continued support.',
    null,
    null, -- TODO: Square subscription item ID not yet known
    60
  ),
  (
    'workbook-marriage-27',
    'Am I Ready to Be Married?',
    'A guided workbook by mrwonderfulhim, published by The Wonderful YOU — for men preparing for marriage who want to walk in clear-eyed and ready.',
    null,
    null, -- TODO: listed on Square Dec 17, 2026; item ID not yet captured
    70
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;
