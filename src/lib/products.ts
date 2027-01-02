/**
 * Client-platform product catalog helpers.
 *
 * The catalog itself (titles, descriptions, Square item mapping) lives in
 * the `store_products` table — see
 * supabase/migrations/202602080004_entitlements.sql. This module carries
 * the parts that are code, not data: the store link and the content links
 * for owned library items.
 */

export const STORE_URL = "https://thewonderfulyou.square.site";

/** Product keys that unlock the program phase tracker on the portal home. */
export const PROGRAM_PRODUCT_KEYS = [
  "program-group-597",
  "program-11-997",
] as const;

export function isProgramProduct(productKey: string): boolean {
  return (PROGRAM_PRODUCT_KEYS as readonly string[]).includes(productKey);
}

export interface ContentLink {
  label: string;
  /** Google Drive file ID the link points at. */
  driveFileId: string;
}

export function driveViewUrl(driveFileId: string): string {
  return `https://drive.google.com/file/d/${driveFileId}/view`;
}

/** Embeddable Drive preview URL (used by the in-app library viewer). */
export function drivePreviewUrl(driveFileId: string): string {
  return `https://drive.google.com/file/d/${driveFileId}/preview`;
}

/**
 * Content for owned library items. Books open in the in-app viewer via
 * their Drive preview URLs; program/pack products surface in the portal
 * itself (phase tracker, community, lives) and have no file links yet.
 */
export const PRODUCT_CONTENT_LINKS: Record<string, ContentLink[]> = {
  "ebook-heart-reset": [
    { label: "The Heart Reset — 2nd Revised Edition", driveFileId: "1tAEgMlgmebOJLOVKQTriaA5XB56pKAZC" },
    { label: "Bonus: 21-Day Journal", driveFileId: "1UkaULK1uDEJOQTzqVJkGpdjeliYSJYGR" },
  ],
  "book-better-sex": [
    { label: "Better Sex Through Better Communication", driveFileId: "1waC895O5cks3hYyR6qIeoJA_GcEz6EjO" },
  ],
  "book-the-seer-who-stopped-building": [
    { label: "The Seer Who Stopped Building — PDF", driveFileId: "1kcalqZyh8PpJnDd84VXMAoI7GHkcuZ9a" },
    { label: "The Seer Who Stopped Building — EPUB", driveFileId: "1Ayn2CqrWrAIID-HIrYB8cZnkRkDOwgjM" },
  ],
  "comic-diamante-01": [
    { label: "DIAMANTE #1 — RENT DUE", driveFileId: "19kG53GkG0jYirZlNLDi8pfyX0Wv2DKKi" },
  ],
  "comic-diamante-02": [
    { label: "DIAMANTE #2 — THE COLD GETS A VISITOR", driveFileId: "1atUQvH-l4cAMWO39WoTrs1ajt4sVo_q1" },
  ],
  "comic-diamante-03": [
    { label: "DIAMANTE #3 — A GUEST IN THE HOUSE", driveFileId: "1siN1PUPN8fNqOYQZUcrrWjcY-IZCNZ5n" },
  ],
  "comic-diamante-04": [
    { label: "DIAMANTE #4 — TWO QUEENS", driveFileId: "1V8eotNWT3KASq2XlPvj0dCabFih7N5aR" },
  ],
  "comic-diamante-05": [
    { label: "DIAMANTE #5 — THE FROST MOON", driveFileId: "1DyNshPeMNKxL13zd0VmSZw1uGg3dVw8b" },
  ],
  "comic-diamante-06": [
    { label: "DIAMANTE #6 — THE PHOTO", driveFileId: "1RTM_SSF1CA7Mg3ZozNaZX4DU6KeVTrBr" },
  ],
  "comic-diamante-07": [
    { label: "DIAMANTE #7 — THE WINNING SIDE", driveFileId: "1VlROaSZAijgtFbJVBvtZvG0FToERqKo9" },
  ],
  "comic-diamante-08": [
    { label: "DIAMANTE #8 — NINE SHADOWS", driveFileId: "1VGNBZokD_7xM1evbJJBegj5RY4m1noBR" },
  ],
  "comic-diamante-09": [
    { label: "DIAMANTE #9 — THE SMELL OF FREEDOM", driveFileId: "1NrYREVdQj5KH-vJdjt3eqfQH6pNdxewC" },
  ],
  "comic-diamante-10": [
    { label: "DIAMANTE #10 — THE CUP", driveFileId: "1WJPdsoWZW8sKChoIcJVLsS2QqcJfZ5C8" },
  ],
  "comic-diamante-11": [
    { label: "DIAMANTE #11 — THE PARK AT WAR", driveFileId: "1zBzTDQZgATQ4z9i6I06haUXg3FWsBMBZ" },
  ],
  "comic-diamante-12": [
    { label: "DIAMANTE #12 — WHO OWNS THE PARK", driveFileId: "1Coq5heCTHaoMgWUOmc3rwT44Fyug2MdV" },
  ],
  "comic-diamante-13": [
    { label: "DIAMANTE #13 — HE IS THE SUPPLY", driveFileId: "1PU-lruuHVc3PtDzUjVlY6J6aYP4W8P0C" },
  ],
  "comic-diamante-14": [
    { label: "DIAMANTE #14 — GROWING BACK", driveFileId: "1mSSumHdJQNz91wSBLeRVlYvka7ZNsBaV" },
  ],
  "comic-diamante-15": [
    { label: "DIAMANTE #15 — IT MOVES FIRST", driveFileId: "1-rRS7_-HCi9jxHUPeHEHxDNihgXYMnTF" },
  ],
  "comic-diamante-16": [
    { label: "DIAMANTE #16 — THE OTHER HAND", driveFileId: "1WhfDTn6C-x6ZPKKdDmpuovgpNLeuGtmt" },
  ],
  "comic-diamante-17": [
    { label: "DIAMANTE #17 — THE APPOINTMENT", driveFileId: "1YMPoWqR1RSjy5NYlab6TJvxPQeSRdkY-" },
  ],
  "comic-diamante-18": [
    { label: "DIAMANTE #18 — THE SECOND RETURN", driveFileId: "1q_14gr59mEhCx8S1yo45Tyob6iO44z1I" },
  ],
  "comic-diamante-19": [
    { label: "DIAMANTE #19 — THE GUARDIAN", driveFileId: "1MdlrwKIhzqdD8JWORjMZm-7DTFQUCURQ" },
  ],
  "comic-diamante-20": [
    { label: "DIAMANTE #20 — THE HEARING", driveFileId: "1r7COhLYYZPpCu07QHGR6H3u4uyyFzB8Z" },
  ],
  "comic-diamante-21": [
    { label: "DIAMANTE #21 — THE AUDITOR", driveFileId: "1JPpEKFG0Yt8bQAvbaZg_-4ujKVVt_701" },
  ],
  "comic-diamante-22": [
    { label: "DIAMANTE #22 — THE SECOND NOTEBOOK", driveFileId: "19q5jL1c5I8K27ZOFTM7aoAkUH1d8JqTi" },
  ],
  "comic-diamante-23": [
    { label: "DIAMANTE #23 — THE PRICE COLUMN", driveFileId: "18Ulzb-L68XDHO3Ai4Cf1AEW6y1-kQ9Ne" },
  ],
  "comic-diamante-24": [
    { label: "DIAMANTE #24 — THE REVIEW", driveFileId: "1g8DWDBFCPjvN1nsUhvp33bDsL826pUm0" },
  ],
  "comic-diamante-catalog": [
    { label: "DIAMANTE — THE COMPLETE CATALOG", driveFileId: "1wmIyaxLVKz9VQv-LwEaMCB0_jKxaQxil" },
  ],
  // The Series Pass carries every deliverable itself (Dec 28, 2026
  // ruling: pass delivery = 12 issue links + the catalog link), so a
  // single `comic-diamante-series-pass` entitlement unlocks the whole
  // series from the pass card — no cross-product logic needed.
  "comic-diamante-series-pass": [
    { label: "DIAMANTE #1 — RENT DUE", driveFileId: "19kG53GkG0jYirZlNLDi8pfyX0Wv2DKKi" },
    { label: "DIAMANTE #2 — THE COLD GETS A VISITOR", driveFileId: "1atUQvH-l4cAMWO39WoTrs1ajt4sVo_q1" },
    { label: "DIAMANTE #3 — A GUEST IN THE HOUSE", driveFileId: "1siN1PUPN8fNqOYQZUcrrWjcY-IZCNZ5n" },
    { label: "DIAMANTE #4 — TWO QUEENS", driveFileId: "1V8eotNWT3KASq2XlPvj0dCabFih7N5aR" },
    { label: "DIAMANTE #5 — THE FROST MOON", driveFileId: "1DyNshPeMNKxL13zd0VmSZw1uGg3dVw8b" },
    { label: "DIAMANTE #6 — THE PHOTO", driveFileId: "1RTM_SSF1CA7Mg3ZozNaZX4DU6KeVTrBr" },
    { label: "DIAMANTE #7 — THE WINNING SIDE", driveFileId: "1VlROaSZAijgtFbJVBvtZvG0FToERqKo9" },
    { label: "DIAMANTE #8 — NINE SHADOWS", driveFileId: "1VGNBZokD_7xM1evbJJBegj5RY4m1noBR" },
    { label: "DIAMANTE #9 — THE SMELL OF FREEDOM", driveFileId: "1NrYREVdQj5KH-vJdjt3eqfQH6pNdxewC" },
    { label: "DIAMANTE #10 — THE CUP", driveFileId: "1WJPdsoWZW8sKChoIcJVLsS2QqcJfZ5C8" },
    { label: "DIAMANTE #11 — THE PARK AT WAR", driveFileId: "1zBzTDQZgATQ4z9i6I06haUXg3FWsBMBZ" },
    { label: "DIAMANTE #12 — WHO OWNS THE PARK", driveFileId: "1Coq5heCTHaoMgWUOmc3rwT44Fyug2MdV" },
    { label: "DIAMANTE — THE COMPLETE CATALOG", driveFileId: "1wmIyaxLVKz9VQv-LwEaMCB0_jKxaQxil" },
  ],
};

