"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import {
  fetchMemberProfiles,
  formatWhen,
  memberName,
  profileMap,
  type AppNotification,
  type MemberProfile,
} from "@/lib/social";
import { PortalNav } from "@/components/PortalNav";
import { MemberAvatar } from "@/components/MemberAvatar";

type LoadState = "loading" | "ready" | "setup";

function notificationText(
  notification: AppNotification,
  actor: MemberProfile | undefined,
): string {
  const name = memberName(actor);
  switch (notification.type) {
    case "follow":
      return `${name} started following you.`;
    case "friend_request":
      return `${name} sent you a friend request.`;
    case "friend_accepted":
      return `${name} accepted your friend request.`;
    case "message":
      return `${name} sent you a message.`;
  }
}

export default function NotificationsPage() {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [byId, setById] = useState<Map<string, MemberProfile>>(new Map());

  const load = useCallback(async (currentUser: User) => {
    const supabase = getSupabaseAuthClient();
    if (!supabase) {
      setLoadState("setup");
      return;
    }
    const [profiles, result] = await Promise.all([
      fetchMemberProfiles(supabase),
      supabase
        .from("notifications")
        .select("id, user_id, type, actor_id, ref_id, read, created_at")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (profiles === null || result.error) {
      setLoadState("setup");
      return;
    }
    setById(profileMap(profiles));
    const loaded = (result.data ?? []) as AppNotification[];
    setNotifications(loaded);
    setLoadState("ready");

    // Opening the page is the read: clear the unread state.
    const unreadIds = loaded.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length > 0) {
      await supabase
        .from("notifications")
        .update({ read: true })
        .in("id", unreadIds);
    }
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
      void load(data.user);
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Notifications
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Messages, new followers and friend requests, right here in
          the house.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            Notifications are being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            They open shortly — no action needed from you.
          </p>
        </section>
      )}

      {loadState === "ready" && (
        <div className="mt-8 pb-16">
          {notifications.length === 0 && (
            <p className="text-center text-sm text-zinc-500">
              Nothing yet. When someone messages you, follows you or
              sends a friend request, it lands here.
            </p>
          )}
          <ul className="space-y-3">
            {notifications.map((notification) => {
              const actor = byId.get(notification.actor_id);
              return (
                <li key={notification.id}>
                  <Link
                    href={
                      notification.type === "message"
                        ? "/portal/messages"
                        : actor
                          ? `/portal/members/${actor.id}`
                          : "/portal/members"
                    }
                    className={`flex items-center gap-3 rounded-2xl border p-4 transition hover:border-zinc-600 ${
                      notification.read
                        ? "border-zinc-800 bg-zinc-900/60"
                        : "border-amber-500/50 bg-amber-500/5"
                    }`}
                  >
                    <MemberAvatar profile={actor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-zinc-200">
                        {notificationText(notification, actor)}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {formatWhen(notification.created_at)}
                      </p>
                    </div>
                    {!notification.read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </main>
  );
}
