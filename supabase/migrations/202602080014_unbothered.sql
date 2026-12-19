-- UNBOTHERED — the author's book joins the catalog.
--
-- By mrwonderfulhim™ (The Heart Reset™ | The Wonderful YOU) —
-- The Art of Protecting Your Peace in a World That Never Stops
-- Demanding: a cinematic guide for men rebuilding identity,
-- boundaries, and power after loss. Ten principles for protecting
-- your peace, each with its practice and its move, closing with The
-- Unbothered Protocol — the daily practice that makes peace a
-- skill, not luck (14,595 words: A Note Before We Begin,
-- Introduction, Chapters 1–10, The Closing Scene, Your Next Level,
-- About the Author). Completed Dec 19, 2026 and priced $14.99 by
-- the author. (The store_products catalog carries no prices by
-- design — see 202602080004 — so the $14.99 lives in the store
-- listing and in the code-side catalog entry in
-- src/lib/products.ts.)
--
-- This migration adds the store_products row. UNBOTHERED is a PAID
-- book: unlike WonderSafe™ it is NOT always available — a member
-- needs a `book-unbothered` entitlement row (Square purchase via the
-- webhook, or a manual grant) to open the in-app reader at
-- /portal/library/unbothered. No entitlement rows are created here.
--
-- square_item_id is NULL for now: the Square listing is created
-- separately, and its item ID is filled in here before this migration
-- is applied, so the webhook can grant the book automatically on
-- purchase.
--
-- NOTE: the app also ships this row as a built-in catalog entry
-- (BUILT_IN_PRODUCTS in src/lib/products.ts) and merges it into the
-- library whenever the database does not return it, so members see
-- the book (in its locked state) even before this migration is
-- applied. Applying this migration simply makes the database the
-- source of truth — the database row wins over the built-in on a key
-- collision, and the app fills the code-side display fields (author,
-- collection, price, cover) in from the built-in.

insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'book-unbothered',
    'UNBOTHERED',
    'The Art of Protecting Your Peace in a World That Never Stops Demanding. Ten principles for the man rebuilding his identity, boundaries, and power after loss — and the daily protocol that makes peace a skill, not luck.',
    '/portal/library/unbothered',
    null, -- TODO: Square item ID once the $14.99 listing exists
    35
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;
