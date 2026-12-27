/**
 * Category concierge — the attention layer (owner's ruling, Dec 27, 2026).
 *
 * "There should be an agent that activates when someone is in each
 * category — keeping their attention, keeping them exploring and using
 * the app in whatever category they're in."
 *
 * Every member sits in exactly one category, read off their live
 * entitlements:
 *
 *   retention — holds the Retention Tier (retention-49);
 *   owner     — holds at least one product, but not the Tier;
 *   explorer  — holds nothing yet (free member).
 *
 * Each category has a shelf of surfaces — the rooms of the app that
 * belong to that tier. Wondrissa's daily rounds (lib/greeter.ts) walk
 * the shelf for each member, pointing at the next surface they have
 * not been shown lately, so a member's attention keeps moving through
 * what their category actually holds instead of the app going quiet
 * after the welcome. This module is the pure part — the category test
 * and the shelf; the rounds own the sending, spacing and dedupe.
 */

export type MemberCategory = "retention" | "owner" | "explorer";

/** The member's category from the product keys they hold live. */
export function categorizeMembership(
  liveProductKeys: Iterable<string>,
): MemberCategory {
  const keys = new Set(liveProductKeys);
  if (keys.has("retention-49")) return "retention";
  if (keys.size > 0) return "owner";
  return "explorer";
}

export interface CategorySurface {
  /** Stable key — recorded in the rounds' activity rows as rotation memory. */
  key: string;
  /** Where the push mirror lands the member. */
  url: string;
  /** The DM body, in Wondrissa's voice. */
  body: string;
  /** The lock-screen line that mirrors the DM. */
  pushBody: string;
}

const SIGN = "— Wondrissa ✨";

