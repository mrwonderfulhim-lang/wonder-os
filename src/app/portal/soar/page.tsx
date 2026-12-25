"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { resolveUserRole } from "@/lib/portal";
import { STORE_URL } from "@/lib/products";
import {
  SOAR_BREATH_SETUP,
  SOAR_BREATHWORK,
  SOAR_CLOSING,
  SOAR_CREDENTIALS_LINE,
  SOAR_MOVEMENTS,
  SOAR_OPENING,
  type SoarSession,
} from "@/lib/soar";
import { PortalNav } from "@/components/PortalNav";

type LoadState = "loading" | "ready" | "locked" | "setup";

/**
 * Steps: 0 = opening + breath setup, 1–4 = the four movements,
 * 5 = breathwork protocol, 6 = integration, 7 = closing / saved.
 */
const STEP_COUNT = 8;

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** One breathwork phase with its own countdown. */
function BreathPhaseTimer({
  minutes,
  onDone,
}: {
  minutes: number;
  onDone: () => void;
}) {
  const total = minutes * 60;
  const [remaining, setRemaining] = useState(total);
  const [running, setRunning] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    setRemaining(total);
    setRunning(false);
    doneRef.current = false;
  }, [total]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setRunning(false);
          if (!doneRef.current) {
            doneRef.current = true;
            onDone();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, onDone]);

  return (
    <div className="mt-4 flex items-center gap-4">
      <span className="text-3xl font-semibold tracking-tight text-amber-100 tabular-nums">
        {formatClock(remaining)}
      </span>
      <button
        type="button"
        onClick={() => setRunning((value) => !value)}
        className="rounded-lg border border-amber-500/60 px-4 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-500/10"
      >
        {remaining === 0 ? "Complete" : running ? "Pause" : "Begin"}
      </button>
      {remaining === 0 && (
        <span className="text-sm text-emerald-300">
          Phase complete — continue when ready.
        </span>
      )}
    </div>
  );
}

