"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

/**
 * The embeddable Wondrissa (owner's ruling, Dec 29, 2026 — item 5 of
 * the six Wondrissa builds; ported from The Wonder Companion's
 * /embed/guide).
 *
 * A public, framable chat page: any site can carry it through
 * public/wondrissa-embed.js (a floating bubble that opens this page
 * in an iframe) or embed it directly. Visitors get the conversation
 * — the same Wondrissa, the same boundaries — plus the door into the
 * house: the free signup. Nothing here touches member data; the
 * conversation is stateless and talks only to
 * POST /api/wondrissa/guest-chat.
 */

interface GuestMessage {
  role: "user" | "assistant";
  content: string;
}

const OPENING_MESSAGE: GuestMessage = {
  role: "assistant",
  content:
    "You're safe here. I'm Wondrissa, the companion of The Wonderful YOU. Talk to me — what's actually here today?",
};

const OPENERS = [
  "I'm feeling overwhelmed today",
  "I need help letting go",
  "I don't know where to start",
] as const;

export default function WondrissaEmbedPage() {
  const [messages, setMessages] = useState<GuestMessage[]>([
    OPENING_MESSAGE,
  ]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function sendText(text: string) {
    if (!text || sending) return;
    const outgoing: GuestMessage = { role: "user", content: text };
    const historyForRequest = messages.filter((m) => m !== OPENING_MESSAGE);
    setMessages((prev) => [...prev, outgoing]);
    setDraft("");
    setSending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/wondrissa/guest-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        "I couldn't answer just now. Take a breath, and try again in a moment.",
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
    <main className="flex h-screen flex-col bg-[#171221] text-zinc-100">
      <header className="border-b border-violet-900/50 px-4 py-3 text-center">
        <p className="text-[11px] font-semibold tracking-[0.25em] text-violet-300/90 uppercase">
          ✨ Wondrissa — your companion
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          You&apos;re not broken — you&apos;re remembering.
        </p>
      </header>

      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
      >
        {messages.map((message, index) => (
          <div
            key={index}
            className={
              message.role === "user" ? "flex justify-end" : "flex justify-start"
            }
          >
            <div
              className={
                message.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-md bg-amber-400 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-black"
                  : "max-w-[85%] rounded-2xl rounded-bl-md border border-violet-900/60 bg-violet-950/50 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-zinc-100"
              }
            >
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

      <div className="border-t border-zinc-800 px-4 pt-3 pb-4">
        {showOpeners && (
          <div className="mb-3 flex flex-wrap gap-2">
            {OPENERS.map((opener) => (
              <button
                key={opener}
                type="button"
                onClick={() => void sendText(opener)}
                className="rounded-full border border-violet-800/70 bg-violet-950/30 px-3 py-1.5 text-xs text-violet-200 transition hover:border-violet-500/60 hover:text-white"
              >
                {opener}
              </button>
            ))}
          </div>
        )}

        {errorMessage && (
          <p className="mb-2 text-sm text-amber-200">{errorMessage}</p>
        )}

        <form onSubmit={handleSend} className="flex gap-2">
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
            {sending ? "..." : "Send"}
          </button>
        </form>

        <p className="mt-3 text-center text-xs leading-relaxed text-zinc-500">
          A companion, not therapy. In crisis, call or text{" "}
          <span className="font-semibold text-zinc-300">988</span>. ·{" "}
          <a
            href="https://wonder-os.vercel.app/signup"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-amber-300 underline-offset-2 hover:underline"
          >
            Join Wonder OS free
          </a>{" "}
          to keep your room with Wondrissa. · Powered by The Wonderful
          YOU™
        </p>
      </div>
    </main>
  );
}
