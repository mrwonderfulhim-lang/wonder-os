"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { WONDERSAFE_COVER_URL } from "@/lib/products";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "setup";

/**
 * WonderSafe™ — the free safety layer under everything in The Wonderful
 * YOU. Available to every signed-in member; no entitlement required.
 *
 * Every word of member-facing copy on this page comes from
 * mrwonderfulhim's own documents:
 *   - The WonderSafe™ Promise — files/square-checkout-upsell-copy.md
 *   - The WonderSafe™ Containment Layer and its four principles —
 *     files/wonderwork-companion-book.md, §1
 *   - The anchor line "You are safe while changing" is the portal's
 *     standing WonderSafe™ line.
 */
const PRINCIPLES = [
  {
    title: "You Are Not Forced",
    body: "Every exercise is an invitation, never a demand to relive painful memories or force immediate emotional breakthroughs.",
  },
  {
    title: "You Are Not Rushed",
    body: "Transformation is governed by internal safety and organic pacing, not artificial deadlines or external urgency.",
  },
  {
    title: "You Are Not Broken",
    body: "You do not require repairing; you require a safe space to recognize how your historical survival patterns functioned.",
  },
  {
    title: "You Are Safe While Changing",
    body: "The nervous system is systematically trained to experience peace and expansion without interpreting calm as danger.",
  },
] as const;

/**
 * WonderSafe™ Audio Anchor Exercises — the five guided breathwork
 * audios, produced to mrwonderfulhim's production standard and hosted
 * in the app's public Supabase Storage bucket (app-media). Like
 * everything on this page, they are free for every member; no
 * entitlement gates them.
 */
const AUDIO_BASE =
  "https://pvyblktstivpxyxtgwon.supabase.co/storage/v1/object/public/app-media";
const AUDIO_TRACKS = [
  {
    title: "The Brake",
    purpose: "Panic / Spike / Sleep — 4–7–8",
    duration: "2:59",
    src: `${AUDIO_BASE}/the-brake.mp3`,
  },
  {
    title: "The Shift",
    purpose: "Racing Thoughts / Pressure / Control — Box Breath",
    duration: "2:55",
    src: `${AUDIO_BASE}/the-shift.mp3`,
  },
  {
    title: "The Vent",
    purpose: "Tension / Grief / Overwhelm — Somatic Sighs",
    duration: "2:35",
    src: `${AUDIO_BASE}/the-vent.mp3`,
  },
  {
    title: "The Anchor",
    purpose: "Stability / Calm / Focus — Coherent Breathing",
    duration: "3:38",
    src: `${AUDIO_BASE}/the-anchor.mp3`,
  },
  {
    title: "The Sleep Landing",
    purpose: "Night Anxiety / Insomnia / Mind Replay — Soft 4–7–8",
    duration: "4:02",
    src: `${AUDIO_BASE}/the-sleep-landing.mp3`,
  },
] as const;

export default function WonderSafePage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      setLoadState(data.user ? "ready" : "setup");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          WonderSafe™
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          The safety layer under everything in The Wonderful YOU — yours
          from day one, free, always.
        </p>
        <PortalNav />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={WONDERSAFE_COVER_URL}
          alt="WonderSafe™ — Heart Reset™ Breathwork Emotional Wheel cover"
          className="mx-auto mt-8 w-full max-w-sm rounded-2xl border border-amber-900/50 shadow-lg"
        />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            WonderSafe™ is part of your portal
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to open it — it belongs to every member, no purchase
            needed.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="mt-10 space-y-4 pb-16">
          <section className="rounded-2xl border border-amber-500/60 bg-zinc-900/60 p-6 text-center">
            <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
              The Anchor
            </p>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-amber-50">
              You are safe while changing.
            </p>
            <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-300">
              You are not completing assignments for external approval or
              validation; you are engaging in the sacred work of returning
              home to yourself.
            </p>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              The WonderSafe™ Promise
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              Every tool in this pack operates under the WonderSafe™
              principle: You are not forced. You are not rushed. You are
              not broken. You are supported while your nervous system
              learns safety again at your own pace.
            </p>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              The WonderSafe™ Containment Layer
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              Somatic and psychological transformation fails when the body
              perceives change as a threat. The WonderSafe™ layer acts as
              a permanent emotional container embedded throughout every
              level of the work. It communicates four non-negotiable
              principles to the autonomic nervous system:
            </p>
            <ul className="mt-4 space-y-4">
              {PRINCIPLES.map((principle) => (
                <li
                  key={principle.title}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                >
                  <p className="text-sm font-semibold text-amber-200">
                    {principle.title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-300">
                    {principle.body}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              Audio Anchors
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              The WonderSafe™ Audio Anchor Exercises — five guided
              breathwork audios. Press play, follow the breath, and let
              your nervous system learn safety again at your own pace.
            </p>
            <ul className="mt-4 space-y-4">
              {AUDIO_TRACKS.map((track) => (
                <li
                  key={track.src}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-semibold text-amber-200">
                      {track.title}
                    </p>
                    <p className="text-xs tracking-widest text-zinc-500">
                      {track.duration}
                    </p>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-300">
                    {track.purpose}
                  </p>
                  <audio
                    controls
                    preload="none"
                    src={track.src}
                    className="mt-3 w-full"
                  >
                    Your browser does not support the audio element.
                  </audio>
                </li>
              ))}
            </ul>
          </section>

          <p className="pt-2 text-center">
            <Link
              href="/portal/library"
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              ← Back to My Library
            </Link>
          </p>

          <footer className="pt-6 text-center">
            <p className="text-sm text-zinc-300 italic">
              You were never lost. Only forgotten. Remember who you are.
            </p>
          </footer>
        </div>
      )}
    </main>
  );
}
