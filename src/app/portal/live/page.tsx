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
          <section className="rounded-2xl border border-amber-500/60 bg-zinc-900/60 p-6">
            <p className="text-xs font-semibold tracking-[0.2em] text-amber-400 uppercase">
              Free Masterclass
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-amber-50">
              Never Lost — The Heart Reset™ Masterclass
            </h2>
            <p className="mt-1 text-sm text-zinc-300">
              Why High-Functioning Men Don&apos;t Need to Become Someone New
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Presented by mrwonderfulhim, Founder, The Wonderful YOU
            </p>
            <p className="mt-4 text-sm leading-relaxed text-zinc-300">
              In 60 minutes, you&apos;ll learn why pushing harder keeps
              snapping back — and the exact order (Awareness → Regulation →
              Identity Shift → Integration) that lets a man return to who he
              already was, five minutes at a time.
            </p>
            <p className="mt-4 text-sm text-zinc-200 italic">
              You are not broken. You are not behind. You are overloaded.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              This is a masterclass, not a webinar. No hype, no pep talk, no
              pressure tactics — the diagnosis, the method, and a reset you
              do live in the room, so you feel it in your own body before you
              ever decide anything. Taught live; when the next session is
              scheduled, it will appear right here on this page.
            </p>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              Who this is for
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-300">
              <li>
                High-functioning men — business owners, leaders,
                professionals — who look fine on the outside and are running
                on survival mode on the inside.
              </li>
              <li>
                Men rebuilding after heartbreak: a breakup, a divorce, a
                separation, a betrayal — the doorway in. The work is bigger
                than the doorway.
              </li>
              <li>
                Men who know exactly what to do and still can&apos;t make it
                stick — because knowing was never the gap.
              </li>
              <li>Men who are tired of being told to become someone new.</li>
            </ul>
            <p className="mt-4 border-t border-zinc-800 pt-4 text-sm leading-relaxed text-zinc-400">
              This is coaching and education, not therapy or medical care. If
              you&apos;re in crisis, reach out to a trusted professional or a
              local support line first — that is the strong move, not a
              detour from it.
            </p>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              Inside the hour
            </h2>
            <ul className="mt-4 space-y-3">
              <li className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                <p className="text-sm font-medium text-zinc-200">
                  Opening — The Man Who Had It Together
                </p>
                <p className="mt-0.5 text-sm text-zinc-400">
                  Overloaded, not broken. The promise for the hour.
                </p>
              </li>
              <li className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                <p className="text-sm font-medium text-zinc-200">
                  Teaching 1 — Awareness
                </p>
                <p className="mt-0.5 text-sm text-zinc-400">
                  It is not willpower. It is safety. &ldquo;You cannot change
                  a life your nervous system does not feel safe in.&rdquo;
                </p>
              </li>
              <li className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                <p className="text-sm font-medium text-zinc-200">
                  Teaching 2 — Regulation
                </p>
                <p className="mt-0.5 text-sm text-zinc-400">
                  The EMP scan — Emotional, Mental, Physical — and the live
                  3-minute reset. Felt proof, not a claim.
                </p>
              </li>
              <li className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                <p className="text-sm font-medium text-zinc-200">
                  Teaching 3 — Identity Shift + The Lesson
                </p>
                <p className="mt-0.5 text-sm text-zinc-400">
                  Return, don&apos;t become. &ldquo;It wasn&apos;t that I
                  wasn&apos;t enough. I forgot I already was.&rdquo; Then the
                  order: all four phases, in sequence.
                </p>
              </li>
              <li className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                <p className="text-sm font-medium text-zinc-200">
                  The G.L.I.M.P.S.E. Bridge
                </p>
                <p className="mt-0.5 text-sm text-zinc-400">
                  The first 7 days of the Heart Reset, free — the map of week
                  one.
                </p>
              </li>
              <li className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                <p className="text-sm font-medium text-zinc-200">
                  The Close — The Power Offer + The Beta Invitation
                </p>
                <p className="mt-0.5 text-sm text-zinc-400">
                  Feel like yourself again, get your emotional stability back,
                  rebuild your self-worth from the inside — without pretending
                  nothing happened, without chasing an ex, without figuring it
                  out alone.
                </p>
              </li>
              <li className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
                <p className="text-sm font-medium text-zinc-200">
                  Q&amp;A + Final Close
                </p>
                <p className="mt-0.5 text-sm text-zinc-400">
                  Answered from the system. Ends on: &ldquo;Never lost. Only
                  forgotten.&rdquo;
                </p>
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6">
            <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
              The Beta Invitation
            </p>
            <h2 className="mt-2 text-lg font-medium text-amber-100">
              50 beta testers. 50% off the group program.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              The first cohort through The Heart Reset™ in this form gets the
              full 8-week program at the beta price, plus extra support along
              the way. In return: your honest feedback while we go, and a
              short testimonial at the end. That&apos;s the exchange — nothing
              hidden. When the 50 are gone, the beta closes and the program
              opens at full price.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              The full path: Free 7-Day Reset → the book, $9.99 → Practice
              Pack, $97 (full $97 credits toward the group program within 7
              days) → Group Program, $597 (beta testers pay half) → 1:1,
              $997 → Retention Tier, $49/month after the program.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="https://calendly.com/mrwonderfulhim/30min"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Book a call — claim a beta spot
              </a>
              <a
                href="https://docs.google.com/forms/d/e/1FAIpQLSdzabC5W3OjzmGAn8cSLGQNTWmCO_WdSDnYb-qlxLrStvNkFw/viewform"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-amber-400/60 px-4 py-2 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/10"
              >
                Start the free 7-Day Reset
              </a>
            </div>
            <p className="mt-4 text-sm text-zinc-400">
              Two doors, one decision: book the call if you want in on the
              fifty, or take the free Reset and start where everyone starts.
              Either way — start tomorrow morning. Five minutes. You already
              know how.
            </p>
          </section>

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
