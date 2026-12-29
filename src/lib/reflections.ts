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

/**
 * The five self-select Heart Reset reflection modules (item 4 of the
 * six Wondrissa builds), ported verbatim from The Wonder Companion's
 * Heart Reset Journey — each is a reflection, a permission statement,
 * and a journal prompt, chosen by what the member feels today.
 *
 * HONEST LABELING (owner's canon): these are gentle self-guided
 * REFLECTIONS — a companion doorway beside the work. They are NOT the
 * locked 8-week Heart Reset™ course and are never presented as it;
 * the course lives at /portal/library/heart-reset.
 */
export interface ReflectionModule {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  reflection: string;
  permission: string;
  prompt: string;
}

export const REFLECTION_MODULES: ReflectionModule[] = [
  {
    id: "letting-go",
    title: "Letting Go",
    subtitle: "Without force",
    icon: "🪶",
    reflection:
      "Letting go isn't about forgetting or pretending it didn't matter. It's about gently releasing your grip on pain that no longer serves you.",
    permission:
      "You have permission to set down what's heavy — even if you once believed you had to carry it forever.",
    prompt:
      "What would feel lighter if you allowed yourself to stop holding it so tightly?",
  },
  {
    id: "self-betrayal",
    title: "Ending Self-Betrayal",
    subtitle: "Choosing yourself",
    icon: "🛡",
    reflection:
      "Every time you abandon your own needs to keep peace with someone else, a small part of you learns that you don't matter. But you do.",
    permission:
      "You are allowed to choose yourself, even if it disappoints others.",
    prompt: "Where have you been ignoring your own voice to avoid conflict?",
  },
  {
    id: "grief",
    title: "Processing Grief",
    subtitle: "Safely, gently",
    icon: "🤍",
    reflection:
      "Grief isn't just for death. We grieve relationships, versions of ourselves, futures we imagined. All grief is valid.",
    permission: "You can grieve what never was, just as much as what ended.",
    prompt: "What loss have you not fully allowed yourself to feel?",
  },
  {
    id: "identity",
    title: "Releasing Pain Identity",
    subtitle: "You are not your wounds",
    icon: "🌅",
    reflection:
      "Sometimes our pain becomes so familiar that we forget who we are without it. But you existed before this hurt, and you'll exist beyond it.",
    permission:
      "You're allowed to grow into someone who isn't defined by what happened to you.",
    prompt: "Who were you before you learned to protect yourself this way?",
  },
  {
    id: "trust",
    title: "Rebuilding Self-Trust",
    subtitle: "Coming home to yourself",
    icon: "✨",
    reflection:
      "The most important relationship you'll ever have is with yourself. Rebuilding trust with yourself means keeping small promises, honoring your needs, and believing your own wisdom.",
    permission: "You can trust yourself again. One small decision at a time.",
    prompt:
      "What's one small promise you can make to yourself today — and keep?",
  },
];

/** Display title for an entry's module (null → free writing). */
export function reflectionModuleTitle(moduleId: string | null): string {
  if (!moduleId) return "Free writing";
  const found = REFLECTION_MODULES.find((m) => m.id === moduleId);
  if (found) return found.title;
  return moduleId
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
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