export default function SoarPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [riseBy, setRiseBy] = useState("");
  const [alignedAction, setAlignedAction] = useState("");
  const [breathPhase, setBreathPhase] = useState(0);
  const [latestSession, setLatestSession] = useState<SoarSession | null>(null);
  const [sessionsAvailable, setSessionsAvailable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [showPastAnswers, setShowPastAnswers] = useState(false);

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

      // Retention gate — the same entitlement check the Retention Room
      // uses (product_key 'retention-49', not expired), with the admin
      // bypass the community page applies.
      const [role, entitlementResult] = await Promise.all([
        resolveUserRole(supabase, data.user),
        supabase
          .from("entitlements")
          .select("product_key, expires_at")
          .eq("user_id", data.user.id)
          .eq("product_key", "retention-49"),
      ]);
      if (cancelled) return;
      const now = Date.now();
      const hasRetention = (
        (entitlementResult.data ?? []) as { expires_at: string | null }[]
      ).some(
        (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
      );
      if (!hasRetention && role !== "admin") {
        setLoadState("locked");
        return;
      }

      // Latest past session (best-effort: the soar_sessions table may
      // not be live yet — the run-through still works, saving reports
      // the setup state honestly at the end).
      const { data: sessionRows, error: sessionError } = await supabase
        .from("soar_sessions")
        .select(
          "id, user_id, answers, integration_rise, integration_action, completed_at, created_at",
        )
        .eq("user_id", data.user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      if (!cancelled) {
        if (sessionError) {
          setSessionsAvailable(false);
        } else if (sessionRows && sessionRows.length > 0) {
          setLatestSession(sessionRows[0] as SoarSession);
        }
        setLoadState("ready");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function setAnswer(number: number, value: string) {
    setAnswers((prev) => ({ ...prev, [String(number)]: value }));
  }

  async function saveSession() {
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user || saving) return;
    setSaving(true);
    setSaveMessage(null);
    const { data, error } = await supabase
      .from("soar_sessions")
      .insert({
        user_id: user.id,
        answers,
        integration_rise: riseBy.trim(),
        integration_action: alignedAction.trim(),
      })
      .select(
        "id, user_id, answers, integration_rise, integration_action, completed_at, created_at",
      )
      .single();
    setSaving(false);
    if (error || !data) {
      setSessionsAvailable(false);
      setSaveMessage(
        "Your session could not be saved yet — this part of the portal is still being set up. Your answers are still on this screen; nothing you wrote is lost here.",
      );
      return;
    }
    setLatestSession(data as SoarSession);
    setSaved(true);
    setStep(STEP_COUNT - 1);
  }

  function beginAgain() {
    setAnswers({});
    setRiseBy("");
    setAlignedAction("");
    setBreathPhase(0);
    setSaved(false);
    setSaveMessage(null);
    setShowPastAnswers(false);
    setStep(0);
  }

  const movement =
    step >= 1 && step <= 4 ? SOAR_MOVEMENTS[step - 1] : null;
  const phase = SOAR_BREATHWORK[breathPhase];

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          Retention Tier · The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          SOAR Into 17 Questions™
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          The Breakthrough Experience — by mrwonderfulhim™
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          OPENING THE SESSION...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The session lives in your portal
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Sign in to enter it — it opens in the app for Retention Tier
            members.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "locked" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
            Retention Tier
          </p>
          <h2 className="mt-3 text-xl font-medium text-amber-100">
            SOAR Into 17 Questions™ is a Retention Tier experience
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-300">
            Seventeen questions that interrupt the patterns that made you
            forget who you are — SEE, OPEN, ALIGN, RISE — with the SOAR
            Breathwork Protocol to anchor what surfaces. It lives inside
            the $49/mo Retention Tier, alongside the Retention Room and
            continued support from mrwonderfulhim™.
          </p>
          <a
            href={STORE_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-block rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            See the Retention Tier in the store
          </a>
          <p className="mx-auto mt-6 max-w-lg text-xs leading-relaxed text-zinc-500">
            mrwonderfulhim™ — {SOAR_CREDENTIALS_LINE}
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="pb-16">
          {/* Progress rail */}
          <div className="mt-10 flex flex-wrap justify-center gap-2">
            {[
              "Opening",
              "SEE",
              "OPEN",
              "ALIGN",
              "RISE",
              "Breathwork",
              "Integration",
              "Closing",
            ].map((label, index) => (
              <span
                key={label}
                className={
                  index === step
                    ? "rounded-full border border-amber-500/60 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200"
                    : index < step
                      ? "rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400"
                      : "rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-600"
                }
              >
                {index < step ? "✓ " : ""}
                {label}
              </span>
            ))}
          </div>

          {step === 0 && (
            <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
              {latestSession && (
                <div className="mb-6 rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-5">
                  <p className="text-xs font-semibold tracking-[0.2em] text-emerald-400/90 uppercase">
                    Your last session — {formatWhen(latestSession.created_at)}
                  </p>
                  {latestSession.integration_rise && (
                    <p className="mt-3 text-sm leading-relaxed text-zinc-200">
                      “Today, I choose to rise by{" "}
                      {latestSession.integration_rise}.”
                    </p>
                  )}
                  {latestSession.integration_action && (
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                      Aligned action: {latestSession.integration_action}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPastAnswers((v) => !v)}
                    className="mt-3 text-sm text-amber-300 transition hover:text-amber-200"
                  >
                    {showPastAnswers
                      ? "Hide my answers"
                      : "Read my answers from last time"}
                  </button>
                  {showPastAnswers && (
                    <div className="mt-4 space-y-4 border-t border-emerald-900/40 pt-4">
                      {SOAR_MOVEMENTS.map((m) => (
                        <div key={m.key}>
                          <p className="text-xs font-semibold tracking-[0.2em] text-zinc-400 uppercase">
                            {m.name} — {m.theme}
                          </p>
                          {m.questions.map((q) => (
                            <div key={q.number} className="mt-2.5">
                              <p className="text-sm font-medium text-zinc-200">
                                {q.number}. {q.text}
                              </p>
                              <p className="mt-1 text-sm whitespace-pre-wrap text-zinc-400">
                                {latestSession.answers[String(q.number)] ||
                                  "—"}
                              </p>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                🎙️ Session Opening
              </p>
              {SOAR_OPENING.map((line) => (
                <p
                  key={line.slice(0, 24)}
                  className="mt-4 text-base leading-relaxed text-zinc-100"
                >
                  “{line}”
                </p>
              ))}
              <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
                <p className="text-xs font-semibold tracking-[0.2em] text-zinc-400 uppercase">
                  🌬️ Settle — the breath setup
                </p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-200">
                  {SOAR_BREATH_SETUP}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-6 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Begin — SEE →
              </button>
            </section>
          )}

          {movement && (
            <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                {movement.name} — {movement.theme}
              </p>
              <div className="mt-5 space-y-6">
                {movement.questions.map((q) => (
                  <div key={q.number}>
                    <label
                      htmlFor={`soar-q-${q.number}`}
                      className="text-base leading-relaxed font-medium text-zinc-100"
                    >
                      {q.number}. “{q.text}”
                    </label>
                    {q.note && (
                      <p className="mt-1 text-sm text-zinc-400 italic">
                        {q.note}
                      </p>
                    )}
                    <textarea
                      id={`soar-q-${q.number}`}
                      value={answers[String(q.number)] ?? ""}
                      onChange={(event) =>
                        setAnswer(q.number, event.target.value)
                      }
                      rows={3}
                      placeholder="Honest, not polished..."
                      className="mt-2.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
                    />
                  </div>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-200 transition hover:border-zinc-500"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
                >
                  {step === 4
                    ? "Continue — the Breathwork Protocol →"
                    : `Continue — ${SOAR_MOVEMENTS[step].name} →`}
                </button>
              </div>
            </section>
          )}

          {step === 5 && phase && (
            <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                🌬️ The SOAR Breathwork Protocol
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SOAR_BREATHWORK.map((p, index) => (
                  <span
                    key={p.number}
                    className={
                      index === breathPhase
                        ? "rounded-full border border-amber-500/60 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200"
                        : index < breathPhase
                          ? "rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400"
                          : "rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-600"
                    }
                  >
                    {index < breathPhase ? "✓ " : ""}Phase {p.number} —{" "}
                    {p.name}
                  </span>
                ))}
              </div>
              <h2 className="mt-6 text-xl font-medium text-zinc-100">
                Phase {phase.number} — {phase.name}
                <span className="ml-2 text-sm font-normal text-zinc-400">
                  {phase.minutes} minutes
                </span>
              </h2>
              {phase.guidance.map((line) => (
                <p
                  key={line.slice(0, 24)}
                  className="mt-3 text-base leading-relaxed text-zinc-200"
                >
                  “{line}”
                </p>
              ))}
              <BreathPhaseTimer
                key={phase.number}
                minutes={phase.minutes}
                onDone={() => undefined}
              />
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-200 transition hover:border-zinc-500"
                >
                  ← Back to RISE
                </button>
                {breathPhase < SOAR_BREATHWORK.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setBreathPhase(breathPhase + 1)}
                    className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
                  >
                    Next phase — {SOAR_BREATHWORK[breathPhase + 1].name} →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep(6)}
                    className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
                  >
                    Continue — Integration →
                  </button>
                )}
              </div>
            </section>
          )}

          {step === 6 && (
            <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
                Integration
              </p>
              <p className="mt-4 text-base leading-relaxed text-zinc-100">
                Awareness becomes change when it lands in a choice. Write
                yours plainly.
              </p>
              <label
                htmlFor="soar-rise-by"
                className="mt-6 block text-base font-medium text-zinc-100"
              >
                Today, I choose to rise by…
              </label>
              <input
                id="soar-rise-by"
                value={riseBy}
                onChange={(event) => setRiseBy(event.target.value)}
                placeholder="…"
                className="mt-2.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
              />
              <label
                htmlFor="soar-action"
                className="mt-6 block text-base font-medium text-zinc-100"
              >
                My one aligned action in the next 24 hours:
              </label>
              <textarea
                id="soar-action"
                value={alignedAction}
                onChange={(event) => setAlignedAction(event.target.value)}
                rows={3}
                placeholder="Keep it simple. The nervous system trusts repetition more than intensity."
                className="mt-2.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
              />
              {saveMessage && (
                <p className="mt-4 text-sm text-amber-200">{saveMessage}</p>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-200 transition hover:border-zinc-500"
                >
                  ← Back to Breathwork
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveSession()}
                  className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save my session →"}
                </button>
              </div>
              {!sessionsAvailable && (
                <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                  Session saving is still being set up in the portal — if
                  the save does not complete, your words stay on this
                  screen until it does.
                </p>
              )}
            </section>
          )}

          {step === 7 && (
            <section className="mt-8 rounded-2xl border border-amber-500/50 bg-amber-950/20 p-6 text-center">
              <p className="text-xs font-semibold tracking-[0.25em] text-amber-300 uppercase">
                🎭 The Wonder™ Closing Anchor
              </p>
              {SOAR_CLOSING.map((line) => (
                <p
                  key={line.slice(0, 24)}
                  className="mt-4 text-lg leading-relaxed font-medium text-amber-50"
                >
                  “{line}”
                </p>
              ))}
              {saved && (
                <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-emerald-300">
                  ✓ Session saved. It is waiting for you at the top of
                  this page whenever you return.
                </p>
              )}
              {riseBy.trim() && (
                <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-zinc-200">
                  “Today, I choose to rise by {riseBy.trim()}.”
                </p>
              )}
              {alignedAction.trim() && (
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-zinc-300">
                  Within 24 hours: {alignedAction.trim()}
                </p>
              )}
              <p className="mt-6 text-sm text-zinc-300 italic">
                You were never lost. Only forgotten. Remember who you are.
              </p>
              <button
                type="button"
                onClick={beginAgain}
                className="mt-6 rounded-lg border border-amber-500/60 px-5 py-2.5 text-sm font-medium text-amber-200 transition hover:bg-amber-500/10"
              >
                Run the session again
              </button>
            </section>
          )}

          <p className="pt-10 text-center">
            <Link
              href="/portal/community"
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              ← Back to the Community &amp; Retention Room
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}
