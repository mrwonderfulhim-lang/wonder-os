"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";

const LINKS = [
  { href: "/portal", label: "Home" },
  { href: "/portal/wondrissa", label: "Wondrissa" },
  { href: "/portal/avatar-builder", label: "Avatars" },
  { href: "/portal/reflections", label: "Reflections" },
  { href: "/portal/coach", label: "Coach" },
  { href: "/portal/intensive", label: "Intensive" },
  { href: "/portal/soar", label: "SOAR" },
  { href: "/portal/dramas", label: "Dramas" },
  { href: "/portal/studio", label: "Studio" },
  { href: "/portal/library", label: "My Library" },
  { href: "/portal/academy", label: "Academy" },
  { href: "/portal/music", label: "Music" },
  { href: "/portal/community", label: "Community" },
  { href: "/portal/members", label: "Members" },
  { href: "/portal/messages", label: "Messages" },
  { href: "/portal/notifications", label: "Alerts" },
  { href: "/portal/live", label: "Live" },
] as const;

/**
 * Shared navigation across the client portal pages, with live unread
 * badges on Messages and Alerts. Badge reads fail silently (e.g. before
 * the social migration lands) so the nav never breaks a page.
 */
export function PortalNav() {
  const pathname = usePathname();
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadAlerts, setUnreadAlerts] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      const supabase = getSupabaseAuthClient();
      if (!supabase) return;
      const { data } = await supabase.auth.getUser();
      if (cancelled || !data.user) return;
      const [messagesResult, alertsResult] = await Promise.all([
        supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .neq("sender_id", data.user.id)
          .is("read_at", null),
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", data.user.id)
          .eq("read", false),
      ]);
      if (cancelled) return;
      if (!messagesResult.error) {
        setUnreadMessages(messagesResult.count ?? 0);
      }
      if (!alertsResult.error) {
        setUnreadAlerts(alertsResult.count ?? 0);
      }
    }

    void refresh();
    const timer = setInterval(() => void refresh(), 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pathname]);

  function badgeFor(href: string): number {
    if (href === "/portal/messages") return unreadMessages;
    if (href === "/portal/notifications") return unreadAlerts;
    return 0;
  }

  return (
    <nav className="mt-6 flex flex-wrap justify-center gap-2">
      {LINKS.map((link) => {
        const isActive = pathname === link.href;
        const badge = badgeFor(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              isActive
                ? "rounded-full border border-amber-500/60 bg-amber-500/10 px-4 py-1.5 text-sm font-medium text-amber-200"
                : "rounded-full border border-zinc-800 bg-zinc-900/60 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            }
          >
            {link.label}
            {badge > 0 && (
              <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[11px] font-bold text-black">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