export const CATEGORY_SURFACES: Record<MemberCategory, CategorySurface[]> = {
  explorer: [
    {
      key: "music",
      url: "/portal/music",
      body:
        "A gift you may not have found yet: the Music room is open to you — " +
        "27 tracks by mrwonderfulhim™, there for the drive, the workout, the hard hour. " +
        "Put one on today and let it carry a little of the weight. 🎵\n\n" +
        "You'll find it in the portal under Music. " +
        SIGN,
      pushBody: "The Music room is open to you — 27 tracks waiting. 🎵",
    },
    {
      key: "live",
      url: "/portal/live",
      body:
        "Waiting for you on the Live page: the Never Lost masterclass. " +
        "It's the heart of this house — you were never lost, only forgotten — " +
        "and it's yours to watch whenever the house is quiet enough to hear it. 🎥\n\n" +
        "Portal → Live. " +
        SIGN,
      pushBody: "The Never Lost masterclass is waiting on the Live page. 🎥",
    },
    {
      key: "wondersafe",
      url: "/portal/library/wondersafe",
      body:
        "WonderSafe™ is yours, always — it comes with the house, free. " +
        "Five breathwork audios live there; when a day gets loud, The Brake is " +
        "two minutes back to yourself. 🌬️\n\n" +
        "Library → WonderSafe™, whenever you need it. " +
        SIGN,
      pushBody: "WonderSafe™ is yours — five breathwork audios, whenever the day gets loud. 🌬️",
    },
    {
      key: "community",
      url: "/portal/community",
      body:
        "The family is gathering in the Community — real people walking the " +
        "same road, posting what's true. Come read a little, and when you're " +
        "ready, let them see you too. A word from you might be the one " +
        "somebody else is waiting on. 🤝\n\n" +
        "Portal → Community. " +
        SIGN,
      pushBody: "The family is gathering in the Community — come be seen. 🤝",
    },
    {
      key: "coach",
      url: "/portal/coach",
      body:
        "GroundedGuide is awake around the clock — it's the coaching chair " +
        "in this house, and it speaks with mrwonderfulhim™'s frameworks. " +
        "Bring it the thing you've been carrying alone and let it help you " +
        "set it down in order. 🪑\n\n" +
        "Portal → Coach, any hour. " +
        SIGN,
      pushBody: "GroundedGuide is awake — bring it what you're carrying. 🪑",
    },
  ],
  owner: [
    {
      key: "library",
      url: "/portal/library",
      body:
        "What you own is waiting in your Library — your books and programs " +
        "live there, ready to pick back up where you left them. Even ten " +
        "minutes with it today keeps the work moving. 📚\n\n" +
        "Portal → Library. " +
        SIGN,
      pushBody: "Your Library is waiting — pick your book back up today. 📚",
    },
    {
      key: "coach",
      url: "/portal/coach",
      body:
        "Your work goes deeper with a guide: GroundedGuide is in the portal " +
        "around the clock, built on mrwonderfulhim™'s own frameworks. Take " +
        "what you're reading straight into the chair and work it out loud. 🪑\n\n" +
        "Portal → Coach. " +
        SIGN,
      pushBody: "Take your reading into the chair — GroundedGuide is awake. 🪑",
    },
    {
      key: "music",
      url: "/portal/music",
      body:
        "Between the pages, there's the Music room — 27 tracks by " +
        "mrwonderfulhim™, free with the house. The songs carry the same " +
        "message as the books, in a form your heart hears first. 🎵\n\n" +
        "Portal → Music. " +
        SIGN,
      pushBody: "The Music room — 27 tracks carrying the same message. 🎵",
    },
    {
      key: "live",
      url: "/portal/live",
      body:
        "The Never Lost masterclass is up on the Live page — the teaching " +
        "that ties the whole house together. If you haven't sat with it " +
        "yet, it's time. 🎥\n\n" +
        "Portal → Live. " +
        SIGN,
      pushBody: "Never Lost is on the Live page — the teaching that ties it together. 🎥",
    },
    {
      key: "retention-next",
      url: "/portal/soar",
      body:
        "One more room, for when you're ready: the Retention Tier holds " +
        "SOAR Into 17 Questions™, the Drama Room, and the Retention Room — " +
        "the part of the house built for staying, not just starting. " +
        "No hurry at all. Just know it's there, and the door is on the " +
        "SOAR page whenever you want to look. 🚪\n\n" +
        SIGN,
      pushBody: "The next room is there when you're ready — SOAR, the Dramas, the Retention Room. 🚪",
    },
  ],
  retention: [
    {
      key: "soar",
      url: "/portal/soar",
      body:
        "Your 17 Questions are still open in SOAR — the next one is " +
        "waiting right where you left it. One honest answer at a time is " +
        "how the rising happens. 🦅\n\n" +
        "Portal → SOAR. " +
        SIGN,
      pushBody: "Your next SOAR question is waiting. 🦅",
    },
    {
      key: "dramas",
      url: "/portal/dramas",
      body:
        "Now playing in your Drama Room: EMZ Domain — the Pilot and " +
        "Episode 1 are up, and the story is just getting started. " +
        "Save it for a quiet evening; it's yours as part of the Tier. 🎬\n\n" +
        "Portal → Dramas. " +
        SIGN,
      pushBody: "EMZ Domain is playing in your Drama Room. 🎬",
    },
    {
      key: "retention-room",
      url: "/portal/community",
      body:
        "The Retention Room is the inner circle of this house — the " +
        "members who stayed. Someone there may need exactly the word " +
        "you've been carrying. Come sit with them a while. 🔥\n\n" +
        "Portal → Community → the Retention Room. " +
        SIGN,
      pushBody: "The Retention Room is open — come sit with the inner circle. 🔥",
    },
    {
      key: "live",
      url: "/portal/live",
      body:
        "The Never Lost masterclass lives on the Live page — as a " +
        "Retention member it's yours any time, and it lands differently " +
        "the second time through. 🎥\n\n" +
        "Portal → Live. " +
        SIGN,
      pushBody: "Never Lost, any time — it lands differently the second time. 🎥",
    },
    {
      key: "music",
      url: "/portal/music",
      body:
        "The Music room is part of your Tier too — 27 tracks by " +
        "mrwonderfulhim™. Let one of them hold the space between the " +
        "work sessions. 🎵\n\n" +
        "Portal → Music. " +
        SIGN,
      pushBody: "27 tracks in the Music room — part of your Tier. 🎵",
    },
  ],
};

/**
 * The next surface to show a member: the first on their category's
 * shelf that is not in the recently-shown set. Null when the whole
 * shelf has been shown inside the rotation window — the member rests
 * until the window rolls.
 */
export function pickNextSurface(
  category: MemberCategory,
  recentlyShownKeys: ReadonlySet<string>,
): CategorySurface | null {
  return (
    CATEGORY_SURFACES[category].find((s) => !recentlyShownKeys.has(s.key)) ??
    null
  );
}
