-- EMZ Domain: The Control Protocol — the author's novel joins the catalog.
--
-- Book One of The Wonder™ Literary Collection by mrwonderfulhim™ — a
-- dark psychological thriller (46,627 words: Prologue, 69 chapters,
-- Epilogue), completed Dec 19, 2026 and priced $19.99 by the author.
-- (The store_products catalog carries no prices by design — see
-- 202602080004 — so the $19.99 lives in the store listing and in the
-- code-side catalog entry in src/lib/products.ts.)
--
-- This migration adds the store_products row. EMZ Domain is a PAID
-- book: unlike WonderSafe™ it is NOT always available — a member needs
-- a `book-emz-domain` entitlement row (Square purchase via the webhook,
-- or a manual grant) to open the in-app reader at
-- /portal/library/emz-domain. No entitlement rows are created here.
--
-- square_item_id is NULL for now: the Square listing is created
-- separately, and once its item ID is known this row (and the
-- entitlements mapping) should be updated so the webhook can grant the
-- book automatically — same treatment the $97 pack and Retention Tier
-- are waiting on.
--
-- NOTE: the app also ships this row as a built-in catalog entry
-- (BUILT_IN_PRODUCTS in src/lib/products.ts) and merges it into the
-- library whenever the database does not return it, so members see the
-- book (in its locked state) even before this migration is applied.
-- Applying this migration simply makes the database the source of
-- truth — the database row wins over the built-in on a key collision,
-- and the app fills the code-side display fields (author, collection,
-- price, cover) in from the built-in.

insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'book-emz-domain',
    'EMZ Domain: The Control Protocol',
    'A dark psychological thriller — EMZ built the Domain on control; mrwonderfulhim™ is the one man who can read the architecture behind it. Book One.',
    '/portal/library/emz-domain',
    null, -- TODO: Square item ID once the $19.99 listing exists
    15
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;
