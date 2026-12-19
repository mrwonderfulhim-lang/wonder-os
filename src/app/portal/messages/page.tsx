"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  fetchMemberProfiles,
  formatWhen,
  memberName,
  otherMember,
  profileMap,
  type Conversation,
  type MemberProfile,
  type Message,
} from "@/lib/social";
import { PortalNav } from "@/components/PortalNav";
import { MemberAvatar } from "@/components/MemberAvatar";

type LoadState = "loading" | "ready" | "setup";

interface InboxRow {
  conversation: Conversation;
  other: MemberProfile | undefined;
  lastMessage: Message | null;
  unread: number;
}

export default function MessagesPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [rows, setRows] = useState<InboxRow[]>([]);
  const userRef = useRef<User | null>(null);

  const loadInbox = useCallback(async (currentUser: User) => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    const [profiles, convResult] = await Promise.all([
      fetchMemberProfiles(supabase),
      supabase
        .from("conversations")
        .select("id, member_a, member_b, created_at, last_message_at")
        .order("last_message_at", { ascending: false })
        .limit(50),
    ]);
    if (profiles === null || convResult.error) {
      setLoadState("setup");
      return;
    }
    const conversations = (convResult.data ?? []) as Conversation[];
    const byId = profileMap(profiles);

    let messages: Message[] = [];
    if (conversations.length > 0) {
      const { data } = await supabase
        .from("messages")
        .select("id, conversation_id, sender_id, body, created_at, read_at")
        .in(
          "conversation_id",
          conversations.map((c) => c.id),
        )
        .order("created_at", { ascending: false });
      messages = (data ?? []) as Message[];
    }

    const nextRows: InboxRow[] = conversations.map((conversation) => {
      const inConversation = messages.filter(
        (m) => m.conversation_id === conversation.id,
      );
      return {
        conversation,
        other: byId.get(otherMember(conversation, currentUser.id)),
        lastMessage: inConversation[0] ?? null,
        unread: inConversation.filter(
          (m) => m.sender_id !== currentUser.id && !m.read_at,
        ).length,
      };
    });
    setRows(nextRows);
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
      setUser(data.user);
      userRef.current = data.user;
      void loadInbox(data.user);
    });
    // Near-live inbox: a gentle poll keeps new messages and unread
    // badges fresh without any fragile realtime wiring.
    const timer = setInterval(() => {
      if (userRef.current) void loadInbox(userRef.current);
    }, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [loadInbox]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Messages
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Private conversations, just between you and them. Nobody else
          can read them — ever.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING YOUR CONVERSATIONS...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Messaging is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Your inbox opens shortly — no action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="mt-8 pb-16">
          {rows.length === 0 && (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center">
              <p className="text-sm text-zinc-400">
                No conversations yet. Find a brother in the directory and
                say the first word.
              </p>
              <Link
                href="/portal/members"
                className="mt-4 inline-block rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Browse Members
              </Link>
            </section>
          )}
          <ul className="space-y-3">
            {rows.map(({ conversation, other, lastMessage, unread }) => (
              <li key={conversation.id}>
                <Link
                  href={`/portal/messages/${conversation.id}`}
                  className="flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 transition hover:border-zinc-600"
                >
                  <MemberAvatar profile={other} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {memberName(other)}
                      </p>
                      {lastMessage && (
                        <p className="shrink-0 text-xs text-zinc-500">
                          {formatWhen(lastMessage.created_at)}
                        </p>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-sm text-zinc-400">
                      {lastMessage
                        ? `${lastMessage.sender_id === user?.id ? "You: " : ""}${lastMessage.body}`
                        : "Say the first word."}
                    </p>
                  </div>
                  {unread > 0 && (
                    <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 px-1.5 text-xs font-bold text-black">
                      {unread}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>

          <footer className="mt-10 text-center">
            <p className="text-sm text-zinc-300 italic">
              You were never lost. Only forgotten. Remember who you are.
            </p>
          </footer>
        </div>
      )}
    </main>
  );
}
