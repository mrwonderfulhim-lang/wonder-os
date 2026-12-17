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