export function contentLinksFor(productKey: string): ContentLink[] {
  return PRODUCT_CONTENT_LINKS[productKey] ?? [];
}

/* ------------------------------------------------------------ WonderSafe™
 *
 * WonderSafe™ is the free safety layer under everything in The Wonderful
 * YOU. It sells for $0 everywhere it is offered (Square item
 * NK7SXADZZZNZGUEI7UIJKFL2, free on Whop), so in the app it is available
 * to EVERY signed-in member — no purchase and no entitlement row required.
 *
 * Its catalog row is seeded by
 * supabase/migrations/202602080008_wondersafe.sql, but the app ships the
 * row as a built-in as well: the library merges it in whenever the
 * database does not return it, so WonderSafe™ can never go missing from
 * a member's library again (reported missing Dec 18, 2026 — the original
 * client-platform seed simply never included it). When the migration is
 * applied, the database row wins and this built-in steps aside.
 */

export const WONDERSAFE_PRODUCT_KEY = "wondersafe";

/** In-app page the WonderSafe™ library card opens. */
export const WONDERSAFE_PATH = "/portal/library/wondersafe";

/**
 * WonderSafe™ cover — the Heart Reset™ Breathwork Emotional Wheel,
 * rebuilt clean (letter-perfect text) on Dec 19, 2026 and approved by
 * mrwonderfulhim as the WonderSafe™ cover. Served from Google Drive
 * like the other books' content (Drive file
 * 1HI5hi0P4gGODUDLQsLw3sheVAZf2E_NL, shared anyone-with-link).
 */
export const WONDERSAFE_COVER_URL =
  "https://drive.google.com/thumbnail?id=1HI5hi0P4gGODUDLQsLw3sheVAZf2E_NL&sz=w1000";

/** Product keys every signed-in member holds automatically (free items). */
export const ALWAYS_AVAILABLE_PRODUCT_KEYS: readonly string[] = [
  WONDERSAFE_PRODUCT_KEY,
];

export function isAlwaysAvailable(productKey: string): boolean {
  return ALWAYS_AVAILABLE_PRODUCT_KEYS.includes(productKey);
}

export interface CatalogProduct {
  product_key: string;
  title: string;
  description: string;
  content_ref: string | null;
  sort_order: number;
  /** Code-side display fields (the store_products catalog carries no
   * prices by design — see migration 202602080004 — so price, author,
   * collection and cover live here for built-in rows that need them). */
  author?: string;
  collection?: string;
  price_label?: string;
  cover_url?: string;
  /** Live Square catalog item ID for this product, when a listing
   * exists — the code-side mirror of the store_products
   * square_item_id column the Square webhook resolves purchases
   * through. */
  square_item_id?: string;
}

/* ------------------------------------------------------- EMZ Domain
 *
 * EMZ Domain: The Control Protocol — Book One of The Wonder™ Literary
 * Collection, mrwonderfulhim™'s dark psychological thriller (46,627
 * words: Prologue, 69 chapters, Epilogue). Completed and priced $19.99
 * on Dec 19, 2026 (the author's call).
 *
 * Unlike WonderSafe™ this is a PAID book: it is entitlement-gated like
 * the other books (a member needs a `book-emz-domain` entitlement row,
 * granted by a Square purchase through the webhook or by hand) and it
 * is NOT in ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members read the
 * full manuscript in the app at /portal/library/emz-domain; everyone
 * else sees the standard locked card with the store link.
 *
 * The catalog row is seeded by
 * supabase/migrations/202602080010_emz_domain.sql (square_item_id null
 * until the Square listing exists), and — same pattern as WonderSafe™ —
 * the app also ships the row as a built-in so the book appears in the
 * library even before that migration is applied. The database row wins
 * on a key collision; its display fields (author, collection, price,
 * cover) are code-side only, so the library page falls back to these
 * built-in values for them.
 *
 * The cover is served from Google Drive, the same way the other books'
 * content is served (Drive file 13pLxkYf_YnhNT_hn0ovE5HFtmd2GhLHc,
 * shared anyone-with-link, uploaded Dec 19, 2026).
 */

export const EMZ_DOMAIN_PRODUCT_KEY = "book-emz-domain";

/** In-app reader page the EMZ Domain library card opens. */
export const EMZ_DOMAIN_PATH = "/portal/library/emz-domain";

export const EMZ_DOMAIN_COVER_URL =
  "https://drive.google.com/thumbnail?id=13pLxkYf_YnhNT_hn0ovE5HFtmd2GhLHc&sz=w1000";

/* ------------------------------------------------- Couples Calm Deck
 *
 * The Couples Calm Card Deck — 52 cards for connection, regulation &
 * repair in under 5 minutes, by mrwonderfulhim™ (The Wonderful YOU).
 * Four color-coded categories of 13 cards each — REGULATE (green),
 * REVEAL (blue), REPAIR (gold), RECONNECT (red) — plus a how-to-use
 * intro card. Priced $29 in the author's own product doc (Dec 19,
 * 2026).
 *
 * A PAID product: entitlement-gated like the other paid products (a
 * member needs a `deck-couples-calm` entitlement row, granted by a
 * Square purchase through the webhook or by hand) and NOT in
 * ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members play the deck in the
 * app at /portal/library/couples-calm (one card at a time, category
 * jump, random draw); everyone else sees the standard locked card.
 *
 * The catalog row is seeded by
 * supabase/migrations/202602080011_couples_calm.sql (square_item_id null
 * until the Square listing exists), and the app also ships the row as
 * a built-in so the deck appears in the library even before that
 * migration is applied — same pattern as EMZ Domain. The database row
 * wins on a key collision; display fields stay code-side.
 *
 * The cover is served from Google Drive (Drive file
 * 1rlFJG05gmrR7wjS_voLKmffUrqW2nf1G, shared anyone-with-link, uploaded
 * Dec 19, 2026).
 */

export const COUPLES_CALM_PRODUCT_KEY = "deck-couples-calm";

/** In-app deck page the Couples Calm library card opens. */
export const COUPLES_CALM_PATH = "/portal/library/couples-calm";

