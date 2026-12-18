-- WonderSafe™ — the free safety layer joins the app catalog.
--
-- Reported missing Dec 18, 2026 ("WonderSafe wasn't available on the
-- app"): the original client-platform seed (202602080004) never included
-- WonderSafe™, even though it is a live FREE item on Square (item
-- NK7SXADZZZNZGUEI7UIJKFL2) and a free product on Whop.
--
-- This migration adds the store_products row. WonderSafe™ is free for
-- every member, so NO entitlement rows are created or needed — the
-- library treats the `wondersafe` key as always available (see
-- ALWAYS_AVAILABLE_PRODUCT_KEYS in src/lib/products.ts) and opens the
-- in-app page at /portal/library/wondersafe.
--
-- NOTE: the app also ships this row as a built-in catalog entry
-- (BUILT_IN_PRODUCTS in src/lib/products.ts) and merges it into the
-- library whenever the database does not return it, so members see
-- WonderSafe™ even before this migration is applied. Applying this
-- migration simply makes the database the source of truth — the
-- database row wins over the built-in on a key collision.

insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'wondersafe',
    'WonderSafe™',
    'The safety layer under everything in The Wonderful YOU. You are not forced. You are not rushed. You are not broken — you are safe while changing.',
    '/portal/library/wondersafe',
    'NK7SXADZZZNZGUEI7UIJKFL2',
    5
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;
