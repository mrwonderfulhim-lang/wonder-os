-- 7 Signs You're Still in Survival Mode — the author's book joins the
-- catalog.
--
-- By mrwonderfulhim™ (The Heart Reset™ Series — The Wonder™) —
-- And How to Finally Reset Your Nervous System: survival mode looks
-- responsible, high-functioning, reliable, and underneath the
-- performance is a body that never fully unclenches. The book names
-- the seven signs, explains why you can't think your way out, and
-- gives the nervous system reset and the Daily Reset Protocol
-- (11,835 words: Foreword, Chapters 1–10, Afterword, back matter).
-- Completed Dec 19, 2026 and priced $9.99 by the author. (The
-- store_products catalog carries no prices by design — see
-- 202602080004 — so the $9.99 lives in the store listing and in the
-- code-side catalog entry in src/lib/products.ts.)
--
-- This migration adds the store_products row. 7 Signs is a PAID book:
-- unlike WonderSafe™ it is NOT always available — a member needs a
-- `book-7-signs` entitlement row (Square purchase via the webhook, or
-- a manual grant) to open the in-app reader at
-- /portal/library/7-signs. No entitlement rows are created here.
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
    'book-7-signs',
    '7 Signs You''re Still in Survival Mode',
    'And How to Finally Reset Your Nervous System. Seven signs your nervous system is still running on survival — and the reset that teaches your body a new answer.',
    '/portal/library/7-signs',
    null, -- TODO: Square item ID once the $9.99 listing exists
    30
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;