export const COUPLES_CALM_COVER_URL =
  "https://drive.google.com/thumbnail?id=1rlFJG05gmrR7wjS_voLKmffUrqW2nf1G&sz=w1000";

/* ------------------------------------------------- 7 Addictions Book
 *
 * 7 Addictions You Must Break To Become Your Best Self — by
 * mrwonderfulhim™ (The Wonderful YOU). The seven quiet addictions —
 * comparison, comfort, quitting, distraction, your phone,
 * multitasking, and waiting for perfect conditions — and the break
 * that frees a high-functioning man from each (11,916 words:
 * Introduction, Chapters 1–8, Closing, back matter). Completed and
 * priced $14.99 on Dec 19, 2026 (the author's call).
 *
 * A PAID book: entitlement-gated like the other books (a member needs
 * a `book-7-addictions` entitlement row, granted by a Square purchase
 * through the webhook or by hand) and NOT in
 * ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members read the full book
 * in the app at /portal/library/7-addictions; everyone else sees the
 * standard locked card with the store link.
 *
 * The catalog row is seeded by
 * supabase/migrations/202602080012_7_addictions.sql, and — same pattern
 * as EMZ Domain and Couples Calm — the app also ships the row as a
 * built-in so the book appears in the library even before that
 * migration is applied. The database row wins on a key collision; its
 * display fields (author, collection, price, cover) are code-side
 * only, so the library page falls back to these built-in values.
 *
 * The cover is served from Google Drive, the same way the other
 * books' content is served (Drive file
 * 1kG1YudR-L5E_3Uu58eUAGRrBDs95yu-l, shared anyone-with-link,
 * uploaded Dec 19, 2026).
 */

export const SEVEN_ADDICTIONS_PRODUCT_KEY = "book-7-addictions";

/** In-app reader page the 7 Addictions library card opens. */
export const SEVEN_ADDICTIONS_PATH = "/portal/library/7-addictions";

export const SEVEN_ADDICTIONS_COVER_URL =
  "https://drive.google.com/thumbnail?id=1kG1YudR-L5E_3Uu58eUAGRrBDs95yu-l&sz=w1000";

/* ------------------------------------------------- 7 Signs Book
 *
 * 7 Signs You're Still in Survival Mode — And How to Finally Reset
 * Your Nervous System, by mrwonderfulhim™ (The Heart Reset™ Series —
 * The Wonder™). Survival mode looks responsible, high-functioning,
 * reliable — and underneath the performance is a body that never
 * fully unclenches. The book names the seven signs, explains why you
 * can't think your way out, and gives the nervous system reset and
 * the Daily Reset Protocol (11,835 words: Foreword, Chapters 1–10,
 * Afterword, back matter). Completed and priced $9.99 on Dec 19,
 * 2026 (the author's call).
 *
 * A PAID book: entitlement-gated like the other books (a member needs
 * a `book-7-signs` entitlement row, granted by a Square purchase
 * through the webhook or by hand) and NOT in
 * ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members read the full book
 * in the app at /portal/library/7-signs; everyone else sees the
 * standard locked card with the store link.
 *
 * The catalog row is seeded by
 * supabase/migrations/202602080013_7_signs.sql (square_item_id null
 * until the Square listing exists), and — same pattern as EMZ Domain,
 * Couples Calm and 7 Addictions — the app also ships the row as a
 * built-in so the book appears in the library even before that
 * migration is applied. The database row wins on a key collision; its
 * display fields (author, collection, price, cover) are code-side
 * only, so the library page falls back to these built-in values.
 *
 * The cover is served from Google Drive, the same way the other
 * books' content is served (Drive file
 * 1xs6IjkPvkVrfpEYfBUVFx7-RGRkESSwL, shared anyone-with-link,
 * uploaded Dec 19, 2026).
 */

export const SEVEN_SIGNS_PRODUCT_KEY = "book-7-signs";

/** In-app reader page the 7 Signs library card opens. */
export const SEVEN_SIGNS_PATH = "/portal/library/7-signs";

export const SEVEN_SIGNS_COVER_URL =
  "https://drive.google.com/thumbnail?id=1xs6IjkPvkVrfpEYfBUVFx7-RGRkESSwL&sz=w1000";

/* ------------------------------------------------- UNBOTHERED Book
 *
 * UNBOTHERED — The Art of Protecting Your Peace in a World That
 * Never Stops Demanding, by mrwonderfulhim™ (The Heart Reset™ | The
 * Wonderful YOU). A cinematic guide for men rebuilding identity,
 * boundaries, and power after loss: ten principles for protecting
 * your peace, each with its practice and its move, closing with The
 * Unbothered Protocol — the daily practice that makes peace a skill,
 * not luck (14,595 words: A Note Before We Begin, Introduction,
 * Chapters 1–10, The Closing Scene, Your Next Level, About the
 * Author). Completed and priced $14.99 on Dec 19, 2026 (the
 * author's call).
 *
 * A PAID book: entitlement-gated like the other books (a member needs
 * a `book-unbothered` entitlement row, granted by a Square purchase
 * through the webhook or by hand) and NOT in
 * ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members read the full book
 * in the app at /portal/library/unbothered; everyone else sees the
 * standard locked card with the store link.
 *
 * The catalog row is seeded by
 * supabase/migrations/202602080014_unbothered.sql (square_item_id null
 * until the Square listing exists), and — same pattern as EMZ Domain,
 * Couples Calm, 7 Addictions and 7 Signs — the app also ships the row
 * as a built-in so the book appears in the library even before that
 * migration is applied. The database row wins on a key collision; its
 * display fields (author, collection, price, cover) are code-side
 * only, so the library page falls back to these built-in values.
 *
 * The cover is served from Google Drive, the same way the other
 * books' content is served (Drive file
 * 15if-4LYjEeX9Y9G0O1ZwUEU8COvUD3RH, shared anyone-with-link,
 * uploaded Dec 19, 2026).
 */

export const UNBOTHERED_PRODUCT_KEY = "book-unbothered";

/** In-app reader page the UNBOTHERED library card opens. */
export const UNBOTHERED_PATH = "/portal/library/unbothered";

export const UNBOTHERED_COVER_DRIVE_FILE_ID =
  "15if-4LYjEeX9Y9G0O1ZwUEU8COvUD3RH";

export const UNBOTHERED_COVER_URL =
  `https://drive.google.com/thumbnail?id=${UNBOTHERED_COVER_DRIVE_FILE_ID}&sz=w1000`;

/* ------------------------------------------------- UNBOTHERED Suite
 *
 * The Unbothered Suite — the three companion products named in the
 * book's own closing chapter ("Your Next Level"), created Dec 19,
 * 2026 at the prices the author's manuscript itself carries:
 *
 *   - The Unbothered Workbook          $27   (workbook-unbothered)
 *   - The Unbothered Audio Experience  $47   (audio-unbothered)
 *   - The Unbothered Intensive         $197  (intensive-unbothered)
 *
 * All three are PAID and entitlement-gated like the books (NOT in
 * ALWAYS_AVAILABLE_PRODUCT_KEYS). All three reuse the UNBOTHERED book
 * cover (the same Drive file as UNBOTHERED_COVER_URL).
 *
 * The Workbook's deliverable is a PDF (built separately); its library
 * page carries the cover, price and store link until the in-app
 * reader lands. The Audio Experience's listening room is live:
 * owners get in-app players for every track, hosted in the public
 * Supabase Storage bucket (app-media) under `unbothered-audio/`.
 * The Intensive is the 4-week guided container: its
 * content_ref points at /portal/intensive, where the Intensive Guide
 * (see src/lib/intensive.ts) walks entitled members through the book,
 * week by week, to the end.
 *
 * The catalog rows are seeded by
 * supabase/migrations/202602080016_unbothered_suite.sql
 * (square_item_id null until the Square listings exist), and — same
 * pattern as the books — the app also ships the rows as built-ins so
 * they appear in the library even before that migration is applied.
 */

export const UNBOTHERED_WORKBOOK_PRODUCT_KEY = "workbook-unbothered";
export const UNBOTHERED_WORKBOOK_PATH = "/portal/library/unbothered-workbook";

export const UNBOTHERED_AUDIO_PRODUCT_KEY = "audio-unbothered";
export const UNBOTHERED_AUDIO_PATH = "/portal/library/unbothered-audio";

