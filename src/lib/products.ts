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
