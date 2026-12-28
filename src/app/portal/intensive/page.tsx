"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { STORE_URL, UNBOTHERED_COVER_URL } from "@/lib/products";
import {
  INTENSIVE_AUDIO,
  INTENSIVE_WEEKS,
  type IntensiveProgress,
  type IntensiveStep,
} from "@/lib/intensiveCurriculum";
import { PortalNav } from "@/components/PortalNav";

interface GuideMessage {
  role: "user" | "assistant";
  content: string;
}

type LoadState = "loading" | "ready" | "locked" | "setup";

const OPENING_MESSAGE: GuideMessage = {
  role: "assistant",
  content:
    "mrwonderfulhim™ welcomes the traveler to The Unbothered Intensive. Four weeks. Ten principles. Every move on the table — and mrwonderfulhim™ walks with the traveler through all of it, to the end. You are safe while changing.\n\nWeek 1 begins with the foundation: say less, let the standard outrank the feeling, and lower the dependence — never the standards. When the traveler is ready, the teaching begins.",
};

const DEFAULT_PROGRESS: IntensiveProgress = {
  currentWeek: 1,
  currentStep: "teaching",
  completedAssignments: [],
  completedAt: null,
  startedAt: null,
};

const STEP_LABEL: Record<IntensiveStep, string> = {
  teaching: "Teaching",
  assignments: "The MOVEs",
  checkin: "Check-in",
};

const ADVANCE_LABEL: Record<IntensiveStep, string> = {
  teaching: "Teaching received — bring the MOVEs →",
  assignments: "MOVEs walked — go to the check-in →",
  checkin: "Check-in complete — next week →",
};