export const UNBOTHERED_INTENSIVE_PRODUCT_KEY = "intensive-unbothered";
export const ACADEMY_PASS_PRODUCT_KEY = "academy-pass";
export const RETENTION_PRODUCT_KEY = "retention-49";
export const UNBOTHERED_INTENSIVE_PATH = "/portal/intensive";

/* --------------------------------------- Journey Into The Wonder™
 *
 * Journey Into The Wonder™ — The Wonder™ Series, Book One, by
 * mrwonderfulhim™. A self-mastery manuscript for the overwhelmed,
 * the burnout, and every soul who forgot how extraordinary they
 * are: The Wonder™ Philosophy and the LOAD™ Method as the
 * foundation, then twelve chapters through S.I.G.N.™, The Heart
 * Reset™, breathwork, Human Design, astrology, BioHacking, NLP and
 * G.L.I.M.P.S.E.™ — with the W.I.R.E.™ Framework carried over from
 * The Heart Reset™ — closing in WonderWork™, fifty-plus practices
 * that make the journey daily (17,154 words, 19 sections). Priced
 * $24.99 on Dec 19, 2026 — the flagship Book One price, the
 * author's call.
 *
 * A PAID book: entitlement-gated like the other books (a member
 * needs a `book-journey-into-the-wonder` entitlement row, granted
 * by a Square purchase through the webhook or by hand) and NOT in
 * ALWAYS_AVAILABLE_PRODUCT_KEYS. Entitled members read the full
 * book in the app at /portal/library/journey-into-the-wonder;
 * everyone else sees the standard locked card with the store link.
 *
 * The catalog row is seeded by
 * supabase/migrations/202602080017_journey_into_the_wonder.sql
 * (square_item_id null until the Square listing's ID is supplied),
 * and — same pattern as EMZ Domain, Couples Calm, 7 Addictions,
 * 7 Signs and UNBOTHERED — the app also ships the row as a built-in
 * so the book appears in the library even before that migration is
 * applied. The database row wins on a key collision; its display
 * fields (author, collection, price, cover) are code-side only, so
 * the library page falls back to these built-in values.
 *
 * The cover follows the same Google Drive pattern as the other
 * books. TODO: the Drive upload of journey-cover.jpg is being
 * handled separately — drop its file ID into
 * JOURNEY_COVER_DRIVE_FILE_ID below when it lands; until then the
 * cover URL carries the placeholder ID and the library card shows
 * Drive's placeholder response instead of the artwork.
 */

export const JOURNEY_PRODUCT_KEY = "book-journey-into-the-wonder";

/** In-app reader page the Journey Into The Wonder™ card opens. */
export const JOURNEY_PATH = "/portal/library/journey-into-the-wonder";

export const JOURNEY_COVER_DRIVE_FILE_ID =
  "1GBJ6vxKCUbJ10UHCCMKoCmdHAZN9ChTW";

export const JOURNEY_COVER_URL =
  `https://drive.google.com/thumbnail?id=${JOURNEY_COVER_DRIVE_FILE_ID}&sz=w1000`;

/* ------------------------------------------------------- DIAMANTE
 *
 * DIAMANTE — the 12-issue comic series by mrwonderfulhim™. A
 * trailer-park gang world where everybody has a power and every
 * power has a price: Diamante, El Sapo, La Fría, Dīlar, La
 * Serpiente, She the Webweaver, Risas the Hyena — and one quiet man
 * on a porch who is not the story. The full series was built
 * Dec 27–28, 2026 and ruled an EXCLUSIVE, buyers-only release
 * (Dec 28, 2026): app + Square store, covers/teasers only in
 * public, never a free issue. Prices locked by the author:
 * $4.99 per issue, $4.99 for The Complete Catalog, $44.99 for the
 * Full Series Pass (all 12 issues AND the Complete Catalog).
 *
 * All 14 products are PAID and entitlement-gated like the books
 * (NOT in ALWAYS_AVAILABLE_PRODUCT_KEYS). Entitled members read
 * each issue in the library via the Drive preview reader and the
 * per-issue Drive links in PRODUCT_CONTENT_LINKS; everyone else
 * sees the locked card with the store link. The Series Pass
 * product carries all 13 content links itself, so one pass
 * entitlement unlocks the whole series from the pass card.
 *
 * The catalog rows are seeded by
 * supabase/migrations/202602080028_diamante.sql (square_item_id
 * null until the Square listings exist), and — same pattern as
 * EMZ Domain and the other books — the app also ships the rows as
 * built-ins so the series appears in the library even before that
 * migration is applied. The database row wins on a key collision;
 * display fields (author, collection, price, cover) stay code-side.
 *
 * Covers are the existing cover art, unaltered, served from the
 * Drive delivery folder like the other books' covers (uploaded
 * Jan 1, 2027; folder shared anyone-with-link). The Series Pass
 * has no cover art of its own and reuses Issue #1's cover.
 */

export const DIAMANTE_ISSUE_PRODUCT_KEYS = [
  "comic-diamante-01",
  "comic-diamante-02",
  "comic-diamante-03",
  "comic-diamante-04",
  "comic-diamante-05",
  "comic-diamante-06",
  "comic-diamante-07",
  "comic-diamante-08",
  "comic-diamante-09",
  "comic-diamante-10",
  "comic-diamante-11",
  "comic-diamante-12",
] as const;

/* Season 2 (Issues #13–#24, built Jan 1, 2027): Diamante discovers
 * he can smoke shards from his own body — the supply is him, he
 * never runs out, and the regrowth comes back wrong. The park's war
 * moves from crews to paper: a county assessment, a guardianship
 * fight, a court-appointed auditor, a book that prices people — and
 * the ground itself, keeping its own count. Same buyers-only rule
 * as Season 1: PAID, entitlement-gated, NOT in
 * ALWAYS_AVAILABLE_PRODUCT_KEYS, $4.99 per issue (locked price).
 * Rows seeded by supabase/migrations/202602080031_diamante_season2.sql.
 * The Square listings are LIVE (created in the Square dashboard
 * Jan 2, 2027, $4.99 each); their item IDs are recorded in
 * DIAMANTE_S2_SQUARE_ITEM_IDS below and are stamped into
 * store_products.square_item_id by the 032 backfill script
 * (202602080032_diamante_s2_square_ids.sql, run in the same
 * Supabase visit as migration 031), so webhook grants resolve per
 * issue. Covers are the existing cover art, unaltered, uploaded to
 * the Drive delivery folder Jan 1, 2027 like Season 1's. */
export const DIAMANTE_S2_ISSUE_PRODUCT_KEYS = [
  "comic-diamante-13",
  "comic-diamante-14",
  "comic-diamante-15",
  "comic-diamante-16",
  "comic-diamante-17",
  "comic-diamante-18",
  "comic-diamante-19",
  "comic-diamante-20",
  "comic-diamante-21",
  "comic-diamante-22",
  "comic-diamante-23",
  "comic-diamante-24",
] as const;

/** Live Square catalog item IDs for the Season 2 issues (listings
 * created in the Square dashboard Jan 2, 2027, $4.99 each), keyed
 * by product_key — the code-side mirror of store_products'
 * square_item_id column (stamped by the 032 backfill script). The
 * email order watcher carries the same IDs in its DELIVERABLES
 * product_id fields. */
export const DIAMANTE_S2_SQUARE_ITEM_IDS: Record<string, string> = {
  "comic-diamante-13": "IRTE5XT2A65PZZMG6JVHHK74",
  "comic-diamante-14": "H6WMS4ATUZHAGV76NT2VCSZM",
  "comic-diamante-15": "LQEDYSQ5ZM22PQ5SFC6HSKB5",
  "comic-diamante-16": "RKRLLQRBOZOKVELR5EYVR5GO",
  "comic-diamante-17": "LH6H7PSVETDIYZWPIEUCLQCV",
  "comic-diamante-18": "YRYILAUA2YXXO2FZ32KHS4EM",
  "comic-diamante-19": "U3N5JQ2J3JZOWDETHHVPUWXQ",
  "comic-diamante-20": "553WKIYOSWQZ2GE7A2QPLX6L",
  "comic-diamante-21": "25C2CA43X7WL6DLVMPKO5AJZ",
  "comic-diamante-22": "AW3YTOX67MMMTIQELSLSMYOJ",
  "comic-diamante-23": "4Z77LG52ZBCEQHMGH2LKSTWN",
  "comic-diamante-24": "NBENERMCWNONQQIH2COD4PQ4",
};

