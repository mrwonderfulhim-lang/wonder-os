"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  STORE_URL,
  UNBOTHERED_AUDIO_PRODUCT_KEY,
  UNBOTHERED_COVER_URL,
} from "@/lib/products";
import {
  ACADEMY_PASS_PRODUCT_KEY,
  RETENTION_PRODUCT_KEY,
} from "@/lib/products";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "locked" | "setup";

/**
 * The Unbothered Audio Experience ($47) — UNBOTHERED, spoken, part
 * of The Unbothered Suite (created Dec 19, 2026 at the price the
 * author's own manuscript carries).
 *
 * The audio files are hosted in the app's public Supabase Storage
 * bucket (app-media) under the `unbothered-audio/` prefix — the same
 * pattern as the WonderSafe™ Audio Anchors. Access is
 * entitlement-gated like the other paid products: a member needs an
 * `audio-unbothered` entitlement row (Square purchase via the
 * webhook, or a manual grant) to see the listening room. Owners get
 * the full player experience — the book chapter by chapter, the
 * full book in three parts, the three Unbothered Protocol
 * breathwork sessions, and the two bonus audios. Everyone else sees the
 * standard locked state with the cover, the price and the store
 * link, exactly as the other products behave.
 */
const AUDIO_BASE =
  "https://pvyblktstivpxyxtgwon.supabase.co/storage/v1/object/public/app-media/unbothered-audio";

type Track = {
  title: string;
  detail?: string;
  duration: string;
  src: string;
};

const BOOK_TRACKS: Track[] = [
  {
    title: "A Note Before We Begin",
    duration: "3:25",
    src: `${AUDIO_BASE}/note.mp3`,
  },
  {
    title: "Introduction",
    detail: "Peace Is a Skill. Not Luck.",
    duration: "4:26",
    src: `${AUDIO_BASE}/intro.mp3`,
  },
  {
    title: "Chapter 1 — Say Less. Move with Intention.",
    duration: "9:39",
    src: `${AUDIO_BASE}/ch01.mp3`,
  },
  {
    title: "Chapter 2 — Don't Let Feelings Override Your Standards",
    duration: "9:50",
    src: `${AUDIO_BASE}/ch02.mp3`,
  },
  {
    title: "Chapter 3 — Lower Your Dependence. Not Your Standards.",
    duration: "8:52",
    src: `${AUDIO_BASE}/ch03.mp3`,
  },
  {
    title: "Chapter 4 — Let Your Results Do the Talking",
    duration: "8:13",
    src: `${AUDIO_BASE}/ch04.mp3`,
  },
  {
    title: "Chapter 5 — Stop People-Pleasing",
    duration: "10:42",
    src: `${AUDIO_BASE}/ch05.mp3`,
  },
  {
    title: "Chapter 6 — Learn to Say No Without a Sermon",
    duration: "9:57",
    src: `${AUDIO_BASE}/ch06.mp3`,
  },
  {
    title: "Chapter 7 — Progress Over Perfection. Always.",
    duration: "8:57",
    src: `${AUDIO_BASE}/ch07.mp3`,
  },
  {
    title: "Chapter 8 — Stand Firm in Your Truth",
    duration: "8:44",
    src: `${AUDIO_BASE}/ch08.mp3`,
  },
  {
    title: "Chapter 9 — Your Haters Are Your Fans",
    duration: "9:21",
    src: `${AUDIO_BASE}/ch09.mp3`,
  },
  {
    title: "Chapter 10 — The Unbothered Protocol",
    duration: "11:19",
    src: `${AUDIO_BASE}/ch10.mp3`,
  },
  {
    title: "Closing",
    duration: "4:35",
    src: `${AUDIO_BASE}/closing.mp3`,
  },
];

const FULL_BOOK_TRACKS: Track[] = [
  {
    title: "The Full Book — Part 1",
    detail: "A Note Before We Begin – Chapter 3",
    duration: "36:13",
    src: `${AUDIO_BASE}/audiobook-part1.mp3`,
  },
  {
    title: "The Full Book — Part 2",
    detail: "Chapters 4–7",
    duration: "37:49",
    src: `${AUDIO_BASE}/audiobook-part2.mp3`,
  },
  {
    title: "The Full Book — Part 3",
    detail: "Chapters 8–10 + Closing",
    duration: "33:58",
    src: `${AUDIO_BASE}/audiobook-part3.mp3`,
  },
];

const BREATHWORK_TRACKS: Track[] = [
  {
    title: "Morning Activation",
    detail: "Begin the day unbothered — breath first, then the day.",
    duration: "3:10",
    src: `${AUDIO_BASE}/morning-activation.mp3`,
  },
  {
    title: "State Reset",
    detail: "For the moment something tries to pull you out of yourself.",
    duration: "3:14",
    src: `${AUDIO_BASE}/state-reset.mp3`,
  },
  {
    title: "Evening Wind-Down",
    detail: "Set the day down. Peace is the last word.",
    duration: "3:19",
    src: `${AUDIO_BASE}/evening-winddown.mp3`,
  },
];

