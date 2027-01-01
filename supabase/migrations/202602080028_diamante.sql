-- DIAMANTE — the 12-issue comic series joins the app catalog.
--
-- DIAMANTE is mrwonderfulhim's trailer-park gang comic: everybody has a
-- power, and every power has a price. The full 12-issue series was built
-- Dec 27–28, 2026 and ruled an EXCLUSIVE, buyers-only release: Wonder OS
-- app + Square store, covers/teasers only in public, never a free issue.
-- Prices locked by the author Dec 28, 2026: $4.99 per issue, $4.99 for
-- The Complete Catalog, $44.99 for the Full Series Pass (all 12 issues
-- AND the Complete Catalog included). (The store_products catalog
-- carries no prices by design — see 202602080004 — so the prices live
-- in the store listings and in the code-side catalog entries in
-- src/lib/products.ts.)
--
-- WHY THIS MIGRATION EXISTS: the Dec 28, 2026 wiring uploaded the 12
-- issue PDFs + the Complete Catalog to the Drive delivery folder but
-- stopped there — no store_products rows were ever created, so the
-- comic never appeared in the app library at all (reported by the
-- author Jan 1, 2027: "The comic book isn't showing in the app").
--
-- These are PAID products: entitlement-gated like the other books
-- (a member needs a `comic-diamante-*` entitlement row, granted by a
-- Square purchase through the webhook/watcher or by hand) and NOT in
-- ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members read each issue in
-- the app library (Drive preview reader + Drive view links, wired in
-- PRODUCT_CONTENT_LINKS in src/lib/products.ts); everyone else sees
-- the locked card with the store link. Content is NEVER free.
--
-- square_item_id is NULL for all rows: the Square listings are created
-- separately (follow-up wiring). Once each item ID is known, update
-- the row so the webhook/watcher can grant automatically — same
-- treatment the $97 pack and Retention Tier received.
--
-- The app also ships these rows as built-in catalog entries
-- (BUILT_IN_PRODUCTS in src/lib/products.ts) and merges them into the
-- library whenever the database does not return them, so members see
-- the comic (in its locked state) even before this migration is
-- applied. Applying this migration makes the database the source of
-- truth AND is required before any entitlement can be granted —
-- entitlements.product_key has a foreign key to store_products.
--
-- SERIES PASS NOTE: the pass product carries all 13 content links
-- itself (12 issues + catalog) in PRODUCT_CONTENT_LINKS, so a single
-- `comic-diamante-series-pass` entitlement unlocks full reading from
-- the pass card. When Square/watcher wiring lands, a pass purchase
-- should ALSO grant the 13 individual keys so each issue card opens.

insert into public.store_products
  (product_key, title, description, content_ref, square_item_id, sort_order)
