/**
 * Live-session helpers (Client Platform Phase 3).
 * Sessions live in the `live_sessions` table — see
 * supabase/migrations/202602080006_live.sql.
 */

export type LiveAudience = "all" | "group" | "retention";

export interface LiveSession {
  id: string;
  title: string;
  starts_at: string;
  stream_url: string | null;
  replay_url: string | null;
  audience: LiveAudience;
  created_at: string;
}

/**
 * Convert a stream page URL into an embeddable player URL. YouTube watch
 * and live links become youtube-nocookie embeds; anything else is used
 * as-is (assumed to already be an embed URL).
 */
export function streamEmbedUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const videoId =
        parsed.searchParams.get("v") ??
        parsed.pathname.split("/").filter(Boolean).at(-1);
      if (videoId) {
        return `https://www.youtube-nocookie.com/embed/${videoId}`;
      }
    }
    if (host === "youtu.be") {
      const videoId = parsed.pathname.split("/").filter(Boolean).at(-1);
      if (videoId) {
        return `https://www.youtube-nocookie.com/embed/${videoId}`;
      }
    }
  } catch {
    // Not a URL we can parse — hand it back untouched.
  }
  return url;
}

/** A session is "live now" once its start time passes, until a replay lands. */
export function isLiveNow(session: LiveSession, now = new Date()): boolean {
  return (
    Boolean(session.stream_url) &&
    !session.replay_url &&
    new Date(session.starts_at).getTime() <= now.getTime()
  );
}

export function formatSessionWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