export default function IntensivePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [progress, setProgress] = useState<IntensiveProgress>(DEFAULT_PROGRESS);
  const [messages, setMessages] = useState<GuideMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [acting, setActing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const authToken = useCallback(async (): Promise<string | null> => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  useEffect(() => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    let cancelled = false;
    supabase.auth.getUser().then(async ({ data }) => {
      if (cancelled) return;
      if (!data.user) {
        setLoadState("setup");
        return;
      }
      setUser(data.user);
      const token = await authToken();
      if (token) {
        try {
          const response = await fetch("/api/intensive/chat", {
            headers: { Authorization: `Bearer ${token}` },
          });
          const payload = (await response.json()) as {
            ok?: boolean;
            owned?: boolean;
            history?: GuideMessage[];
            progress?: IntensiveProgress;
          };
          if (!cancelled && payload.ok) {
            if (!payload.owned) {
              setLoadState("locked");
              return;
            }
            if (payload.progress) setProgress(payload.progress);
            setMessages(
              payload.history && payload.history.length > 0
                ? payload.history
                : [OPENING_MESSAGE],
            );
            setLoadState("ready");
            return;
          }
        } catch {
          // Fall through — the entitlement re-check below decides.
        }
      }
      // Fallback: check the entitlement directly (the API route also
      // enforces it on every call).
      const { data: rows } = await supabase
        .from("entitlements")
        .select("product_key, expires_at")
        .eq("user_id", data.user.id)
        .eq("product_key", "intensive-unbothered");
      if (cancelled) return;
      const now = Date.now();
      const owned = (rows ?? []).some(
        (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
      );
      if (!owned) {
        setLoadState("locked");
        return;
      }
      setMessages([OPENING_MESSAGE]);
      setLoadState("ready");
    });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  const week =
    INTENSIVE_WEEKS[
      Math.max(0, Math.min(3, progress.currentWeek - 1))
    ] ?? INTENSIVE_WEEKS[0];
  const totalAssignments = INTENSIVE_WEEKS.reduce(
    (sum, w) => sum + w.assignments.length,
    0,
  );
  const doneAssignments = progress.completedAssignments.length;
  const completed = Boolean(progress.completedAt);

  async function postAction(body: Record<string, unknown>) {
    const token = await authToken();
    if (!token) {
      setErrorMessage(
        "Your session needs a refresh — sign in again and we'll pick this right back up.",
      );
      return;
    }
    setActing(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/intensive/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...body, progress }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        owned?: boolean;
        progress?: IntensiveProgress;
        error?: string;
      };
      if (!payload.ok || !payload.progress) {
        throw new Error(payload.error ?? "That step could not be saved just now.");
      }
      setProgress(payload.progress);
    } catch {
      setErrorMessage(
        "That step could not be saved just now. Nothing is lost — try again in a moment.",
      );
    } finally {
      setActing(false);
    }
  }

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending || !user) return;

    const token = await authToken();
    if (!token) {
      setErrorMessage(
        "Your session needs a refresh — sign in again and we'll pick this right back up.",
      );
      return;
    }

    const outgoing: GuideMessage = { role: "user", content: text };
    const historyForRequest = messages.filter((m) => m !== OPENING_MESSAGE);
    setMessages((prev) => [...prev, outgoing]);
    setDraft("");
    setSending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/intensive/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: text,
          history: historyForRequest,
          progress,
        }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        owned?: boolean;
        reply?: string;
        progress?: IntensiveProgress;
        error?: string;
      };
      if (!payload.ok || !payload.reply) {
        throw new Error(payload.error ?? "The guide could not answer just now.");
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: payload.reply as string },
      ]);
      if (payload.progress) setProgress(payload.progress);
    } catch {
      setErrorMessage(
        "The guide could not answer just now. Nothing is lost — your words are still here. Try again in a moment.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Unbothered Suite · UNBOTHERED
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          The Unbothered Intensive
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Four weeks inside the book — guided by mrwonderfulhim™, through
          to the end.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING THE INTENSIVE...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The Intensive lives in your portal
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to enter it — it opens in the app for members who own
            it.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "locked" && (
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
                The Unbothered Intensive
              </h2>
              <p className="mt-1 text-sm text-zinc-400">by mrwonderfulhim™</p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                Four weeks inside UNBOTHERED, guided to the end. Week 1 —
                the foundation: say less, standards over feelings, lower
                the dependence. Week 2 — production over performance.
                Week 3 — the man who stands. Week 4 — The Unbothered
                Protocol, installed as a daily practice. Every principle
                taught, every MOVE assigned and checked in, by the guide
                in this room.
              </p>
              <p className="mt-4 text-lg font-semibold text-amber-200">$197</p>
              <a
                href={STORE_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Get it in the store
              </a>
              <p className="mt-3 text-xs text-zinc-500">
                Once it&apos;s yours, the Intensive opens right here — and
                the guide picks up exactly where you left off, every
                time.
              </p>
            </div>
          </div>
        </section>
      )}

      {loadState === "ready" && (
        <>
          {completed ? (
            <section className="mt-10 rounded-2xl border border-amber-500/50 bg-amber-950/30 p-6 text-center">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-300 uppercase">
                🏆 The Unbothered Intensive — Complete
              </p>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-zinc-200">
                Four weeks. Ten principles. Every MOVE walked. The
                container is complete — and the Protocol is now the daily
                ground: fifteen minutes in the morning, five in the
                evening, one principle carried each day. Peace is a
                skill. Not luck.
              </p>
              <p className="mt-3 text-sm text-zinc-300 italic">
                Self-worth isn&apos;t found. It&apos;s remembered.
              </p>
            </section>
          ) : (
            <section className="mt-10 rounded-2xl border border-emerald-900/50 bg-emerald-950/20 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-[0.25em] text-emerald-400/90 uppercase">
                  Week {progress.currentWeek} of 4 — {week.title}
                </p>
                <p className="text-xs text-zinc-400">
                  {doneAssignments} of {totalAssignments} MOVEs complete
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {INTENSIVE_WEEKS.map((w) => {
                  const state = completed
                    ? "done"
                    : w.week < progress.currentWeek
                      ? "done"
                      : w.week === progress.currentWeek
                        ? "current"
                        : "upcoming";
                  return (
                    <span
                      key={w.week}
                      className={
                        state === "current"
                          ? "rounded-full border border-emerald-400/60 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200"
                          : state === "done"
                            ? "rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400"
                            : "rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-600"
                      }
                    >
                      {state === "done" ? "✓ " : ""}Week {w.week} — {w.title}
                    </span>
                  );
                })}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-zinc-300">
                {week.focus}
              </p>
              <p className="mt-2 text-sm text-emerald-200">
                Now: {STEP_LABEL[progress.currentStep]} · Talk to the
                guide below — the guide knows exactly where the traveler
                stands.
              </p>
              <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-200">
                  This week&apos;s listening — directed by the guide
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  The program runs on audio, all the way through. Press
                  play in order; the guide teaches from what you hear.
                  The workbook is included — keep it open for the MOVEs.
                </p>
                <ul className="mt-3 space-y-3">
                  {(INTENSIVE_AUDIO[progress.currentWeek] ?? []).map(
                    (track) => (
                      <li key={track.src}>
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-medium text-zinc-100">
                            {track.title}
                          </p>
                          <p className="text-xs tracking-widest text-zinc-500">
                            {track.duration}
                          </p>
                        </div>
                        <audio
                          controls
                          preload="none"
                          src={track.src}
                          className="mt-1 w-full"
                        />
                      </li>
                    ),
                  )}
                </ul>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-zinc-500">
                Coaching and education, not therapy or medical care. If
                you are ever in crisis, call or text 988 (Suicide and
                Crisis Lifeline) — that is the strong move.
              </p>
            </section>
          )}

          {!completed && (
            <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-6">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                This week&apos;s principles &amp; MOVEs
              </p>
              <div className="mt-4 space-y-5">
                {week.principles.map((principle) => (
                  <div key={principle.number}>
                    <h3 className="text-sm font-semibold text-zinc-100">
                      Principle {principle.number} — {principle.title}
                    </h3>
                    <div className="mt-2 space-y-2">
                      {week.assignments
                        .filter((a) => a.principle === principle.number)
                        .map((assignment) => {
                          const done =
                            progress.completedAssignments.includes(
                              assignment.id,
                            );
                          return (
                            <label
                              key={assignment.id}
                              className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5"
                            >
                              <input
                                type="checkbox"
                                checked={done}
                                disabled={acting}
                                onChange={() =>
                                  postAction({
                                    action: "toggle_assignment",
                                    assignmentId: assignment.id,
                                  })
                                }
                                className="mt-0.5 h-4 w-4 shrink-0 accent-amber-400"
                              />
                              <span>
                                <span
                                  className={
                                    done
                                      ? "text-sm font-medium text-zinc-500 line-through"
                                      : "text-sm font-medium text-zinc-100"
                                  }
                                >
                                  {assignment.title}
                                </span>
                                <span className="block text-xs leading-relaxed text-zinc-400">
                                  THE MOVE: {assignment.move}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-3">
                <p className="text-xs font-semibold tracking-[0.2em] text-zinc-400 uppercase">
                  {STEP_LABEL[progress.currentStep]} —{" "}
                  {progress.currentStep === "checkin"
                    ? "this week's check-in"
                    : "when this step is walked"}
                </p>
                {progress.currentStep === "checkin" && (
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                    {week.checkin}
                  </p>
                )}
                <button
                  type="button"
                  disabled={acting}
                  onClick={() => postAction({ action: "advance" })}
                  className="mt-3 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {acting
                    ? "Saving..."
                    : progress.currentStep === "checkin" &&
                        progress.currentWeek === 4
                      ? "Final check-in complete — finish the Intensive 🏆"
                      : ADVANCE_LABEL[progress.currentStep]}
                </button>
              </div>
            </section>
          )}

          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-6">
            <div
              ref={scrollRef}
              className="max-h-[55vh] space-y-4 overflow-y-auto pr-1"
            >
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={
                    message.role === "user"
                      ? "flex justify-end"
                      : "flex justify-start"
                  }
                >
                  <div
                    className={
                      message.role === "user"
                        ? "max-w-[85%] rounded-2xl rounded-br-md bg-amber-400 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-black"
                        : "max-w-[85%] rounded-2xl rounded-bl-md border border-zinc-800 bg-zinc-950/70 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-zinc-100"
                    }
                  >
                    {message.role === "assistant" && (
                      <p className="mb-1.5 text-[11px] font-semibold tracking-[0.18em] text-emerald-400/90 uppercase">
                        ✨ mrwonderfulhim™ — Intensive Guide
                      </p>
                    )}
                    {message.content}
                  </div>
                </div>
              ))}
              {sending && (
                <p className="text-xs tracking-widest text-zinc-500">
                  MRWONDERFULHIM™ IS REFLECTING...
                </p>
              )}
            </div>

            {errorMessage && (
              <p className="mt-4 text-sm text-amber-200">{errorMessage}</p>
            )}

            <form onSubmit={handleSend} className="mt-4 flex gap-2">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Talk to the guide..."
                className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500/60"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? "Sending..." : "Send"}
              </button>
            </form>
          </section>

          <p className="pt-10 text-center">
            <Link
              href="/portal/library"
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              ← Back to My Library
            </Link>
          </p>

          <footer className="mt-6 pb-16 text-center">
            <p className="text-sm text-zinc-300 italic">
              Peace is a skill. Not luck.
            </p>
          </footer>
        </>
      )}
    </main>
  );
}
