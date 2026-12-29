/**
 * The Reflections journal — shared types and helpers (owner's ruling,
 * Dec 29, 2026 — item 3 of the six Wondrissa builds; ported from The
 * Wonder Companion's "My Reflections").
 *
 * A member's own saved writing: free-form entries and prompt-fed
 * entries. The five self-select Heart Reset reflection modules
 * (item 4) live in this same file (REFLECTION_MODULES) and save into
 * the journal through the page at /portal/reflections.
 *
 * Client-safe: no server imports — the portal page uses this in the
 * browser against the `reflections` table (migration
 * 202602080023_reflections.sql) under RLS.
 */

export interface ReflectionEntry {
  id: string;
  user_id: string;
  module_id: string | null;
  prompt: string | null;
  body: string;
  created_at: string;
  updated_at: string;
}

/** "just now" / "5 minutes ago" / "Updated 2 days ago" style stamps. */
export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Plain-text export of a set of entries (the Companion's export shape). */
export function buildReflectionsExport(
  entries: ReflectionEntry[],
  moduleTitle: (moduleId: string | null) => string,
): string {
  const lines: string[] = [
    "My Reflections — The Wonderful YOU",
    `Exported ${new Date().toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    })}`,
    "",
  ];
  for (const entry of entries) {
    const when = new Date(entry.created_at).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    lines.push("—".repeat(40));
    lines.push(`${moduleTitle(entry.module_id)} · ${when}`);
    if (entry.prompt) {
      lines.push(`Prompt: ${entry.prompt}`);
    }
    lines.push("");
    lines.push(entry.body);
    lines.push("");
  }
  lines.push("—".repeat(40));
  lines.push("You were never lost. Only forgotten. Remember who you are.");
  return lines.join("\n");
}
