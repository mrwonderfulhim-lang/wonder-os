"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAuthClient } from "@/lib/supabaseAuth";
import { memberName } from "@/lib/social";
import { PortalNav } from "@/components/PortalNav";
import { MemberAvatar } from "@/components/MemberAvatar";
import { SocialActions } from "@/components/SocialActions";
import { useSocialGraph } from "@/components/useSocialGraph";

type LoadState = "loading" | "ready" | "setup";

export default function MembersPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [query, setQuery] = useState("");
  const graph = useSocialGraph(user);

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
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (user) void graph.load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (graph.failed) setLoadState("setup");
    else if (graph.ready) setLoadState("ready");
  }, [graph.failed, graph.ready]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...graph.profiles].sort((a, b) => {
      if (user) {
        if (a.id === user.id) return -1;
        if (b.id === user.id) return 1;
      }
      return memberName(a).localeCompare(memberName(b));
    });
    if (!q) return sorted;
    return sorted.filter((profile) =>
      [profile.display_name, profile.bio, profile.location]
        .filter(Boolean)
        .some((field) => (field as string).toLowerCase().includes(q)),
    );
  }, [graph.profiles, query, user]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-amber-400/90 uppercase">
          The Heart Reset™
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-amber-50">
          Members
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          The family, all in one place. Follow a brother&apos;s journey,
          add a friend, start a conversation.
        </p>
        <PortalNav />
      </header>

      {loadState === "loading" && (
        <p className="mt-16 text-center text-sm tracking-widest text-zinc-500">
          LOADING THE FAMILY...
        </p>
      )}

      {loadState === "setup" && (
        <section className="mt-10 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6 text-center">
          <h2 className="text-lg font-medium text-amber-100">
            The member directory is being set up
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Profiles open shortly — no action needed from you.
          </p>
          <p className="mt-4 text-sm text-zinc-300 italic">
            You were never lost. Only forgotten. Remember who you are.
          </p>
        </section>
      )}

      {loadState === "ready" && user && (
        <div className="mt-8 pb-16">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search members by name, bio, or place..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-white outline-none placeholder:text-zinc-600 focus:border-amber-500/60"
          />

          <div className="mt-6 space-y-4">
            {visible.length === 0 && (
              <p className="text-center text-sm text-zinc-500">
                No members match that search yet.
              </p>
            )}
            {visible.map((profile) => {
              const isMe = profile.id === user.id;
              const followerCount = graph.followersOf(profile.id).length;
              const friendCount = graph.friendsOf(profile.id).length;
              return (
                <article
                  key={profile.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
                >
                  <div className="flex items-start gap-4">
                    <MemberAvatar profile={profile} link />
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-medium text-zinc-100">
                        <Link
                          href={`/portal/members/${profile.id}`}
                          className="transition hover:text-amber-200"
                        >
                          {memberName(profile)}
                        </Link>
                        {isMe && (
                          <span className="ml-2 rounded-full border border-amber-500/60 px-2 py-0.5 text-[11px] tracking-wide text-amber-200 uppercase">
                            You
                          </span>
                        )}
                      </p>
                      {profile.bio && (
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-400">
                          {profile.bio}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs text-zinc-500">
                        {followerCount} follower{followerCount === 1 ? "" : "s"}
                        {" · "}
                        {friendCount} friend{friendCount === 1 ? "" : "s"}
                        {profile.location ? ` · ${profile.location}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4">
                    {isMe ? (
                      <Link
                        href="/portal/profile"
                        className="inline-block rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200 transition hover:border-zinc-500"
                      >
                        Edit my profile
                      </Link>
                    ) : (
                      <SocialActions user={user} target={profile} graph={graph} />
                    )}
                  </div>
                </article>
              );
            })}
          </div>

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
