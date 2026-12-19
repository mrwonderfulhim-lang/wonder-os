"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { PortalNav } from "@/components/PortalNav";

interface CoachMessage {
  role: "user" | "assistant";
  content: string;
}

interface CoachContext {
  phase: number;
  phaseLabel: string;
  currentDay: number;
  checkedInToday: boolean;
  practice: { title: string; prompt: string };
}

type LoadState = "loading" | "ready" | "setup";

const OPENING_MESSAGE: CoachMessage = {
  role: "assistant",
  content:
    "mrwonderfulhim™ welcomes the traveler to THE WONDER JOURNEY™. mrwonderfulhim™ is a virtual coach and spiritual guide, and mrwonderfulhim™ walks with each member through the phases — one honest day at a time. You are safe while changing.\n\nTell mrwonderfulhim™ where the journey stands today — or ask what the current phase is asking of the traveler, and the work begins there.",
};

export default function CoachPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [context, setContext] = useState<CoachContext | null>(null);
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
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
          const response = await fetch("/api/coach/chat", {
            headers: { Authorization: `Bearer ${token}` },
          });
          const payload = (await response.json()) as {
            ok?: boolean;
            history?: CoachMessage[];
            context?: CoachContext;
          };
          if (!cancelled && payload.ok) {
            setContext(payload.context ?? null);
            setMessages(
              payload.history && payload.history.length > 0
                ? payload.history
                : [OPENING_MESSAGE],
            );
            setLoadState("ready");
            return;
          }
        } catch {
          // Fall through to the local opening state.
        }
      }
      if (!cancelled) {
        setMessages([OPENING_MESSAGE]);
        setLoadState("ready");
      }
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

    const outgoing: CoachMessage = { role: "user", content: text };
    // The local opening greeting is presentation, not conversation —
    // never send it back as history.
    const historyForRequest = messages.filter((m) => m !== OPENING_MESSAGE);
    setMessages((prev) => [...prev, outgoing]);
    setDraft("");
    setSending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/coach/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: text, history: historyForRequest }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        reply?: string;
        context?: CoachContext;
        error?: string;
      };
      if (!payload.ok || !payload.reply) {
        throw new Error(payload.error ?? "The coach could not answer just now.");
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: payload.reply as string },
      ]);
      if (payload.context) setContext(payload.context);
    } catch {
      setErrorMessage(
        "The coach could not answer just now. Nothing is lost — your words are still here. Try again in a moment.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          THE WONDER JOURNEY™ · The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          mrwonderfulhim™
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Virtual coach and spiritual guide. You are safe while changing.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING YOUR COACH...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Your portal is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Your coach will be here as soon as your Heart Reset™ space is
            ready — no action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <>
          <section className="mt-10 rounded-2xl border border-emerald-900/50 bg-emerald-950/20 p-6">
            <p className="text-xs font-semibold tracking-[0.25em] text-emerald-400/90 uppercase">
              ✨ mrwonderfulhim™ — virtual coach &amp; spiritual guide
            </p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              The voice in this room is mrwonderfulhim™, creator of THE
              WONDER JOURNEY™, the G.L.I.M.P.S.E.™ Seven Gateways, and the
              SOAR Method™ — carried here by GroundedGuide, the
              member-help agent. Ask about the current phase,
              today&apos;s practice, or bring what is actually on the
              heart — mrwonderfulhim™ meets each traveler there, one
              honest step at a time.
            </p>
            {context && (
              <p className="mt-3 text-sm text-emerald-200">
                Phase {context.phase} — {context.phaseLabel} · Day{" "}
                {context.currentDay} of your reset · Today&apos;s practice:{" "}
                {context.practice.title}
                {context.checkedInToday
                  ? " · Checked in today ✓"
                  : " · Not checked in yet today"}
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-zinc-500">
              Coaching and education, not therapy or medical care. If you
              are ever in crisis, call or text 988 (Suicide and Crisis
              Lifeline) — that is the strong move.
            </p>
          </section>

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
                        ✨ mrwonderfulhim™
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
                placeholder="Talk to mrwonderfulhim™..."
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
