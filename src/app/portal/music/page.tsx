"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "setup";

/**
 * Music — mrwonderfulhim's own songs, streaming free for every signed-in
 * member. No entitlement gates this room, same as WonderSafe™.
 *
 * The tracks stream from the app's public Supabase Storage bucket
 * (app-media/wba-music) — the same files the Wonder: Breathe Awaken game
 * score uses. Object names below are the real bucket names, verified
 * against the bucket on Dec 20, 2026 (several differ from the song
 * titles: the game build stored them under its own slot names).
 * Durations are the verified file lengths; the player refreshes them
 * from the audio metadata as each track loads.
 */
const MUSIC_BASE =
  "https://pvyblktstivpxyxtgwon.supabase.co/storage/v1/object/public/app-media/wba-music";

interface Track {
  title: string;
  file: string;
  duration: string;
  /** Performing persona, when a track is credited to one of
   * mrwonderfulhim's artist names instead of the default byline. */
  artist?: string;
}

const TRACKS: Track[] = [
  { title: "The Heart Reset: Wonder Anthem", file: "title-anthem.mp3", duration: "6:09" },
  { title: "No Going Back", file: "no-going-back.mp3", duration: "3:07" },
  { title: "REMEMBERED", file: "remembered-spare.mp3", duration: "5:22" },
  { title: "Walk Toward Light", file: "dawn-remembered.mp3", duration: "3:02" },
  { title: "Never Broken, Only Remembered", file: "never-broken-only-remembered.mp3", duration: "" },
  { title: "Levels of Hurt", file: "levels-of-hurt.mp3", duration: "3:28", artist: "Cane Kountry" },
  { title: "My Time is GOLD", file: "my-time-is-gold.mp3", duration: "4:25" },
  { title: "Bardic Heart Reset", file: "explore-bardic.mp3", duration: "6:38" },
  { title: "Bard Anchor Chimes", file: "explore-chimes.mp3", duration: "8:00" },
  { title: "Candlelit Sanctuary", file: "camp-sanctuary.mp3", duration: "7:25" },
  { title: "Heartbeat Loop", file: "combat-heartbeat.mp3", duration: "5:39" },
  { title: "Heartbeat Grounding", file: "heartbeat-grounding.mp3", duration: "6:41" },
  { title: "Regenerative Flow", file: "boss-flow.mp3", duration: "5:03" },
  { title: "Solo Awakening", file: "solo-awakening.mp3", duration: "5:54" },
  { title: "I Had to Lose the Version They Praised", file: "lose-the-version.mp3", duration: "8:00" },
  { title: "BACK THE F*** UP", file: "back-up-anthem.mp3", duration: "4:23" },
  // Second batch — sent by mrwonderfulhim on Dec 20, 2026 (late evening).
  // Clean direct files (not screen-recording extractions), verified with
  // ffprobe/loudnorm before listing. Uploaded to the same bucket folder
  // under these exact object names. "Levels of Hurt" was also re-sent as
  // a clean file but it is SHORTER (2:42) than the streaming version
  // (3:28), so the existing levels-of-hurt.mp3 stays — no replacement.
  { title: "Folding Never", file: "folding-never.mp3", duration: "3:49" },
  { title: "Still Standing Strong", file: "still-standing-strong.mp3", duration: "5:09" },
  { title: "Still Standing Strong (Version 2)", file: "still-standing-strong-v2.mp3", duration: "4:51" },
  { title: "R Born Day", file: "r-born-day.mp3", duration: "8:00" },
  { title: "Killing Me Softly", file: "killing-me-softly.mp3", duration: "4:56" },
  { title: "You Could", file: "you-could.mp3", duration: "5:15" },
  { title: "Could You Save Her", file: "could-you-save-her.mp3", duration: "3:08" },
  { title: "Could You", file: "could-you.mp3", duration: "3:28" },
  { title: "Commercial Ad", file: "commercial-ad.mp3", duration: "0:55" },
  { title: "Commercial Music", file: "commercial-music.mp3", duration: "3:30" },
  // Third batch — sent Dec 20, 2026 (night). "NO TIMER" is by D'cent,
  // mrwonderfulhim's Afrobeat artist persona ("The Afrobeat Voice of
  // The Wonder™"). Extracted from a screen recording the way the game's
  // score tracks were; verified full-length (4:29) with a clean
  // fade-out ending — no loop, no cut.
  { title: "NO TIMER", file: "no-timer.mp3", duration: "4:29", artist: "D'cent" },
];

