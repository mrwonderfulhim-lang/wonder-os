"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

/**
 * Emergency Calm (owner's ruling, Dec 29, 2026 — item 2 of the six
 * Wondrissa builds; ported from The Wonder Companion's /calm).
 *
 * A full-screen visual 4-7-8 breath pacer with the Companion's
 * rotating reassurance phrases. Zero choices, zero text input, zero
 * data — it renders instantly, signed in or not, because a member in
 * distress should never meet a form first. Reachable in one tap from
 * Wondrissa's chat (/portal/wondrissa) and her portal home card.
 *
 * The phrases and the 4-7-8 pattern are The Wonder Companion's own,
 * carried over verbatim.
 */

const BREATHING_PHRASES = [
  "You're safe.",
  "Breathe with me.",
  "This will pass.",
  "You are here, right now.",
  "Let your shoulders drop.",
  "You don't have to figure anything out right now.",
  "Just be here.",
  "One breath at a time.",
] as const;

type Phase = "inhale" | "hold" | "exhale";

const PHASE_TEXT: Record<Phase, string> = {
  inhale: "Breathe in...",
  hold: "Hold gently...",
  exhale: "Let it go...",
};

const PHASE_MS: Record<Phase, number> = {
  inhale: 4000,
  hold: 7000,
  exhale: 8000,
};

const NEXT_PHASE: Record<Phase, Phase> = {
  inhale: "hold",
  hold: "exhale",
  exhale: "inhale",
};

export default function EmergencyCalmPage() {
  const [phase, setPhase] = useState<Phase>("inhale");
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [breathCount, setBreathCount] = useState(0);
  const breathsRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const run = (current: Phase) => {
      if (cancelled) return;
      setPhase(current);
      if (current === "inhale") {
        breathsRef.current += 1;
        setBreathCount(breathsRef.current);
        if (breathsRef.current % 3 === 0) {
          setPhraseIndex(
            (prev) => (prev + 1) % BREATHING_PHRASES.length,
          );
        }
      }
      timer = setTimeout(
        () => run(NEXT_PHASE[current]),
        PHASE_MS[current],
      );
    };

    run("inhale");
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const expanded = phase === "inhale" || phase === "hold";

  return (
    <main className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#14101f]">
      {/* Soft ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute h-[34rem] w-[34rem] rounded-full bg-violet-600/15 blur-3xl transition-all ease-in-out"
        style={{
          transform: expanded ? "scale(1.25)" : "scale(0.9)",
          transitionDuration: `${PHASE_MS[phase]}ms`,
        }}
      />

      <Link
        href="/portal/wondrissa"
        aria-label="Leave Emergency Calm"
        className="absolute top-6 right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-zinc-700/70 bg-zinc-900/60 text-lg text-zinc-400 transition hover:text-white"
      >
        ✕
      </Link>

      <p className="absolute top-7 left-0 w-full text-center text-xs font-semibold tracking-[0.3em] text-violet-300/70 uppercase">
        Emergency Calm
      </p>

      {/* Breathing circle */}
      <div className="relative flex items-center justify-center">
        <div
          aria-hidden
          className="absolute h-72 w-72 rounded-full bg-violet-500/20 blur-2xl transition-all ease-in-out"
          style={{
            transform: expanded ? "scale(1.3)" : "scale(1)",
            transitionDuration: `${PHASE_MS[phase]}ms`,
          }}
        />
        <div
          className="relative flex h-48 w-48 items-center justify-center rounded-full bg-gradient-to-br from-violet-400/80 via-purple-500/70 to-indigo-600/80 shadow-[0_0_60px_rgba(139,92,246,0.35)] transition-all ease-in-out"
          style={{
            transform: expanded ? "scale(1.4)" : "scale(1)",
            transitionDuration: `${PHASE_MS[phase]}ms`,
          }}
        >
          <span
            aria-hidden
            className={phase === "hold" ? "animate-pulse text-5xl" : "text-5xl"}
          >
            🤍
          </span>
        </div>
      </div>

      <p
        key={phase}
        className="mt-16 text-center text-2xl font-light tracking-wide text-zinc-100"
      >
        {PHASE_TEXT[phase]}
      </p>

      <p
        key={phraseIndex}
        className="mt-4 max-w-sm px-6 text-center text-base text-violet-200/90 italic"
      >
        {BREATHING_PHRASES[phraseIndex]}
      </p>

      <p className="absolute bottom-8 w-full text-center text-xs tracking-[0.25em] text-zinc-500 uppercase">
        Breath {breathCount} · 4 — 7 — 8
      </p>
    </main>
  );
}
