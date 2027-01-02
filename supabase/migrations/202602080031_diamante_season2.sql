-- DIAMANTE Season 2 — Issues #13–#24 join the app catalog.
--
-- Season 2 of mrwonderfulhim's trailer-park gang comic (built
-- Jan 1, 2027): Diamante discovers he can smoke shards from his own
-- crystallized body — the supply is him, he never runs out, and the
-- regrowth comes back wrong. The park's war moves from crews to
-- paper: a county assessment, a guardianship fight in Courtroom
-- Four, a court-appointed auditor, a book that prices people — and
-- the ground itself, keeping its own count. The season finale
-- (#24, THE REVIEW) makes the guardian's name permanent in the
-- record: REINA.
--
-- Same standing rules as Season 1 (migration 202602080028): an
-- EXCLUSIVE, buyers-only release — app + Square store, covers and
-- teasers only in public, never a free issue. Price locked by the
-- author: $4.99 per issue. (The store_products catalog carries no
-- prices by design — see 202602080004 — so the price lives in the
-- store listings and in the code-side catalog entries in
-- src/lib/products.ts.)
--
-- These are PAID products: entitlement-gated like the other books
-- (a member needs a `comic-diamante-*` entitlement row, granted by
-- a Square purchase through the webhook/watcher or by hand) and
-- NOT in ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members read each
-- issue in the app library (Drive preview reader + Drive view
-- links, wired in PRODUCT_CONTENT_LINKS in src/lib/products.ts);
-- everyone else sees the locked card with the store link. Content
-- is NEVER free — the author's Season 1 free-reading ruling stands
-- ("Just me and Demetrice").
--
-- square_item_id is NULL for all rows: the Square listings are
-- created separately (follow-up wiring, same as Season 1). Once
-- each item ID is known, update the row so the webhook/watcher can
-- grant automatically.
--
-- Issue #20 (THE HEARING) is wired as built: its printing is
-- 22 pages (one script page was generator-blocked and is preserved
-- in the issue's script only).
--
-- The app also ships these rows as built-in catalog entries
-- (BUILT_IN_PRODUCTS in src/lib/products.ts) and merges them into
-- the library whenever the database does not return them, so
-- members see Season 2 (in its locked state) even before this
-- migration is applied. Applying this migration makes the database
-- the source of truth AND is required before any entitlement can
-- be granted — entitlements.product_key has a foreign key to
-- store_products.
--
-- FULL-ACCESS GRANTS (below the insert, ACTIVE statements, same
-- pattern as migration 202602080029): the author's own account and
-- Demetrice's account (Dmmagaden) are kept fully unlocked across
-- the catalog. Both receive a manual, no-expiry grant for each of
-- the 12 new keys in this same script, matching the grants they
-- already hold for every other product (35/35 before this
-- migration; 47/47 after). The grants are guarded by NOT EXISTS so
-- re-running this script never duplicates a manual grant.

insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'comic-diamante-13',
    'DIAMANTE #13 — HE IS THE SUPPLY',
    'Season 2 opens: Diamante discovers he can smoke shards from his own crystallized body — the supply is him, and he never runs out. But the shards grow back wrong, and a man who can''t be starved can only be spent. Season 2, Issue #13. 21 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1PU-lruuHVc3PtDzUjVlY6J6aYP4W8P0C/view',
    null, -- TODO: Square item ID once the listing exists
    95
  ),
  (
    'comic-diamante-14',
    'DIAMANTE #14 — GROWING BACK',
    'The patch spreads past the elbow, the ink is gone, and a night crew loses a sliver of the king in the ditch. The county arrives with three kinds of paper and cannot count his arm. She''s ledger opens a new page: THE MAN. IN INSTALLMENTS. Season 2, Issue #14. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1mSSumHdJQNz91wSBLeRVlYvka7ZNsBaV/view',
    null,
    96
  ),
  (
    'comic-diamante-15',
    'DIAMANTE #15 — IT MOVES FIRST',
    'The crystal hand moves before the man does — catching what he never saw, refusing what he commands. And the sliver lost in the ditch has resurfaced inside Nico, the ditch kid: king glass doesn''t burn out. It moves in. Season 2, Issue #15. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1-rRS7_-HCi9jxHUPeHEHxDNihgXYMnTF/view',
    null,
    97
  ),
  (
    'comic-diamante-16',
    'DIAMANTE #16 — THE OTHER HAND',
    'The hand answers back — it taps, it points, it fights in sync, and it lets go when it''s asked. The county posts the assessment on the gate, six days out, and the hand traces the date. Season 2, Issue #16. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1WhfDTn6C-x6ZPKKdDmpuovgpNLeuGtmt/view',
    null,
    98
  ),
  (
    'comic-diamante-17',
    'DIAMANTE #17 — THE APPOINTMENT',
    'The county comes to measure the arm — and the arm behaves, until it deliberately puts a pulse on the readout. The classification: PERSON-INTEGRAL. But the drone catches a second return at the ditch end of the park. Season 2, Issue #17. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1YMPoWqR1RSjy5NYlab6TJvxPQeSRdkY-/view',
    null,
    99
  ),
  (
    'comic-diamante-18',
    'DIAMANTE #18 — THE SECOND RETURN',
    'The county comes back to verify the boy as a location, and the park answers with the county''s own word: PERSON. RESIDENT. MINOR. Then the buyer stops buying glass and sends paper that only works on persons — a guardianship petition from Dīlar''s own blood. Season 2, Issue #18. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1q_14gr59mEhCx8S1yo45Tyob6iO44z1I/view',
    null,
    100
  ),
  (
    'comic-diamante-19',
    'DIAMANTE #19 — THE GUARDIAN',
    'Familia Haddad arrives with lunch and a true claim — and the park files the one name it can: La Hipo, signing from her chair. Then the amended petition arrives with a second signature. The mother. Petitioning in person. Season 2, Issue #19. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1MdlrwKIhzqdD8JWORjMZm-7DTFQUCURQ/view',
    null,
    101
  ),
  (
    'comic-diamante-20',
    'DIAMANTE #20 — THE HEARING',
    'Nine days collapse into one morning in Courtroom Four. Layla Haddad is alive — and what she asks the court for isn''t custody. It''s the right to earn him. Season 2, Issue #20. 22 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1r7COhLYYZPpCu07QHGR6H3u4uyyFzB8Z/view',
    null,
    102
  ),
  (
    'comic-diamante-21',
    'DIAMANTE #21 — THE AUDITOR',
    'The court''s auditor is the buyer''s own photograph man, with a court key, a notebook, and ninety days of Tuesdays. His first count is wrong by two souls — and the court file gives the guardian back her name: REINA. Season 2, Issue #21. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1JPpEKFG0Yt8bQAvbaZg_-4ujKVVt_701/view',
    null,
    103
  ),
  (
    'comic-diamante-22',
    'DIAMANTE #22 — THE SECOND NOTEBOOK',
    'The auditor opens a second notebook whose first page says LISTENING — and the hands have learned his count: four, and four, and four. The park protects its auditor without ever saying so. Season 2, Issue #22. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/19q5jL1c5I8K27ZOFTM7aoAkUH1d8JqTi/view',
    null,
    104
  ),
  (
    'comic-diamante-23',
    'DIAMANTE #23 — THE PRICE COLUMN',
    'The substitute doesn''t count — he prices. Every person in the park gets a line in a book of NAME. PRICE. DATE. But the book is too accurate to price the boy — so it schedules him for the Review. Season 2, Issue #23. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/18Ulzb-L68XDHO3Ai4Cf1AEW6y1-kQ9Ne/view',
    null,
    105
  ),
  (
    'comic-diamante-24',
    'DIAMANTE #24 — THE REVIEW',
    'The Season 2 finale. Ninety days end in Courtroom Four, and the court reads both books entire — the one that priced the park, and the one that listened to it. Season 2, Issue #24. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1g8DWDBFCPjvN1nsUhvp33bDsL826pUm0/view',
    null,
    106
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
-- expires_at is left null = never expires. Guarded by NOT EXISTS so
-- a re-run never duplicates a manual grant.

insert into public.entitlements (user_id, product_key, source, expires_at)
select u.id, p.product_key, 'manual', null
from auth.users u
cross join public.store_products p
where u.email in ('mrwonderfulhim@gmail.com', 'demetricedouglas1@gmail.com')
  and p.product_key in (
    'comic-diamante-13', 'comic-diamante-14', 'comic-diamante-15',
    'comic-diamante-16', 'comic-diamante-17', 'comic-diamante-18',
    'comic-diamante-19', 'comic-diamante-20', 'comic-diamante-21',
    'comic-diamante-22', 'comic-diamante-23', 'comic-diamante-24'
  )
  and not exists (
    select 1 from public.entitlements e
    where e.user_id = u.id
      and e.product_key = p.product_key
  );

-- ---------------------------------------------------------------------
-- VERIFY after applying:
--   select product_key, title, sort_order from public.store_products
--   where product_key in (
--     'comic-diamante-13','comic-diamante-14','comic-diamante-15',
--     'comic-diamante-16','comic-diamante-17','comic-diamante-18',
--     'comic-diamante-19','comic-diamante-20','comic-diamante-21',
--     'comic-diamante-22','comic-diamante-23','comic-diamante-24')
--   order by sort_order;
--   -- expect 12 rows, sort_order 95–106. (Catalog total becomes 47.)
--
--   select u.email, count(*) as diamante_s2_grants
--   from public.entitlements e
--   join auth.users u on u.id = e.user_id
--   where e.product_key like 'comic-diamante-1%'
--      or e.product_key like 'comic-diamante-2%'
--   group by u.email;
--   -- and the full-catalog check:
--   select u.email, count(distinct e.product_key) as products_held
--   from public.entitlements e
--   join auth.users u on u.id = e.user_id
--   where u.email in ('mrwonderfulhim@gmail.com',
--                     'demetricedouglas1@gmail.com')
--   group by u.email;
--   -- expect 47 for both accounts (35 before + 12 new).
