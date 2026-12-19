-- 7 Addictions You Must Break To Become Your Best Self — the author's
-- book joins the catalog.
--
-- By mrwonderfulhim™ (The Wonderful YOU) — the seven quiet addictions:
-- comparison, comfort, quitting, distraction, your phone,
-- multitasking, and waiting for perfect conditions — and the break
-- that frees a high-functioning man from each (11,916 words:
-- Introduction, Chapters 1–8, Closing, back matter). Completed Dec 19,
-- 2026 and priced $14.99 by the author. (The store_products catalog
-- carries no prices by design — see 202602080004 — so the $14.99 lives
-- in the store listing and in the code-side catalog entry in
-- src/lib/products.ts.)
--
-- This migration adds the store_products row. 7 Addictions is a PAID
-- book: unlike WonderSafe™ it is NOT always available — a member needs
-- a `book-7-addictions` entitlement row (Square purchase via the
-- webhook, or a manual grant) to open the in-app reader at
-- /portal/library/7-addictions. No entitlement rows are created here.
--
-- square_item_id is the live Square item (created Dec 19, 2026), so
-- the webhook can grant the book automatically on purchase.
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
    'book-7-addictions',
    '7 Addictions You Must Break To Become Your Best Self',
    'The seven quiet addictions — comparison, comfort, quitting, distraction, your phone, multitasking, and waiting for perfect conditions — and the break that frees you from each.',
    '/portal/library/7-addictions',
    'YJRVZPBN2DDRIHG35DLL7RPJ', -- Square item ID (live Dec 19, 2026)
    25
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;
