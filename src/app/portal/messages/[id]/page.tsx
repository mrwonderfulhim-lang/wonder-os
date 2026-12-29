"use client";

import {
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  fetchMemberProfiles,
  formatWhen,
  isWondrissaProfile,
  memberName,
  otherMember,
  profileMap,
  type Conversation,
  type MemberProfile,
  type Message,
} from "@/lib/social";
import { PortalNav } from "@/components/PortalNav";
import { MemberAvatar } from "@/components/MemberAvatar";

type LoadState = "loading" | "ready" | "setup" | "missing";

export default function MessageThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [other, setOther] = useState<MemberProfile | undefined>(undefined);
  const [messages, setMessages] = useState<Message[]>([]);
  const [blockedPair, setBlockedPair] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [awaitingReply, setAwaitingReply] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadThread = useCallback(
    async (currentUser: User, markRead: boolean) => {
      const supabase = getSupabaseAuthClient();
      if (!supabase) {
        setLoadState("setup");
        return;
      }

      const convResult = await supabase
        .from("conversations")
        .select("id, member_a, member_b, created_at, last_message_at")
        .eq("id", id)
        .maybeSingle();
      if (convResult.error) {
        setLoadState("setup");
        return;
      }
      if (!convResult.data) {
        // RLS hides conversations we are not part of — same face as a
        // conversation that does not exist. That is the privacy rule
        // working as designed.
        setLoadState("missing");
        return;
      }
      const conv = convResult.data as Conversation;
      setConversation(conv);
      const theirId = otherMember(conv, currentUser.id);

      const [profiles, messagesResult, blockResult] = await Promise.all([
        fetchMemberProfiles(supabase),
        supabase
          .from("messages")
          .select("id, conversation_id, sender_id, body, created_at, read_at")
          .eq("conversation_id", id)
          .order("created_at", { ascending: true })
          .limit(200),
        supabase.rpc("is_blocked_pair", {
          a: currentUser.id,
          b: theirId,
        }),
      ]);
      if (messagesResult.error) {
        setLoadState("setup");
        return;
      }
      if (profiles) setOther(profileMap(profiles).get(theirId));
      if (typeof blockResult.data === "boolean") {
        setBlockedPair(blockResult.data);
      }
      const loaded = (messagesResult.data ?? []) as Message[];
      setMessages(loaded);
      setLoadState("ready");
      // Wondrissa has answered (her reply is the newest message) —
      // the "thinking" line can rest.
      if (
        loaded.length > 0 &&
        loaded[loaded.length - 1].sender_id !== currentUser.id
      ) {
        setAwaitingReply(false);
      }

      if (markRead) {
        const unreadIds = loaded
          .filter((m) => m.sender_id !== currentUser.id && !m.read_at)
          .map((m) => m.id);
        if (unreadIds.length > 0) {
          await supabase
            .from("messages")
            .update({ read_at: new Date().toISOString() })
            .in("id", unreadIds);
        }
      }
    },
    [id],
  );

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
      userRef.current = data.user;
      void loadThread(data.user, true);
    });
    // Near-live thread: poll for their replies and clear unread as
    // they are seen.
    const timer = setInterval(() => {
      if (userRef.current) void loadThread(userRef.current, true);
    }, 6000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabaseAuthClient();
    if (!supabase || !user || !draft.trim() || sending) return;
    setSending(true);
    setNote(null);
    const { error } = await supabase.from("messages").insert({
      conversation_id: id,
      sender_id: user.id,
      body: draft.trim(),
    });
    setSending(false);
    if (error) {
      setNote(
        blockedPair
          ? "This conversation is closed — one of you has blocked the other."
          : "That message could not be sent yet. Try again soon.",
      );
      return;
    }
    setDraft("");
    void loadThread(user, false);

    // Two-way agents (owner's rule, Dec 29, 2026): a message to
    // Wondrissa is answered — by the Category Concierge when the
    // thread's latest nudge was a shelf nudge, by Wondrissa the
    // Companion otherwise. The engine derives everything server-side
    // from the pair; this call only tells it a reply may be due. Her
    // answer lands in this thread and the poll above picks it up.
    if (isWondrissaProfile(other)) {
      setAwaitingReply(true);
      void (async () => {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData.session?.access_token;
          if (!token) {
            setAwaitingReply(false);
            return;
          }
          await fetch("/api/agents/reply", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch {
          // A failed trigger never breaks the thread — the message
          // itself already landed.
        }
        if (userRef.current) void loadThread(userRef.current, false);
      })();
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          OPENING CONVERSATION...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Messaging is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            This conversation opens shortly — no action needed from you.
          </p>
        </section>
      )}

      {loadState === "missing" && (
        <section className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center">
          <h2 className="text-lg font-medium text-zinc-100">
            That conversation could not be found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Private conversations are visible only to the two people in
            them.
          </p>
          <Link
            href="/portal/messages"
            className="mt-4 inline-block rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            Back to Messages
          </Link>
        </section>
      )}

      {loadState === "ready" && user && conversation && (
        <div className="mt-8 pb-16">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <div className="flex items-center gap-3">
              <MemberAvatar profile={other} link />
              <div>
                {other ? (
                  <Link
                    href={`/portal/members/${other.id}`}
                    className="text-base font-medium text-zinc-100 transition hover:text-amber-200"
                  >
                    {memberName(other)}
                  </Link>
                ) : (
                  <p className="text-base font-medium text-zinc-100">
                    A fellow traveler
                  </p>
                )}
                <p className="text-xs text-zinc-500">
                  Private — only the two of you can read this.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3 border-t border-zinc-800 pt-4">
              {messages.length === 0 && (
                <p className="py-6 text-center text-sm text-zinc-500">
                  No messages yet. Say the first word.
                </p>
              )}
              {messages.map((message) => {
                const mine = message.sender_id === user.id;
                return (
                  <div
                    key={message.id}
                    className={mine ? "flex justify-end" : "flex justify-start"}
                  >
                    <div
                      className={
                        mine
                          ? "max-w-[80%] rounded-2xl rounded-br-md bg-amber-400 px-4 py-2.5 text-black"
                          : "max-w-[80%] rounded-2xl rounded-bl-md border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-zinc-100"
                      }
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.body}
                      </p>
                      <p
                        className={
                          mine
                            ? "mt-1 text-right text-[11px] text-black/60"
                            : "mt-1 text-right text-[11px] text-zinc-500"
                        }
                      >
                        {formatWhen(message.created_at)}
                        {mine && message.read_at ? " · Read" : ""}
                      </p>
                    </div>
                  </div>
                );
              })}
              {awaitingReply && (
                <p className="text-xs tracking-widest text-zinc-500">
                  WONDRISSA IS THINKING...
                </p>
              )}
              <div ref={bottomRef} />
            </div>

            {blockedPair ? (
              <p className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5 text-center text-sm text-zinc-400">
                This conversation is closed — one of you has blocked the
                other.
              </p>
            ) : (
              <form onSubmit={handleSend} className="mt-5 flex gap-2">
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={`Message ${memberName(other)}...`}
                  maxLength={4000}
                  className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>
            )}
            {note && <p className="mt-3 text-sm text-amber-200">{note}</p>}
          </section>

          <p className="mt-6 text-center">
            <Link
              href="/portal/messages"
              className="text-sm text-zinc-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
            >
              ← Back to Messages
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}
