"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { PHASES, phaseName, practiceForToday } from "@/lib/portal";
import { todaysWonderLine } from "@/lib/wondrissaLines";
import { formatSessionWhen, type LiveSession } from "@/lib/live";
import { PortalNav } from "@/components/PortalNav";

interface Progress {
  phase: number;
  current_day: number;
}

interface Checkin {
  id: string;
  checkin_date: string;
  note: string;
  created_at: string;
}

type LoadState = "loading" | "ready" | "setup";

function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function PortalPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [nextLive, setNextLive] = useState<LiveSession | null>(null);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [profileIncomplete, setProfileIncomplete] = useState(false);
  const [hasRetention, setHasRetention] = useState(false);

  const loadData = useCallback(async (currentUser: User) => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }

    const [progressResult, checkinsResult] = await Promise.all([
      supabase
        .from("client_progress")
        .select("phase, current_day")
        .eq("user_id", currentUser.id)
        .maybeSingle(),
      supabase
        .from("client_checkins")
        .select("id, checkin_date, note, created_at")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(7),
    ]);

    // Tables missing (migration not applied yet) or unreadable → the
    // friendly "being set up" state instead of a crash.
    if (progressResult.error || checkinsResult.error) {
      setLoadState("setup");
      return;
    }

    setProgress(
      progressResult.data ?? { phase: 1, current_day: 1 },
    );
    setCheckins(checkinsResult.data ?? []);
    setLoadState("ready");

    // Best-effort: is this member's public profile still bare (no photo
    // or no bio)? Drives the "make it yours" prompt below. Missing
    // columns (social migration not applied yet) → no prompt, no noise.
    const { data: profileRow, error: profileError } = await supabase
      .from("profiles")
      .select("bio, avatar_url, display_name")
      .eq("id", currentUser.id)
      .maybeSingle();
    if (!profileError && profileRow) {
      const row = profileRow as {
        bio: string | null;
        avatar_url: string | null;
        display_name: string | null;
      };
      setProfileIncomplete(!row.bio || !row.avatar_url);

      // First-20 promo (Dec 27, 2026): a complete profile is the
      // claim trigger — the database function (migration 021) checks
      // every rule itself (cap of 20, signup date, exclusions) and
      // grants all products if this member qualifies. Best-effort:
      // before the migration lands, or once the cap is gone, this
      // simply no-ops. Runs before the Retention check below so a
      // fresh grant shows in this same page load.
      if (row.bio && row.avatar_url && row.display_name) {
        await supabase
          .rpc("claim_first20_promo", {})
          .then(() => undefined, () => undefined);
      }
    }

    // Best-effort: does this member hold the Retention Tier? Drives the
    // SOAR card below (the experience itself re-checks at /portal/soar).
    const { data: retentionRows } = await supabase
      .from("entitlements")
      .select("product_key, expires_at")
      .eq("user_id", currentUser.id)
      .eq("product_key", "retention-49");
    const nowMs = Date.now();
    setHasRetention(
      ((retentionRows ?? []) as { expires_at: string | null }[]).some(
        (row) => !row.expires_at || new Date(row.expires_at).getTime() > nowMs,
      ),
    );

    // Best-effort: the next live session (RLS already filters to the
    // audiences this client may see). Absent table/rows → no card.
    const { data: liveRows } = await supabase
      .from("live_sessions")
      .select("id, title, starts_at, stream_url, replay_url, audience, created_at")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(1);
    setNextLive(((liveRows ?? []) as LiveSession[])[0] ?? null);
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
      setUser(data.user);
      void loadData(data.user);
      // Safety net for Wondrissa's greeting: while an account is under
      // 7 days old, re-call the greeter on portal load. The route is
      // idempotent (one greeting per member), so this only fires the
      // welcome if the signup-page call was missed.
      const ageMs = Date.now() - new Date(data.user.created_at).getTime();
      if (Number.isFinite(ageMs) && ageMs < 7 * 24 * 60 * 60 * 1000) {
        void supabase.auth.getSession().then(({ data: sessionData }) => {
          const token = sessionData.session?.access_token;
          if (!token) return;
          return fetch("/api/greeter/welcome", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => undefined);
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  async function handleCheckin(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user || !note.trim()) return;

    setSaving(true);
    setSaveMessage(null);
    const { error } = await supabase.from("client_checkins").insert({
      user_id: user.id,
      checkin_date: todayISO(),
      note: note.trim(),
    });
    setSaving(false);

    if (error) {
      setSaveMessage(
        "That check-in could not be saved yet — your portal is still being set up. Try again soon.",
      );
      return;
    }
    setNote("");
    setSaveMessage("Check-in saved. One day at a time.");
    void loadData(user);
  }

  // Wondrissa's personal welcome card: shown prominently while an
  // account is under 7 days old (no dismissal mechanism — the card
  // simply ages out after the member's first week).
  const isNewMember = user
    ? Date.now() - new Date(user.created_at).getTime() <
      7 * 24 * 60 * 60 * 1000
    : false;

  const practice = practiceForToday();
  const firstName =
    (user?.user_metadata?.first_name as string | undefined) ??
    (user?.user_metadata?.name as string | undefined)?.split(" ")[0] ??
    null;

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          {firstName ? `Welcome back, ${firstName}.` : "Welcome home."}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          You are safe while changing.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING YOUR RESET...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Your portal is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Your Heart Reset™ space is almost ready. Your progress and daily
            check-ins will appear here shortly — no action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && progress && (
        <>
          {isNewMember && (
            <section className="mt-10 rounded-2xl border border-amber-500/50 bg-amber-500/5 p-6 text-center">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                ✨ A welcome from Wondrissa
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-amber-50">
                Welcome home.
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-300">
                You are safe while changing. I&apos;m Wondrissa — I keep
                watch over this house, and I saw you walk in. Your first
                step is already waiting below: today&apos;s practice opens
                your free 7-Day Reset, five honest minutes at a time. And
                you do not walk it alone — the family is one tap away in
                the Community.
              </p>
              <p className="mt-4 text-sm text-zinc-300 italic">
                You were never lost. Only forgotten. Remember who you are.
              </p>
              <p className="mt-2 text-sm font-medium text-amber-200">
                — Wondrissa ✨
              </p>
              <video
                className="mx-auto mt-5 w-full max-w-md rounded-xl border border-amber-500/30"
                controls
                preload="metadata"
                playsInline
                src="https://pvyblktstivpxyxtgwon.supabase.co/storage/v1/object/public/app-media/wondrissa/wondrissa-welcome.mp4"
              />
              <Link
                href="/portal/community"
                className="mt-5 inline-block rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Say hello in the Community
              </Link>
            </section>
          )}

          {profileIncomplete && (
            <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-center">
              <p className="text-sm leading-relaxed text-zinc-300">
                The family can find you now — members have profiles,
                friends, and private messages. Add your photo and a few
                honest lines so a brother knows who he&apos;s walking
                with.
              </p>
              <Link
                href="/portal/profile"
                className="mt-4 inline-block rounded-lg border border-amber-500/60 px-4 py-2.5 text-sm font-medium text-amber-200 transition hover:bg-amber-500/10"
              >
                Complete my profile
              </Link>
            </section>
          )}

          {nextLive && (
            <Link
              href="/portal/live"
              className={`${isNewMember ? "mt-6" : "mt-10"} block rounded-2xl border border-amber-500/50 bg-amber-500/5 p-5 text-center transition hover:bg-amber-500/10`}
            >
              <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
                Next live
              </p>
              <p className="mt-1.5 text-base font-medium text-zinc-100">
                {nextLive.title}
              </p>
              <p className="mt-0.5 text-sm text-amber-300">
                {formatSessionWhen(nextLive.starts_at)}
              </p>
            </Link>
          )}

          <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-medium text-zinc-100">
                Phase {progress.phase} — {phaseName(progress.phase)}
              </h2>
              <span className="text-sm text-amber-300">
                Day {progress.current_day} of your reset
              </span>
            </div>
            <ol className="mt-5 grid gap-2 sm:grid-cols-4">
              {PHASES.map((phase) => {
                const isCurrent = phase.number === progress.phase;
                const isDone = phase.number < progress.phase;
                return (
                  <li
                    key={phase.number}
                    className={
                      isCurrent
                        ? "rounded-xl border border-amber-500/60 bg-amber-500/10 px-3 py-2.5 text-center"
                        : "rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2.5 text-center"
                    }
                  >
                    <span
                      className={
                        isCurrent
                          ? "block text-sm font-semibold text-amber-200"
                          : isDone
                            ? "block text-sm font-medium text-zinc-300"
                            : "block text-sm font-medium text-zinc-500"
                      }
                    >
                      {phase.name}
                    </span>
                    <span className="mt-0.5 block text-[11px] tracking-wide text-zinc-500 uppercase">
                      {isCurrent ? "You are here" : isDone ? "Complete" : `Phase ${phase.number}`}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
              Today&apos;s practice — {practice.title}
            </p>
            <p className="mt-3 text-base leading-relaxed text-zinc-200">
              {practice.prompt}
            </p>
          </section>

          <Link
            href="/portal/coach"
            className="mt-6 block rounded-2xl border border-emerald-900/50 bg-emerald-950/20 p-6 transition hover:bg-emerald-950/40"
          >
            <p className="text-xs font-semibold tracking-[0.2em] text-emerald-400/90 uppercase">
              ✨ mrwonderfulhim™ — your Heart Reset™ coach
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              Questions about the current phase, or a moment that needs
              talking through? mrwonderfulhim™, virtual coach and
              spiritual guide, is here — one honest step at a time.
            </p>
            <p className="mt-3 text-sm font-medium text-emerald-300">
              Talk to mrwonderfulhim™ →
            </p>
          </Link>

          <section className="mt-6 rounded-2xl border border-violet-900/50 bg-violet-950/20 p-6">
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-300/90 uppercase">
              ✨ Wondrissa — your companion
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              Not a lesson — company. Wondrissa is here whenever something
              is heavy: a feeling, a moment, a question you can&apos;t say
              anywhere else. One gentle question at a time. You&apos;re
              not broken — you&apos;re remembering.
            </p>
            <div className="mt-4 rounded-xl border border-violet-900/50 bg-violet-950/40 px-4 py-3">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-violet-300/90 uppercase">
                Today&apos;s Wonder — from Wondrissa
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-100 italic">
                {todaysWonderLine()}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/portal/wondrissa"
                className="rounded-lg bg-violet-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-300"
              >
                Talk to Wondrissa
              </Link>
              <Link
                href="/portal/calm"
                className="rounded-lg border border-violet-500/60 px-4 py-2.5 text-sm font-medium text-violet-200 transition hover:bg-violet-500/10"
              >
                🛡 Emergency Calm
              </Link>
            </div>
          </section>

          {hasRetention && (
            <Link
              href="/portal/soar"
              className="mt-6 block rounded-2xl border border-amber-500/50 bg-amber-500/5 p-6 transition hover:bg-amber-500/10"
            >
              <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
                Retention Tier · SOAR Method™
              </p>
              <p className="mt-2 text-base font-medium text-zinc-100">
                SOAR Into 17 Questions™
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                The Breakthrough Experience, held for Retention Tier
                members: seventeen questions — SEE, OPEN, ALIGN, RISE —
                and the breathwork that anchors what surfaces.
              </p>
              <p className="mt-3 text-sm font-medium text-amber-300">
                Enter the session →
              </p>
            </Link>
          )}

          {hasRetention && (
            <Link
              href="/portal/dramas"
              className="mt-6 block rounded-2xl border border-amber-500/50 bg-amber-500/5 p-6 transition hover:bg-amber-500/10"
            >
              <p className="text-xs font-semibold tracking-[0.2em] text-amber-400/90 uppercase">
                Retention Tier · Dramas
              </p>
              <p className="mt-2 text-base font-medium text-zinc-100">
                The Drama Room — EMZ DOMAIN
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                The AI dramas play here for Retention Tier members:
                EMZ DOMAIN — the Pilot and Episode 1, “The Invitation
                Layer,” with more stories on the way.
              </p>
              <p className="mt-3 text-sm font-medium text-amber-300">
                Enter the Drama Room →
              </p>
            </Link>
          )}

          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              Today&apos;s check-in
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              A few honest words about where you are today. That&apos;s enough.
            </p>
            <form onSubmit={handleCheckin} className="mt-4">
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={4}
                required
                placeholder="How are you arriving today — emotionally, mentally, physically?"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
              />
              <button
                type="submit"
                disabled={saving || !note.trim()}
                className="mt-3 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save check-in"}
              </button>
              {saveMessage && (
                <p className="mt-3 text-sm text-amber-200">{saveMessage}</p>
              )}
            </form>

            {checkins.length > 0 && (
              <div className="mt-6 border-t border-zinc-800 pt-4">
                <h3 className="text-sm font-medium text-zinc-300">
                  Your recent check-ins
                </h3>
                <ul className="mt-3 space-y-3">
                  {checkins.map((checkin) => (
                    <li
                      key={checkin.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5"
                    >
                      <p className="text-xs text-zinc-500">
                        {checkin.checkin_date}
                      </p>
                      <p className="mt-1 text-sm whitespace-pre-wrap text-zinc-200">
                        {checkin.note}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <footer className="mt-10 pb-16 text-center">
            <p className="text-sm text-zinc-300 italic">
              You were never lost. Only forgotten. Remember who you are.
            </p>
          </footer>
        </>
      )}
    </main>
  );
}
