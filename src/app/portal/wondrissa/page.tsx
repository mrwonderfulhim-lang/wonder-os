"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { todaysWonderLine } from "@/lib/wondrissaLines";
import { PortalNav } from "@/components/PortalNav";

interface CompanionMessage {
  role: "user" | "assistant";
  content: string;
}

type LoadState = "loading" | "ready" | "setup";

const OPENING_MESSAGE: CompanionMessage = {
  role: "assistant",
  content:
    "You're safe here. I'm Wondrissa — I keep watch over this house, and this room is ours. No agenda, no fixing, nothing to perform. Talk to me — what's actually here today?",
};

const OPENERS = [
  "I'm feeling overwhelmed today",
  "I need help letting go",
  "I don't know where to start",
] as const;

export default function WondrissaPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [messages, setMessages] = useState<CompanionMessage[]>([]);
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
          const response = await fetch("/api/wondrissa/chat", {
            headers: { Authorization: `Bearer ${token}` },
          });
          const payload = (await response.json()) as {
            ok?: boolean;
            history?: CompanionMessage[];
          };
          if (!cancelled && payload.ok) {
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

  async function sendText(text: string) {
    if (!text || sending || !user) return;

    const token = await authToken();
    if (!token) {
      setErrorMessage(
        "Your session needs a refresh — sign in again and we'll pick this right back up.",
      );
      return;
    }

    const outgoing: CompanionMessage = { role: "user", content: text };
    // The local opening greeting is presentation, not conversation —
    // never send it back as history.
    const historyForRequest = messages.filter((m) => m !== OPENING_MESSAGE);
    setMessages((prev) => [...prev, outgoing]);
    setDraft("");
    setSending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/wondrissa/chat", {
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
        error?: string;
      };
      if (!payload.ok || !payload.reply) {
        throw new Error(payload.error ?? "Wondrissa could not answer just now.");
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: payload.reply as string },
      ]);
    } catch {
      setErrorMessage(
        "I couldn't answer just now. Nothing is lost — your words are still here. Take a breath, and try again in a moment.",
      );
    } finally {
      setSending(false);
    }
  }

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    await sendText(draft.trim());
  }

  const showOpeners =
    messages.length === 1 && messages[0] === OPENING_MESSAGE && !sending;

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-violet-300/90 uppercase">
          The Wonderful YOU · Your companion
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Wondrissa
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          You&apos;re safe here. You&apos;re not broken — you&apos;re
          remembering.
        </p>
        <p className="mx-auto mt-3 max-w-md text-sm text-violet-200/90 italic">
          <span className="mr-2 text-[11px] font-semibold tracking-[0.2em] text-violet-300/80 uppercase not-italic">
            Today&apos;s Wonder
          </span>
          {todaysWonderLine()}
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          WONDRISSA IS HERE...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-violet-900/50 bg-violet-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-violet-100">
            Your portal is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Wondrissa will be here as soon as your space is ready — no
            action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <>
          <section className="mt-10 rounded-2xl border border-violet-900/50 bg-violet-950/20 p-6">
            <p className="text-xs font-semibold tracking-[0.25em] text-violet-300/90 uppercase">
              ✨ Wondrissa — your companion
            </p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              This room is not a lesson and there is nothing to complete.
              Bring what is actually on your heart — a feeling, a moment,
              a question you can&apos;t say anywhere else — and
              we&apos;ll slow it down together, one gentle question at a
              time. For mrwonderfulhim™&apos;s phase teaching, the Coach
              room is home; here, you just get company.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-zinc-500">
              A companion, not therapy or medical care. If you are ever
              in crisis, call or text 988 (Suicide and Crisis Lifeline)
              — that is the strong move.
            </p>
            <Link
              href="/portal/calm"
              className="mt-5 block rounded-xl border border-violet-500/50 bg-violet-500/10 px-4 py-3 text-center text-sm font-semibold text-violet-100 transition hover:bg-violet-500/20"
            >
              🛡 Emergency Calm — no words, just breathe
            </Link>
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
                        : "max-w-[85%] rounded-2xl rounded-bl-md border border-violet-900/60 bg-violet-950/40 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-zinc-100"
                    }
                  >
                    {message.role === "assistant" && (
                      <p className="mb-1.5 text-[11px] font-semibold tracking-[0.18em] text-violet-300/90 uppercase">
                        ✨ Wondrissa
                      </p>
                    )}
                    {message.content}
                  </div>
                </div>
              ))}
              {sending && (
                <p className="text-xs tracking-widest text-zinc-500">
                  WONDRISSA IS LISTENING...
                </p>
              )}
            </div>

            {showOpeners && (
              <div className="mt-4 flex flex-wrap gap-2">
                {OPENERS.map((opener) => (
                  <button
                    key={opener}
                    type="button"
                    onClick={() => void sendText(opener)}
                    className="rounded-full border border-violet-800/70 bg-violet-950/30 px-3.5 py-2 text-sm text-violet-200 transition hover:border-violet-500/60 hover:text-white"
                  >
                    {opener}
                  </button>
                ))}
              </div>
            )}

            {errorMessage && (
              <p className="mt-4 text-sm text-amber-200">{errorMessage}</p>
            )}

            <form onSubmit={handleSend} className="mt-4 flex gap-2">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Talk to me..."
                className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/60"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="rounded-lg bg-violet-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-300 disabled:cursor-not-allowed disabled:opacity-60"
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