values
  (
    'comic-diamante-01',
    'DIAMANTE #1 — RENT DUE',
    'A trailer park where everybody has a power — and every power has a price. Diamante runs on crystal and countdown: smoking meth turns him to living diamond, and withdrawal turns him back. When a rival crew comes to collect, the whole park learns the king can be billed. Issue #1 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/19kG53GkG0jYirZlNLDi8pfyX0Wv2DKKi/view',
    null, -- TODO: Square item ID once the listing exists
    80
  ),
  (
    'comic-diamante-02',
    'DIAMANTE #2 — THE COLD GETS A VISITOR',
    'La Fría''s ice is perfect. Her doubt is the crack — and something with nine heads just offered to carry it for her. The morning after the pump room, every player in the park recalculates. Issue #2 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1atUQvH-l4cAMWO39WoTrs1ajt4sVo_q1/view',
    null,
    81
  ),
  (
    'comic-diamante-03',
    'DIAMANTE #3 — A GUEST IN THE HOUSE',
    'The queen wakes up fixed. A guest is living in her house, learning her face. Sapo gets an invitation nobody survives — and Risas wears his Sunday face home. Issue #3 of 12. 21 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1siN1PUPN8fNqOYQZUcrrWjcY-IZCNZ5n/view',
    null,
    82
  ),
  (
    'comic-diamante-04',
    'DIAMANTE #4 — TWO QUEENS',
    'The queens'' war opens: La Fría''s ice against La Serpiente''s nine smiles — and in the park, secrets just became currency. Issue #4 of 12. 21 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1V8eotNWT3KASq2XlPvj0dCabFih7N5aR/view',
    null,
    83
  ),
  (
    'comic-diamante-05',
    'DIAMANTE #5 — THE FROST MOON',
    'Under the Frost Moon the cold stops asking permission. Fría''s doubt has a tenant now — and the rent is coming due in ice. Issue #5 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1DyNshPeMNKxL13zd0VmSZw1uGg3dVw8b/view',
    null,
    84
  ),
  (
    'comic-diamante-06',
    'DIAMANTE #6 — THE PHOTO',
    'A photograph of Risas''s hyena shadow is moving through the park, hand to hand — and his human form is the secret everyone wants to buy. Issue #6 of 12. 22 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1RTM_SSF1CA7Mg3ZozNaZX4DU6KeVTrBr/view',
    null,
    85
  ),
  (
    'comic-diamante-07',
    'DIAMANTE #7 — THE WINNING SIDE',
    'Dīlar has three masters and one dust cloud, and the park just made him choose. Everybody picks a side. Issue #7 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1VlROaSZAijgtFbJVBvtZvG0FToERqKo9/view',
    null,
    86
  ),
  (
    'comic-diamante-08',
    'DIAMANTE #8 — NINE SHADOWS',
    'The Serpent''s nine heads start voting against each other — and every head knows a different secret. Issue #8 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1VGNBZokD_7xM1evbJJBegj5RY4m1noBR/view',
    null,
    87
  ),
  (
    'comic-diamante-09',
    'DIAMANTE #9 — THE SMELL OF FREEDOM',
    'Sapo walked out once, and the legend won''t let him forget it. Now every court in the park is bidding for the man who can''t be kept. Issue #9 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1NrYREVdQj5KH-vJdjt3eqfQH6pNdxewC/view',
    null,
    88
  ),
  (
    'comic-diamante-10',
    'DIAMANTE #10 — THE CUP',
    'On mrwonderfulhim''s porch, reality stops stuttering and starts speaking. He stays out of the story. The cup doesn''t. Issue #10 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1WJPdsoWZW8sKChoIcJVLsS2QqcJfZ5C8/view',
    null,
    89
  ),
  (
    'comic-diamante-11',
    'DIAMANTE #11 — THE PARK AT WAR',
    'Every debt in the park gets called in at once. All of them. Issue #11 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1zBzTDQZgATQ4z9i6I06haUXg3FWsBMBZ/view',
    null,
    90
  ),
  (
    'comic-diamante-12',
    'DIAMANTE #12 — WHO OWNS THE PARK',
    'The bill from Issue #1 comes due — and somebody pays it. The finale. Issue #12 of 12. 23 pages. Digital PDF, delivered after purchase.',
    'https://drive.google.com/file/d/1Coq5heCTHaoMgWUOmc3rwT44Fyug2MdV/view',
    null,
    91
  ),
  (
    'comic-diamante-series-pass',
    'DIAMANTE — THE FULL SERIES PASS',
    'All 12 issues of DIAMANTE — the whole war, Rent Due through Who Owns the Park — plus The Complete Catalog, in your library. Buying the pass is buying the whole war. Digital PDFs / in-app library access.',
    null,
    null, -- TODO: Square item ID once the listing exists
    92
  ),
  (
    'comic-diamante-catalog',
    'DIAMANTE — THE COMPLETE CATALOG',
    'The whole world in one book: the park, the four laws, the complete Colors chart, all twelve issues with their stories, and every one of the sixteen figures with portraits and full stats — forms, abilities, weaknesses. By mrwonderfulhim™.',
    'https://drive.google.com/file/d/1wmIyaxLVKz9VQv-LwEaMCB0_jKxaQxil/view',
    null, -- TODO: Square item ID once the listing exists
    93
  )
on conflict (product_key) do update
  set title = excluded.title,
      description = excluded.description,
      content_ref = excluded.content_ref,
      square_item_id = excluded.square_item_id,
      sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------
-- OPTIONAL — owner full-access grant (the author's own account is kept
-- fully unlocked; run once after the insert above, SQL Editor only):
--
-- insert into public.entitlements (user_id, product_key, source)
-- select u.id, p.product_key, 'manual'
-- from auth.users u
-- cross join public.store_products p
-- where u.email = 'mrwonderfulhim@gmail.com'
--   and p.product_key like 'comic-diamante%'
-- on conflict do nothing;
--
-- VERIFY after applying:
--   select product_key, title, sort_order from public.store_products
--   where product_key like 'comic-diamante%' order by sort_order;
--   -- expect 14 rows, sort_order 80–93.
