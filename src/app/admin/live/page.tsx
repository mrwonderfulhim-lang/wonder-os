"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { resolveUserRole } from "@/lib/portal";
import {
  formatSessionWhen,
  type LiveAudience,
  type LiveSession,
} from "@/lib/live";

type LoadState = "loading" | "ready" | "denied" | "setup";

/** Convert a datetime-local value to an ISO timestamp, or null. */
function toISO(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Admin: schedule and manage live sessions (Client Platform Phase 3).
 * Behind the AuthGate admin path — clients are redirected to /portal by
 * the gate before this renders, and every write is double-checked by the
 * live_sessions RLS policies (is_admin()).
 */
export default function AdminLivePage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [streamUrl, setStreamUrl] = useState("");
  const [replayUrl, setReplayUrl] = useState("");
  const [audience, setAudience] = useState<LiveAudience>("all");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [replayDrafts, setReplayDrafts] = useState<Record<string, string>>({});

  const loadData = useCallback(async (currentUser: User) => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    const role = await resolveUserRole(supabase, currentUser);
    if (role !== "admin") {
      setLoadState("denied");
      return;
    }
    const { data, error } = await supabase
      .from("live_sessions")
      .select("id, title, starts_at, stream_url, replay_url, audience, created_at")
      .order("starts_at", { ascending: false })
      .limit(50);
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
      void loadData(data.user);
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  async function reload() {
    const supabase = getSupabaseAuthClient();
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    if (data.user) void loadData(data.user);
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabaseAuthClient();
    const startsISO = toISO(startsAt);
    if (!supabase || !title.trim() || !startsISO) return;
    setSaving(true);
    setMessage(null);
    const { error } = await supabase.from("live_sessions").insert({
      title: title.trim(),
      starts_at: startsISO,
      stream_url: streamUrl.trim() || null,
      replay_url: replayUrl.trim() || null,
      audience,
    });
    setSaving(false);
    if (error) {
      setMessage(`Could not save the session: ${error.message}`);
      return;
    }
    setTitle("");
    setStartsAt("");
    setStreamUrl("");
    setReplayUrl("");
    setAudience("all");
    setMessage("Session scheduled — it now shows on /portal/live.");
    void reload();
  }

  async function handleReplay(session: LiveSession) {
    const supabase = getSupabaseAuthClient();
    const url = replayDrafts[session.id]?.trim();
    if (!supabase || !url) return;
    const { error } = await supabase
      .from("live_sessions")
      .update({ replay_url: url })
      .eq("id", session.id);
    if (error) {
      setMessage(`Could not attach the replay: ${error.message}`);
      return;
    }
    setReplayDrafts((prev) => ({ ...prev, [session.id]: "" }));
    void reload();
  }

  async function handleDelete(sessionId: string) {
    const supabase = getSupabaseAuthClient();
    if (!supabase) return;
    await supabase.from("live_sessions").delete().eq("id", sessionId);
    void reload();
  }

  const inputClass =
    "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60";
  const labelClass =
    "block text-xs font-semibold tracking-[0.15em] text-zinc-400 uppercase";

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header>
        <Link href="/" className="text-xs text-zinc-500 transition hover:text-zinc-300">
          ← Mission Control
        </Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Live Sessions
        </h1>
        <p className="mt-2 max-w-md text-sm text-zinc-400">
          Schedule a session, paste the stream link when you go live, and
          attach the replay after. Clients see it all on /portal/live.
        </p>
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING SESSIONS...
        </p>
      )}

      {loadState === "denied" && (
        <p className="mt-16 text-center text-sm text-zinc-400">
          This page is for the admin account only.
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Live sessions are not set up yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Apply migration 202602080006_live.sql in Supabase, then reload
            this page.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="mt-8 pb-16">
          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6"
          >
            <div>
              <label className={labelClass} htmlFor="live-title">
                Title
              </label>
              <input
                id="live-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                placeholder="Heart Reset™ Live — Week 1 Check-In"
                className={`${inputClass} mt-1.5`}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="live-starts">
                  Starts at
                </label>
                <input
                  id="live-starts"
                  type="datetime-local"
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                  required
                  className={`${inputClass} mt-1.5`}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="live-audience">
                  Audience
                </label>
                <select
                  id="live-audience"
                  value={audience}
                  onChange={(event) =>
                    setAudience(event.target.value as LiveAudience)
                  }
                  className={`${inputClass} mt-1.5`}
                >
                  <option value="all">All clients</option>
                  <option value="group">Program members</option>
                  <option value="retention">Retention Tier</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass} htmlFor="live-stream">
                Stream URL (paste when you go live)
              </label>
              <input
                id="live-stream"
                value={streamUrl}
                onChange={(event) => setStreamUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className={`${inputClass} mt-1.5`}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="live-replay">
                Replay URL (optional — can add later)
              </label>
              <input
                id="live-replay"
                value={replayUrl}
                onChange={(event) => setReplayUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className={`${inputClass} mt-1.5`}
              />
            </div>
            <button
              type="submit"
              disabled={saving || !title.trim() || !startsAt}
              className="rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Schedule session"}
            </button>
            {message && (
              <p className="text-sm text-amber-200">{message}</p>
            )}
          </form>

          <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-medium text-zinc-100">
              Scheduled &amp; past sessions
            </h2>
            {sessions.length === 0 && (
              <p className="mt-3 text-sm text-zinc-500">
                No sessions yet — schedule the first one above.
              </p>
            )}
            <ul className="mt-4 space-y-4">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-zinc-100">
                      {session.title}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatSessionWhen(session.starts_at)} ·{" "}
                      {session.audience}
                    </p>
                  </div>
                  <p className="mt-1 text-xs break-all text-zinc-500">
                    Stream: {session.stream_url ?? "—"} · Replay:{" "}
                    {session.replay_url ?? "—"}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {!session.replay_url && (
                      <>
                        <input
                          value={replayDrafts[session.id] ?? ""}
                          onChange={(event) =>
                            setReplayDrafts((prev) => ({
                              ...prev,
                              [session.id]: event.target.value,
                            }))
                          }
                          placeholder="Replay URL"
                          className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
                        />
                        <button
                          type="button"
                          onClick={() => void handleReplay(session)}
                          disabled={!replayDrafts[session.id]?.trim()}
                          className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-200 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Attach replay
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDelete(session.id)}
                      className="text-xs text-zinc-500 transition hover:text-zinc-300"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}
