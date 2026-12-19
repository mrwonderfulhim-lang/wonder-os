-- Journey Into The Wonder™ — the author's flagship book joins the
-- catalog.
--
-- By mrwonderfulhim™ (The Wonder™ Series, Book One) — a self-mastery
-- manuscript for the overwhelmed, the burnout, and every soul who
-- forgot how extraordinary they are: The Wonder™ Philosophy and the
-- LOAD™ Method as the foundation, twelve chapters through S.I.G.N.™,
-- The Heart Reset™, breathwork, Human Design, astrology, BioHacking,
-- NLP and G.L.I.M.P.S.E.™, the W.I.R.E.™ Framework carried over from
-- The Heart Reset™, and WonderWork™ to make it daily (17,154 words,
-- 19 sections). Completed Dec 19, 2026 and priced $24.99 by the
-- author — the flagship Book One price. (The store_products catalog
-- carries no prices by design — see 202602080004 — so the $24.99
-- lives in the store listing and in the code-side catalog entry in
-- src/lib/products.ts.)
--
-- This migration adds the store_products row. Journey Into The
-- Wonder™ is a PAID book: unlike WonderSafe™ it is NOT always
-- available — a member needs a `book-journey-into-the-wonder`
-- entitlement row (Square purchase via the webhook, or a manual
-- grant) to open the in-app reader at
-- /portal/library/journey-into-the-wonder. No entitlement rows are
-- created here.
--
-- TODO: square_item_id is NULL for now — the Square listing is being
-- created in parallel and its item ID will be supplied for a later
-- SQL pass. Until then the webhook cannot grant this book
-- automatically on purchase; manual grants still work.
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
    'book-journey-into-the-wonder',
    'Journey Into The Wonder™',
    'You were never lost. You only forgot. The flagship Book One of The Wonder™ Series: The Wonder™ Philosophy, LOAD™, S.I.G.N.™, W.I.R.E.™ and G.L.I.M.P.S.E.™ — breathwork, Human Design, astrology, BioHacking and NLP woven into one journey back to the place you have always been.',
    '/portal/library/journey-into-the-wonder',
    null, -- TODO: Square item ID to be supplied once the listing exists
    36
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;