export const DIAMANTE_CATALOG_PRODUCT_KEY = "comic-diamante-catalog";
export const DIAMANTE_SERIES_PASS_PRODUCT_KEY = "comic-diamante-series-pass";

export const DIAMANTE_COVER_URLS: Record<string, string> = {
  "comic-diamante-01":
    "https://drive.google.com/thumbnail?id=1r9Zz9VtFfPs_GgMtAQKJcGx7Dh25N-IW&sz=w1000",
  "comic-diamante-02":
    "https://drive.google.com/thumbnail?id=1ZHA-bkZtcFVEVVH5W-MdvPUYz3kgEQwe&sz=w1000",
  "comic-diamante-03":
    "https://drive.google.com/thumbnail?id=1F6W5y24vmYvk95pzoUqjmPKEB3M_BzAL&sz=w1000",
  "comic-diamante-04":
    "https://drive.google.com/thumbnail?id=1r84sX4lVXhtEL81pER0MyIOD9kbUyCqw&sz=w1000",
  "comic-diamante-05":
    "https://drive.google.com/thumbnail?id=1Tg_MDIzNUJdHFT1HBFFMOOTSbYcevKnG&sz=w1000",
  "comic-diamante-06":
    "https://drive.google.com/thumbnail?id=1HZQYt-zyzDSirdsl-7B1fXXEmmZW1AmD&sz=w1000",
  "comic-diamante-07":
    "https://drive.google.com/thumbnail?id=1QuiVgFH1QefDyZ7iRTMKMV5QlZMTRtYj&sz=w1000",
  "comic-diamante-08":
    "https://drive.google.com/thumbnail?id=1DWf2QFT1TYGmtcaSUbMfE9B60W1kn2SO&sz=w1000",
  "comic-diamante-09":
    "https://drive.google.com/thumbnail?id=1o9jugDHoafCfz5fHjf1mRFmLi-HGV3NF&sz=w1000",
  "comic-diamante-10":
    "https://drive.google.com/thumbnail?id=1iF3HXGOI28AoUMqZ3SNsGxvX94-Z7_Yp&sz=w1000",
  "comic-diamante-11":
    "https://drive.google.com/thumbnail?id=1R4DKRiogojLvxwp0d-moc_PSWZFFWYro&sz=w1000",
  "comic-diamante-12":
    "https://drive.google.com/thumbnail?id=1W4-lDOJdNGk-HQ8WGxJsR4WXK-2Kxfdq&sz=w1000",
  "comic-diamante-13":
    "https://drive.google.com/thumbnail?id=10Tpgg8aWE9NnrYqlXzlqTzwagV7p6uH4&sz=w1000",
  "comic-diamante-14":
    "https://drive.google.com/thumbnail?id=1uyfIkerRBaoBGz33mHvt-8t5KwPxkR_X&sz=w1000",
  "comic-diamante-15":
    "https://drive.google.com/thumbnail?id=1oH3itDoTcEsiEKLUUJgKqi-BZZEWGSeZ&sz=w1000",
  "comic-diamante-16":
    "https://drive.google.com/thumbnail?id=17EYYH7FHTJZs1rpv6Le8N7CcIkOkV_r0&sz=w1000",
  "comic-diamante-17":
    "https://drive.google.com/thumbnail?id=17Jrb4e6iQ06-x4t1v9-eFeLz77ENIZC3&sz=w1000",
  "comic-diamante-18":
    "https://drive.google.com/thumbnail?id=1OlWqw9uxv1U5do10KnfIjHMfwMXbkv7w&sz=w1000",
  "comic-diamante-19":
    "https://drive.google.com/thumbnail?id=1Q58yt_jlQJxuSPVZoXdYAqRKaII0xMkY&sz=w1000",
  "comic-diamante-20":
    "https://drive.google.com/thumbnail?id=1QURMOq_172dAwTneBfwovClLf4q1p74u&sz=w1000",
  "comic-diamante-21":
    "https://drive.google.com/thumbnail?id=1uCb8Tt7ydGOiFE76wI1xhep41JasGrTb&sz=w1000",
  "comic-diamante-22":
    "https://drive.google.com/thumbnail?id=166EL9jyM12E4VSzeFAO-rN2ySUlYe3wz&sz=w1000",
  "comic-diamante-23":
    "https://drive.google.com/thumbnail?id=1CjfFyJcVc_Dq0vWEmmdW5lvAbWvhh-8w&sz=w1000",
  "comic-diamante-24":
    "https://drive.google.com/thumbnail?id=1UTPE4NZdEETpGrYFRPMT_gy2lZpYfsTo&sz=w1000",
  "comic-diamante-catalog":
    "https://drive.google.com/thumbnail?id=115FuywSsMx8aHnABa9gCgB1Um6LFwmnJ&sz=w1000",
  // No pass cover art exists; Issue #1's cover is the series' face.
  "comic-diamante-series-pass":
    "https://drive.google.com/thumbnail?id=1r9Zz9VtFfPs_GgMtAQKJcGx7Dh25N-IW&sz=w1000",
};

/* -------------------------------------- The Seer Who Stopped Building
 *
 * The Seer Who Stopped Building — a fantasy tale by mrwonderfulhim™.
 * In the kingdom of Embergate, every soul is born with a fire in the
 * belly, and a man's worth is measured by how brightly he builds.
 * Zahír was born with no fire at all — what he has instead is the
 * sight: he sees the crack in every wall and the truth under every
 * polished surface, and he carries every mood in a room home with
 * him. Ten chapters, ~20,000 words (81pp): the fireless seer,
 * Wandarous — whose fire was the wonder of the age — and the
 * Dimming, the suspense coming for the fires of the kingdom. Priced
 * $19.99 on Dec 26, 2026 — the author's call ("same as EMZ Domain").
 *
 * A PAID book: entitlement-gated like the other books (a member
 * needs a `book-the-seer-who-stopped-building` entitlement row,
 * granted by a Square purchase through the webhook/watcher or by
 * hand) and NOT in ALWAYS_AVAILABLE_PRODUCT_KEYS. The Square
 * listing is LIVE (item WC77MGYH3WIJ3BHLVKSFJCMJ, $19.99) and the
 * order watcher already grants this key on purchase. Entitled
 * members read the book in the app library via the Drive preview
 * reader and the PDF + EPUB links in PRODUCT_CONTENT_LINKS — the
 * Zahír edition, swapped into both delivery files Dec 29, 2026.
 *
 * WHY THIS SECTION EXISTS: the book was listed on Square (and
 * Whop) on Dec 26, 2026 but was never added to the app — no
 * built-in row here and no store_products row — so it could not be
 * bought into a library or read in Wonder OS at all (reported by
 * the author Jan 1, 2027: "I want the book available to buy and
 * read"). The same gap DIAMANTE had the same morning.
 *
 * The catalog row is seeded by
 * supabase/migrations/202602080029_seer.sql (square_item_id set to
 * the live Square item, so webhook grants resolve from day one),
 * and — same pattern as EMZ Domain and the other books — the app
 * also ships the row as a built-in so the book appears in the
 * library even before that migration is applied. The database row
 * wins on a key collision; display fields (author, collection,
 * price, cover) stay code-side.
 *
 * The cover is the author's commissioned art, unaltered, served
 * from the Drive delivery folder like the other books' covers
 * (uploaded Jan 1, 2027, byte-for-byte from
 * the-seer-who-stopped-building-cover.png — MD5 verified against
 * the local original; folder shared anyone-with-link).
 */

export const SEER_PRODUCT_KEY = "book-the-seer-who-stopped-building";

export const SEER_COVER_DRIVE_FILE_ID =
  "1iGVtxFYdSGa87cpUvSuuqgNNZO9Bih9n";

