-- Couples Calm Card Deck — the author's card deck joins the catalog.
--
-- 52 cards for connection, regulation & repair in under 5 minutes, by
-- mrwonderfulhim™ (The Wonderful YOU): an intro card plus 13 cards in
-- each of the four color-coded categories — REGULATE (green), REVEAL
-- (blue), REPAIR (gold), RECONNECT (red). Priced $29 in the author's
-- own product doc (Dec 19, 2026). (The store_products catalog carries
-- no prices by design — see 202602080004 — so the $29 lives in the
-- store listing and in the code-side catalog entry in
-- src/lib/products.ts.)
--
-- This migration adds the store_products row. The deck is a PAID
-- product: unlike WonderSafe™ it is NOT always available — a member
-- needs a `deck-couples-calm` entitlement row (Square purchase via the
-- webhook, or a manual grant) to open the in-app deck at
-- /portal/library/couples-calm. No entitlement rows are created here.
--
-- square_item_id is NULL for now: the Square listing is created
-- separately, and once its item ID is known this row (and the
-- entitlements mapping) should be updated so the webhook can grant the
-- deck automatically — same treatment EMZ Domain, the $97 pack and the
-- Retention Tier are waiting on.
--
-- NOTE: the app also ships this row as a built-in catalog entry
-- (BUILT_IN_PRODUCTS in src/lib/products.ts) and merges it into the
-- library whenever the database does not return it, so members see the
-- deck (in its locked state) even before this migration is applied.
-- Applying this migration simply makes the database the source of
-- truth — the database row wins over the built-in on a key collision,
-- and the app fills the code-side display fields (author, collection,
-- price, cover) in from the built-in.

insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'deck-couples-calm',
    'Couples Calm Card Deck',
    '52 cards for connection, regulation & repair in under 5 minutes. Regulation first, conversation second. Four color-coded categories: Regulate, Reveal, Repair, Reconnect.',
    '/portal/library/couples-calm',
    null, -- TODO: Square item ID once the $29 listing exists
    20
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;
