-- The Seer Who Stopped Building joins the app catalog.
--
-- The Seer Who Stopped Building is mrwonderfulhim's fantasy tale:
-- in the kingdom of Embergate, every soul is born with a fire in the
-- belly and a man's worth is measured by how brightly he builds.
-- Zahír was born with no fire at all — what he has instead is the
-- sight. Ten chapters, ~20,000 words (81pp PDF + EPUB): the
-- fireless seer, Wandarous — whose fire was the wonder of the age —
-- and the Dimming coming for the fires of the kingdom. Priced
-- $19.99 on Dec 26, 2026 (the author's call — "same as EMZ Domain").
-- (The store_products catalog carries no prices by design — see
-- 202602080004 — so the price lives in the store listing and in the
-- code-side catalog entry in src/lib/products.ts.)
--
-- WHY THIS MIGRATION EXISTS: the book was listed on Square (item
-- WC77MGYH3WIJ3BHLVKSFJCMJ, LIVE Dec 26, 2026) and Whop the same
-- day, and the Square order watcher has granted this key on
-- purchase since then — but the app side was never created: no
-- store_products row and no built-in in src/lib/products.ts, so the
-- book could not appear in the Wonder OS library, could not be
-- read in the app, and no entitlement could ever attach to it
-- (entitlements.product_key foreign-keys to store_products). The
-- same gap DIAMANTE had (fixed by 202602080028). Reported by the
-- author Jan 1, 2027: "I want the book available to buy and read."
--
-- This is a PAID product: entitlement-gated like the other books
-- (a member needs a `book-the-seer-who-stopped-building`
-- entitlement row, granted by a Square purchase through the
-- webhook/watcher or by hand) and NOT in
-- ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members read the book in
-- the app library (Drive preview reader + PDF/EPUB links wired in
-- PRODUCT_CONTENT_LINKS in src/lib/products.ts) — the Zahír
-- edition, swapped into both Drive delivery files Dec 29, 2026
-- (PDF 1kcalqZyh8PpJnDd84VXMAoI7GHkcuZ9a,
--  EPUB 1Ayn2CqrWrAIID-HIrYB8cZnkRkDOwgjM).
--
-- square_item_id is SET (unlike DIAMANTE's 028): the Square listing
-- already exists and is live, so the webhook/watcher mapping
-- resolves this key from the moment the row lands.
--
-- The app also ships this row as a built-in catalog entry
-- (BUILT_IN_PRODUCTS in src/lib/products.ts) and merges it into
-- the library whenever the database does not return it, so members
-- see the book (in its locked state) even before this migration is
-- applied. Applying this migration makes the database the source
-- of truth AND is required before any entitlement can be granted.
--
-- FULL-ACCESS GRANTS (below the insert, ACTIVE statements): the
-- author's own account and Demetrice's account (Dmmagaden) are
-- kept fully unlocked across the catalog. Both receive a manual,
-- no-expiry (expires_at null) grant for this key in this same
-- script, matching the grants they already hold for every other
-- product. The grants are guarded by NOT EXISTS so re-running this
-- script never duplicates a manual grant.

insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'book-the-seer-who-stopped-building',
    'The Seer Who Stopped Building',
    'A fantasy tale. In Embergate, every soul is born with a fire in the belly, and a man''s worth is measured by how brightly he builds. Zahír was born with no fire at all — what he has instead is the sight: the crack in every wall, the truth under every polished surface, and the loneliness of seeing what no one thanked him for seeing. Ten chapters of the fireless seer, Wandarous — whose fire was the wonder of the age — and the Dimming coming for the fires of the kingdom. Digital PDF + EPUB, delivered after purchase.',
    'https://drive.google.com/file/d/1kcalqZyh8PpJnDd84VXMAoI7GHkcuZ9a/view',
    'WC77MGYH3WIJ3BHLVKSFJCMJ', -- live Square item (listed Dec 26, 2026)
    94
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------
-- FULL-ACCESS GRANTS — manual, no-expiry, for the two accounts that
-- hold the whole catalog:
--   * the author:        mrwonderfulhim@gmail.com
--   * Dmmagaden:         demetricedouglas1@gmail.com
--                        (user_id 37f18acd-1abc-4b4e-b75a-7d3070ff4307)
-- Resolved by email so the script needs no hard-coded owner UUID.
-- expires_at is left null = never expires.

insert into public.entitlements (user_id, product_key, source, expires_at)
select u.id, 'book-the-seer-who-stopped-building', 'manual', null
from auth.users u
where u.email in ('mrwonderfulhim@gmail.com', 'demetricedouglas1@gmail.com')
  and not exists (
    select 1 from public.entitlements e
    where e.user_id = u.id
      and e.product_key = 'book-the-seer-who-stopped-building'
  );

-- ---------------------------------------------------------------------
-- VERIFY after applying:
--   select product_key, title, square_item_id, sort_order
--   from public.store_products
--   where product_key = 'book-the-seer-who-stopped-building';
--   -- expect 1 row, square_item_id WC77MGYH3WIJ3BHLVKSFJCMJ,
--   -- sort_order 94. (Catalog total becomes 35 rows.)
--
--   select u.email, e.product_key, e.source, e.expires_at
--   from public.entitlements e
--   join auth.users u on u.id = e.user_id
--   where e.product_key = 'book-the-seer-who-stopped-building'
--   order by u.email;
--   -- expect 2 rows: demetricedouglas1@gmail.com and
--   -- mrwonderfulhim@gmail.com, source 'manual', expires_at null.
