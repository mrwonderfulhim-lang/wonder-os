/**
 * Today's Wonder — Wondrissa's daily line (owner's ruling, Dec 29,
 * 2026 — item 6 of the six Wondrissa builds; the grown-up version of
 * The Wonder Companion's single hardcoded "Today's Wonder" greeting).
 *
 * One line per day, deterministic by date: every member sees the
 * same line on the same day, and it changes at midnight. Written in
 * the owner's voice and locked canon — W.I.R.E.™ (Wonder →
 * Inspiration → Repetition → Emotion + Repetition), LOAD™ (Levels Of
 * Aligned Design: Life Direction, Original Identity, Aligned
 * Beliefs, Designed Actions), G.L.I.M.P.S.E.™ (the Seven Gateways —
 * never "7 Pillars") — alongside The Wonder Companion's signature
 * phrases and the house's truth anchors.
 *
 * Client-safe: no server imports.
 */

export const WONDRISSA_DAILY_LINES: readonly string[] = [
  "Today, choose peace without explanation.",
  "You're safe here. Start there; the rest can wait its turn.",
  "You don't have to figure it all out right now.",
  "You're not broken — you're remembering.",
  "It wasn't that I wasn't enough. I forgot I already was.",
  "Self-worth isn't found. It's remembered.",
  "You were never lost. Only forgotten. Remember who you are.",
  "Let's slow this down together. One honest breath at a time.",
  "What do you need right now? Ask it like you mean it.",
  "You don't have to endure what hurts you.",
  "Wonder first. Then inspiration. Then repetition — emotion plus repetition is how a man rewires. That's W.I.R.E.™, working quietly.",
  "Check the design before you blame the man: direction, identity, beliefs, actions. LOAD™ starts with Life Direction.",
  "One gateway at a time. The G.L.I.M.P.S.E.™ Seven Gateways were never meant to be climbed in a day.",
  "Stabilize before you transform. Breath before breakthrough — that's WonderSafe™.",
  "Take your time. Healing has never once been in a hurry.",
  "That sounds really hard — and you're still here. Both things are true.",
  "A small promise kept to yourself is a brick in the foundation of self-trust.",
  "You existed before this hurt, and you'll exist beyond it.",
  "Grief is allowed here — for what ended, and for what never was.",
  "Choosing yourself is not betrayal. It's the end of self-betrayal.",
  "Set down what's heavy. Even for one minute. Especially for one minute.",
  "Your identity is not your wound. You are the one who survived it.",
  "Original Identity isn't built — it's uncovered. What was true about you before the armor?",
  "Aligned beliefs make designed actions possible. One honest action today beats ten someday plans.",
  "Notice the pattern without judging the man inside it. That's how patterns loosen.",
  "Rest is not quitting. Rest is part of the return.",
  "Speak to yourself the way you'd speak to a brother you respect.",
  "The door is not locked. It never was. Walk through it at your pace.",
  "Presence is a practice: feet on the floor, breath in the body, this moment only.",
  "Shine is not performance. It's what happens when a man stops hiding his own light.",
  "Expression is the last gateway and the first freedom: say the true thing, kindly.",
  "Today is a good day to keep one small promise.",
] as const;

/** The line for a given local date — same line all day, for everyone. */
export function todaysWonderLine(date: Date = new Date()): string {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
      86_400_000,
  );
  const index =
    ((dayNumber % WONDRISSA_DAILY_LINES.length) +
      WONDRISSA_DAILY_LINES.length) %
    WONDRISSA_DAILY_LINES.length;
  return WONDRISSA_DAILY_LINES[index];
}