export const SEER_COVER_URL =
  `https://drive.google.com/thumbnail?id=${SEER_COVER_DRIVE_FILE_ID}&sz=w1000`;

/** Catalog rows the app itself guarantees, keyed by product_key. */
export const BUILT_IN_PRODUCTS: CatalogProduct[] = [
  {
    product_key: WONDERSAFE_PRODUCT_KEY,
    title: "WonderSafe™",
    description:
      "The safety layer under everything in The Wonderful YOU. You are " +
      "not forced. You are not rushed. You are not broken — you are safe " +
      "while changing.",
    content_ref: WONDERSAFE_PATH,
    sort_order: 5,
    cover_url: WONDERSAFE_COVER_URL,
  },
  {
    product_key: EMZ_DOMAIN_PRODUCT_KEY,
    title: "EMZ Domain: The Control Protocol",
    description:
      "A dark psychological thriller — EMZ built the Domain on control; " +
      "mrwonderfulhim™ is the one man who can read the architecture " +
      "behind it. Book One.",
    content_ref: EMZ_DOMAIN_PATH,
    sort_order: 15,
    author: "mrwonderfulhim™",
    collection: "The Wonder™ Literary Collection",
    price_label: "$19.99",
    cover_url: EMZ_DOMAIN_COVER_URL,
  },
  {
    product_key: COUPLES_CALM_PRODUCT_KEY,
    title: "Couples Calm Card Deck",
    description:
      "52 cards for connection, regulation & repair in under 5 minutes. " +
      "Regulation first, conversation second. Four color-coded " +
      "categories: Regulate, Reveal, Repair, Reconnect.",
    content_ref: COUPLES_CALM_PATH,
    sort_order: 20,
    author: "mrwonderfulhim™",
    collection: "The Wonderful YOU",
    price_label: "$29",
    cover_url: COUPLES_CALM_COVER_URL,
  },
  {
    product_key: SEVEN_ADDICTIONS_PRODUCT_KEY,
    title: "7 Addictions You Must Break To Become Your Best Self",
    description:
      "The seven quiet addictions — comparison, comfort, quitting, " +
      "distraction, your phone, multitasking, and waiting for perfect " +
      "conditions — and the break that frees you from each.",
    content_ref: SEVEN_ADDICTIONS_PATH,
    sort_order: 25,
    author: "mrwonderfulhim™",
    collection: "The Wonderful YOU",
    price_label: "$14.99",
    cover_url: SEVEN_ADDICTIONS_COVER_URL,
  },
  {
    product_key: SEVEN_SIGNS_PRODUCT_KEY,
    title: "7 Signs You're Still in Survival Mode",
    description:
      "And How to Finally Reset Your Nervous System. Seven signs " +
      "your nervous system is still running on survival — and the " +
      "reset that teaches your body a new answer.",
    content_ref: SEVEN_SIGNS_PATH,
    sort_order: 30,
    author: "mrwonderfulhim™",
    collection: "The Heart Reset™ Series",
    price_label: "$9.99",
    cover_url: SEVEN_SIGNS_COVER_URL,
  },
  {
    product_key: UNBOTHERED_PRODUCT_KEY,
    title: "UNBOTHERED",
    description:
      "The Art of Protecting Your Peace in a World That Never Stops " +
      "Demanding. Ten principles for the man rebuilding his identity, " +
      "boundaries, and power after loss — and the daily protocol that " +
      "makes peace a skill, not luck.",
    content_ref: UNBOTHERED_PATH,
    sort_order: 35,
    author: "mrwonderfulhim™",
    collection: "The Heart Reset™ | The Wonderful YOU",
    price_label: "$14.99",
    cover_url: UNBOTHERED_COVER_URL,
  },
  {
    product_key: JOURNEY_PRODUCT_KEY,
    title: "Journey Into The Wonder™",
    description:
      "You were never lost. You only forgot. The flagship Book One " +
      "of The Wonder™ Series: The Wonder™ Philosophy, LOAD™, " +
      "S.I.G.N.™, W.I.R.E.™ and G.L.I.M.P.S.E.™ — breathwork, Human " +
      "Design, astrology, BioHacking and NLP woven into one journey " +
      "back to the place you have always been.",
    content_ref: JOURNEY_PATH,
    sort_order: 36,
    author: "mrwonderfulhim™",
    collection: "The Wonder™ Series",
    price_label: "$24.99",
    cover_url: JOURNEY_COVER_URL,
  },
  {
    product_key: UNBOTHERED_WORKBOOK_PRODUCT_KEY,
    title: "UNBOTHERED + The Unbothered Workbook (Bundle)",
    description:
      "The bundle at the workbook's price: the full UNBOTHERED book " +
      "(PDF + EPUB) PLUS The Unbothered Workbook — the working " +
      "companion to the book: the audits, the logs, and the written " +
      "practices behind all ten principles — the state log, the " +
      "expectation audit, the results log, the truth document, and " +
      "The Unbothered Protocol on paper.",
    content_ref: UNBOTHERED_WORKBOOK_PATH,
    sort_order: 40,
    author: "mrwonderfulhim™",
    collection: "The Unbothered Suite",
    price_label: "$27",
    cover_url: UNBOTHERED_COVER_URL,
  },
  {
    product_key: UNBOTHERED_AUDIO_PRODUCT_KEY,
    title: "The Unbothered Audio Experience",
    description:
      "Every chapter of UNBOTHERED read aloud, plus three exclusive " +
      "breathwork sessions built for The Unbothered Protocol — morning " +
      "activation, state reset, evening wind-down — and two bonus " +
      "audios: The Unbothered Man's Prayer and The Reframe Sessions.",
    content_ref: UNBOTHERED_AUDIO_PATH,
    sort_order: 45,
    author: "mrwonderfulhim™",
    collection: "The Unbothered Suite",
    price_label: "$47",
    cover_url: UNBOTHERED_COVER_URL,
  },
  {
    product_key: UNBOTHERED_INTENSIVE_PRODUCT_KEY,
    title: "The Unbothered Intensive",
    description:
      "A 4-week AUDIO-DIRECTED program run by an agent guide in the " +
      "app: each week the guide sends the traveler to the week's " +
      "listening — the UNBOTHERED audio, chapter by chapter — then " +
      "teaches from what he heard, assigns the MOVEs and the " +
      "workbook work, and receives the check-in. The Unbothered " +
      "Workbook is included. Ten principles in order, closing with " +
      "The Unbothered Protocol installed as a daily practice.",
    content_ref: UNBOTHERED_INTENSIVE_PATH,
    sort_order: 50,
    author: "mrwonderfulhim™",
    collection: "The Unbothered Suite",
    price_label: "$197",
    cover_url: UNBOTHERED_COVER_URL,
  },
  {
    product_key: ACADEMY_PASS_PRODUCT_KEY,
    title: "Wonder Academy Pass",
    description:
      "The wide door into Wonder OS: every course in the Academy — " +
      "the lessons, the in-lesson guide, the final checks and the " +
      "completion certificates — for one monthly pass. UNBOTHERED, " +
      "Journey Into The Wonder™, 7 Signs and 7 Addictions, read and " +
      "heard in the app, at the traveler's own pace. The Retention " +
      "Tier holds everything in the Academy PLUS the premium rooms: " +
      "the Intensive, SOAR, and the Drama Room.",
    content_ref: "/portal/academy",
    sort_order: 55,
    author: "mrwonderfulhim™",
    collection: "Wonder Academy",
    price_label: "$19.99/mo",
    cover_url: UNBOTHERED_COVER_URL,
  },
  {
    product_key: "avatar-credit-single",
    title: "Avatar Credit — Single",
    description:
      "One credit for the Wonder OS Avatar Builder: generate one AI " +
      "portrait and make it your profile avatar across Wonder OS. " +
      "Refining your prompt is always free — a credit is spent only " +
      "when a portrait is generated.",
    content_ref: "/portal/avatar-builder",
    sort_order: 57,
    author: "mrwonderfulhim™",
    collection: "Avatar Builder",
    price_label: "$1.99",
  },
  {
    product_key: "avatar-credit-10",
    title: "Avatar Credits — 10 Pack",
    description:
      "Ten credits for the Wonder OS Avatar Builder: ten generated " +
      "portraits of you, in the Wonder look — try the styles, keep " +
      "the one that feels like you, swap any time. One credit per " +
      "generated portrait; refining is free.",
    content_ref: "/portal/avatar-builder",
    sort_order: 58,
    author: "mrwonderfulhim™",
    collection: "Avatar Builder",
    price_label: "$4.99",
  },
  {
    product_key: "avatar-credit-30",
    title: "Avatar Credits — 30 Pack",
    description:
      "Thirty credits for the Wonder OS Avatar Builder: a full season " +
      "of portraits — every style, every mood, one unmistakably you. " +
      "One credit per generated portrait; refining is free.",
    content_ref: "/portal/avatar-builder",
    sort_order: 59,
    author: "mrwonderfulhim™",
    collection: "Avatar Builder",
    price_label: "$9.99",
  },
  {
    product_key: "comic-diamante-01",
    title: "DIAMANTE #1 — RENT DUE",
    description:
      "A trailer park where everybody has a power — and every power " +
      "has a price. Diamante runs on crystal and countdown: smoking " +
      "meth turns him to living diamond, and withdrawal turns him " +
      "back. When a rival crew comes to collect, the whole park " +
      "learns the king can be billed. Issue #1 of 12. 23 pages. " +
      "Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/19kG53GkG0jYirZlNLDi8pfyX0Wv2DKKi/view",
    sort_order: 80,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-01"],
  },
  {
    product_key: "comic-diamante-02",
    title: "DIAMANTE #2 — THE COLD GETS A VISITOR",
    description:
      "La Fría's ice is perfect. Her doubt is the crack — and " +
      "something with nine heads just offered to carry it for her. " +
      "The morning after the pump room, every player in the park " +
      "recalculates. Issue #2 of 12. 23 pages. Digital PDF, " +
      "delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1atUQvH-l4cAMWO39WoTrs1ajt4sVo_q1/view",
    sort_order: 81,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-02"],
  },
  {
    product_key: "comic-diamante-03",
    title: "DIAMANTE #3 — A GUEST IN THE HOUSE",
    description:
      "The queen wakes up fixed. A guest is living in her house, " +
      "learning her face. Sapo gets an invitation nobody survives " +
      "— and Risas wears his Sunday face home. Issue #3 of 12. " +
      "21 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1siN1PUPN8fNqOYQZUcrrWjcY-IZCNZ5n/view",
    sort_order: 82,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-03"],
  },
  {
    product_key: "comic-diamante-04",
    title: "DIAMANTE #4 — TWO QUEENS",
    description:
      "The queens' war opens: La Fría's ice against La Serpiente's " +
      "nine smiles — and in the park, secrets just became currency. " +
      "Issue #4 of 12. 21 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1V8eotNWT3KASq2XlPvj0dCabFih7N5aR/view",
    sort_order: 83,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-04"],
  },
  {
    product_key: "comic-diamante-05",
    title: "DIAMANTE #5 — THE FROST MOON",
    description:
      "Under the Frost Moon the cold stops asking permission. " +
      "Fría's doubt has a tenant now — and the rent is coming due " +
      "in ice. Issue #5 of 12. 23 pages. Digital PDF, delivered " +
      "after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1DyNshPeMNKxL13zd0VmSZw1uGg3dVw8b/view",
    sort_order: 84,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-05"],
  },
  {
    product_key: "comic-diamante-06",
    title: "DIAMANTE #6 — THE PHOTO",
    description:
      "A photograph of Risas's hyena shadow is moving through the " +
      "park, hand to hand — and his human form is the secret " +
      "everyone wants to buy. Issue #6 of 12. 22 pages. Digital " +
      "PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1RTM_SSF1CA7Mg3ZozNaZX4DU6KeVTrBr/view",
    sort_order: 85,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-06"],
  },
  {
    product_key: "comic-diamante-07",
    title: "DIAMANTE #7 — THE WINNING SIDE",
    description:
      "Dīlar has three masters and one dust cloud, and the park " +
      "just made him choose. Everybody picks a side. Issue #7 of " +
      "12. 23 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1VlROaSZAijgtFbJVBvtZvG0FToERqKo9/view",
    sort_order: 86,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-07"],
  },
  {
    product_key: "comic-diamante-08",
    title: "DIAMANTE #8 — NINE SHADOWS",
    description:
      "The Serpent's nine heads start voting against each other — " +
      "and every head knows a different secret. Issue #8 of 12. " +
      "23 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1VGNBZokD_7xM1evbJJBegj5RY4m1noBR/view",
    sort_order: 87,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-08"],
  },
  {
    product_key: "comic-diamante-09",
    title: "DIAMANTE #9 — THE SMELL OF FREEDOM",
    description:
      "Sapo walked out once, and the legend won't let him forget " +
      "it. Now every court in the park is bidding for the man who " +
      "can't be kept. Issue #9 of 12. 23 pages. Digital PDF, " +
      "delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1NrYREVdQj5KH-vJdjt3eqfQH6pNdxewC/view",
    sort_order: 88,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-09"],
  },
  {
    product_key: "comic-diamante-10",
    title: "DIAMANTE #10 — THE CUP",
    description:
      "On mrwonderfulhim's porch, reality stops stuttering and " +
      "starts speaking. He stays out of the story. The cup " +
      "doesn't. Issue #10 of 12. 23 pages. Digital PDF, delivered " +
      "after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1WJPdsoWZW8sKChoIcJVLsS2QqcJfZ5C8/view",
    sort_order: 89,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-10"],
  },
  {
    product_key: "comic-diamante-11",
    title: "DIAMANTE #11 — THE PARK AT WAR",
    description:
      "Every debt in the park gets called in at once. All of them. " +
      "Issue #11 of 12. 23 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1zBzTDQZgATQ4z9i6I06haUXg3FWsBMBZ/view",
    sort_order: 90,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-11"],
  },
  {
    product_key: "comic-diamante-12",
    title: "DIAMANTE #12 — WHO OWNS THE PARK",
    description:
      "The bill from Issue #1 comes due — and somebody pays it. " +
      "The finale. Issue #12 of 12. 23 pages. Digital PDF, " +
      "delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1Coq5heCTHaoMgWUOmc3rwT44Fyug2MdV/view",
    sort_order: 91,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-12"],
  },
  {
    product_key: DIAMANTE_SERIES_PASS_PRODUCT_KEY,
    title: "DIAMANTE — THE FULL SERIES PASS",
    description:
      "All 12 issues of DIAMANTE — the whole war, Rent Due through " +
      "Who Owns the Park — plus The Complete Catalog, in your " +
      "library. Buying the pass is buying the whole war. Digital " +
      "PDFs / in-app library access.",
    content_ref: null,
    sort_order: 92,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$44.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-series-pass"],
  },
  {
    product_key: DIAMANTE_CATALOG_PRODUCT_KEY,
    title: "DIAMANTE — THE COMPLETE CATALOG",
    description:
      "The whole world in one book: the park, the four laws, the " +
      "complete Colors chart, all twelve issues with their " +
      "stories, and every one of the sixteen figures with " +
      "portraits and full stats — forms, abilities, weaknesses. " +
      "By mrwonderfulhim™.",
    content_ref:
      "https://drive.google.com/file/d/1wmIyaxLVKz9VQv-LwEaMCB0_jKxaQxil/view",
    sort_order: 93,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-catalog"],
  },
  {
    product_key: SEER_PRODUCT_KEY,
    title: "The Seer Who Stopped Building",
    description:
      "A fantasy tale. In Embergate, every soul is born with a " +
      "fire in the belly, and a man's worth is measured by how " +
      "brightly he builds. Zahír was born with no fire at all — " +
      "what he has instead is the sight: the crack in every wall, " +
      "the truth under every polished surface, and the loneliness " +
      "of seeing what no one thanked him for seeing. Ten chapters " +
      "of the fireless seer, Wandarous — whose fire was the wonder " +
      "of the age — and the Dimming coming for the fires of the " +
      "kingdom. Digital PDF + EPUB, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1kcalqZyh8PpJnDd84VXMAoI7GHkcuZ9a/view",
    sort_order: 94,
    author: "mrwonderfulhim™",
    collection: "The Wonder™ Literary Collection",
    price_label: "$19.99",
    cover_url: SEER_COVER_URL,
  },
  {
    product_key: "comic-diamante-13",
    title: "DIAMANTE #13 — HE IS THE SUPPLY",
    description:
      "Season 2 opens: Diamante discovers he can smoke shards " +
      "from his own crystallized body — the supply is him, and " +
      "he never runs out. But the shards grow back wrong, and a " +
      "man who can't be starved can only be spent. Season 2, " +
      "Issue #13. 21 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1PU-lruuHVc3PtDzUjVlY6J6aYP4W8P0C/view",
    sort_order: 95,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-13"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-13"],
  },
  {
    product_key: "comic-diamante-14",
    title: "DIAMANTE #14 — GROWING BACK",
    description:
      "The patch spreads past the elbow, the ink is gone, and a " +
      "night crew loses a sliver of the king in the ditch. The " +
      "county arrives with three kinds of paper and cannot count " +
      "his arm. She's ledger opens a new page: THE MAN. IN " +
      "INSTALLMENTS. Season 2, Issue #14. 23 pages. Digital PDF, " +
      "delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1mSSumHdJQNz91wSBLeRVlYvka7ZNsBaV/view",
    sort_order: 96,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-14"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-14"],
  },
  {
    product_key: "comic-diamante-15",
    title: "DIAMANTE #15 — IT MOVES FIRST",
    description:
      "The crystal hand moves before the man does — catching " +
      "what he never saw, refusing what he commands. And the " +
      "sliver lost in the ditch has resurfaced inside Nico, the " +
      "ditch kid: king glass doesn't burn out. It moves in. " +
      "Season 2, Issue #15. 23 pages. Digital PDF, delivered " +
      "after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1-rRS7_-HCi9jxHUPeHEHxDNihgXYMnTF/view",
    sort_order: 97,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-15"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-15"],
  },
  {
    product_key: "comic-diamante-16",
    title: "DIAMANTE #16 — THE OTHER HAND",
    description:
      "The hand answers back — it taps, it points, it fights in " +
      "sync, and it lets go when it's asked. The county posts " +
      "the assessment on the gate, six days out, and the hand " +
      "traces the date. Season 2, Issue #16. 23 pages. Digital " +
      "PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1WhfDTn6C-x6ZPKKdDmpuovgpNLeuGtmt/view",
    sort_order: 98,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-16"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-16"],
  },
  {
    product_key: "comic-diamante-17",
    title: "DIAMANTE #17 — THE APPOINTMENT",
    description:
      "The county comes to measure the arm — and the arm " +
      "behaves, until it deliberately puts a pulse on the " +
      "readout. The classification: PERSON-INTEGRAL. But the " +
      "drone catches a second return at the ditch end of the " +
      "park. Season 2, Issue #17. 23 pages. Digital PDF, " +
      "delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1YMPoWqR1RSjy5NYlab6TJvxPQeSRdkY-/view",
    sort_order: 99,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-17"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-17"],
  },
  {
    product_key: "comic-diamante-18",
    title: "DIAMANTE #18 — THE SECOND RETURN",
    description:
      "The county comes back to verify the boy as a location, " +
      "and the park answers with the county's own word: PERSON. " +
      "RESIDENT. MINOR. Then the buyer stops buying glass and " +
      "sends paper that only works on persons — a guardianship " +
      "petition from Dīlar's own blood. Season 2, Issue #18. " +
      "23 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1q_14gr59mEhCx8S1yo45Tyob6iO44z1I/view",
    sort_order: 100,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-18"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-18"],
  },
  {
    product_key: "comic-diamante-19",
    title: "DIAMANTE #19 — THE GUARDIAN",
    description:
      "Familia Haddad arrives with lunch and a true claim — and " +
      "the park files the one name it can: La Hipo, signing from " +
      "her chair. Then the amended petition arrives with a " +
      "second signature. The mother. Petitioning in person. " +
      "Season 2, Issue #19. 23 pages. Digital PDF, delivered " +
      "after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1MdlrwKIhzqdD8JWORjMZm-7DTFQUCURQ/view",
    sort_order: 101,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-19"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-19"],
  },
  {
    product_key: "comic-diamante-20",
    title: "DIAMANTE #20 — THE HEARING",
    description:
      "Nine days collapse into one morning in Courtroom Four. " +
      "Layla Haddad is alive — and what she asks the court for " +
      "isn't custody. It's the right to earn him. Season 2, " +
      "Issue #20. 22 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1r7COhLYYZPpCu07QHGR6H3u4uyyFzB8Z/view",
    sort_order: 102,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-20"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-20"],
  },
  {
    product_key: "comic-diamante-21",
    title: "DIAMANTE #21 — THE AUDITOR",
    description:
      "The court's auditor is the buyer's own photograph man, " +
      "with a court key, a notebook, and ninety days of " +
      "Tuesdays. His first count is wrong by two souls — and " +
      "the court file gives the guardian back her name: REINA. " +
      "Season 2, Issue #21. 23 pages. Digital PDF, delivered " +
      "after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1JPpEKFG0Yt8bQAvbaZg_-4ujKVVt_701/view",
    sort_order: 103,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-21"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-21"],
  },
  {
    product_key: "comic-diamante-22",
    title: "DIAMANTE #22 — THE SECOND NOTEBOOK",
    description:
      "The auditor opens a second notebook whose first page " +
      "says LISTENING — and the hands have learned his count: " +
      "four, and four, and four. The park protects its auditor " +
      "without ever saying so. Season 2, Issue #22. 23 pages. " +
      "Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/19q5jL1c5I8K27ZOFTM7aoAkUH1d8JqTi/view",
    sort_order: 104,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-22"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-22"],
  },
  {
    product_key: "comic-diamante-23",
    title: "DIAMANTE #23 — THE PRICE COLUMN",
    description:
      "The substitute doesn't count — he prices. Every person " +
      "in the park gets a line in a book of NAME. PRICE. DATE. " +
      "But the book is too accurate to price the boy — so it " +
      "schedules him for the Review. Season 2, Issue #23. " +
      "23 pages. Digital PDF, delivered after purchase.",
    content_ref:
      "https://drive.google.com/file/d/18Ulzb-L68XDHO3Ai4Cf1AEW6y1-kQ9Ne/view",
    sort_order: 105,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-23"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-23"],
  },
  {
    product_key: "comic-diamante-24",
    title: "DIAMANTE #24 — THE REVIEW",
    description:
      "The Season 2 finale. Ninety days end in Courtroom Four, " +
      "and the court reads both books entire — the one that " +
      "priced the park, and the one that listened to it. " +
      "Season 2, Issue #24. 23 pages. Digital PDF, delivered " +
      "after purchase.",
    content_ref:
      "https://drive.google.com/file/d/1g8DWDBFCPjvN1nsUhvp33bDsL826pUm0/view",
    sort_order: 106,
    author: "mrwonderfulhim™",
    collection: "DIAMANTE",
    price_label: "$4.99",
    square_item_id: DIAMANTE_S2_SQUARE_ITEM_IDS["comic-diamante-24"],
    cover_url: DIAMANTE_COVER_URLS["comic-diamante-24"],
  },
];

/**
 * The built-in catalog entry for a product key, if one exists. Used for
 * code-side display fields (author, collection, price, cover): database
 * rows never carry them, so the library falls back to the built-in
 * values even when the database row wins the merge.
 */
export function builtInProductFor(
  productKey: string,
): CatalogProduct | undefined {
  return BUILT_IN_PRODUCTS.find((p) => p.product_key === productKey);
}

/**
 * Merge the database catalog with the app's built-in rows: any built-in
 * product the database did not return is inserted, and the result is
 * ordered by sort_order. Database rows always win on a key collision.
 */
export function mergeCatalogProducts(
  dbProducts: CatalogProduct[],
): CatalogProduct[] {
  const byKey = new Map<string, CatalogProduct>();
  for (const product of BUILT_IN_PRODUCTS) byKey.set(product.product_key, product);
  for (const product of dbProducts) byKey.set(product.product_key, product);
  return [...byKey.values()].sort((a, b) => a.sort_order - b.sort_order);
}