function trackSrc(track: Track): string {
  return `${MUSIC_BASE}/${track.file}`;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

export default function MusicPage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [durations, setDurations] = useState<Record<string, string>>({});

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

  const playTrack = useCallback((index: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentIndex(index);
    setCurrentTime(0);
    setDurationSeconds(0);
    audio.src = trackSrc(TRACKS[index]);
    void audio.play().catch(() => setIsPlaying(false));
  }, []);

  const toggleTrack = useCallback(
    (index: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (currentIndex === index) {
        if (audio.paused) {
          void audio.play().catch(() => setIsPlaying(false));
        } else {
          audio.pause();
        }
        return;
      }
      playTrack(index);
    },
    [currentIndex, playTrack],
  );

  const playOffset = useCallback(
    (offset: number) => {
      if (currentIndex === null) {
        if (offset > 0) playTrack(0);
        return;
      }
      const next =
        (currentIndex + offset + TRACKS.length) % TRACKS.length;
      playTrack(next);
    },
    [currentIndex, playTrack],
  );

  const handleEnded = useCallback(() => {
    if (currentIndex === null) return;
    playTrack((currentIndex + 1) % TRACKS.length);
  }, [currentIndex, playTrack]);

  const handleSeek = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const audio = audioRef.current;
      if (!audio) return;
      const value = Number(event.target.value);
      audio.currentTime = value;
      setCurrentTime(value);
    },
    [],
  );

  const currentTrack = currentIndex !== null ? TRACKS[currentIndex] : null;

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Music by mrwonderfulhim™
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          The sound of the Reset — every track written from the journey.
          Free for every member, always.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The Music room is part of your portal
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to listen — it belongs to every member, no purchase
            needed.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="mt-10 space-y-4 pb-40">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <ul className="divide-y divide-zinc-800/80">
              {TRACKS.map((track, index) => {
                const isCurrent = currentIndex === index;
                const shownDuration =
                  durations[track.file] || track.duration || "—";
                return (
                  <li
                    key={track.file}
                    className={
                      isCurrent
                        ? "flex items-center gap-3 rounded-lg bg-amber-500/10 px-3 py-3"
                        : "flex items-center gap-3 px-3 py-3"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggleTrack(index)}
                      aria-label={
                        isCurrent && isPlaying
                          ? `Pause ${track.title}`
                          : `Play ${track.title}`
                      }
                      className={
                        isCurrent
                          ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 text-sm font-bold text-black transition hover:bg-amber-300"
                          : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-sm text-zinc-200 transition hover:border-amber-400 hover:text-amber-200"
                      }
                    >
                      {isCurrent && isPlaying ? "❚❚" : "▶"}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={
                          isCurrent
                            ? "truncate text-sm font-semibold text-amber-200"
                            : "truncate text-sm font-medium text-zinc-100"
                        }
                      >
                        {track.title}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {track.artist ?? "mrwonderfulhim™"}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs tracking-widest text-zinc-500">
                      {shownDuration}
                    </span>
                  </li>
                );
              })}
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
            <p className="mx-auto mt-4 max-w-xl text-xs leading-relaxed text-zinc-500">
              Ordained Minister · Master Life Coach · Master NLP · Master
              Breathwork Coach · Human Design Practitioner · IICT
              Accreditation · CCE ICF International Accreditation
            </p>
          </footer>
        </div>
      )}

      {/* One shared audio element — only one track ever plays at a time. */}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime)
        }
        onLoadedMetadata={(event) => {
          const el = event.currentTarget;
          setDurationSeconds(el.duration);
          if (currentIndex !== null) {
            const file = TRACKS[currentIndex].file;
            const label = formatTime(el.duration);
            setDurations((prev) =>
              prev[file] === label ? prev : { ...prev, [file]: label },
            );
          }
        }}
        onEnded={handleEnded}
      >
        Your browser does not support the audio element.
      </audio>

      {loadState === "ready" && currentTrack && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-900/50 bg-zinc-950/95 backdrop-blur">
          <div className="mx-auto w-full max-w-3xl px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => playOffset(-1)}
                aria-label="Previous track"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-zinc-200 transition hover:border-amber-400 hover:text-amber-200"
              >
                |◀
              </button>
              <button
                type="button"
                onClick={() =>
                  currentIndex !== null && toggleTrack(currentIndex)
                }
                aria-label={isPlaying ? "Pause" : "Play"}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 text-base font-bold text-black transition hover:bg-amber-300"
              >
                {isPlaying ? "❚❚" : "▶"}
              </button>
              <button
                type="button"
                onClick={() => playOffset(1)}
                aria-label="Next track"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-zinc-200 transition hover:border-amber-400 hover:text-amber-200"
              >
                ▶|
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-amber-100">
                  {currentTrack.title}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="shrink-0 text-[11px] text-zinc-500">
                    {formatTime(currentTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={durationSeconds || 0}
                    step={0.1}
                    value={Math.min(currentTime, durationSeconds || 0)}
                    onChange={handleSeek}
                    aria-label="Seek"
                    className="h-1.5 w-full accent-amber-400"
                  />
                  <span className="shrink-0 text-[11px] text-zinc-500">
                    {durationSeconds
                      ? formatTime(durationSeconds)
                      : currentTrack.duration || "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