const BONUS_TRACKS: Track[] = [
  {
    title: "The Unbothered Man's Prayer",
    duration: "3:01",
    src: `${AUDIO_BASE}/the-unbothered-mans-prayer.mp3`,
  },
  {
    title: "The Reframe Sessions",
    duration: "4:55",
    src: `${AUDIO_BASE}/the-reframe-sessions.mp3`,
  },
];

function TrackRow({ track }: { track: Track }) {
  return (
    <li className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-amber-200">{track.title}</p>
        <p className="text-xs tracking-widest text-zinc-500">
          {track.duration}
        </p>
      </div>
      {track.detail && (
        <p className="mt-1 text-sm leading-relaxed text-zinc-300">
          {track.detail}
        </p>
      )}
      <audio controls preload="none" src={track.src} className="mt-3 w-full">
        Your browser does not support the audio element.
      </audio>
    </li>
  );
}

export default function UnbotheredAudioPage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      const user: User | null = data.user;
      if (!user) {
        setLoadState("setup");
        return;
      }
      const { data: rows, error } = await supabase
        .from("entitlements")
        .select("product_key, expires_at")
        .eq("user_id", user.id)
        .in("product_key", [
          UNBOTHERED_AUDIO_PRODUCT_KEY,
          ACADEMY_PASS_PRODUCT_KEY,
          RETENTION_PRODUCT_KEY,
        ]);
      if (cancelled) return;
      if (error) {
        setLoadState("setup");
        return;
      }
      const now = Date.now();
      const owned = (rows ?? []).some(
        (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
      );
      setLoadState(owned ? "ready" : "locked");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Unbothered Suite
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          The Unbothered Audio Experience
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          UNBOTHERED, spoken. By mrwonderfulhim™.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING THE AUDIO EXPERIENCE...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The Audio Experience lives in your library
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to see it here — it belongs to members who own it.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            Self-worth isn&apos;t found. It&apos;s remembered.
          </p>
        </section>
      )}

      {(loadState === "locked" || loadState === "ready") && (
        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={UNBOTHERED_COVER_URL}
              alt="UNBOTHERED — cover"
              className="w-44 shrink-0 rounded-lg border border-zinc-800 shadow-lg"
            />
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                The Unbothered Suite
              </p>
              <h2 className="mt-2 text-xl font-medium text-zinc-100">
                The Unbothered Audio Experience
              </h2>
              <p className="mt-1 text-sm text-zinc-400">by mrwonderfulhim™</p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                Every chapter of UNBOTHERED read aloud, plus three
                exclusive breathwork sessions built for The Unbothered
                Protocol — morning activation, state reset, evening
                wind-down — and two bonus audios: The Unbothered
                Man&apos;s Prayer and The Reframe Sessions.
              </p>
              {loadState === "locked" ? (
                <>
                  <p className="mt-4 text-lg font-semibold text-amber-200">
                    $47
                  </p>
                  <a
                    href={STORE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
                  >
                    Get it in the store
                  </a>
                  <p className="mt-3 text-xs text-zinc-500">
                    Once it&apos;s yours, this page is its home in your
                    library.
                  </p>
                </>
              ) : (
                <p className="mt-4 text-sm font-medium text-emerald-300">
                  ✓ The Audio Experience is yours. Press play below.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {loadState === "ready" && (
        <div className="mt-6 space-y-4 pb-4">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              The Full Book — In Three Parts
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              The whole book in three long listens, for the drive, the
              walk, the long quiet.
            </p>
            <ul className="mt-4 space-y-4">
              {FULL_BOOK_TRACKS.map((track) => (
                <TrackRow key={track.src} track={track} />
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              The Book, Chapter by Chapter
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              Take it one principle at a time. The practice lands
              differently when it is heard.
            </p>
            <ol className="mt-4 space-y-4">
              {BOOK_TRACKS.map((track) => (
                <TrackRow key={track.src} track={track} />
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              Breathwork Sessions
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              Three guided sessions built for The Unbothered Protocol —
              morning, mid-storm, and night.
            </p>
            <ul className="mt-4 space-y-4">
              {BREATHWORK_TRACKS.map((track) => (
                <TrackRow key={track.src} track={track} />
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              Bonus Audios
            </h2>
            <ul className="mt-4 space-y-4">
              {BONUS_TRACKS.map((track) => (
                <TrackRow key={track.src} track={track} />
              ))}
            </ul>
          </section>
        </div>
      )}

      <p className="pt-10 text-center">
        <Link
          href="/portal/library"
          className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
        >
          ← Back to My Library
        </Link>
      </p>

      <footer className="pt-6 pb-16 text-center">
        <p className="text-sm text-zinc-300 italic">
          Peace is a skill. Not luck.
        </p>
      </footer>
    </main>
  );
}
