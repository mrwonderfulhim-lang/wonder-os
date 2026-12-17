"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  formatSessionWhen,
  isLiveNow,
  streamEmbedUrl,
  type LiveSession,
} from "@/lib/live";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "setup";

export default function LivePage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [sessions, setSessions] = useState<LiveSession[]>([]);

  const loadData = useCallback(async () => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    // RLS returns only the sessions this user's audience allows.
    const { data, error } = await supabase
      .from("live_sessions")
      .select("id, title, starts_at, stream_url, replay_url, audience, created_at")
      .order("starts_at", { ascending: false })
      .limit(20);
    if (error) {
      setLoadState("setup");
      return;
    }
    setSessions((data ?? []) as LiveSession[]);
    setLoadState("ready");
  }, []);

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      if (!data.user) {
        setLoadState("setup");
        return;
      }
      void loadData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const now = new Date();
  const liveNow = sessions.find((session) => isLiveNow(session, now));
  const upcoming = sessions
    .filter(
      (session) =>
        session.id !== liveNow?.id &&
        !session.replay_url &&
        new Date(session.starts_at).getTime() > now.getTime(),
    )
    .sort(
      (a, b) =>
        new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    );
  const next = upcoming[0];
  const replays = sessions.filter((session) => session.replay_url);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Live
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          In the room, together. You are safe while changing.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING SESSIONS...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Live sessions are being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            The next live will appear here as soon as it is scheduled — no
            action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="mt-10 space-y-6 pb-16">
          {liveNow && (
            <section className="rounded-2xl border border-amber-500/60 bg-zinc-900/60 p-6">
              <p className="text-xs font-semibold tracking-[0.2em] text-amber-400 uppercase">
                ● Live now
              </p>
              <h2 className="mt-2 text-xl font-medium text-zinc-100">
                {liveNow.title}
              </h2>
              <div className="mt-4 aspect-video w-full overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                <iframe
                  title={liveNow.title}
                  src={streamEmbedUrl(liveNow.stream_url as string)}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </section>
          )}

          {next && (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
              <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
                Next live
              </p>
              <h2 className="mt-2 text-lg font-medium text-zinc-100">
                {next.title}
              </h2>
              <p className="mt-1 text-sm text-amber-300">
                {formatSessionWhen(next.starts_at)}
              </p>
              {upcoming.length > 1 && (
                <ul className="mt-4 space-y-2 border-t border-zinc-800 pt-4">
                  {upcoming.slice(1).map((session) => (
                    <li
                      key={session.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                    >
                      <span className="text-zinc-200">{session.title}</span>
                      <span className="text-zinc-500">
                        {formatSessionWhen(session.starts_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {!liveNow && !next && (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center">
              <h2 className="text-lg font-medium text-zinc-100">
                No live scheduled right now
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
                When the next session is set, it will be announced here and
                in the community.
              </p>
            </section>
          )}

          {replays.length > 0 && (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
              <h2 className="text-lg font-medium text-zinc-100">Replays</h2>
              <ul className="mt-4 space-y-3">
                {replays.map((session) => (
                  <li
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-200">
                        {session.title}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {formatSessionWhen(session.starts_at)}
                      </p>
                    </div>
                    <a
                      href={session.replay_url as string}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-amber-300"
                    >
                      Watch replay
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <footer className="pt-2 text-center">
            <p className="text-sm text-zinc-300 italic">
              You were never lost. Only forgotten. Remember who you are.
            </p>
          </footer>
        </div>
      )}
    </main>
  );
}
